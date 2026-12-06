// Piezas compartidas por la ficha y el panel de control

function esc(t){
  return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function panel(clase, html){
  return '<section class="panel ' + clase + '">' + html + '</section>';
}

function htmlStats(f){
  const max = Math.max(100, ...f.filas.map(x => x.oculto ? 0 : x.valor));
  return f.filas.map(x =>
    '<tr><th scope="row" class="stat-name">' + x.nombre + '</th>' +
    '<td class="stat-bar"><i style="transform:scaleX(' + (x.oculto ? 0 : Math.max(0, x.valor) / max) + ')"></i></td>' +
    '<td class="stat-value' + (x.oculto ? ' unknown' : '') + '">' + x.valor + '</td>' +
    '<td class="stat-rank">' + (x.oculto ? '<span class="badge">?</span>' : '<span class="badge badge-' + x.rango.cls + '" title="' + x.rango.desc + '">' + x.rango.letter + '</span>') + '</td></tr>'
  ).join("");
}

function textoKiDimensional(p, e){
  if(e.hasVoid) return "Ki Dimensional: " + p.kiDimensional + "% [DEVORADO]";
  let t = (e.hasGold ? NOMBRE_DORADO : "Ki Dimensional") + ": " + p.kiDimensional + "%";
  if(p.magia.active) t += " (Uso Magia: -" + Math.round(calculateMagicKiUsage(p.magia.control, p.magia.tipo)) + "%)";
  return t;
}

// Las demás tarjetas de la ficha están en expediente.js

function panelVacio(p){
  if(!p.kiVacio.active) return "";
  return panel("ki-panel void-ki-display exp-carta",
    '<div class="exp-cabeza"><h3>Ki de Vacío <small class="exp-kanji">夜 Yoru</small></h3><span class="exp-cifra" data-v="cifra"></span></div>' +
    '<p class="exp-titulo" data-v="estado"></p>' +
    '<p class="exp-linea" data-v="desc"></p>' +
    '<div class="medidor"><div class="void-ki-bar" data-v="barra"></div></div>' +
    '<label class="control">Ajustar Carga (0-100%)<input type="range" min="0" max="100" data-v="carga"></label>' +
    '<div class="dato" data-v="nivelTexto"></div>' +
    '<label class="control">Ajustar Nivel de Destrucción (1-10)<input type="range" min="1" max="10" data-v="nivel"></label>' +
    '<button type="button" class="exp-abrir" data-informe="vacio" aria-expanded="false">Abrir informe</button>' +
    '<div class="exp-informe" data-de="vacio" hidden><p>Tu Ki normal ha sido absorbido por el vacío. Debes destruir constantemente para mantener tu poder. La destrucción es tu única fuente de energía.</p></div>');
}

function actualizarVacio(raiz, p){
  if(!p.kiVacio.active) return;
  const q = n => raiz.querySelector('[data-v="' + n + '"]');
  const { carga, nivelDestruccion: nivel } = p.kiVacio;
  const estado = getVoidChargeStatus(carga);
  q("cifra").textContent = Math.round(carga) + "%";
  q("estado").textContent = "Estado: " + estado.status;
  q("estado").style.color = estado.color;
  q("barra").style.width = carga + "%";
  q("barra").classList.toggle("auto-regulating", carga >= 90);
  q("nivelTexto").textContent = "Nivel: " + getVoidDestructionLevel(nivel) + " (" + nivel + "/10)";
  q("desc").textContent = estado.desc;
  if(document.activeElement !== q("carga")) q("carga").value = carga;
  if(document.activeElement !== q("nivel")) q("nivel").value = nivel;
}

const ENLACES_KI = [
  ["1305285144801841172", "el Ki Dimensional", () => true],
  ["1305285925647024238", "el Ki de Vacío", f => f.e.hasVoid],
  ["1305287385210163250", "el Ki de Demonio", (f, p) => p.kiDemonio >= 5],
  ["1305287385210163250", "el Ki del Purgatorio", (f, p) => p.kiPurgatorio >= 5],
  ["1305288487754535052", "el Ki Espiritual", f => f.e.hasSpirit && !f.e.hasVoid],
  ["1305289486501941269", "el Ki Puro", f => f.e.hasPure && !f.e.hasVoid && !f.e.hasSpirit],
  ["1305294585433423974", "la Magia", (f, p) => p.magia.active && !f.e.hasVoid]
];

function htmlEnlaces(p, f){
  const lista = ENLACES_KI.filter(x => x[2](f, p));
  if(!lista.length) return "";
  return '<span>Más en Discord</span>' + lista.map(x =>
    '<a class="ki-info-link" target="_blank" rel="noopener" href="https://discord.com/channels/987767502157271112/' + x[0] + '">' + x[1].replace(/^(el|la) /, "") + " ›</a>").join("");
}
