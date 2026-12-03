// Cada función devuelve el HTML de un panel (o "" si no aplica)

function esc(t){
  return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function barraPct(clase, pct, fondo){
  return '<div class="medidor"><div class="' + clase + '" style="width:' + pct + '%' + (fondo ? ';background:' + fondo : '') + '"></div></div>';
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

function htmlDescripcionRango(f){
  if(f.desconocidos) return '<h3>? - Nivel Desconocido</h3><p>Este ser opera más allá de las mediciones convencionales. Su verdadero poder permanece oculto, fluctuante o inmedible por métodos estándar.</p>';
  return '<h3>' + f.rango.letter + ' - ' + f.rango.desc + '</h3><p>' + rankDescriptions[f.rango.cls] + '</p>';
}

function panelCognitivo(p, f){
  const e = f.e;
  if(e.hasSpirit && p.kiEspiritual.tipo === "entidad")
    return panel("cognitive-profile high-intelligence", '<h3>🌑 Perfil de La Entidad</h3><p>' + getEntityCognitiveAnalysis() + '</p>');

  if(f.filas.some(x => x.nombre === "Inteligencia" && x.oculto)) return "";
  const analisis = getCognitiveAnalysis(f.intFinal, getRank(f.intFinal).letter);
  if(!analisis) return "";
  const alta = f.intFinal >= 67;
  let h = '<h3>' + (alta ? '⚡ ' : '') + 'Perfil Cognitivo</h3><p>' + analisis + '</p>';

  if(e.hasDemonBoost)
    h += '<div class="aviso aviso-demonio"><strong>⚠️ Corrupción Demoníaca:</strong> El Ki de Demonio nubla tu razonamiento y pensamiento estratégico. Tu agresividad infernal reduce tu capacidad cognitiva en ' + (f.intBase - f.intFinal) + ' puntos. La sed de poder viene con un precio mental.</div>';
  if(e.hasPurgBoost)
    h += '<div class="aviso aviso-purgatorio"><strong>🩵 Influencia del Purgatorio:</strong> El Ki del Purgatorio enfría tus emociones y pensamientos, otorgando serenidad y lucidez, pero también cierta apatía ante el mundo. Esta calma puede reducir la motivación emotiva aunque permita una visión fría y clara de la situación.</div>';
  if(!e.hasVoid && p.magia.active){
    const c = p.magia.control;
    h += '<div class="aviso magic-warning' + (c > 70 ? ' high' : c > 40 ? ' moderate' : '') + '"><strong>⚡ ADVERTENCIA DE EXPOSICIÓN MÁGICA</strong>' + getMagicRiskDescription(c, p.magia.tipo) + '</div>';
  }
  if(!e.hasVoid && !e.hasSpirit && e.hasPure){
    const t = p.kiPuro.tipo;
    h += '<div class="aviso pure-warning' + (t === "maligno" ? ' corrupted' : t === "purgatorio" ? ' purgatorio' : '') + '"><strong>' + (t === "maligno" ? '🌑' : t === "purgatorio" ? '🩵' : '✨') + '</strong> ' + getPureCognitiveEffect(p.kiPuro, f.intBase).description + '</div>';
  }
  return panel("cognitive-profile" + (alta ? " high-intelligence" : ""), h);
}

function panelAlmas(p, f){
  const e = f.e;
  let tipo = "", texto = "";
  if(p.kiDemonio >= 93){
    tipo = "infernal";
    texto = "Como miembro de la Familia Real del Infierno, posees dominio absoluto sobre las almas de los mortales y demonios menores. Tu sola presencia puede corromper, juzgar y reclamar las almas de aquellos que osen desafiarte.";
    if(e.hasVoid) texto += "<br><br>⚫ <em>Sin embargo, el Ki de Vacío está corrompiendo tu autoridad infernal. Tu dominio sobre las almas se marchita lentamente mientras la oscuridad del vacío consume tu poder.</em>";
  }
  if(p.kiPurgatorio >= 93){
    tipo = "purgatory";
    texto = "Como miembro de la Realeza del Purgatorio, tu control sobre las almas trasciende la vida y la muerte. Puedes juzgar, purificar y guiar las almas perdidas, ejerciendo autoridad sobre el ciclo eterno del rencor y la redención.";
    if(e.hasVoid){
      tipo = "purgatory void-withering";
      texto += "<br><br>⚫ <em>El Ki de Vacío devora tu conexión con las almas. Tu influencia sobre el Purgatorio se mantiene pero tambalea de vez en cuando. Tu autoridad real se resiste pero cada segundo que pasa tu control sobre las almas se marchita y regresa a su estado original debido a su constante batalla contra el vacío.</em>";
    }
  }
  if(!e.hasVoid && !e.hasSpirit && e.hasPure && p.kiPuro.rango === "arcangel"){
    const t = p.kiPuro.tipo;
    if((t === "maligno" ? p.kiPuro.corrupcion : p.kiPuro.pureza) >= 81){
      tipo = "celestial";
      if(t === "normal") texto = "Como miembro del Consejo Celestial, eres parte de la Familia Real del Cielo. Tu autoridad divina te otorga dominio supremo sobre las almas, pudiendo bendecir, juzgar y elevar a los dignos, o condenar a los corruptos con justicia celestial absoluta.";
      else if(t === "purgatorio") texto = "Como miembro del Consejo del Purgatorio, gobiernas el reino intermedio donde las almas encuentran su balance. Tu poder te permite juzgar con serenidad absoluta, purificar con compasión infinita, y guiar las almas hacia su destino final.";
    }
  }
  return tipo ? panel("soul-control " + tipo, "<h3>👑 Control de Almas</h3><p>" + texto + "</p>") : "";
}

function panelDemonio(p, f){
  const e = f.e;
  if(!((e.hasVoid && p.kiDemonio >= 5) || e.hasDemonBoost)) return "";
  const i = p.kiDemonio / 100;
  const fondo = "linear-gradient(90deg,rgba(" + (220 * i) + ",20,60," + (0.5 + i * 0.4) + "),rgba(255," + (100 * i) + "," + (100 * i) + "," + (0.6 + i * 0.4) + "))";
  return panel("ki-panel demon-ki-display" + (e.hasVoid ? " devoured" : "") + (p.kiDemonio >= 93 ? " royalty" : ""),
    "<h3>🔥 Ki de Demonio (悪, Waru)" + (e.hasVoid ? " [DEVORADO]" : "") + "</h3>" +
    '<div class="dato">Porcentaje: ' + p.kiDemonio + "%</div>" +
    '<div class="dato fuerte">Rango: ' + getDemonRank(p.kiDemonio).level + "</div>" +
    barraPct("demon-ki-bar", p.kiDemonio, fondo) +
    "<p>" + getDemonDesc(p.kiDemonio) + "</p>");
}

function panelPurgatorio(p, f){
  const e = f.e;
  if(!((e.hasVoid && p.kiPurgatorio >= 5) || e.hasPurgBoost)) return "";
  const i = p.kiPurgatorio / 100;
  const r = Math.floor(30 * (1 - i)), g = Math.floor(100 + 155 * i), a = 0.5 + i * 0.45;
  const fondo = e.hasVoid ? "" : "linear-gradient(90deg,rgba(" + r + "," + g + ",255," + a + "),rgba(" + (r + 60) + "," + (g + 40) + ",255," + (a + 0.08) + "))";
  return panel("ki-panel purgatory-ki-display" + (e.hasVoid ? " void-consumed" : "") + (p.kiPurgatorio >= 93 ? " royalty" : ""),
    "<h3>🔷 Ki de Demonio del Purgatorio" + (e.hasVoid ? " [SIENDO DEVORADO]" : "") + "</h3>" +
    '<div class="dato">Porcentaje: ' + p.kiPurgatorio + "%</div>" +
    '<div class="dato fuerte">Rango: ' + getPurgatoryRank(p.kiPurgatorio).level + "</div>" +
    barraPct("purgatory-ki-bar", p.kiPurgatorio, fondo) +
    "<p>" + getPurgatoryDesc(p.kiPurgatorio) + "</p>" +
    (e.hasVoid ? '<div class="aviso aviso-vacio">⚫ El Ki de Vacío está consumiendo tu esencia del Purgatorio. Tu poder intenta resistir pero es absorbido constantemente.</div>' : ""));
}

function panelDorado(p, f){
  if(!p.poderDorado.active) return "";
  const devorado = f.e.hasVoid, pct = p.poderDorado.porcentaje;
  return panel("ki-panel gold-display" + (devorado ? " devoured" : ""),
    "<h3>👑 Poder Dorado (金, Kin)" + (devorado ? " [DEVORADO]" : "") + "</h3>" +
    '<div class="dato">Porcentaje: ' + pct + "%</div>" +
    '<div class="dato fuerte">Rango: ' + getGoldRank(pct).level + "</div>" +
    barraPct("gold-ki-bar", pct) +
    "<p>" + getGoldDesc(pct) + "</p>" +
    (devorado
      ? '<div class="aviso aviso-vacio">⚫ El Ki de Vacío devora tu Poder Dorado: no te otorga nada.</div>'
      : '<div class="aviso aviso-dorado"><strong>✨ Ki convertido en oro</strong>Tu <s>Ki Dimensional</s> ahora es Poder Dorado: te asegura al menos ' + DORADO_KI_MINIMO + "% y conserva todas sus mejoras.</div>"));
}

// El panel del vacío se crea una sola vez (tiene sliders) y luego solo se actualiza
function panelVacio(p){
  if(!p.kiVacio.active) return "";
  return panel("ki-panel void-ki-display",
    "<h3>⚫ Ki de Vacío (夜, Yoru)</h3>" +
    '<div class="dato fuerte" data-v="estado"></div>' +
    '<div class="medidor"><div class="void-ki-bar" data-v="barra"></div></div>' +
    '<label class="control">Ajustar Carga (0-100%)<input type="range" min="0" max="100" data-v="carga"></label>' +
    '<div class="dato fuerte" data-v="nivelTexto"></div>' +
    '<label class="control">Ajustar Nivel de Destrucción (1-10)<input type="range" min="1" max="10" data-v="nivel"></label>' +
    '<p data-v="desc"></p>' +
    '<div class="aviso aviso-vacio">⚠️ Tu Ki normal ha sido absorbido por el vacío. Debes destruir constantemente para mantener tu poder. La destrucción es tu única fuente de energía.</div>');
}

function actualizarVacio(raiz, p){
  if(!p.kiVacio.active) return;
  const q = n => raiz.querySelector('[data-v="' + n + '"]');
  const { carga, nivelDestruccion: nivel } = p.kiVacio;
  const estado = getVoidChargeStatus(carga);
  q("estado").textContent = "Estado: " + estado.status + " (" + Math.round(carga) + "%)";
  q("estado").style.color = estado.color;
  q("barra").style.width = carga + "%";
  q("barra").classList.toggle("auto-regulating", carga >= 90);
  q("nivelTexto").textContent = "Nivel: " + getVoidDestructionLevel(nivel) + " (" + nivel + "/10)";
  q("desc").textContent = estado.desc;
  if(document.activeElement !== q("carga")) q("carga").value = carga;
  if(document.activeElement !== q("nivel")) q("nivel").value = nivel;
}

function panelMagia(p, f){
  if(f.e.hasVoid || !p.magia.active) return "";
  const control = getMagicControlLevel(p.magia.control);
  const destructiva = p.magia.tipo === "destructiva";
  return panel("ki-panel magic-display" + (destructiva ? " destructive" : ""),
    "<h3>✨ Sistema de Magia</h3>" +
    '<div class="dato fuerte">Tipo: ' + (destructiva ? "Magia Destructiva" : "Magia Constante") + "</div>" +
    '<div class="dato">Control: ' + control.level + " (" + p.magia.control + "%)</div>" +
    barraPct("magic-control-bar", p.magia.control, "linear-gradient(90deg,rgba(138,43,226,.8)," + control.color + ")") +
    '<div class="dato">Uso de Ki Dimensional: ' + Math.round(calculateMagicKiUsage(p.magia.control, p.magia.tipo)) + "%<br>Riesgo de Mortalidad: " + control.risk.toUpperCase() + "</div>" +
    "<p>" + (destructiva
      ? "La Magia Destructiva es extremadamente poderosa pero altamente peligrosa. Su alta concentración de Ki Dimensional la hace letal tanto para enemigos como para el usuario."
      : "La Magia Constante es la forma más común y segura de magia. Aunque menos poderosa que la Destructiva, es mucho más controlable y menos riesgosa para el portador.") + "</p>");
}

function panelEspiritual(p, f){
  if(!f.e.hasSpirit || f.e.hasVoid) return "";
  const k = p.kiEspiritual, entidad = k.tipo === "entidad";
  let h = "<h3>🎋 Ki Espiritual (死, Shi)</h3>" + '<div class="dato fuerte">Tipo: ' + getSpiritType(k.tipo).name + "</div>";
  if(!entidad){
    h += k.objetivo.active
      ? '<div class="caja"><strong>📍 Objetivo Actual:</strong> ' + esc(k.objetivo.nombre) + "<br><em>" + (k.tipo === "normal" ? "Copiando energía exacta del objetivo" : "Superando al objetivo en +" + k.anexion.boostPercentage + "%") + "</em></div>"
      : '<div class="aviso">⚠️ Sin objetivo activo. Stats físicos indeterminados.</div>';
  } else {
    const en = k.entidad;
    h += '<div class="caja"><div><strong>🌑 Naturaleza:</strong> Ser incompleto sin vida ni alma</div>' +
      "<div><strong>🧠 Control Mental:</strong> " + en.controlMental + "%</div>" + barraPct("entity-control-bar", en.controlMental) +
      "<div><strong>💎 Cristales:</strong> " + (en.cristalesActivos ? "Activos" : "Inactivos") + "</div>" +
      "<div><strong>⚡ Tolerancia Ki Dimensional:</strong> " + en.toleranciaKiDimensional + "%</div>" + barraPct("entity-control-bar", en.toleranciaKiDimensional) +
      "<div><strong>Habilidades:</strong> Regeneración, Clonación, Creación de Armas, Distorsión Espacial</div></div>";
  }
  h += '<div class="aviso spirit-warning"><strong>' + (entidad ? "🌑" : "⚠️") + "</strong> " + getSpiritWarning(k.tipo) + "</div>";
  return panel("ki-panel spirit-display " + (k.tipo === "normal" ? "" : k.tipo), h);
}

function panelPuro(p, f){
  if(!f.e.hasPure || f.e.hasVoid || f.e.hasSpirit) return "";
  const k = p.kiPuro, t = k.tipo;
  const rango = getPureKiRank(t === "maligno" ? k.corrupcion : k.pureza, t, k.rango);
  let caja = "<p>" + rango.desc + "</p>";
  if(t === "normal"){
    caja += "<strong>💎 Pureza del Corazón:</strong> " + k.pureza + "%" + barraPct("pure-purity-bar", k.pureza);
    if(k.pureza < 60) caja += "<div>⚠️ Pureza insuficiente. El Ki puede ser inestable.</div>";
  }
  if(t === "purgatorio") caja += "<strong>😊 Origen:</strong> Nacido de la Felicidad";
  if(t === "maligno") caja += "<strong>🌑 Corrupción:</strong> " + k.corrupcion + "%" + barraPct("pure-corruption-bar", k.corrupcion) + "<div>Regalo de La Presentadora • Errático e Inestable</div>";
  const aviso = t === "maligno" ? " corrupted" : t === "purgatorio" ? " purgatorio" : k.pureza < 60 ? " requirement" : "";
  return panel("ki-panel pure-display " + t,
    "<h3>✨ Ki Puro (ユ, Yu)</h3>" +
    '<div class="dato fuerte">Tipo: ' + getPureKiType(t, k.rango).name + "</div>" +
    '<div class="dato fuerte">Rango: ' + rango.level + "</div>" +
    '<div class="caja">' + caja + "</div>" +
    '<div class="aviso pure-warning' + aviso + '"><strong>' + (t === "maligno" ? "🌑" : "✨") + "</strong> " + getPureKiWarning(t, k.pureza, k.corrupcion) + "</div>");
}

function htmlComparativa(c){
  if(c.desconocida) return '<div class="ki-chart-unknown">?</div>';
  const barras = c.barras.map(b =>
    '<div class="ki-bar-column"><div class="ki-stacked-container">' +
    (b.soloBase
      ? '<div class="ki-base-section" style="height:100%">' + b.base + "</div>"
      : '<div class="ki-base-section" style="height:' + b.pctBase + '%">' + b.base + "</div>" +
        '<div class="ki-boost-section ' + b.clase + '" style="height:' + b.pctExtra + '%">' + b.extra + "</div>") +
    '</div><div class="ki-bar-label">' + b.etiqueta + "</div></div>").join("");
  const g = c.glitch;
  return '<div class="ki-comparison-bars-box"><h3>Comparativa de Ki</h3><div class="ki-bars-container">' + barras + "</div></div>" +
    '<div class="ki-info-panels"><div class="ki-dependency-box' + (g ? " glitch-active" : "") + '">' +
    '<div class="ki-dependency-title">Dependencia de Energía</div>' +
    '<div class="ki-dependency-text">Esta persona depende más de su <span class="ki-type-highlight ki-type-' + c.dominante.tipo + (g ? " glitch-text" : "") + '">' + c.dominante.nombre + "</span></div>" +
    '<div class="ki-description-text">' + c.descripcion + "</div></div>" +
    '<div class="ki-threat-box ki-threat-' + c.amenaza.nivel + '">' + c.amenaza.texto + "</div></div>";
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
  return ENLACES_KI.filter(x => x[2](f, p)).map(x =>
    '<a class="ki-info-link" target="_blank" rel="noopener" href="https://discord.com/channels/987767502157271112/' + x[0] + '">Para saber más sobre ' + x[1] + ", haz clic aquí</a>").join("");
}
