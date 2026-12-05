// Vista de inicio: puesto de mando con menú, consola y monitores
const Consola = { lineas: [], pendientes: [], arrancada: false, historial: [], altura: 0 };

const sinTildes = t => String(t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Comandos secretos: no salen en "ayuda". Hay que escribir la frase completa (con o sin tildes y signos).
const SECRETOS = {
  "quien es la presentadora": opciones => Presentadora.iniciar(opciones),
  "vdlr": opciones => Mansion.iniciar(opciones)
};
const secretoEnCurso = () => Presentadora.activa() || Mansion.activa();
const fraseLimpia = t => sinTildes(t).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// Todos los personajes ya calculados (el ranking usa solo los que tienen promedio numérico)
function expedientes(){
  return PERSONAJES.map(r => { const p = crearPersonaje(r.creador, r.datos); return { p, f: calcularFicha(p) }; });
}

function buscarPersonajes(lista, texto){
  const q = sinTildes(texto);
  if(!q) return [];
  const exactos = lista.filter(x => sinTildes(x.p.name) === q || x.p.id === q);
  return exactos.length ? exactos : lista.filter(x => sinTildes(x.p.name + " " + x.p.creador).includes(q));
}

function vistaInicio(app){
  document.title = "⚜ Zenkai Club Studios ⚜";
  const todos = expedientes();
  const ranking = todos.filter(x => typeof x.f.promedio === "number").sort((a, b) => b.f.promedio - a.f.promedio);
  const azar = lista => lista[Math.floor(Math.random() * lista.length)];
  const enlace = x => '<a class="cmd rank-' + x.f.rango.cls + '" href="#/p/' + encodeURIComponent(x.p.id) + '">' + esc(x.p.name) + "</a>";
  const noticia = NOTICIAS.length ? "Última: " + esc(NOTICIAS[0].titulo) : "Aún no hay publicaciones";
  const acceso = (n, clase, href, titulo, texto, extra) =>
    '<a class="acceso ' + clase + '" href="' + href + '"' + (extra || "") + '><span class="acceso-num">' + n + "</span><h2>" + titulo + "</h2><p>" + texto + '</p><span class="acceso-ir">Entrar ›</span></a>';

  // puntos del radar: personajes repartidos en el círculo
  const puntos = todos.slice().sort(() => Math.random() - .5).slice(0, 9).map((x, i) => {
    const a = i * 2.4 + Math.random(), d = 14 + Math.random() * 31;
    return '<a class="blip rank-' + x.f.rango.cls + '" href="#/p/' + encodeURIComponent(x.p.id) + '" style="left:' + (50 + Math.cos(a) * d).toFixed(1) + "%;top:" + (50 + Math.sin(a) * d).toFixed(1) + "%;animation-delay:" + (i * .37).toFixed(2) + 's" title="' + esc(x.p.name) + '" aria-label="' + esc(x.p.name) + '"></a>';
  }).join("");

  const noticiasCinta = NOTICIAS.slice(0, 5).map(n => "<span>NOTICIA · " + esc(n.titulo) + "</span>");
  const cinta = noticiasCinta.concat(ranking.slice(0, 10).map(x => '<span class="rank-' + x.f.rango.cls + '">' + esc(x.p.name) + " <b>" + x.f.rango.letter + " " + x.f.promedio + "</b></span>")).join("");

  app.innerHTML =
    '<div class="hud">' +
      '<header class="hero"><div><p class="saludo">// sistema en línea · canal 07</p><h1 class="titulo-glitch" data-texto="ZENKAI CLUB STUDIOS">ZENKAI CLUB STUDIOS</h1></div>' +
        '<dl class="lecturas"><div><dt>Expedientes</dt><dd data-cuenta="' + todos.length + '">' + todos.length + '</dd></div><div><dt>Creadores</dt><dd>' + CREADORES.length + '</dd></div>' +
        '<div><dt>Hora local</dt><dd id="hora">--:--:--</dd></div><div><dt>Señal</dt><dd id="senal">98%</dd></div></dl></header>' +
      '<div class="col col-izq">' +
        '<nav class="accesos" aria-label="Menú principal">' +
          acceso("01", "", "#/niveles", "Niveles de poder", todos.length + " personajes · " + CREADORES.length + " creadores") +
          acceso("02", "acceso-alt", "#/noticias", "Noticias", noticia) +
          acceso("03", "acceso-tres", todos.length ? "#/p/" + encodeURIComponent(azar(todos).p.id) : "#/niveles", "Al azar", "Abrir un expediente cualquiera") +
        "</nav>" +
        '<section class="monitor radar-tactico"><h3>Radar táctico</h3><div class="scope"><i class="haz"></i>' + puntos + "</div></section>" +
      "</div>" +
      '<div class="col col-centro">' +
        '<section class="monitor terminal"><div class="barra-terminal"><h3 class="consola-titulo">Consola de mando</h3><span class="luces"><i></i><i></i><i></i></span></div>' +
          '<div class="salida" role="log" aria-live="polite"></div>' +
          '<form class="entrada"><label for="orden">zk@mando:~$</label><input id="orden" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="escribe ayuda"><button type="submit">Enviar</button></form>' +
          '<div class="rapidos">' + ["ayuda", "top", "top completo", "creadores", "aleatorio", "matrix"].map(c => '<button type="button" data-orden="' + c + '">' + c + "</button>").join("") + "</div>" +
        "</section>" +
        '<section class="monitor senal"><h3>Señal del multiverso</h3><canvas class="onda" aria-hidden="true"></canvas><pre class="hexa" aria-hidden="true"></pre></section>' +
      "</div>" +
      '<div class="col col-der">' +
        '<section class="monitor vivo"><h3>Expediente en vivo</h3><div class="vivo-cuerpo"></div></section>' +
        '<section class="monitor amenazas"><h3>Amenazas principales</h3><ol>' + ranking.slice(0, 6).map(x =>
          '<li class="rank-' + x.f.rango.cls + '">' + enlace(x) + "<b>" + x.f.rango.letter + " · " + x.f.promedio + '</b><i style="transform:scaleX(' + (x.f.promedio / ranking[0].f.promedio).toFixed(3) + ')"></i></li>').join("") + "</ol></section>" +
      "</div>" +
      (cinta ? '<div class="cinta" aria-hidden="true"><div class="cinta-pista">' + cinta + cinta + "</div></div>" : "") +
    "</div>";

  const $ = s => app.querySelector(s);
  const salida = $(".salida"), campo = $("#orden");
  const limpiezas = [];
  let vivo = true;

  // ---------- Terminal ----------
  function pintar(l){
    const d = document.createElement("div");
    d.className = "linea " + (l.clase || "");
    d.innerHTML = l.html;
    salida.appendChild(d);
    // el ranking completo se muestra desde el primer puesto; lo demás, desde el final
    if(l.clase === "ranking") salida.scrollTop += d.getBoundingClientRect().top - salida.getBoundingClientRect().top - 40;
    else salida.scrollTop = salida.scrollHeight;
    return d;
  }
  function escribir(html, clase){
    Consola.pendientes.push({ html, clase });
    if(!escribiendo) siguiente();
  }
  let escribiendo = false, relojLinea = null;
  function siguiente(){
    if(!vivo) return;
    const l = Consola.pendientes.shift();
    if(!l){ escribiendo = false; return; }
    escribiendo = true;
    Consola.lineas.push(l);
    if(Consola.lineas.length > 120) Consola.lineas.shift();
    const d = pintar(l);
    if(Alien.quieto()) return siguiente();
    if(l.clase === "orden") Sonido.tocar("tecla");
    else { Alien.traducir(d, 260); Sonido.tocar("tecla"); }
    if(l.clase === "ranking") [...d.querySelectorAll(".cmd")].slice(0, 12).forEach((a, i) => Alien.traducir(a, 350 + i * 70));
    relojLinea = setTimeout(siguiente, 75);
  }
  Consola.lineas.forEach(pintar);

  function arranque(){
    if(Consola.arrancada) return siguiente();
    Consola.arrancada = true;
    const tope = ranking[0];
    escribir("ZENKAI OS · TERMINAL DE MANDO", "titulo");
    escribir("&gt; estableciendo enlace con el multiverso ... <em>OK</em>");
    escribir("&gt; descifrando archivo de poder ........... <em>OK</em>");
    escribir("&gt; " + todos.length + " expedientes de " + CREADORES.length + " creadores en memoria");
    if(tope) escribir("&gt; amenaza máxima: " + enlace(tope) + " [" + tope.f.rango.letter + " · " + tope.f.promedio + "]", "alerta");
    escribir('&gt; escribe <button type="button" class="cmd" data-orden="ayuda">ayuda</button> o el nombre de un personaje');
  }
  if(document.documentElement.classList.contains("cargando")){
    const listo = () => arranque();
    window.addEventListener("zk:listo", listo, { once: true });
    limpiezas.push(() => window.removeEventListener("zk:listo", listo));
  } else arranque();

  const ir = (hash, aviso) => {
    escribir("&gt; " + aviso, "ok");
    const t = setTimeout(() => { location.hash = hash; }, Alien.quieto() ? 0 : 520);
    limpiezas.push(() => clearTimeout(t));
  };
  const listar = (xs, max) => {
    xs.slice(0, max || 12).forEach(x => escribir("&nbsp;&nbsp;" + enlace(x) + " <span>" + esc(x.p.creador) + " · " + x.f.rango.letter + " " + esc(String(x.f.promedio)) + "</span>"));
    if(xs.length > (max || 12)) escribir("&nbsp;&nbsp;… y " + (xs.length - (max || 12)) + " más");
  };
  // Todos en un solo bloque (así el límite de líneas de la consola no lo recorta).
  // Quienes empatan en promedio comparten puesto; los que no tengan número van al final.
  function rankingCompleto(){
    const fila = (x, puesto) => "<li><i>" + puesto + "</i>" + enlace(x) + "<small>" + esc(x.p.creador) + '</small><b class="rank-' + x.f.rango.cls + '">' + x.f.rango.letter + " · " + esc(String(x.f.promedio)) + "</b></li>";
    let puesto = 0;
    const medidos = ranking.map((x, i) => { if(!i || x.f.promedio !== ranking[i - 1].f.promedio) puesto = i + 1; return fila(x, puesto); });
    const sinMedir = todos.filter(x => typeof x.f.promedio !== "number").map(x => fila(x, "—"));
    escribir("<p>&gt; ranking completo · " + todos.length + " personajes</p><ol>" + medidos.concat(sinMedir).join("") + "</ol><p>&gt; fin del ranking</p>", "ranking");
  }
  const interruptor = (id, activo, quiere) => { if(quiere === undefined || quiere !== activo) document.getElementById(id).click(); };

  const ORDENES = {
    ayuda(){
      [["niveles [creador]", "abrir los niveles de poder"], ["abrir nombre", "abrir un expediente (o escribe solo el nombre)"], ["buscar texto", "listar coincidencias"],
       ["top", "los diez más poderosos"], ["top completo", "el ranking de todos los personajes"], ["creadores", "lista de creadores"], ["aleatorio", "un expediente al azar"], ["noticias", "abrir las noticias"],
       ["sonido on/off", "audio"], ["fx on/off", "animaciones"], ["matrix", "?"], ["limpiar", "borrar la pantalla"]]
        .forEach(o => escribir("<b>" + o[0] + "</b> <span>" + o[1] + "</span>", "ayuda"));
    },
    niveles(arg){
      const c = arg && CREADORES.find(x => sinTildes(x) === sinTildes(arg));
      if(arg && !c) return fallo("no conozco al creador «" + esc(arg) + "»");
      ir(c ? "#/niveles/" + encodeURIComponent(c) : "#/niveles", "abriendo niveles de poder" + (c ? " de " + esc(c) : "") + " ...");
    },
    noticias(){ ir("#/noticias", "abriendo noticias ..."); },
    creadores(){
      CREADORES.forEach(c => escribir('&nbsp;&nbsp;<a class="cmd" href="#/niveles/' + encodeURIComponent(c) + '">' + esc(c) + "</a> <span>" + todos.filter(x => x.p.creador === c).length + " expedientes</span>"));
    },
    top(arg){
      if(sinTildes(arg || "") === "completo") return rankingCompleto();
      escribir("&gt; ranking de poder", "ok"); listar(ranking, 10);
    },
    aleatorio(){ if(!todos.length) return fallo("no hay expedientes"); const x = azar(todos); ir("#/p/" + encodeURIComponent(x.p.id), "abriendo " + esc(x.p.name) + " ..."); },
    buscar(arg){
      const r = buscarPersonajes(todos, arg || "");
      if(!r.length) return fallo("sin coincidencias");
      escribir("&gt; " + r.length + " coincidencia(s)", "ok"); listar(r);
    },
    abrir(arg){
      const r = buscarPersonajes(todos, arg || "");
      if(!r.length) return fallo("no encuentro ese expediente");
      if(r.length === 1) return ir("#/p/" + encodeURIComponent(r[0].p.id), "abriendo " + esc(r[0].p.name) + " ...");
      escribir("&gt; hay varios, elige uno", "ok"); listar(r);
    },
    sonido(arg){
      interruptor("son", Sonido.activo(), arg === "on" ? true : arg === "off" ? false : undefined);
      escribir("&gt; sonido " + (Sonido.activo() ? "activado" : "silenciado"), "ok");
    },
    fx(arg){
      const activo = !document.documentElement.classList.contains("sin-fx");
      interruptor("fx", activo, arg === "on" ? true : arg === "off" ? false : undefined);
      escribir("&gt; animaciones " + (document.documentElement.classList.contains("sin-fx") ? "apagadas" : "encendidas"), "ok");
    },
    matrix(){
      if(Alien.quieto()) return fallo("enciende las animaciones: fx on");
      Lluvia.matrix(); Sonido.tocar("entrada");
      escribir("&gt; despierta ... estás dentro de la red", "matrix");
      Alien.traducir($(".hero h1"), 2200);
    },
    limpiar(){ Consola.lineas.length = 0; Consola.pendientes.length = 0; salida.textContent = ""; },
    inicio(){ escribir("&gt; ya estás en el puesto de mando", "ok"); },
    hola(){ escribir("&gt; saludos, operador", "ok"); }
  };
  const ALIAS = { help: "ayuda", ver: "abrir", ls: "creadores", clear: "limpiar", cls: "limpiar", random: "aleatorio", azar: "aleatorio" };

  function fallo(texto){ escribir("! " + texto, "error"); Sonido.tocar("error"); }

  // Al volver de un secreto, la consola queda como antes de preguntar
  function secreto(frase, t){
    if(secretoEnCurso()) return;
    const antes = Consola.lineas.concat(Consola.pendientes);
    escribir("zk@mando:~$ " + esc(t), "orden");
    SECRETOS[frase]({
      decir: escribir,
      alVolver(){
        clearTimeout(relojLinea); escribiendo = false;
        Consola.pendientes.length = 0;
        Consola.lineas.splice(0, Consola.lineas.length, ...antes);
        salida.textContent = ""; antes.forEach(pintar);
        lecturas();
      }
    });
  }

  function ejecutar(texto){
    const t = texto.trim();
    if(!t) return;
    Consola.historial.push(t);
    const frase = fraseLimpia(t);
    if(Object.prototype.hasOwnProperty.call(SECRETOS, frase)) return secreto(frase, t);
    escribir("zk@mando:~$ " + esc(t), "orden");
    const [primera, ...resto] = t.split(/\s+/);
    const clave = sinTildes(primera).replace(/^\//, "");
    const nombre = ALIAS[clave] || clave;
    if(Object.prototype.hasOwnProperty.call(ORDENES, nombre)) return ORDENES[nombre](resto.join(" "));
    if(buscarPersonajes(todos, t).length) return ORDENES.abrir(t);
    fallo("comando no reconocido: " + esc(t) + " · escribe ayuda");
  }

  $(".entrada").addEventListener("submit", ev => { ev.preventDefault(); const v = campo.value; campo.value = ""; posHistorial = 0; ejecutar(v); });
  let posHistorial = 0;
  campo.addEventListener("keydown", ev => {
    if(ev.key !== "ArrowUp" && ev.key !== "ArrowDown"){ if(ev.key.length === 1) Sonido.tocar("tecla"); return; }
    ev.preventDefault();
    const h = Consola.historial;
    posHistorial = Math.max(0, Math.min(h.length, posHistorial + (ev.key === "ArrowUp" ? 1 : -1)));
    campo.value = posHistorial ? h[h.length - posHistorial] : "";
  });
  $(".terminal").addEventListener("click", ev => {
    const b = ev.target.closest("[data-orden]");
    if(b) ejecutar(b.dataset.orden);
  });

  // ---------- Menú con teclado, como en una consola de juego ----------
  const opciones = [...app.querySelectorAll(".acceso")];
  let elegido = -1;
  function teclado(ev){
    if(ev.ctrlKey || ev.metaKey || ev.altKey || document.documentElement.classList.contains("cargando")) return;
    if(/INPUT|TEXTAREA/.test(ev.target.tagName)) return;
    if(ev.key === "/"){ ev.preventDefault(); campo.focus(); return; }
    if(ev.key !== "ArrowUp" && ev.key !== "ArrowDown") return;
    ev.preventDefault();
    elegido = (elegido + (ev.key === "ArrowDown" ? 1 : -1) + opciones.length) % opciones.length;
    if(elegido < 0) elegido = opciones.length - 1;
    opciones[elegido].focus();
    Sonido.tocar("pasar");
  }
  window.addEventListener("keydown", teclado);
  limpiezas.push(() => window.removeEventListener("keydown", teclado));

  // ---------- Monitores ----------
  const enEscena = () => document.documentElement.classList.contains("zk-secreto");
  const cuerpo = $(".vivo-cuerpo");
  let indice = Math.floor(Math.random() * todos.length);
  function expedienteVivo(){
    if(!todos.length) return;
    const x = todos[indice++ % todos.length];
    const max = Math.max(100, ...x.f.filas.map(s => s.oculto ? 0 : s.valor));
    cuerpo.innerHTML = '<a class="vivo-ficha rank-' + x.f.rango.cls + '" href="#/p/' + encodeURIComponent(x.p.id) + '">' +
      '<div class="vivo-cabeza">' + htmlAvatar(x.p, "mini") + "<div><strong>" + esc(x.p.name) + "</strong><small>" + esc(x.p.creador) + "</small></div><b>" + x.f.rango.letter + "</b></div>" +
      x.f.filas.map(s => '<div class="vivo-stat"><span>' + s.nombre + '</span><i><u style="transform:scaleX(' + (s.oculto ? 0 : Math.max(0, s.valor) / max).toFixed(3) + ')"></u></i><em>' + s.valor + "</em></div>").join("") +
      '<div class="vivo-pie">Promedio <b>' + esc(String(x.f.promedio)) + "</b> · " + x.f.rango.desc + "</div></a>";
    Alien.traducir(cuerpo.querySelector("strong"), 700);
  }
  expedienteVivo();
  const relojVivo = setInterval(() => { if(!document.hidden && !enEscena() && !Alien.quieto() && !cuerpo.matches(":hover, :focus-within")) expedienteVivo(); }, 4800);
  limpiezas.push(() => clearInterval(relojVivo));

  const hora = $("#hora"), senal = $("#senal"), hexa = $(".hexa");
  const filasHexa = [];
  const hex = n => Array.from({ length: n }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, "0").toUpperCase()).join(" ");
  function lecturas(){
    hora.textContent = new Date().toLocaleTimeString("es", { hour12: false });
    senal.textContent = (93 + Math.floor(Math.random() * 7)) + "%";
  }
  function volcado(){
    filasHexa.push("0x" + hex(2).replace(" ", "") + "  " + hex(8));
    if(filasHexa.length > 4) filasHexa.shift();
    hexa.textContent = filasHexa.join("\n");
  }
  lecturas(); for(let i = 0; i < 4; i++) volcado();
  const relojHora = setInterval(() => { if(!document.hidden && !enEscena()) lecturas(); }, 1000);
  const relojHexa = setInterval(() => { if(!document.hidden && !enEscena() && !Alien.quieto()) volcado(); }, 700);
  limpiezas.push(() => { clearInterval(relojHora); clearInterval(relojHexa); });

  const onda = $(".onda"), pincel = onda.getContext("2d");
  function dibujarOnda(ms){
    const w = onda.clientWidth, h = onda.clientHeight;
    if(!w) return;
    if(onda.width !== w){ onda.width = w; onda.height = h; }
    pincel.clearRect(0, 0, w, h);
    [["#00f0ff", 1, 1], ["#ff2bd6", .55, -1.7]].forEach(([color, amp, vel]) => {
      pincel.strokeStyle = color; pincel.lineWidth = 1.5; pincel.beginPath();
      for(let x = 0; x <= w; x += 5){
        const pulso = Math.exp(-Math.pow((x - (ms / 6 * Math.abs(vel)) % (w + 200) + 100) / 60, 2));
        const y = h / 2 + (Math.sin(x / 23 + ms / 260 * vel) * h * .1 + (Math.random() - .5) * h * (.12 + pulso * .7)) * amp;
        x ? pincel.lineTo(x, y) : pincel.moveTo(x, y);
      }
      pincel.stroke();
    });
  }
  dibujarOnda(0);
  limpiezas.push(Reloj.cada(70, ms => { if(!Alien.quieto()) dibujarOnda(ms); }));

  // si se volvió desde un expediente abierto en el ranking, se queda donde iba;
  // se hace un cuadro después, cuando el router ya le dio a la pantalla su ancho definitivo
  const ultima = Consola.lineas[Consola.lineas.length - 1];
  if(ultima && ultima.clase === "ranking") requestAnimationFrame(() => { if(vivo) salida.scrollTop = Consola.altura; });

  return () => {
    vivo = false;
    Consola.altura = salida.scrollTop;
    clearTimeout(relojLinea);
    // lo que faltaba por escribir queda guardado en la pantalla
    Consola.lineas.push(...Consola.pendientes.splice(0));
    limpiezas.forEach(f => f());
  };
}
