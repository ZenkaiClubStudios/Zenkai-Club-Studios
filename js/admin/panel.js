// Panel de administración. Solo se entra con el enlace secreto.
(function(){
  const RUTA_P = "data/personajes.js", RUTA_N = "data/noticias.js";
  const CLAVE = "zenkai-llave";
  const raiz = document.getElementById("panel");
  const barra = document.getElementById("pendientes");
  const botonSalir = document.getElementById("salir");
  const $ = s => raiz.querySelector(s);

  let llave = "";
  let gh = null;
  let E = null;                 // estado del panel una vez cargados los datos
  let mensajeBarra = null;      // { texto, clase, enlace, recargar }

  // ============ Llave y enlace secreto ============
  const aTexto = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const aBytes = t => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));

  function crearEnlace(token){
    const ruido = aTexto(crypto.getRandomValues(new Uint8Array(180)));
    const carga = aTexto(new TextEncoder().encode(JSON.stringify({ v: 1, t: token, ruido })));
    return location.href.split("#")[0] + "#llave=" + carga;
  }

  // Devuelve null si no hay enlace, "" si está dañado o la llave si está bien
  function leerEnlace(){
    if(!location.hash.startsWith("#llave=")) return null;
    const carga = location.hash.slice(7);
    history.replaceState(null, "", location.pathname + location.search);   // la llave no se queda a la vista
    try {
      const o = JSON.parse(new TextDecoder().decode(aBytes(carga)));
      if(typeof o.t === "string" && o.t) return o.t;
    } catch(e){}
    return "";
  }

  function recordar(t){ llave = t; try { sessionStorage.setItem(CLAVE, t); } catch(e){} }
  function recordada(){ try { return sessionStorage.getItem(CLAVE) || ""; } catch(e){ return ""; } }
  function olvidar(){ llave = ""; try { sessionStorage.removeItem(CLAVE); } catch(e){} }

  // ============ Pantalla sin acceso ============
  function denegado(motivo){
    E = null; gh = null; barra.hidden = true; botonSalir.hidden = true;
    raiz.innerHTML =
      '<div class="denegado">' +
        '<section class="panel alarma"><p class="codigo">// ZENKAI OS · ZONA RESTRINGIDA</p>' +
          '<h1 class="titulo-glitch" data-texto="ACCESO DENEGADO">ACCESO DENEGADO</h1>' +
          "<p>Esta zona solo se abre con el enlace secreto.</p>" +
          (motivo ? '<p class="mal" role="alert">' + esc(motivo) + "</p>" : "") +
        "</section>" +
        '<details class="panel dueno"' + (motivo ? " open" : "") + "><summary>Soy el dueño: crear mi enlace secreto</summary>" +
          "<ol>" +
            '<li>Abre <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub → nueva llave “fine-grained”</a>. Si pide <b>Resource owner</b>, elige la cuenta dueña del repositorio.</li>' +
            "<li><b>Repository access</b> → <b>Only select repositories</b> → <b>" + REPO.nombre + "</b></li>" +
            "<li><b>Repository permissions</b> → <b>Contents</b> → <b>Read and write</b></li>" +
            "<li>Elige cuándo caduca, pulsa <b>Generate token</b> y cópiala.</li>" +
          "</ol>" +
          '<label class="campo"><span>Pega aquí tu llave</span><input type="password" id="token" autocomplete="off" spellcheck="false" placeholder="github_pat_..."></label>' +
          '<button type="button" class="btn lleno" data-accion="generar">Generar mi enlace</button>' +
          '<p class="estado" id="estado" role="status"></p>' +
          '<div id="resultado" hidden>' +
            '<textarea id="enlace" readonly rows="7" aria-label="Enlace secreto"></textarea>' +
            '<div class="acciones"><button type="button" class="btn lleno" data-accion="copiar">Copiar enlace</button><button type="button" class="btn" data-accion="entrar">Entrar al panel</button></div>' +
            '<p class="aviso">Guárdalo como marcador. Quien tenga este enlace puede cambiar tu página: no lo compartas ni lo publiques. Si se filtra, borra la llave en GitHub y crea otra.</p>' +
          "</div>" +
        "</details>" +
      "</div>";
  }

  let nueva = "";               // llave recién validada, esperando "Entrar"
  async function generar(){
    const t = $("#token").value.trim(), estado = $("#estado");
    const decir = (m, mal) => { estado.textContent = m; estado.className = "estado" + (mal ? " mal" : ""); };
    $("#resultado").hidden = true;
    if(!t) return decir("Pega la llave primero.", true);
    if(!t.startsWith("github_pat_")) return decir("Usa una llave “fine-grained” (empieza por github_pat_). Las llaves clásicas abren todos tus repositorios.", true);
    decir("Comprobando la llave con GitHub…");
    try {
      const prueba = crearGitHub(t);
      await prueba.repositorio();
      await prueba.probarEscritura();
    } catch(e){ return decir(e.message, true); }
    nueva = t;
    $("#token").value = "";
    $("#enlace").value = crearEnlace(t);
    $("#resultado").hidden = false;
    decir("✔ La llave funciona. Este es tu enlace:");
  }

  async function copiar(boton){
    const caja = $("#enlace");
    try { await navigator.clipboard.writeText(caja.value); }
    catch(e){ caja.select(); document.execCommand("copy"); }
    boton.textContent = "✔ Copiado";
  }

  // ============ Carga de datos ============
  async function conectar(){
    gh = crearGitHub(llave);
    botonSalir.hidden = false; barra.hidden = true; mensajeBarra = null; E = null;
    raiz.innerHTML = '<div class="panel conectando"><p class="codigo">Conectando con GitHub…</p></div>';
    try {
      const head = await gh.cabeza();
      const [p, n] = await Promise.all([gh.leer(RUTA_P, head), gh.leer(RUTA_N, head)]);
      const per = Datos.leerPersonajes(p.texto), not = Datos.leerNoticias(n.texto);
      E = { head, shaP: p.sha, shaN: n.sha, cabP: per.cabecera, cabN: not.cabecera,
        base: { lista: Datos.copia(per.lista), noticias: Datos.copia(not.lista) },
        lista: per.lista, noticias: not.lista, imagenes: {}, pestana: "personajes", filtro: "", ed: null, ocultas: new Set(), publicando: false };
      montar();
    } catch(e){
      if(e.estado === 401){ olvidar(); return denegado(e.message); }
      raiz.innerHTML = '<div class="panel conectando"><p class="mal" role="alert">' + esc(e.message) + '</p><div class="acciones"><button type="button" class="btn lleno" data-accion="reintentar">Reintentar</button><button type="button" class="btn" data-accion="salir">Cerrar panel</button></div></div>';
    }
  }

  // ============ Estructura ============
  function montar(){
    raiz.innerHTML = '<div class="pestanas" role="tablist"></div><div id="zona"></div>';
    pintarPestana();
  }

  function pintarPestanas(){
    $(".pestanas").innerHTML = [["personajes", "Personajes", E.lista.length], ["noticias", "Noticias", E.noticias.length]]
      .map(([k, t, n]) => '<button type="button" role="tab" data-accion="pestana" data-valor="' + k + '" aria-selected="' + (E.pestana === k) + '">' + t + " <b>" + n + "</b></button>").join("");
  }

  function pintarPestana(){
    const per = E.pestana === "personajes";
    $("#zona").innerHTML =
      '<div class="trabajo' + (per ? "" : " dos") + '">' +
        '<aside class="panel lista"><button type="button" class="btn lleno" data-accion="' + (per ? "nuevo" : "noticia-nueva") + '">+ ' + (per ? "Nuevo personaje" : "Nueva noticia") + "</button>" +
          (per ? '<input type="search" id="filtro" placeholder="Buscar..." aria-label="Buscar personaje" autocomplete="off" value="' + esc(E.filtro) + '">' : "") +
          '<div id="items"></div></aside>' +
        '<section class="panel editor" id="editor"></section>' +
        (per ? '<aside class="panel previa" id="previa"></aside>' : "") +
      "</div>";
    refrescar();
    pintarEditor();
  }

  function refrescar(){
    pintarPestanas();
    pintarItems();
    pintarBarra();
  }

  // ============ Listas ============
  const urlImagen = ruta => !ruta ? LOGO_CLUB : E.imagenes[ruta] ? E.imagenes[ruta].url : /^(https:\/\/|assets\/)/.test(ruta) ? ruta : "";

  function avatar(p, clase){
    const iniciales = (p.name || "?").replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 2).toUpperCase();
    const url = urlImagen(p.logoPath === LOGO_CLUB ? "" : p.logoPath);
    return '<span class="' + clase + '" data-iniciales="' + esc(iniciales) + '">' + (url ? '<img src="' + esc(url) + '" alt="">' : "") + "</span>";
  }

  function ficha(raw){
    const p = crearPersonaje(raw.creador, raw);
    return { p, f: calcularFicha(p) };
  }

  function pintarItems(){
    const caja = $("#items");
    if(!caja) return;
    if(E.pestana === "noticias"){
      caja.innerHTML = E.noticias.length ? E.noticias.map((n, i) =>
        '<button type="button" class="item" data-accion="noticia" data-valor="' + i + '"' + (E.ed && E.ed.indice === i ? ' aria-current="true"' : "") + ">" +
        '<span class="item-texto"><strong>' + esc(n.titulo || "(sin título)") + "</strong><small>" + esc(n.fecha || "") + "</small></span></button>").join("")
        : '<p class="suave">Todavía no hay noticias.</p>';
      return;
    }
    const q = normal(E.filtro);
    const originales = new Map(E.base.lista.map(p => [p.id, p]));
    const creadores = [...new Set(E.lista.map(p => p.creador))];
    let html = creadores.map(c => {
      const items = E.lista.filter(p => p.creador === c && normal(p.name + " " + p.creador).includes(q));
      if(!items.length) return "";
      return "<h4>" + esc(c) + "</h4>" + items.map(raw => {
        const { f } = ficha(raw), o = originales.get(raw.id);
        const marca = !o ? "nuevo" : Datos.igual(o, raw) ? "" : "editado";
        return '<button type="button" class="item rank-' + f.rango.cls + '" data-accion="elegir" data-valor="' + esc(raw.id) + '"' + (E.ed && E.ed.id === raw.id ? ' aria-current="true"' : "") + ">" +
          avatar(raw, "mini") +
          '<span class="item-texto"><strong>' + esc(raw.name) + "</strong><small>" + f.rango.letter + " · " + esc(String(f.promedio)) + "</small></span>" +
          (marca ? '<em class="marca-cambio">' + marca + "</em>" : "") + "</button>";
      }).join("");
    }).join("");
    const borrados = cambios().borrados;
    if(borrados.length) html += '<h4 class="rojo">Eliminados sin publicar</h4>' + borrados.map(p =>
      '<button type="button" class="item borrado" data-accion="recuperar" data-valor="' + esc(p.id) + '"><span class="item-texto"><strong>' + esc(p.name) + "</strong><small>Tocar para recuperar</small></span></button>").join("");
    caja.innerHTML = html || '<p class="suave">Nada coincide.</p>';
  }

  const normal = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

  // ============ Editor ============
  const sucio = () => !!(E && E.ed && !Datos.igual(E.ed.b, E.ed.inicial));

  // No se pierde lo que se está escribiendo sin avisar
  function libre(){
    if(!sucio()) return true;
    estadoEditor("Tienes cambios sin guardar. Pulsa Guardar o Cancelar primero.", true);
    const a = $("#editor .acciones");
    if(a){ a.classList.remove("llamar"); void a.offsetWidth; a.classList.add("llamar"); a.scrollIntoView({ block: "nearest" }); }
    return false;
  }

  function estadoEditor(texto, mal){
    const e = $("#estado-editor");
    if(e){ e.textContent = texto; e.className = "estado" + (mal ? " mal" : ""); }
  }

  function abrirPersonaje(id){
    const raw = E.lista.find(p => p.id === id);
    const b = Datos.borrador(raw);
    E.ed = { tipo: "personaje", id: raw ? raw.id : null, b, inicial: Datos.copia(b) };
    E.ocultas = new Set();
  }

  function abrirNoticia(indice){
    const n = E.noticias[indice];
    const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const b = n ? { fecha: n.fecha || "", titulo: n.titulo || "", texto: n.texto || "" } : { fecha: hoy, titulo: "", texto: "" };
    E.ed = { tipo: "noticia", indice: n ? indice : null, b, inicial: Datos.copia(b) };
  }

  const leer = ruta => ruta.split(".").reduce((o, k) => o[k], E.ed.b);
  function escribir(ruta, v){
    const partes = ruta.split("."), ultima = partes.pop();
    partes.reduce((o, k) => o[k], E.ed.b)[ultima] = v;
  }

  const campo = (etiqueta, control, clase) => '<label class="campo' + (clase ? " " + clase : "") + '"><span>' + etiqueta + "</span>" + control + "</label>";
  const entrada = (ruta, extra) => '<input data-r="' + ruta + '" value="' + esc(leer(ruta)) + '" autocomplete="off" ' + (extra || "") + ">";
  const numero = (ruta, min, max) => '<input type="number" data-r="' + ruta + '" min="' + min + '" max="' + max + '" value="' + esc(leer(ruta)) + '">';
  const medida = (etiqueta, ruta, min, max) => campo(etiqueta,
    '<span class="par"><input type="range" data-r="' + ruta + '" min="' + min + '" max="' + max + '" value="' + esc(leer(ruta)) + '" aria-label="' + etiqueta + '">' + numero(ruta, min, max) + "</span>", "ancho");
  const opciones = (etiqueta, ruta, lista) => campo(etiqueta,
    '<select data-r="' + ruta + '">' + lista.map(([v, t]) => '<option value="' + v + '"' + (leer(ruta) === v ? " selected" : "") + ">" + t + "</option>").join("") + "</select>");
  const casilla = (etiqueta, ruta) => '<label class="casilla"><input type="checkbox" data-r="' + ruta + '"' + (leer(ruta) ? " checked" : "") + "><span>" + etiqueta + "</span></label>";
  const energia = (titulo, clave, cuerpo) => '<fieldset class="energia">' + casilla(titulo, clave + ".active") +
    '<div class="rejilla-campos" data-si="' + clave + '.active">' + cuerpo + "</div></fieldset>";

  function formularioPersonaje(){
    const creadores = [...new Set(E.lista.map(p => p.creador))];
    const fisicas = STAT_NAMES.slice(0, 6);
    return "<h3>" + (E.ed.id ? "Editar personaje" : "Nuevo personaje") + "</h3>" +
      (E.ed.id ? '<p class="suave">Enlace: <code>#/p/' + esc(E.ed.id) + "</code></p>" : "") +
      '<div class="rejilla-campos">' +
        campo("Nombre", entrada("name", 'maxlength="80" placeholder="Nombre visible"'), "ancho") +
        campo("Creador", entrada("creador", 'maxlength="30" list="creadores" placeholder="Elige o escribe uno nuevo"') +
          '<datalist id="creadores">' + creadores.map(c => '<option value="' + esc(c) + '">').join("") + "</datalist>", "ancho") +
      "</div>" +
      "<h4>Imagen</h4>" +
      '<div class="imagen"><span id="miniatura"></span><div>' +
        entrada("logoPath", 'placeholder="https://... (vacío = logo del club)" aria-label="Enlace de la imagen"') +
        '<div class="acciones"><label class="btn">Subir imagen<input type="file" id="archivo" accept="image/*" hidden></label>' +
        '<button type="button" class="btn" data-accion="logo">Usar logo del club</button></div>' +
      "</div></div>" +
      '<h4>Estadísticas <small>(escribe ?? si es desconocida)</small></h4>' +
      '<div class="rejilla-campos stats-form">' + STAT_NAMES.map((n, i) => campo(n, entrada("stats." + i, 'maxlength="5" inputmode="numeric" data-stat'))).join("") + "</div>" +
      "<h4>Ki</h4>" +
      '<div class="rejilla-campos">' + medida("Ki Dimensional %", "kiDimensional", 0, 100) + medida("Ki de Demonio %", "kiDemonio", 0, 100) + medida("Ki del Purgatorio %", "kiPurgatorio", 0, 100) + "</div>" +
      energia("Poder Dorado", "poderDorado", medida("Poder Dorado %", "poderDorado.porcentaje", 0, 100) +
        '<p class="suave ancho">Al encenderlo, el personaje tiene al menos ' + DORADO_KI_MINIMO + "% de Ki Dimensional (si ya tiene más, se queda con el suyo). El Ki de Vacío lo devora.</p>") +
      energia("Magia", "magia", medida("Control %", "magia.control", 0, 100) + opciones("Tipo", "magia.tipo", [["constante", "Constante"], ["destructiva", "Destructiva"]])) +
      energia("Ki de Vacío", "kiVacio", medida("Carga %", "kiVacio.carga", 0, 100) + medida("Nivel de destrucción", "kiVacio.nivelDestruccion", 1, 10)) +
      energia("Ki Puro", "kiPuro",
        opciones("Tipo", "kiPuro.tipo", [["normal", "Normal (del Cielo)"], ["purgatorio", "Del Purgatorio"], ["maligno", "Maligno"]]) +
        opciones("Rango", "kiPuro.rango", [["angel", "Ángel"], ["arcangel", "Arcángel"]]) +
        medida("Pureza %", "kiPuro.pureza", 0, 100) + medida("Corrupción %", "kiPuro.corrupcion", 0, 100)) +
      energia("Ki Espiritual", "kiEspiritual",
        opciones("Tipo", "kiEspiritual.tipo", [["normal", "Espíritu normal"], ["anexion", "Espíritu con anexión"], ["entidad", "La Entidad"]]) +
        '<div class="rejilla-campos ancho" data-si="espiritu">' +
          casilla("Copiando a un objetivo", "kiEspiritual.objetivo.active") +
          campo("Copiar datos de", '<select id="copiar-de"><option value="">Elegir personaje…</option>' + E.lista.map(p => '<option value="' + esc(p.id) + '">' + esc(p.name) + "</option>").join("") + "</select>") +
          campo("Nombre del objetivo", entrada("kiEspiritual.objetivo.nombre", 'maxlength="80"'), "ancho") +
          '<div class="rejilla-campos stats-form ancho">' + fisicas.map((n, i) => campo(n, numero("kiEspiritual.objetivo.stats." + i, 0, 99999))).join("") + "</div>" +
          '<div data-si="anexion">' + campo("Anexión: supera al objetivo en %", numero("kiEspiritual.anexion.boostPercentage", 0, 1000)) + "</div>" +
        "</div>" +
        '<div class="rejilla-campos ancho" data-si="entidad">' +
          casilla("Cristales activos", "kiEspiritual.entidad.cristalesActivos") +
          medida("Control mental %", "kiEspiritual.entidad.controlMental", 0, 100) +
          medida("Tolerancia al Ki Dimensional %", "kiEspiritual.entidad.toleranciaKiDimensional", 0, 100) +
          medida("Corrupción mental %", "kiEspiritual.entidad.corrupcionMental", 0, 100) +
        "</div>") +
      '<p class="estado" id="estado-editor" role="status"></p>' +
      '<div class="acciones fijas"><button type="button" class="btn lleno" data-accion="guardar">Guardar</button>' +
        '<button type="button" class="btn" data-accion="cancelar">Cancelar</button>' +
        (E.ed.id ? '<button type="button" class="btn" data-accion="duplicar">Duplicar</button><button type="button" class="btn peligro" data-accion="eliminar">Eliminar</button>' : "") +
      "</div>";
  }

  function formularioNoticia(){
    return "<h3>" + (E.ed.indice === null ? "Nueva noticia" : "Editar noticia") + "</h3>" +
      '<div class="rejilla-campos">' +
        campo("Fecha", entrada("fecha", 'type="date"')) +
        campo("Título", entrada("titulo", 'maxlength="120"'), "ancho") +
        campo("Texto", '<textarea data-r="texto" rows="9">' + esc(E.ed.b.texto) + "</textarea>", "ancho") +
      "</div>" +
      '<p class="estado" id="estado-editor" role="status"></p>' +
      '<div class="acciones fijas"><button type="button" class="btn lleno" data-accion="guardar">Guardar</button>' +
        '<button type="button" class="btn" data-accion="cancelar">Cancelar</button>' +
        (E.ed.indice === null ? "" : '<button type="button" class="btn peligro" data-accion="eliminar">Eliminar</button>') +
      "</div>";
  }

  function pintarEditor(){
    const caja = $("#editor");
    $(".trabajo").classList.toggle("editando", !!E.ed);
    if(!E.ed){
      caja.innerHTML = '<p class="vacio">' + (E.pestana === "personajes" ? "Elige un personaje de la lista o crea uno nuevo." : "Elige una noticia o crea una nueva.") + "</p>";
    } else {
      caja.innerHTML = E.ed.tipo === "personaje" ? formularioPersonaje() : formularioNoticia();
      visibles();
    }
    pintarPrevia();
  }

  // Muestra solo los campos de las energías activas
  function visibles(){
    if(!E.ed || E.ed.tipo !== "personaje") return;
    const k = E.ed.b.kiEspiritual;
    raiz.querySelectorAll("[data-si]").forEach(n => {
      const c = n.dataset.si;
      n.hidden = c === "espiritu" ? k.tipo === "entidad" : c === "anexion" ? k.tipo !== "anexion" : c === "entidad" ? k.tipo !== "entidad" : !leer(c);
    });
    $("#miniatura").innerHTML = avatar({ name: E.ed.b.name, logoPath: E.ed.b.logoPath.trim() }, "mini grande");
  }

  // ============ Vista previa ============
  let pendiente = 0;
  function programarPrevia(){
    if(!pendiente) pendiente = requestAnimationFrame(() => { pendiente = 0; pintarPrevia(); });
  }

  // Los 69 ya calculados, con la lista de trabajo del panel (incluye lo que aún no se publica)
  let regFirma = "", regLista = [];
  function registroPrevio(){
    const firma = JSON.stringify(E.lista);
    if(firma !== regFirma){ regFirma = firma; regLista = Expediente.registro(E.lista); }
    return regLista;
  }

  function pintarPrevia(){
    const caja = $("#previa");
    if(!caja) return;
    if(!E.ed){ caja.innerHTML = '<h3>Vista previa</h3><p class="suave">Aquí verás el nivel de poder mientras editas.</p>'; return; }
    const b = Datos.copia(E.ed.b);
    b.name = b.name.trim() || "(sin nombre)";
    b.creador = b.creador.trim() || "Otros";
    b.stats = b.stats.map(v => { const x = Datos.valorStat(v); return x === null ? 0 : x; });
    b.logoPath = b.logoPath.trim();
    b.id = E.ed.id || "";   // así su versión guardada no cuenta dos veces en el puesto
    const p = crearPersonaje(b.creador, b), f = calcularFicha(p), X = Expediente;
    caja.innerHTML = "<h3>Vista previa en vivo</h3>" +
      '<div class="previa-cabeza">' + avatar(p, "mini grande") + "<div><strong>" + esc(p.name) + "</strong><small>Personaje de " + esc(p.creador) + "</small></div></div>" +
      '<div class="previa-nivel rank-' + f.rango.cls + '"><div class="average">' + esc(String(f.promedio)) + '</div><div><div class="rank-letter">' + f.rango.letter + '</div><div class="rank-sub">' + f.rango.desc + "</div></div></div>" +
      '<div class="ki-display">' + textoKiDimensional(p, f.e) + "</div>" +
      '<div class="radar"><div data-radar></div><div data-pie></div></div>' +
      '<div class="stats"><table>' + htmlStats(f) + "</table></div>" +
      '<div class="exp-claves">' + X.claves(p, f, registroPrevio(), { enlaces: false }) + "</div>" + X.origen(p, f) +
      '<div class="exp-rejilla">' + ["vacio", "dorado", "demonio", "purgatorio", "magia", "espiritual", "puro", "mente"].map(n => X[n](p, f)).join("") + X.rango(p, f, registroPrevio()) + "</div>";
    dibujarRadar(caja.querySelector("[data-radar]"), caja.querySelector("[data-pie]"), STAT_NAMES, seriesRadar(p, f.e), E.ocultas);
    if(!caja.informes) caja.informes = X.activar(caja);   // los informes se abren y cierran también aquí
    caja.informes();
  }

  // ============ Guardar, borrar, duplicar ============
  function guardar(){
    const ed = E.ed;
    if(ed.tipo === "noticia"){
      const b = ed.b;
      if(!b.titulo.trim() || !b.texto.trim()) return estadoEditor("La noticia necesita título y texto.", true);
      const n = Object.assign(ed.indice === null ? {} : Datos.copia(E.noticias[ed.indice]), { fecha: b.fecha.trim(), titulo: b.titulo.trim(), texto: b.texto.trim() });
      if(ed.indice === null){ E.noticias.unshift(n); abrirNoticia(0); }
      else { E.noticias[ed.indice] = n; abrirNoticia(ed.indice); }
    } else {
      const error = Datos.validar(ed.b);
      if(error) return estadoEditor(error, true);
      const b = Datos.copia(ed.b);
      // "kate" y "Kate" son el mismo creador
      const mismo = E.lista.map(p => p.creador).find(c => c.toLowerCase() === b.creador.trim().toLowerCase());
      if(mismo) b.creador = mismo;
      const anterior = E.lista.find(p => p.id === ed.id) || null;
      const id = anterior ? anterior.id : Datos.idNuevo(b.name, new Set(E.lista.concat(E.base.lista).map(p => p.id)));
      Datos.colocar(E.lista, Datos.aPersonaje(b, anterior, id));
      const ocultas = E.ocultas;
      abrirPersonaje(id);
      E.ocultas = ocultas;
    }
    mensajeBarra = null;
    refrescar(); pintarEditor();
    estadoEditor(cambios().total ? "✔ Guardado en el panel. Pulsa PUBLICAR (abajo) para subirlo a la página." : "✔ No hay diferencias con lo publicado.");
  }

  function cancelar(){
    const ed = E.ed;
    if(ed.tipo === "noticia"){ if(ed.indice === null) E.ed = null; else abrirNoticia(ed.indice); }
    else if(ed.id) abrirPersonaje(ed.id);
    else E.ed = null;
    pintarItems(); pintarEditor();
  }

  // Los botones peligrosos piden un segundo toque
  function confirmado(boton, pregunta){
    if(boton.dataset.seguro) return true;
    const antes = boton.textContent;
    boton.dataset.seguro = "1"; boton.textContent = pregunta; boton.classList.add("armado");
    setTimeout(() => { delete boton.dataset.seguro; boton.textContent = antes; boton.classList.remove("armado"); }, 4000);
    return false;
  }

  function eliminar(){
    if(E.ed.tipo === "noticia") E.noticias.splice(E.ed.indice, 1);
    else E.lista.splice(E.lista.findIndex(p => p.id === E.ed.id), 1);
    E.ed = null; mensajeBarra = null;
    refrescar(); pintarEditor();
  }

  function recuperar(id){
    const i = E.base.lista.findIndex(p => p.id === id);
    // vuelve a su sitio: detrás del anterior que siga en la lista
    let destino = 0;
    for(let k = i - 1; k >= 0; k--){
      const j = E.lista.findIndex(p => p.id === E.base.lista[k].id);
      if(j >= 0){ destino = j + 1; break; }
    }
    E.lista.splice(destino, 0, Datos.copia(E.base.lista[i]));
    mensajeBarra = null;
    refrescar();
  }

  function duplicar(){
    if(!libre()) return;
    const b = Datos.copia(E.ed.b);
    b.name = (b.name + " (copia)").slice(0, 80);
    E.ed = { tipo: "personaje", id: null, b, inicial: Datos.borrador(null) };
    pintarItems(); pintarEditor();
    estadoEditor("Copia lista: cambia lo que quieras y pulsa Guardar.");
  }

  // ============ Imágenes ============
  function comoDataURL(archivo){
    return new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(archivo); });
  }

  async function subirImagen(archivo){
    const ed = E.ed;
    try {
      let datos;
      if(archivo.type === "image/gif" && archivo.size <= 2e6) datos = await comoDataURL(archivo);   // así sigue animada
      else {
        const url = URL.createObjectURL(archivo), img = new Image();
        img.src = url;
        await img.decode();
        const k = Math.min(1, 512 / Math.max(img.naturalWidth, img.naturalHeight));
        const lienzo = document.createElement("canvas");
        lienzo.width = Math.max(1, Math.round(img.naturalWidth * k));
        lienzo.height = Math.max(1, Math.round(img.naturalHeight * k));
        lienzo.getContext("2d").drawImage(img, 0, 0, lienzo.width, lienzo.height);
        URL.revokeObjectURL(url);
        datos = lienzo.toDataURL("image/webp", .85);
      }
      const tipo = /^data:image\/(webp|png|gif)/.exec(datos)[1];
      const nombre = Datos.idNuevo(ed.b.name || "imagen", new Set());
      const ruta = "assets/personajes/" + nombre + "-" + Date.now().toString(36) + "." + tipo;
      E.imagenes[ruta] = { base64: datos.slice(datos.indexOf(",") + 1), url: datos, publicada: false };
      if(E.ed !== ed) return;
      ed.b.logoPath = ruta;
      $('[data-r="logoPath"]').value = ruta;
      visibles(); programarPrevia();
      estadoEditor("Imagen lista. Se subirá cuando publiques.");
    } catch(e){
      estadoEditor("No pude leer esa imagen. Prueba con un PNG o JPG.", true);
    }
  }

  // ============ Cambios pendientes y publicación ============
  function cambios(){
    const antes = new Map(E.base.lista.map(p => [p.id, p])), ahora = new Set(E.lista.map(p => p.id));
    const nuevos = E.lista.filter(p => !antes.has(p.id));
    const editados = E.lista.filter(p => antes.has(p.id) && !Datos.igual(antes.get(p.id), p));
    const borrados = E.base.lista.filter(p => !ahora.has(p.id));
    const noticias = !Datos.igual(E.base.noticias, E.noticias);
    return { nuevos, editados, borrados, noticias, total: nuevos.length + editados.length + borrados.length + (noticias ? 1 : 0) };
  }

  function resumen(c){
    const nombres = (verbo, l) => l.length ? verbo + " " + (l.length > 2 ? l.length + " personajes" : l.map(p => p.name).join(" y ")) : "";
    return [nombres("agrega", c.nuevos), nombres("edita", c.editados), nombres("elimina", c.borrados), c.noticias ? "actualiza noticias" : ""].filter(Boolean).join("; ");
  }

  function pintarBarra(){
    const c = cambios();
    if(!c.total && !mensajeBarra){ barra.hidden = true; return; }
    barra.hidden = false;
    const m = mensajeBarra;
    barra.innerHTML =
      '<div class="pendientes-texto">' +
        (m ? '<p class="' + (m.clase || "") + '" role="status">' + esc(m.texto) + (m.enlace ? ' <a href="' + esc(m.enlace) + '" target="_blank" rel="noopener noreferrer">Ver el cambio en GitHub</a>' : "") + "</p>" : "") +
        (c.total ? "<p><b>" + c.total + (c.total === 1 ? " cambio" : " cambios") + " sin publicar:</b> " + esc(resumen(c)) + "</p>" : "") +
      "</div>" +
      '<div class="acciones">' +
        (m && m.recargar ? '<button type="button" class="btn peligro" data-accion="recargar">Recargar (pierde lo no publicado)</button>' : "") +
        (c.total ? '<button type="button" class="btn" data-accion="descartar"' + (E.publicando ? " disabled" : "") + ">Descartar</button>" +
          '<button type="button" class="btn lleno publicar" data-accion="publicar"' + (E.publicando ? " disabled" : "") + ">" + (E.publicando ? "Publicando…" : "Publicar") + "</button>"
        : '<button type="button" class="btn" data-accion="cerrar-mensaje">Cerrar</button>') +
      "</div>";
  }

  async function publicar(){
    if(E.publicando || !libre()) return;
    const estado = E;
    const lista = Datos.copia(E.lista), noticias = Datos.copia(E.noticias);   // foto de lo que se sube
    const c = cambios();
    E.publicando = true; mensajeBarra = null; pintarBarra();
    try {
      const archivos = [];
      if(!Datos.igual(estado.base.lista, lista)) archivos.push({ ruta: RUTA_P, texto: Datos.escribirPersonajes(estado.cabP, lista) });
      if(c.noticias) archivos.push({ ruta: RUTA_N, texto: Datos.escribirNoticias(estado.cabN, noticias) });
      const imagenes = lista.map(p => p.logoPath).filter(r => estado.imagenes[r] && !estado.imagenes[r].publicada);
      [...new Set(imagenes)].forEach(r => archivos.push({ ruta: r, base64: estado.imagenes[r].base64 }));

      let hecho = null;
      for(let intento = 1; !hecho; intento++){
        const padre = await gh.cabeza();
        if(padre !== estado.head){
          const [p, n] = await Promise.all([gh.leer(RUTA_P, padre), gh.leer(RUTA_N, padre)]);
          if(p.sha !== estado.shaP || n.sha !== estado.shaN){
            const e = new Error("Los datos cambiaron en GitHub desde que abriste el panel. No publiqué nada para no borrar esos cambios.");
            e.recargar = true;
            throw e;
          }
        }
        try { hecho = await gh.publicar(archivos, "Panel: " + resumen(c), padre); }
        catch(e){ if(!((e.estado === 422 || e.estado === 409) && intento < 2)) throw e; }
      }

      estado.head = hecho.commit;
      estado.shaP = hecho.shas[RUTA_P] || estado.shaP;
      estado.shaN = hecho.shas[RUTA_N] || estado.shaN;
      estado.base = { lista, noticias };
      imagenes.forEach(r => { estado.imagenes[r].publicada = true; });
      mensajeBarra = { texto: "✔ Publicado. La página tarda 1 o 2 minutos en actualizarse (a veces hasta 10).", clase: "bien",
        enlace: "https://github.com/" + REPO.dueno + "/" + REPO.nombre + "/commit/" + encodeURIComponent(hecho.commit) };
    } catch(e){
      mensajeBarra = { texto: e.message, clase: "mal", recargar: e.recargar };
    }
    estado.publicando = false;
    if(E === estado){ pintarPestanas(); pintarItems(); pintarBarra(); }
  }

  function descartar(){
    E.lista = Datos.copia(E.base.lista);
    E.noticias = Datos.copia(E.base.noticias);
    E.ed = null; mensajeBarra = null;
    pintarPestana();
  }

  // ============ Eventos ============
  const ACCIONES = {
    generar,
    copiar,
    entrar: () => { recordar(nueva); nueva = ""; conectar(); },
    reintentar: () => conectar(),
    salir: () => cerrar(),
    pestana: b => { if(b.dataset.valor !== E.pestana && libre()){ E.pestana = b.dataset.valor; E.ed = null; pintarPestana(); } },
    nuevo: () => { if(libre()){ abrirPersonaje(null); pintarItems(); pintarEditor(); irAlEditor(); $('[data-r="name"]').focus({ preventScroll: true }); } },
    elegir: b => { if(libre()){ abrirPersonaje(b.dataset.valor); pintarItems(); pintarEditor(); irAlEditor(); } },
    "noticia-nueva": () => { if(libre()){ abrirNoticia(null); pintarItems(); pintarEditor(); irAlEditor(); } },
    noticia: b => { if(libre()){ abrirNoticia(Number(b.dataset.valor)); pintarItems(); pintarEditor(); irAlEditor(); } },
    recuperar: b => recuperar(b.dataset.valor),
    logo: () => { E.ed.b.logoPath = ""; $('[data-r="logoPath"]').value = ""; visibles(); programarPrevia(); },
    guardar: () => guardar(),
    cancelar: () => cancelar(),
    duplicar: () => duplicar(),
    eliminar: b => { if(confirmado(b, "¿Seguro? Toca otra vez")) eliminar(); },
    publicar: () => publicar(),
    descartar: b => { if(confirmado(b, "¿Borrar los cambios?")) descartar(); },
    recargar: () => conectar(),
    "cerrar-mensaje": () => { mensajeBarra = null; pintarBarra(); }
  };

  // En el celular el formulario queda debajo de la lista
  function irAlEditor(){
    if(window.innerWidth < 820) $("#editor").scrollIntoView({ block: "start" });
  }

  function cerrar(){
    if(E && (cambios().total || sucio()) && !confirmado(botonSalir, "¿Salir sin publicar?")) return;
    olvidar(); E = null;
    denegado("");
  }

  function pulsar(ev){
    const b = ev.target.closest("[data-accion]");
    if(b && !b.disabled) return ACCIONES[b.dataset.accion](b);
    const serie = ev.target.closest("[data-serie]");
    if(serie){
      const n = serie.dataset.serie;
      E.ocultas.has(n) ? E.ocultas.delete(n) : E.ocultas.add(n);
      pintarPrevia();
    }
  }
  raiz.addEventListener("click", pulsar);
  barra.addEventListener("click", pulsar);
  botonSalir.addEventListener("click", cerrar);

  raiz.addEventListener("input", ev => {
    const t = ev.target;
    if(t.id === "token") return;
    if(t.id === "filtro"){ E.filtro = t.value; return pintarItems(); }
    const ruta = t.dataset.r;
    if(!ruta || !E || !E.ed) return;
    let v = t.type === "checkbox" ? t.checked : t.value;
    if(t.type === "number" || t.type === "range"){
      if(v === "" || !Number.isFinite(Number(v))) return;
      v = Math.min(Number(t.max), Math.max(Number(t.min), Math.round(Number(v))));
      raiz.querySelectorAll('[data-r="' + ruta + '"]').forEach(o => { if(o !== t) o.value = v; });
    }
    escribir(ruta, v);
    estadoEditor("");
    if(E.ed.tipo === "personaje"){ visibles(); programarPrevia(); }
  });

  raiz.addEventListener("change", ev => {
    const t = ev.target;
    if(t.id === "archivo"){ if(t.files[0]) subirImagen(t.files[0]); t.value = ""; return; }
    if(t.id === "copiar-de"){
      const raw = E.lista.find(p => p.id === t.value);
      if(!raw) return;
      const k = E.ed.b.kiEspiritual.objetivo;
      k.nombre = raw.name;
      k.stats = raw.stats.slice(0, 6).map(x => Number.isFinite(x) ? x : 0);
      k.active = true;
      return pintarEditor();
    }
    // Al salir de un campo numérico se muestra el valor que realmente quedó
    if(t.type === "number" && t.dataset.r) t.value = leer(t.dataset.r);
  });

  raiz.addEventListener("keydown", ev => {
    if(ev.key !== "Enter") return;
    if(ev.target.id === "token") generar();
  });

  // Si una imagen no carga quedan las iniciales
  raiz.addEventListener("error", ev => { if(ev.target.tagName === "IMG") ev.target.remove(); }, true);
  raiz.addEventListener("load", ev => { if(ev.target.tagName === "IMG") ev.target.parentNode.classList.add("con-img"); }, true);

  window.addEventListener("beforeunload", ev => {
    if(E && (cambios().total || sucio())){ ev.preventDefault(); ev.returnValue = ""; }
  });

  // Pegar un enlace nuevo en la misma pestaña
  window.addEventListener("hashchange", () => {
    const t = leerEnlace();
    if(t){ recordar(t); conectar(); }
    else if(t === "") denegado("El enlace está incompleto o dañado.");
  });

  // ============ Inicio ============
  const delEnlace = leerEnlace();
  if(delEnlace) recordar(delEnlace);
  else llave = recordada();
  if(delEnlace === "") { olvidar(); denegado("El enlace está incompleto o dañado. Cópialo entero."); }
  else if(llave) conectar();
  else denegado("");
})();
