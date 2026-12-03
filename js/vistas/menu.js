// Vistas: inicio, niveles de poder, noticias

function htmlAvatar(p, clase){
  const iniciales = p.name.replace(/[^\p{L}\p{N} ]/gu, "").trim().slice(0, 2).toUpperCase();
  return '<span class="' + clase + '" data-iniciales="' + esc(iniciales) + '"><img src="' + esc(p.logoPath) + '" alt="" loading="lazy" onload="this.parentNode.classList.add(\'con-img\')" onerror="this.remove()"></span>';
}

function vistaInicio(app){
  document.title = "⚜ Zenkai Club Studios ⚜";
  const n = NOTICIAS.length;
  app.innerHTML =
    '<section class="portada"><p class="saludo">// bienvenido a la red</p>' +
    '<h1 class="titulo-glitch" data-texto="ZENKAI CLUB STUDIOS">ZENKAI CLUB STUDIOS</h1>' +
    "<p class=\"lema\">Archivo del Multiverso. Elige a dónde quieres entrar.</p></section>" +
    '<nav class="accesos">' +
      '<a class="acceso" href="#/niveles"><span class="acceso-num">01</span><h2>Niveles de poder</h2><p>' + PERSONAJES.length + " personajes · " + CREADORES.length + " creadores</p><span class=\"acceso-ir\">Entrar ›</span></a>" +
      '<a class="acceso acceso-alt" href="#/noticias"><span class="acceso-num">02</span><h2>Noticias</h2><p>' + (n ? "Última: " + esc(NOTICIAS[0].titulo) : "Aún no hay publicaciones") + '</p><span class="acceso-ir">Entrar ›</span></a>' +
    "</nav>";
}

const filtro = { texto: "" };

function normalizar(t){
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function tarjetaPersonaje(r){
  const p = crearPersonaje(r.creador, r.datos);
  const f = calcularFicha(p);
  return '<a class="tarjeta rank-' + f.rango.cls + '" href="#/p/' + p.id + '" data-buscar="' + esc(normalizar(p.name + " " + p.creador)) + '">' +
    htmlAvatar(p, "mini") +
    '<span class="tarjeta-texto"><strong>' + esc(p.name) + "</strong><small>" + esc(p.creador) + " · " + f.rango.desc + "</small></span>" +
    '<span class="tarjeta-rango"><b>' + f.rango.letter + "</b><small>" + f.promedio + "</small></span></a>";
}

function vistaNiveles(app, creador){
  if(creador && !CREADORES.includes(creador)) return vistaNoEncontrada(app);
  document.title = "Niveles de poder · Zenkai Club Studios";
  const chip = (href, texto, activo) => '<a class="chip" href="' + href + '" data-reemplazar' + (activo ? ' aria-current="true"' : "") + ">" + esc(texto) + "</a>";
  const grupos = (creador ? [creador] : CREADORES).map(c =>
    '<section class="grupo"><h2>' + esc(c) + '</h2><div class="rejilla">' + PERSONAJES.filter(r => r.creador === c).map(tarjetaPersonaje).join("") + "</div></section>").join("");

  app.innerHTML =
    '<h1 class="titulo-vista">Niveles de poder</h1>' +
    '<div class="filtros"><input type="search" id="buscar" placeholder="Buscar personaje..." aria-label="Buscar personaje" autocomplete="off">' +
    '<div class="chips">' + chip("#/niveles", "Todos", !creador) + CREADORES.map(c => chip("#/niveles/" + encodeURIComponent(c), c, c === creador)).join("") + "</div></div>" +
    grupos + '<p class="vacio" hidden>Ningún personaje coincide con la búsqueda.</p>';

  const caja = app.querySelector("#buscar");
  function aplicar(){
    filtro.texto = caja.value;
    const q = normalizar(caja.value.trim());
    let total = 0;
    app.querySelectorAll(".grupo").forEach(g => {
      let n = 0;
      g.querySelectorAll(".tarjeta").forEach(t => { t.hidden = !t.dataset.buscar.includes(q); if(!t.hidden) n++; });
      g.hidden = !n;
      total += n;
    });
    app.querySelector(".vacio").hidden = total > 0;
  }
  caja.value = filtro.texto;
  caja.addEventListener("input", aplicar);
  aplicar();
}

function vistaNoticias(app){
  document.title = "Noticias · Zenkai Club Studios";
  app.innerHTML = '<h1 class="titulo-vista">Noticias</h1>' + (NOTICIAS.length
    ? NOTICIAS.map(n => '<article class="panel noticia"><small>' + esc(n.fecha) + "</small><h2>" + esc(n.titulo) + "</h2><p>" + esc(n.texto).replace(/\n/g, "<br>") + "</p></article>").join("")
    : '<div class="panel vacio">Aún no hay noticias publicadas.</div>');
}

function vistaNoEncontrada(app){
  document.title = "No encontrado · Zenkai Club Studios";
  app.innerHTML = '<div class="panel vacio">Esa página no existe en este archivo. <a href="#/">Volver al inicio</a></div>';
}
