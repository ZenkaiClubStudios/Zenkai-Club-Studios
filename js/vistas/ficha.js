// Vista: ficha de un personaje

function vistaFicha(app, id){
  const p = obtenerPersonaje(id);
  if(!p) return vistaNoEncontrada(app);
  document.title = p.name + " · Zenkai Club Studios";

  const grupo = PERSONAJES.filter(x => x.creador === p.creador);
  const pos = grupo.findIndex(x => x.id === id);
  const vecino = d => grupo[(pos + d + grupo.length) % grupo.length];
  const flecha = (d, texto) => grupo.length > 1
    ? '<a class="btn" href="#/p/' + vecino(d).id + '" data-reemplazar>' + texto + "</a>" : "";

  app.innerHTML =
    '<div class="barra-vista"><nav class="migas"><a href="#/niveles">Niveles de poder</a> / <a href="#/niveles/' + encodeURIComponent(p.creador) + '">' + esc(p.creador) + "</a></nav>" +
    '<div class="vecinos">' + flecha(-1, "‹ Anterior") + flecha(1, "Siguiente ›") + "</div></div>" +
    '<article class="ficha">' +
      '<header class="ficha-cabecera">' +
        '<div class="identidad panel">' + htmlAvatar(p, "avatar") +
          "<h1>" + esc(p.name) + "</h1><div class=\"creador\">Personaje de " + esc(p.creador) + "</div>" +
          '<div class="average" data-s="promedio"></div><div class="rank-card-top" data-s="rango"></div>' +
          '<div class="ki-display" data-s="kiDim"></div>' +
        "</div>" +
        '<div class="panel radar-panel radar"><div class="r-caja"><div class="aura" data-s="aura" aria-hidden="true"></div><div data-s="radar"></div></div><div data-s="radarPie"></div></div>' +
        '<div class="panel stats"><h3>Estadísticas</h3><table data-s="stats"></table></div>' +
      "</header>" +
      '<section class="panel rank-description" data-s="descripcion"></section>' +
      '<div data-s="almas"></div>' +
      '<div class="rejilla-ki"><div data-s="vacio">' + panelVacio(p) + "</div>" +
        '<div data-s="cognitivo"></div><div data-s="dorado"></div><div data-s="demonio"></div><div data-s="purgatorio"></div>' +
        '<div data-s="magia"></div><div data-s="espiritual"></div><div data-s="puro"></div></div>' +
      '<section class="panel ki-comparison-chart" data-s="comparativa"></section>' +
      '<div class="enlaces" data-s="enlaces"></div>' +
    "</article>";

  const s = n => app.querySelector('[data-s="' + n + '"]');
  const cache = {};
  // Solo se toca el DOM de la sección que realmente cambió
  const poner = (n, html) => { if(cache[n] !== html){ cache[n] = html; s(n).innerHTML = html; } };
  const ocultas = new Set();
  let firmaRadar = "";

  function pintar(){
    const f = calcularFicha(p), e = f.e;
    poner("promedio", String(f.promedio));
    s("rango").className = "rank-card-top rank-" + f.rango.cls;
    poner("rango", '<div class="rank-letter">' + f.rango.letter + '</div><div class="rank-sub">' + f.rango.desc + "</div>");
    s("kiDim").className = "ki-display" + (e.hasVoid ? " devoured" : e.hasGold ? " dorado" : p.kiDimensional >= 5 ? " active" : "");
    poner("kiDim", textoKiDimensional(p, e));
    poner("stats", htmlStats(f));
    poner("descripcion", htmlDescripcionRango(f));
    poner("almas", panelAlmas(p, f));
    poner("cognitivo", panelCognitivo(p, f));
    poner("dorado", panelDorado(p, f));
    poner("demonio", panelDemonio(p, f));
    poner("purgatorio", panelPurgatorio(p, f));
    poner("magia", panelMagia(p, f));
    poner("espiritual", panelEspiritual(p, f));
    poner("puro", panelPuro(p, f));
    poner("comparativa", htmlComparativa(calcularComparativa(p)));
    poner("enlaces", htmlEnlaces(p, f));
    actualizarVacio(s("vacio"), p);

    s("aura").className = "aura aura-" + f.rango.cls + (e.hasVoid && p.kiVacio.carga > 60 ? " aura-vacio" : "");
    const series = seriesRadar(p, e);
    const firma = JSON.stringify(series) + [...ocultas];
    if(firma !== firmaRadar){
      firmaRadar = firma;
      panelRadar.classList.toggle("radar-vacio", e.hasVoid);
      dibujarRadar(s("radar"), s("radarPie"), STAT_NAMES, series, ocultas);
    }
  }

  const panelRadar = app.querySelector(".radar-panel");
  panelRadar.addEventListener("click", ev => {
    const b = ev.target.closest("[data-serie]");
    if(!b) return leerPunto(ev);
    const n = b.dataset.serie;
    ocultas.has(n) ? ocultas.delete(n) : ocultas.add(n);
    pintar();
  });
  panelRadar.addEventListener("pointerover", leerPunto);
  function leerPunto(ev){
    if(ev.target.classList.contains("r-punto"))
      panelRadar.querySelector(".r-lectura").textContent = ev.target.textContent;
  }

  s("vacio").addEventListener("input", ev => {
    const campo = ev.target.dataset.v;
    if(campo === "carga") p.kiVacio.carga = Number(ev.target.value);
    if(campo === "nivel") p.kiVacio.nivelDestruccion = Number(ev.target.value);
    pintar();
  });

  pintar();

  // Entrada: el gráfico se despliega y el promedio sube desde cero
  const ficha = app.querySelector(".ficha");
  let cuadro = 0;
  if(!Alien.quieto()){
    ficha.classList.add("nueva");
    const meta = Number(cache.promedio), cifra = s("promedio"), t0 = performance.now();
    if(Number.isFinite(meta)) (function subir(ahora){
      if(cache.promedio !== String(meta)) return;          // el valor cambió: manda pintar()
      const k = Math.min(1, Math.max(0, (ahora - t0) / 900));
      cifra.textContent = String(Math.round(meta * (1 - Math.pow(1 - k, 3))));
      if(k < 1) cuadro = requestAnimationFrame(subir);
    })(t0);
  }
  const quitar = setTimeout(() => ficha.classList.remove("nueva"), 1100);

  // El Ki de Vacío se drena una vez por segundo
  let reloj = null;
  if(p.kiVacio.active){
    reloj = setInterval(() => {
      if(document.hidden) return;
      const v = p.kiVacio;
      const cambio = calculateVoidRegenRate(v.nivelDestruccion, v.carga) - calculateVoidDrainRate(v.nivelDestruccion, v.carga);
      v.carga = Math.max(0, Math.min(100, v.carga + cambio));
      pintar();
    }, 1000);
  }
  return () => { clearInterval(reloj); clearTimeout(quitar); cancelAnimationFrame(cuadro); };
}
