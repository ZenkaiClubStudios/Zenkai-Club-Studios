// Lectura y escritura de los archivos de datos, y conversión entre el formulario y el archivo.
// Nunca se ejecuta lo que viene de GitHub: solo se interpreta como JSON.
const Datos = (function(){
  const BLOQUES = ["magia", "poderDorado", "kiVacio", "kiPuro", "kiEspiritual"];
  const ENERGIAS = ["kiDimensional", "kiDemonio", "kiPurgatorio"];
  const copia = x => JSON.parse(JSON.stringify(x));

  // Comparación que no depende del orden de las claves
  function canon(x){
    if(Array.isArray(x)) return "[" + x.map(canon).join(",") + "]";
    if(x && typeof x === "object") return "{" + Object.keys(x).sort().map(k => JSON.stringify(k) + ":" + canon(x[k])).join(",") + "}";
    return String(JSON.stringify(x));
  }
  const igual = (a, b) => canon(a) === canon(b);

  function partir(texto, inicio, cierre, archivo){
    const m = inicio.exec(texto);
    const fin = texto.lastIndexOf(cierre);
    if(!m || fin < m.index) throw new Error("No reconozco el formato de " + archivo);
    let lista;
    try { lista = JSON.parse(texto.slice(m.index + m[0].length, fin).trim()); }
    catch(e){ throw new Error(archivo + " tiene un error de formato (se esperaba JSON). Corrígelo antes de usar el panel."); }
    if(!Array.isArray(lista)) throw new Error(archivo + " no contiene una lista");
    return { cabecera: texto.slice(0, m.index), lista };
  }

  function leerPersonajes(texto){
    const r = partir(texto, /^cargarPersonajes\(/m, ");", "data/personajes.js");
    const vistos = new Set();
    r.lista.forEach(p => {
      if(!p || typeof p.id !== "string" || typeof p.name !== "string" || !Array.isArray(p.stats) || p.stats.length !== 7)
        throw new Error("Hay un personaje incompleto en data/personajes.js (necesita id, name y 7 stats)");
      if(vistos.has(p.id)) throw new Error('El id "' + p.id + '" está repetido en data/personajes.js');
      vistos.add(p.id);
      if(!p.creador) p.creador = "Otros";
    });
    return r;
  }

  function escribirPersonajes(cabecera, lista){
    return cabecera + "cargarPersonajes([\n" + lista.map(p => JSON.stringify(p)).join(",\n") + "\n]);\n";
  }

  function leerNoticias(texto){
    return partir(texto, /^const NOTICIAS\s*=\s*/m, ";", "data/noticias.js");
  }

  function escribirNoticias(cabecera, lista){
    return cabecera + "const NOTICIAS = [\n" + (lista.length ? lista.map(n => JSON.stringify(n)).join(",\n") + "\n" : "") + "];\n";
  }

  // Un bloque de energía completo: valores por defecto más lo que diga el archivo
  function bloque(nombre, dado){
    const def = copia(KI_DEFECTO[nombre]);
    const r = Object.assign(def, copia(dado || {}));
    if(nombre === "kiEspiritual"){
      ["objetivo", "anexion", "entidad"].forEach(k => {
        r[k] = Object.assign(copia(KI_DEFECTO.kiEspiritual[k]), r[k]);
      });
    }
    return r;
  }

  // Estado del formulario a partir de un personaje del archivo (o vacío)
  function borrador(raw){
    const b = {
      name: raw ? raw.name : "",
      creador: raw ? raw.creador : "",
      logoPath: (raw && raw.logoPath && raw.logoPath !== LOGO_CLUB) ? raw.logoPath : "",
      stats: raw ? raw.stats.map(String) : ["50", "50", "50", "50", "50", "50", "40"]
    };
    ENERGIAS.forEach(k => { b[k] = raw && raw[k] ? raw[k] : 0; });
    BLOQUES.forEach(k => { b[k] = bloque(k, raw && raw[k]); });
    return b;
  }

  function valorStat(v){
    const t = String(v).trim();
    if(t === "?" || t === "??") return "??";
    return /^\d{1,5}$/.test(t) ? Number(t) : null;
  }

  function validar(b){
    if(!b.name.trim()) return "Falta el nombre del personaje.";
    if(b.name.trim().length > 80) return "El nombre es demasiado largo (máximo 80 letras).";
    if(b.creador.trim().length > 30) return "El nombre del creador es demasiado largo (máximo 30 letras).";
    for(let i = 0; i < 7; i++)
      if(valorStat(b.stats[i]) === null) return STAT_NAMES[i] + ": escribe un número entero (0 a 99999) o ?? si es desconocido.";
    const img = b.logoPath.trim();
    if(img && !/^(https:\/\/\S+|assets\/[\w\-./]+)$/.test(img)) return "La imagen debe ser un enlace que empiece por https:// (o una imagen subida desde aquí).";
    if(b.kiEspiritual.active && b.kiEspiritual.objetivo.stats.some(v => !Number.isFinite(v))) return "Los stats del objetivo espiritual deben ser números.";
    return "";
  }

  function idNuevo(nombre, usados){
    const base = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "personaje";
    let id = base, n = 2;
    while(usados.has(id)) id = base + "-" + n++;
    return id;
  }

  // Del formulario al archivo. Si algo no se tocó, se conserva tal cual estaba.
  function aPersonaje(b, anterior, id){
    const r = anterior ? copia(anterior) : {};
    r.creador = b.creador.trim() || "Otros";
    r.id = anterior ? anterior.id : id;
    r.name = b.name.trim();
    r.stats = b.stats.map(valorStat);
    const img = b.logoPath.trim();
    if(img && img !== LOGO_CLUB) r.logoPath = img;
    else if(r.logoPath !== LOGO_CLUB) delete r.logoPath;
    ENERGIAS.forEach(k => {
      const antes = (anterior && anterior[k]) || 0;
      if(b[k] === antes) return;
      if(b[k]) r[k] = b[k]; else delete r[k];
    });
    BLOQUES.forEach(k => {
      if(igual(b[k], bloque(k, anterior && anterior[k]))) return;
      if(igual(b[k], bloque(k))) delete r[k]; else r[k] = copia(b[k]);
    });
    return r;
  }

  // Coloca al personaje junto a los demás de su creador
  function colocar(lista, personaje){
    const i = lista.findIndex(p => p.id === personaje.id);
    if(i >= 0 && lista[i].creador === personaje.creador){ lista[i] = personaje; return; }
    if(i >= 0) lista.splice(i, 1);
    let destino = -1;
    lista.forEach((p, n) => { if(p.creador === personaje.creador) destino = n + 1; });
    if(destino < 0 && personaje.creador !== "Otros") destino = lista.findIndex(p => p.creador === "Otros");
    if(destino < 0) destino = lista.length;
    lista.splice(destino, 0, personaje);
  }

  return { copia, igual, leerPersonajes, escribirPersonajes, leerNoticias, escribirNoticias, borrador, bloque, validar, valorStat, idNuevo, aPersonaje, colocar };
})();
