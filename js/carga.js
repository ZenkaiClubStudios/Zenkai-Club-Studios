// Pantalla de carga: un terminal alienígena que se va traduciendo.
// Los símbolos son propios y se dibujan por código (no usa imágenes).
(function(){
  let fx = null;
  try { fx = localStorage.getItem("zenkai-fx"); } catch(e){}
  if(fx === "off") return;                       // con FX apagado se entra directo

  // ---------- Ajustes ----------
  const calmado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DURACION = calmado ? 1800 : 6500;        // milisegundos

  const capa = document.createElement("div");
  capa.id = "carga";
  capa.setAttribute("aria-label", "Cargando Zenkai Club Studios");
  const conSonido = typeof Sonido !== "undefined" && Sonido.activo();
  capa.innerHTML = '<canvas aria-hidden="true"></canvas>' +
    (conSonido ? '<div class="puerta"><button type="button" class="conectar">▶ Iniciar conexión</button>' +
      '<p>haz clic o pulsa una tecla · con sonido</p><button type="button" class="mudo">entrar sin sonido</button></div>' : "") +
    '<button type="button" class="saltar">Saltar ›</button>';
  if(conSonido) capa.classList.add("esperando");
  document.body.appendChild(capa);
  document.documentElement.classList.add("cargando");

  const lienzo = capa.querySelector("canvas");
  const ctx = lienzo.getContext("2d");
  let terminado = false;
  let esperando = conSonido;              // el navegador pide un gesto antes de sonar
  const avisar = () => window.dispatchEvent(new Event("zk:listo"));
  const sonar = (n, v) => { if(typeof Sonido !== "undefined") Sonido.tocar(n, v); };

  function terminar(){
    if(terminado) return;
    terminado = true;
    window.removeEventListener("keydown", tecla, true);
    window.removeEventListener("resize", acomodar);
    document.documentElement.classList.remove("cargando");
    capa.classList.add("saliendo");
    sonar("transicion");
    setTimeout(() => capa.remove(), 500);
    avisar();
  }
  function conectar(){
    if(!esperando) return;
    esperando = false;
    capa.classList.remove("esperando");
    const puerta = capa.querySelector(".puerta");
    if(puerta) puerta.remove();
    if(typeof Sonido !== "undefined") Sonido.desbloquear();
    sonar("entrada");
    inicio = null; ultimo = -100;
  }
  function tecla(ev){
    // Atajos del navegador (F5, Ctrl+R, Tab...) siguen funcionando
    if(ev.ctrlKey || ev.metaKey || ev.altKey || /^(F\d+|Tab|Shift|Control|Alt|Meta|CapsLock)$/.test(ev.key)) return;
    if(document.activeElement && document.activeElement.className === "mudo" && (ev.key === "Enter" || ev.key === " ")) return;
    ev.preventDefault();
    esperando ? conectar() : terminar();
  }
  capa.addEventListener("click", ev => {
    if(ev.target.classList.contains("mudo")){
      Sonido.poner(false);
      window.dispatchEvent(new Event("zk:sonido"));
      return conectar();
    }
    esperando ? conectar() : terminar();
  });
  window.addEventListener("keydown", tecla, true);
  if(!ctx) return terminar();

  // ---------- Alfabeto alienígena ----------
  function azar(semilla){
    return () => {
      semilla = (semilla + 0x6D2B79F5) | 0;
      let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const r = azar(7331);
  const GLIFOS = Array.from({ length: 40 }, () => {
    const trazos = [];
    const barra = [0, 1 / 3, 2 / 3, 1][Math.floor(r() * 4)];
    trazos.push([0, barra, 1, barra]);
    const n = 2 + Math.floor(r() * 2);
    for(let i = 0; i < n; i++){
      const x = Math.floor(r() * 3) / 2, y = Math.floor(r() * 3) / 3;
      const dir = Math.floor(r() * 3);
      if(dir === 0) trazos.push([x, y, x, Math.min(1, y + 2 / 3)]);
      else if(dir === 1) trazos.push([x, y, x < 1 ? x + .5 : .5, y + 1 / 3]);
      else trazos.push([x, y + 1 / 3, x < 1 ? x + .5 : .5, y]);
    }
    return { trazos, punto: r() < .35 ? [r() < .5 ? .15 : .85, r() < .5 ? .15 : .85] : null };
  });

  function glifo(i, x, y, w, h, color){
    const g = GLIFOS[((i % GLIFOS.length) + GLIFOS.length) % GLIFOS.length];
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = Math.max(1.2, h * .13);
    ctx.lineCap = "square";
    ctx.beginPath();
    g.trazos.forEach(t => { ctx.moveTo(x + t[0] * w, y + t[1] * h); ctx.lineTo(x + t[2] * w, y + t[3] * h); });
    ctx.stroke();
    if(g.punto) ctx.fillRect(x + g.punto[0] * w - h * .09, y + g.punto[1] * h - h * .09, h * .18, h * .18);
  }

  // ---------- Textos y su momento de traducción (0 = inicio, 1 = final) ----------
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let W = 0, H = 0, textos = [];

  function crearTexto(frase, y, tam, peso, desde, hasta, color, aparece){
    const familia = tam >= 22 ? "Orbitron" : "Rajdhani";
    const fuente = peso + " " + tam + "px " + familia + ", sans-serif";
    ctx.font = fuente;
    const espacio = tam * .14;
    const anchos = [...frase].map(c => Math.max(ctx.measureText(c).width, tam * .34) + espacio);
    const total = anchos.reduce((a, b) => a + b, 0);
    const escala = Math.min(1, (W - 40) / total);
    let x = -total / 2;
    const s = azar(frase.length * 97 + tam);
    const letras = [...frase].map((c, i) => {
      const l = { c, x: x + anchos[i] / 2, w: anchos[i] - espacio, t: desde + s() * (hasta - desde), g: Math.floor(s() * 40) };
      x += anchos[i];
      return l;
    });
    return { letras, y, tam, fuente, escala, color, aparece };
  }

  function acomodar(){
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    lienzo.width = W * dpr; lienzo.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const grande = Math.round(Math.max(30, Math.min(62, W / 17)));
    const chico = Math.round(Math.max(14, Math.min(19, W / 26)));
    const cy = H * .42;
    const titulo = W < 900
      ? [crearTexto("ZENKAI", cy - grande * .7, grande, 900, .28, .70, "#ffffff", 0),
         crearTexto("CLUB STUDIOS", cy + grande * .7, grande, 900, .34, .76, "#ffffff", 0)]
      : [crearTexto("ZENKAI CLUB STUDIOS", cy, grande, 900, .28, .76, "#ffffff", 0)];
    const y0 = cy + grande * (W < 900 ? 2.1 : 1.5);
    const registro = [
      ["SEÑAL ENTRANTE DESDE EL MULTIVERSO", .10, .38, .05],
      ["IDIOMA DESCONOCIDO DETECTADO", .30, .54, .18],
      ["TRADUCIENDO ARCHIVO DE PODER", .48, .74, .34],
      ["ACCESO CONCEDIDO", .80, .90, .70]
    ].map((l, i) => crearTexto(l[0], y0 + i * chico * 1.75, chico, 700, l[1], l[2], i === 3 ? "#fcee0a" : "#00f0ff", l[3]));
    const cabecera = crearTexto("CANAL 07 · TRANSMISIÓN CIFRADA", Math.max(34, H * .07), chico, 600, .12, .62, "#9aa3cf", 0);
    textos = titulo.concat(registro, cabecera);
  }

  function mezcla(a, b, k){
    return "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",") + ")";
  }

  function dibujarTexto(tx, p, ms){
    if(p < tx.aparece) return;
    ctx.save();
    ctx.translate(W / 2, tx.y);
    ctx.scale(tx.escala, tx.escala);
    ctx.font = tx.fuente;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    tx.letras.forEach((l, i) => {
      if(l.c === " ") return;
      const falta = l.t - p;
      const cambio = Math.floor(ms / (calmado ? 900 : 260) + i * .37);
      if(falta > .07){                                            // todavía en idioma alienígena
        glifo(l.g + cambio, l.x - l.w * .4, -tx.tam * .38, l.w * .8, tx.tam * .76, "#ff4d1f");
      } else if(falta > 0){                                       // traduciéndose: duda entre ambos
        if(!calmado && Math.floor(ms / 95 + i) % 2){
          ctx.fillStyle = "#ffb000";
          ctx.fillText(LETRAS[(l.g + Math.floor(ms / 95)) % LETRAS.length], l.x, 0);
        } else glifo(l.g, l.x - l.w * .4, -tx.tam * .38, l.w * .8, tx.tam * .76, "#ffb000");
      } else {                                                    // ya legible
        ctx.fillStyle = falta > -.035 ? "#fcee0a" : tx.color;
        ctx.fillText(l.c, l.x, 0);
      }
    });
    ctx.restore();
  }

  function dibujar(ms){
    const p = Math.min(1, ms / DURACION);
    const k = Math.max(0, Math.min(1, (p - .25) / .6));          // rojo alienígena → cian del sitio
    ctx.globalAlpha = 1;
    ctx.fillStyle = mezcla([16, 3, 2], [7, 6, 15], k);
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if(!calmado && p < .08){                                      // encendido tipo tubo
      const alto = Math.max(2, H * Math.pow(p / .08, 3));
      ctx.beginPath(); ctx.rect(0, (H - alto) / 2, W, alto); ctx.clip();
      ctx.fillStyle = "#3a0d05"; ctx.fillRect(0, 0, W, H);
    }

    const acento = mezcla([255, 77, 31], [0, 240, 255], k);
    // retícula giratoria detrás del título
    const radio = Math.min(W, H) * .36;
    ctx.save();
    ctx.translate(W / 2, H * .42);
    ctx.strokeStyle = acento;
    [[1, 1, 10], [.84, -1.6, 4], [1.14, .6, 2]].forEach(([e, vel, partes], n) => {
      ctx.globalAlpha = .16 - n * .03;
      ctx.lineWidth = n === 1 ? 7 : 1.5;
      const giro = calmado ? 0 : ms / 2600 * vel;
      for(let i = 0; i < partes; i++){
        const a = giro + i * Math.PI * 2 / partes;
        ctx.beginPath(); ctx.arc(0, 0, radio * e, a, a + Math.PI * 1.35 / partes); ctx.stroke();
      }
    });
    ctx.restore();

    // columnas de símbolos a los lados (siempre alienígenas)
    ctx.globalAlpha = .35;
    const paso = 26, desfase = calmado ? 0 : (ms / 40) % paso, vuelta = Math.floor(ms / 40 / paso);
    for(let i = -1; i < H / paso + 1; i++){
      glifo(i - vuelta + 400, 14, i * paso + desfase, 10, 14, acento);
      if(W > 640) glifo((i - vuelta) * 7 + 400, 34, i * paso + desfase, 10, 14, acento);
      glifo(i + vuelta + 900, W - 24, i * paso - desfase, 10, 14, acento);
      if(W > 640) glifo((i + vuelta) * 3 + 900, W - 44, i * paso - desfase, 10, 14, acento);
    }
    ctx.globalAlpha = 1;

    // marco
    const m = W > 640 ? 66 : 34, c = 26;
    ctx.strokeStyle = acento; ctx.lineWidth = 2;
    [[m, 14, 1, 1], [W - m, 14, -1, 1], [m, H - 14, 1, -1], [W - m, H - 14, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.beginPath(); ctx.moveTo(x + c * dx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + c * dy); ctx.stroke();
    });

    textos.forEach(tx => dibujarTexto(tx, p, ms));

    // barra de traducción
    if(esperando){ ctx.restore(); return; }
    const avance = Math.min(1, p / .92), total = Math.min(520, W - 2 * m - 20), n = 28, y = H - 78;
    for(let i = 0; i < n; i++){
      ctx.fillStyle = i < avance * n ? acento : "rgba(255,255,255,.09)";
      ctx.fillRect((W - total) / 2 + i * total / n, y, total / n - 3, 12);
    }
    ctx.fillStyle = acento; ctx.font = "700 15px Rajdhani, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText("TRADUCCIÓN " + Math.round(avance * 100) + "%", W / 2, y - 12);
    ctx.restore();

    // interferencia ocasional: desplaza una franja de la imagen
    if(!calmado && p < .8 && ms % 850 < 90){
      const fy = (Math.floor(ms / 850) * 173) % Math.max(1, H - 40), alto = 22;
      const escala = lienzo.width / W;
      ctx.drawImage(lienzo, 0, fy * escala, lienzo.width, alto * escala, 14, fy, W, alto);
    }
  }

  var inicio = null, ultimo = -100;
  acomodar();
  window.addEventListener("resize", acomodar);
  if(document.fonts){
    Promise.all(["900 40px Orbitron", "600 24px Orbitron", "700 16px Rajdhani", "600 16px Rajdhani"].map(f => document.fonts.load(f)))
      .then(() => { if(!terminado) acomodar(); }).catch(() => {});
  }

  let pitido = 0, hitos = 0;
  function sonorizar(ms){
    const p = ms / DURACION;
    if(p < .68 && ms - pitido > 170){ pitido = ms; sonar("dato", p); }
    if(hitos === 0 && p > .45){ hitos = 1; sonar("glitch"); }
    if(hitos === 1 && p > .72){ hitos = 2; sonar("acceso"); }
  }
  function cuadro(ahora){
    if(terminado) return;
    if(inicio === null) inicio = ahora;
    const ms = ahora - inicio;
    if(ms - ultimo >= 32){                                        // ~30 cuadros por segundo bastan
      ultimo = ms;
      // mientras espera el clic, la señal queda congelada en idioma alienígena
      try { dibujar(esperando ? DURACION * .12 + (ms % 900) * .02 : ms); } catch(e){ console.error(e); return terminar(); }
      if(!esperando) sonorizar(ms);
    }
    if(!esperando && ms >= DURACION + 450) return terminar();
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);
})();
