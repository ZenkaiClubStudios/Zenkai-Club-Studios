// Navegación por "#/ruta": funciona en GitHub Pages sin configuración

const app = document.getElementById("app");
const botonAtras = document.getElementById("atras");
let limpiar = null;
let profundidad = 0;
let rutaActual = null;
const scrolls = {};

function rutaPadre(partes){
  if(partes[0] === "p"){
    const r = PERSONAJES.find(x => x.id === partes[1]);
    return r ? "#/niveles/" + encodeURIComponent(r.creador) : "#/niveles";
  }
  if(partes[0] === "niveles" && partes[1]) return "#/niveles";
  return "#/";
}

function leerRuta(){
  try { return location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent); }
  catch(e){ return ["?"]; }
}

function navegar(){
  const primera = rutaActual === null;
  if(rutaActual !== null) scrolls[rutaActual] = window.scrollY;
  const volviendo = history.state !== null;
  if(volviendo) profundidad = history.state.d;
  else {
    if(rutaActual !== null) profundidad++;
    history.replaceState({ d: profundidad }, "");
  }
  rutaActual = location.hash;

  if(limpiar) limpiar();
  const partes = leerRuta();
  const [seccion, extra] = partes;
  let salida;
  if(!seccion) salida = vistaInicio(app);
  else if(seccion === "niveles") salida = vistaNiveles(app, extra);
  else if(seccion === "p") salida = vistaFicha(app, extra);
  else if(seccion === "noticias") salida = vistaNoticias(app);
  else salida = vistaNoEncontrada(app);
  limpiar = typeof salida === "function" ? salida : null;

  botonAtras.hidden = !seccion;
  document.body.dataset.vista = seccion || "inicio";
  document.querySelectorAll("[data-menu]").forEach(a =>
    a.toggleAttribute("data-activo", a.dataset.menu === (seccion === "p" ? "niveles" : seccion || "")));
  window.scrollTo(0, volviendo ? scrolls[rutaActual] || 0 : 0);
  window.dispatchEvent(new CustomEvent("zk:vista", { detail: { seccion: seccion || "inicio", primera } }));
}

botonAtras.addEventListener("click", () => {
  if(profundidad > 0) history.back();
  else location.hash = rutaPadre(leerRuta());
});

// Filtros y anterior/siguiente no llenan el historial
document.addEventListener("click", ev => {
  const a = ev.target.closest("a[data-reemplazar]");
  if(!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  history.replaceState({ d: profundidad }, "", a.getAttribute("href"));
  navegar();
});

// Botón de efectos: apagarlo detiene todas las animaciones
const botonFx = document.getElementById("fx");
function ponerFx(activo){
  document.documentElement.classList.toggle("sin-fx", !activo);
  botonFx.textContent = "FX: " + (activo ? "ON" : "OFF");
  botonFx.setAttribute("aria-pressed", activo);
}
let fxGuardado = null;
try { fxGuardado = localStorage.getItem("zenkai-fx"); } catch(e){}
ponerFx(fxGuardado !== "off");
botonFx.addEventListener("click", () => {
  const activo = document.documentElement.classList.contains("sin-fx");
  ponerFx(activo);
  try { localStorage.setItem("zenkai-fx", activo ? "on" : "off"); } catch(e){}
  window.dispatchEvent(new Event("zk:fx"));
});

// Botón de sonido
const botonSonido = document.getElementById("son");
function pintarSonido(){
  botonSonido.textContent = "Sonido: " + (Sonido.activo() ? "ON" : "OFF");
  botonSonido.setAttribute("aria-pressed", Sonido.activo());
}
botonSonido.addEventListener("click", () => { Sonido.poner(!Sonido.activo()); pintarSonido(); });
window.addEventListener("zk:sonido", pintarSonido);
pintarSonido();

history.scrollRestoration = "manual";
window.addEventListener("hashchange", navegar);
navegar();
