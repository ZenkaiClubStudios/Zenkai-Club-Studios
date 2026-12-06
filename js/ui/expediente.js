// Expediente: la parte baja de la ficha. Primero los datos que dan ganas de mirar
// (puesto, mejor arma, rival, de dónde sale el poder) y los textos largos guardados
// detrás de un botón.

const Expediente = (function(){
  const RANGOS = [[0, "F"], [30, "E"], [40, "D"], [50, "C"], [60, "B"], [70, "A"], [80, "S"], [85, "SS"], [95, "Z"], [200, "Z+"]];

  // Todos los personajes ya calculados, para saber en qué puesto queda cada uno
  const registro = lista => (lista ? lista.map(d => ({ creador: d.creador, datos: d })) : PERSONAJES).map(r => { const p = crearPersonaje(r.creador, r.datos); return { p, f: calcularFicha(p) }; });
  const corto = nombre => String(nombre).split(/\s+[-–]\s+/)[0];
  const cuantos = n => n === 0 ? "Nadie le gana ahí" : n === 1 ? "Solo 1 le gana ahí" : n + " le ganan ahí";

  // ---------- 1. Lo que lo hace distinto ----------
  function clave(clase, titulo, dato, nota, id){
    const dentro = "<small>" + titulo + "</small><strong>" + dato + "</strong><span>" + nota + "</span>";
    return id ? '<a class="exp-clave ' + clase + '" href="#/p/' + encodeURIComponent(id) + '">' + dentro + "</a>"
              : '<div class="exp-clave ' + clase + '">' + dentro + "</div>";
  }

  function claves(p, f, reg, opc){
    const enlaces = !opc || opc.enlaces !== false;
    const otros = reg.filter(x => x.p.id !== p.id);
    const medidos = otros.filter(x => typeof x.f.promedio === "number");
    const medido = typeof f.promedio === "number";
    let puesto = "", rival = "";

    if(medido){
      const arriba = medidos.filter(x => x.f.promedio > f.promedio).sort((a, b) => a.f.promedio - b.f.promedio);
      puesto = clave("puesto", "Puesto en el registro", "#" + (arriba.length + 1), "de " + (medidos.length + 1) + " en poder total");
      const x = arriba[0] || medidos.slice().sort((a, b) => b.f.promedio - a.f.promedio)[0];
      if(x){
        const d = Math.abs(x.f.promedio - f.promedio);
        rival = clave("rival", arriba[0] ? "Por alcanzar" : "Le pisa los talones", esc(corto(x.p.name)),
          x.f.promedio + (d ? " · a " + d + (d === 1 ? " punto" : " puntos") : " · empate") + (enlaces ? " ›" : ""), enlaces ? x.p.id : null);
      }
    } else puesto = clave("puesto", "Puesto en el registro", "??", "no se puede medir");

    const stats = f.filas.map((s, i) => ({ s, i })).filter(x => !x.s.oculto).map(x => ({
      nombre: x.s.nombre, valor: x.s.valor,
      ganan: otros.filter(o => !o.f.filas[x.i].oculto && o.f.filas[x.i].valor > x.s.valor).length
    })).sort((a, b) => a.ganan - b.ganan || b.valor - a.valor);
    const mejor = stats[0], peor = stats.length > 1 ? stats[stats.length - 1] : null;
    const arma = mejor ? clave("mejor", "Su mejor arma", mejor.nombre + " " + mejor.valor, cuantos(mejor.ganan)) : "";
    const flaco = peor ? clave("peor", "Su punto débil", peor.nombre + " " + peor.valor, cuantos(peor.ganan)) : "";

    return puesto + arma + flaco + rival;
  }

  // ---------- Botón que abre un texto largo ----------
  const boton = (id, texto, clase) => '<button type="button" class="' + (clase || "exp-abrir") + '" data-informe="' + id + '" aria-expanded="false">' + texto + "</button>";
  const guardado = (id, html) => '<div class="exp-informe" data-de="' + id + '" hidden>' + html + "</div>";
  const parrafo = (t, titulo) => "<p>" + (titulo ? "<strong>" + titulo + "</strong> " : "") + t + "</p>";

  function carta(o){
    return '<section class="panel exp-carta ' + (o.clase || "") + '">' +
      '<div class="exp-cabeza"><h3>' + o.tema + "</h3>" + (o.cifra !== undefined ? '<span class="exp-cifra">' + o.cifra + "</span>" : "") + "</div>" +
      '<p class="exp-titulo">' + o.titulo + "</p>" +
      (o.linea ? '<p class="exp-linea">' + o.linea + "</p>" : "") +
      (o.extra || "") +
      (o.informe ? boton(o.id, "Abrir informe") + guardado(o.id, o.informe) : "") +
      "</section>";
  }

  // Escalones: se ve en cuál está y cuánto falta para el siguiente
  function escalera(valor, pasos, falta, cima){
    const aqui = pasos.reduce((n, x, i) => valor >= x[0] ? i : n, 0), sig = pasos[aqui + 1];
    return '<ol class="exp-escalera' + (pasos.length > 5 ? " larga" : "") + '">' + pasos.map((x, i) =>
      '<li class="' + (i <= aqui ? "on" : "") + (i === aqui ? " aqui" : "") + '"' + (i === aqui ? ' aria-current="step"' : "") + "><i></i><span>" + x[1] + "</span></li>").join("") +
      '</ol><p class="exp-meta">' + (sig ? falta(sig[0] - valor, sig[1]) : cima) + "</p>";
  }

  // ---------- 2. De dónde sale su poder ----------
  // Suma las energías en el mismo orden que el motor: la última cifra es el promedio de la ficha
  function fuentes(p, f){
    const e = f.e;
    if(typeof f.promedio !== "number" || (e.hasSpirit && !e.hasVoid)) return null;
    const medir = (dim, dem, purg, vacio, puro, oro) => calculateWeightedAverage(p, p.stats, dim, dem, purg, vacio, e.hasVoid && vacio > 0, puro, oro);
    const base = calculateWeightedAverage(p, p.stats, 0, 0, 0, 0, false, 0, 0);
    if(e.hasVoid){
      const con = calculateWeightedAverage(p, p.stats, 0, 0, 0, e.voidBoost, true, 0, 0);
      // El Vacío anula las demás energías: se guarda aparte cuánto mediría con ellas y sin él
      const q = JSON.parse(JSON.stringify(p));
      q.kiVacio.active = false;
      const sinVacio = calcularFicha(q).promedio;
      return { base, total: con, sinVacio: typeof sinVacio === "number" && sinVacio !== base ? sinVacio : null,
        pasos: [{ tipo: "void", clase: "s-void", nombre: "Ki de Vacío", pct: Math.round(p.kiVacio.carga), d: con - base }] };
    }
    const t = p.kiPuro.tipo;
    const orden = [
      e.hasGold
        ? { tipo: "dorado", clase: "s-oro", nombre: "Poder Dorado", pct: e.goldPct, hasta: medir(e.kiBoost, 0, 0, 0, 0, e.goldPct) }
        : { tipo: "dimensional", clase: "s-dim", nombre: "Ki Dimensional", pct: p.kiDimensional, hasta: medir(e.kiBoost, 0, 0, 0, 0, 0) },
      { tipo: "demon", clase: "s-dem", nombre: "Ki de Demonio", pct: p.kiDemonio, hasta: medir(e.kiBoost, e.demonBoost, 0, 0, 0, e.goldPct) },
      { tipo: "purgatory", clase: "s-purg", nombre: "Ki del Purgatorio", pct: p.kiPurgatorio, hasta: medir(e.kiBoost, e.demonBoost, e.purgBoost, 0, 0, e.goldPct) },
      { tipo: t === "maligno" ? "pure-maligno" : t === "purgatorio" ? "pure-purgatory" : "pure",
        clase: t === "maligno" ? "s-puro-mal" : t === "purgatorio" ? "s-puro-purg" : "s-puro",
        nombre: t === "maligno" ? "Ki Puro Maligno" : t === "purgatorio" ? "Ki Puro del Purgatorio" : "Ki Puro",
        pct: t === "maligno" ? p.kiPuro.corrupcion : t === "normal" ? p.kiPuro.pureza : null,
        hasta: medir(e.kiBoost, e.demonBoost, e.purgBoost, 0, e.pureBoost, e.goldPct) }
    ];
    let antes = base;
    const pasos = [];
    orden.forEach(x => { x.d = x.hasta - antes; antes = x.hasta; if(x.d) pasos.push(x); });
    return { base, total: antes, pasos };
  }

  const conPct = x => x.nombre + (x.pct === null ? "" : " al " + x.pct + "%");
  const marca = v => { const r = getRank(v); return '<b class="rank-' + r.cls + '">' + r.letter + "</b>"; };

  function origen(p, f){
    const o = fuentes(p, f);
    if(!o) return "";
    const { base, total, pasos } = o;
    const vacio = pasos.length && pasos[0].tipo === "void";
    let frase;
    const devoro = vacio && o.sinVacio !== null;
    if(!pasos.length) frase = "Todo su poder es suyo: " + marca(total) + " con " + total + ", sin ayuda de ninguna energía.";
    else if(devoro) frase = "El Vacío devoró sus otras energías. Su poder propio es " + marca(base) + " con " + base +
      (total < base ? " y, con tan poca carga, el Vacío lo baja a " : " y el Vacío lo sube a ") + marca(total) + " con " + total + ".";
    else if(vacio && pasos[0].d < 0) frase = "El Ki de Vacío le está quitando " + -pasos[0].d + " puntos: tendría " + base + " y se queda en " + marca(total) + " con " + total + ".";
    else {
      const sin = pasos.length > 1 ? "sus energías" : "su " + pasos[0].nombre, con = pasos.length > 1 ? "ellas" : "él";
      frase = getRank(base).letter === getRank(total).letter
        ? "Sin " + sin + " seguiría en " + marca(base) + ", pero con " + base + ". Con " + con + " sube a " + total + "."
        : "Sin " + sin + " sería " + marca(base) + " con " + base + ". Con " + con + " llega a " + marca(total) + " con " + total + ".";
    }

    // Cuando la energía con más porcentaje no es la que más aporta, vale la pena decirlo
    let ojo = devoro ? '<p class="exp-ojo">Ojo: sin el Vacío, sus otras energías volverían y mediría ' + marca(o.sinVacio) + " con " + o.sinVacio + ".</p>" : "";
    const comparables = pasos.filter(x => x.pct !== null && x.d > 0);
    if(comparables.length > 1){
      const porPuntos = comparables.reduce((a, b) => b.d > a.d ? b : a), porPct = comparables.reduce((a, b) => b.pct > a.pct ? b : a);
      if(porPuntos !== porPct) ojo = '<p class="exp-ojo">Ojo: su ' + conPct(porPuntos) + " le da más (+" + porPuntos.d + ") que su " + conPct(porPct) + " (+" + porPct.d + ").</p>";
    }

    const propio = vacio && pasos[0].d < 0 ? total : base;
    const tramo = (clase, v, texto) => '<i class="' + clase + '" style="flex-grow:' + v + '">' + texto + "</i>";
    const barra = '<div class="exp-barra" aria-hidden="true">' + tramo("s-propio", Math.max(1, propio), propio) +
      pasos.map(x => x.d > 0 ? tramo(x.clase, x.d, "+" + x.d) : tramo("s-perdido", -x.d, "−" + -x.d)).join("") + "</div>";

    const todas = [{ tipo: "base", clase: "s-propio", nombre: "Propio", cuanto: base }].concat(pasos.map(x =>
      ({ tipo: x.tipo, clase: x.clase, nombre: x.nombre + (x.pct === null ? "" : " " + x.pct + "%"), cuanto: (x.d > 0 ? "+" : "−") + Math.abs(x.d) })));
    const leyenda = '<div class="exp-fuentes">' + todas.map(x =>
      boton("ki-" + x.tipo, '<i class="' + x.clase + '"></i><span>' + x.nombre + "</span><b>" + x.cuanto + "</b>", "exp-fuente")).join("") + "</div>" +
      todas.map(x => guardado("ki-" + x.tipo, x.tipo === "base" ? parrafo("Lo que tiene por sus habilidades naturales y su entrenamiento, sin ninguna energía.", "Poder propio.")
        : parrafo(KI_TIPOS[x.tipo], x.nombre.replace(/ \d.*$/, "") + "."))).join("");

    const c = calcularComparativa(p);
    const amenaza = c.desconocida ? "" : '<div class="exp-amenaza ki-threat-' + c.amenaza.nivel + '"><small>Amenaza</small>' + c.amenaza.texto + "</div>";

    return '<section class="panel exp-origen' + (c.glitch ? " glitch-active" : "") + '"><div class="exp-cabeza"><h3>¿De dónde sale su poder?</h3>' + amenaza + "</div>" +
      '<p class="exp-frase">' + frase + "</p>" + barra + leyenda + ojo + "</section>";
  }

  // ---------- 3. Rango, mente y energías ----------
  function rango(p, f, reg){
    if(f.desconocidos) return carta({ id: "rango", clase: "exp-rango", tema: "Su rango", cifra: "?", titulo: "Nivel Desconocido",
      linea: "Nada de lo que hay lo puede medir.",
      informe: parrafo("Este ser opera más allá de las mediciones convencionales. Su verdadero poder permanece oculto, fluctuante o inmedible por métodos estándar.") });
    const r = f.rango;
    const iguales = reg.filter(x => x.p.id !== p.id && x.f.rango.letter === r.letter).length;
    return carta({ id: "rango", clase: "exp-rango rank-" + r.cls, tema: "Su rango", cifra: r.letter, titulo: r.desc,
      linea: iguales === 0 ? "Nadie más está en este nivel." : iguales === 1 ? "Solo 1 más comparte este nivel." : "Comparte este nivel con " + iguales + " más.",
      extra: escalera(f.promedio, RANGOS, (n, sig) => "A " + n + (n === 1 ? " punto" : " puntos") + " del rango " + sig + ".", "No hay ningún rango por encima."),
      informe: parrafo(rankDescriptions[r.cls]) });
  }

  function mente(p, f){
    const e = f.e;
    if(e.hasSpirit && p.kiEspiritual.tipo === "entidad")
      return carta({ id: "mente", clase: "cognitive-profile", tema: "Su mente", titulo: "Mente de La Entidad", linea: "No piensa como los vivos.",
        informe: parrafo(getEntityCognitiveAnalysis().replace(/^Perfil de La Entidad:\s*/, "")) });
    if(f.filas.some(x => x.nombre === "Inteligencia" && x.oculto)) return "";
    const analisis = getCognitiveAnalysis(f.intFinal, getRank(f.intFinal).letter);
    if(!analisis) return "";
    const corte = analisis.indexOf(":");
    const cambio = f.intFinal - f.intBase;
    const energias = e.hasVoid || e.hasDemonBoost || e.hasPurgBoost || e.hasPure;
    const linea = cambio < 0
        ? (e.hasDemonBoost && !e.hasPurgBoost && !e.hasPure ? "El Ki de Demonio le quitó " + -cambio : "Sus energías le quitan " + -cambio) + ": sin eso tendría " + f.intBase + "."
      : cambio > 0 ? "Sus energías le suman " + cambio + ": sin ellas tendría " + f.intBase + "."
      : energias ? "Cabeza intacta: sus energías no la alteran." : "Es toda suya: ninguna energía la altera.";

    let informe = parrafo(analisis.slice(corte + 1).trim());
    if(e.hasDemonBoost)
      informe += parrafo("El Ki de Demonio nubla tu razonamiento y pensamiento estratégico. Tu agresividad infernal reduce tu capacidad cognitiva en " + (f.intBase - f.intFinal) + " puntos. La sed de poder viene con un precio mental.", "Corrupción Demoníaca.");
    if(e.hasPurgBoost)
      informe += parrafo("El Ki del Purgatorio enfría tus emociones y pensamientos, otorgando serenidad y lucidez, pero también cierta apatía ante el mundo. Esta calma puede reducir la motivación emotiva aunque permita una visión fría y clara de la situación.", "Influencia del Purgatorio.");
    if(!e.hasVoid && !e.hasSpirit && e.hasPure)
      informe += parrafo(getPureCognitiveEffect(p.kiPuro, f.intBase).description);

    return carta({ id: "mente", clase: "cognitive-profile" + (f.intFinal >= 67 ? " high-intelligence" : ""), tema: "Su mente", cifra: f.intFinal,
      titulo: analisis.slice(0, corte), linea, informe });
  }

  // El Control de Almas pertenece a una sola realeza (la última que cumpla)
  function almas(p, f){
    const e = f.e;
    let r = null;
    if(p.kiDemonio >= 93){
      r = { de: "demonio", texto: "Como miembro de la Familia Real del Infierno, posees dominio absoluto sobre las almas de los mortales y demonios menores. Tu sola presencia puede corromper, juzgar y reclamar las almas de aquellos que osen desafiarte." };
      if(e.hasVoid) r.texto += " <em>Sin embargo, el Ki de Vacío está corrompiendo tu autoridad infernal. Tu dominio sobre las almas se marchita lentamente mientras la oscuridad del vacío consume tu poder.</em>";
    }
    if(p.kiPurgatorio >= 93){
      r = { de: "purgatorio", texto: "Como miembro de la Realeza del Purgatorio, tu control sobre las almas trasciende la vida y la muerte. Puedes juzgar, purificar y guiar las almas perdidas, ejerciendo autoridad sobre el ciclo eterno del rencor y la redención." };
      if(e.hasVoid) r.texto += " <em>El Ki de Vacío devora tu conexión con las almas. Tu influencia sobre el Purgatorio se mantiene pero tambalea de vez en cuando. Tu autoridad real se resiste pero cada segundo que pasa tu control sobre las almas se marchita y regresa a su estado original debido a su constante batalla contra el vacío.</em>";
    }
    if(!e.hasVoid && !e.hasSpirit && e.hasPure && p.kiPuro.rango === "arcangel"){
      const t = p.kiPuro.tipo;
      if((t === "maligno" ? p.kiPuro.corrupcion : p.kiPuro.pureza) >= 81){
        const texto = t === "normal" ? "Como miembro del Consejo Celestial, eres parte de la Familia Real del Cielo. Tu autoridad divina te otorga dominio supremo sobre las almas, pudiendo bendecir, juzgar y elevar a los dignos, o condenar a los corruptos con justicia celestial absoluta."
          : t === "purgatorio" ? "Como miembro del Consejo del Purgatorio, gobiernas el reino intermedio donde las almas encuentran su balance. Tu poder te permite juzgar con serenidad absoluta, purificar con compasión infinita, y guiar las almas hacia su destino final." : "";
        r = { de: "puro", texto };
      }
    }
    return r;
  }
  function habilidad(a, de){
    if(!a || a.de !== de) return { extra: "", informe: "" };
    return { extra: '<div class="exp-habilidad"><small>Habilidad real</small><strong>Control de Almas</strong></div>',
             informe: a.texto ? parrafo(a.texto, "Control de Almas.") : "" };
  }
  const nota = '<small class="exp-kanji">';

  function demonio(p, f){
    const e = f.e;
    if(!((e.hasVoid && p.kiDemonio >= 5) || e.hasDemonBoost)) return "";
    const h = habilidad(almas(p, f), "demonio");
    return carta({ id: "demonio", clase: "ki-panel demon-ki-display" + (e.hasVoid ? " exp-devorado" : ""),
      tema: "Ki de Demonio " + nota + "悪 Waru</small>", cifra: p.kiDemonio + "%", titulo: getDemonRank(p.kiDemonio).level,
      linea: e.hasVoid ? "El Vacío lo está devorando." : "",
      extra: h.extra + escalera(p.kiDemonio, [[5, "Mortal"], [60, "Demonio"], [86, "Noble"], [93, "Realeza"]], (n, sig) => "Le falta " + n + "% para ser " + sig + ".", "En la cima de su linaje."),
      informe: parrafo(getDemonDesc(p.kiDemonio)) + h.informe });
  }

  function purgatorio(p, f){
    const e = f.e;
    if(!((e.hasVoid && p.kiPurgatorio >= 5) || e.hasPurgBoost)) return "";
    const h = habilidad(almas(p, f), "purgatorio");
    return carta({ id: "purgatorio", clase: "ki-panel purgatory-ki-display" + (e.hasVoid ? " void-consumed" : ""),
      tema: "Ki del Purgatorio", cifra: p.kiPurgatorio + "%", titulo: getPurgatoryRank(p.kiPurgatorio).level,
      linea: e.hasVoid ? "El Vacío está consumiendo su esencia: intenta resistir." : "",
      extra: h.extra + escalera(p.kiPurgatorio, [[5, "Afligido"], [60, "Demonio"], [86, "Noble"], [93, "Realeza"]], (n, sig) => "Le falta " + n + "% para ser " + sig + ".", "En la cima del Purgatorio."),
      informe: parrafo(getPurgatoryDesc(p.kiPurgatorio)) + h.informe });
  }

  // Versión sin controles del Vacío, para el panel de control (en la ficha tiene sus propios deslizadores)
  function vacio(p, f){
    if(!p.kiVacio.active) return "";
    const v = p.kiVacio, estado = getVoidChargeStatus(v.carga);
    return carta({ id: "vacio", clase: "ki-panel void-ki-display", tema: "Ki de Vacío " + nota + "夜 Yoru</small>", cifra: Math.round(v.carga) + "%",
      titulo: '<span style="color:' + estado.color + '">Estado: ' + estado.status + "</span>", linea: estado.desc,
      extra: '<div class="medidor"><div class="void-ki-bar' + (v.carga >= 90 ? " auto-regulating" : "") + '" style="width:' + v.carga + '%"></div></div>' +
        '<div class="dato">Nivel: ' + getVoidDestructionLevel(v.nivelDestruccion) + " (" + v.nivelDestruccion + "/10)</div>",
      informe: parrafo("Tu Ki normal ha sido absorbido por el vacío. Debes destruir constantemente para mantener tu poder. La destrucción es tu única fuente de energía.") });
  }

  function dorado(p, f){
    if(!p.poderDorado.active) return "";
    const devorado = f.e.hasVoid, pct = p.poderDorado.porcentaje;
    return carta({ id: "dorado", clase: "ki-panel gold-display" + (devorado ? " exp-devorado" : ""),
      tema: "Poder Dorado " + nota + "金 Kin</small>", cifra: pct + "%", titulo: getGoldRank(pct).level,
      linea: devorado ? "El Vacío lo devora: no le otorga nada." : "Su <s>Ki Dimensional</s> ahora es Poder Dorado.",
      extra: escalera(pct, [[0, "Destello"], [60, "Guerrero"], [86, "Noble"], [93, "Soberano"]], (n, sig) => "Le falta " + n + "% para ser " + sig + ".", "La cima del oro."),
      informe: parrafo(getGoldDesc(pct)) + (devorado ? "" : parrafo("Te asegura al menos " + DORADO_KI_MINIMO + "% de Ki y conserva todas sus mejoras.", "Ki convertido en oro.")) });
  }

  function magia(p, f){
    if(f.e.hasVoid || !p.magia.active) return "";
    const control = getMagicControlLevel(p.magia.control), destructiva = p.magia.tipo === "destructiva";
    return carta({ id: "magia", clase: "ki-panel magic-display" + (destructiva ? " destructive" : ""),
      tema: "Magia", cifra: p.magia.control + "%", titulo: destructiva ? "Magia Destructiva" : "Magia Constante",
      linea: 'Riesgo de morir al usarla: <b class="exp-riesgo" style="color:' + control.color + '">' + control.risk + "</b>. Gasta " + Math.round(calculateMagicKiUsage(p.magia.control, p.magia.tipo)) + "% de su Ki Dimensional.",
      extra: escalera(p.magia.control, [[0, "Bajo"], [41, "Moderado"], [71, "Alto"]], (n, sig) => "Le falta " + n + "% de control para nivel " + sig + ".", "Control alto."),
      informe: parrafo(destructiva
        ? "La Magia Destructiva es extremadamente poderosa pero altamente peligrosa. Su alta concentración de Ki Dimensional la hace letal tanto para enemigos como para el usuario."
        : "La Magia Constante es la forma más común y segura de magia. Aunque menos poderosa que la Destructiva, es mucho más controlable y menos riesgosa para el portador.") +
        parrafo(getMagicRiskDescription(p.magia.control, p.magia.tipo)) });
  }

  function espiritual(p, f){
    if(!f.e.hasSpirit || f.e.hasVoid) return "";
    const k = p.kiEspiritual, entidad = k.tipo === "entidad";
    let linea, extra = "", cifra;
    if(entidad){
      const en = k.entidad;
      linea = "Ser incompleto, sin vida ni alma.";
      extra = '<dl class="exp-datos"><div><dt>Control mental</dt><dd>' + en.controlMental + "%</dd></div><div><dt>Cristales</dt><dd>" + (en.cristalesActivos ? "Activos" : "Inactivos") +
        "</dd></div><div><dt>Tolerancia al Ki Dimensional</dt><dd>" + en.toleranciaKiDimensional + "%</dd></div></dl>" +
        '<p class="exp-meta">Regeneración, clonación, creación de armas y distorsión espacial.</p>';
    } else if(k.objetivo.active){
      linea = k.tipo === "normal" ? "Está copiando la energía exacta de " + esc(k.objetivo.nombre) + "." : "Supera a " + esc(k.objetivo.nombre) + " en " + k.anexion.boostPercentage + "%.";
      if(k.tipo !== "normal") cifra = "+" + k.anexion.boostPercentage + "%";
    } else linea = "Sin objetivo: su cuerpo no se puede medir.";
    return carta({ id: "espiritual", clase: "ki-panel spirit-display " + (k.tipo === "normal" ? "" : k.tipo),
      tema: "Ki Espiritual " + nota + "死 Shi</small>", cifra, titulo: getSpiritType(k.tipo).name, linea, extra,
      informe: parrafo(getSpiritWarning(k.tipo)) });
  }

  function puro(p, f){
    if(!f.e.hasPure || f.e.hasVoid || f.e.hasSpirit) return "";
    const k = p.kiPuro, t = k.tipo;
    const pct = t === "maligno" ? k.corrupcion : k.pureza;
    const r = getPureKiRank(pct, t, k.rango);
    const h = habilidad(almas(p, f), "puro");
    const pasos = t === "maligno" ? [[0, "Controlado"], [30, "Inestable"], [60, "Salvaje"], [85, "Demente"]] : [[0, "Alma"], [71, "Ángel"], [91, "Arcángel"]];
    return carta({ id: "puro", clase: "ki-panel pure-display " + t,
      tema: "Ki Puro " + nota + "ユ Yu</small>", cifra: t === "purgatorio" ? undefined : pct + "%", titulo: r.level,
      linea: t === "maligno" ? "Regalo de La Presentadora. Errático e inestable."
        : t === "purgatorio" ? "Nacido de la felicidad."
        : k.pureza < 60 ? "Pureza insuficiente: puede volverse inestable." : getPureKiType(t, k.rango).name + ".",
      extra: h.extra + (t === "purgatorio" ? "" : escalera(pct, pasos, (n, sig) => "A " + n + "% de ser " + sig + ".", "En la cima.")),
      informe: parrafo(r.desc) + parrafo(getPureKiWarning(t, k.pureza, k.corrupcion)) + h.informe });
  }

  // Los botones abren y cierran; lo abierto se recuerda aunque el panel se vuelva a pintar
  function activar(ficha){
    const abiertos = new Set();
    function aplicar(){
      ficha.querySelectorAll("[data-informe]").forEach(b => {
        const si = abiertos.has(b.dataset.informe);
        b.setAttribute("aria-expanded", si);
        if(b.classList.contains("exp-abrir")) b.textContent = si ? "Cerrar informe" : "Abrir informe";
      });
      ficha.querySelectorAll("[data-de]").forEach(c => { c.hidden = !abiertos.has(c.dataset.de); });
    }
    ficha.addEventListener("click", ev => {
      const b = ev.target.closest("[data-informe]");
      if(!b) return;
      const id = b.dataset.informe;
      if(abiertos.has(id)) abiertos.delete(id);
      else {
        if(b.classList.contains("exp-fuente")) [...abiertos].filter(x => x.startsWith("ki-")).forEach(x => abiertos.delete(x));
        abiertos.add(id);
      }
      aplicar();
      const titulo = b.closest(".exp-carta") && b.closest(".exp-carta").querySelector(".exp-titulo");
      if(titulo && abiertos.has(id) && typeof Alien !== "undefined") Alien.traducir(titulo, 500);
    });
    return aplicar;
  }

  return { registro, claves, fuentes, origen, rango, mente, vacio, demonio, purgatorio, dorado, magia, espiritual, puro, activar };
})();
