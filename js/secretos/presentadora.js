// Secreto de la consola de mando: «quién es la presentadora».
// No aparece en "ayuda". Todo ocurre en una capa aparte y al terminar la página queda como estaba.
// Para cambiar frases o pausas, edita la función mensaje() (los tiempos están en segundos).
const Presentadora = (function(){
  const VIDEO = "JOwi4LCxKmI";                       // audio de fondo (YouTube)
  const PISTA = "assets/audio/presentadora.mp3";     // si este archivo existe, suena en lugar del video
  const VOLUMEN = 35;                                // volumen del audio de fondo, 0 a 100

  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const CORTE = { corte: true };                     // salida anticipada (Esc o cambio de página)
  const NADA = { rampa(){}, tono(){}, cortar(){}, nivel(){} };
  let enCurso = false;

  const al = (a, b) => a + Math.random() * (b - a);
  const letra = () => LETRAS[Math.floor(Math.random() * LETRAS.length)];
  function crear(etiqueta, clase, texto){
    const e = document.createElement(etiqueta);
    if(clase) e.className = clase;
    if(texto) e.textContent = texto;
    return e;
  }

  // ================= Sonidos (sintetizados, sin archivos) =================
  function fabricarSonidos(c, destino){
    const ruidoBase = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const muestras = ruidoBase.getChannelData(0);
    for(let i = 0; i < muestras.length; i++) muestras[i] = Math.random() * 2 - 1;
    const ya = () => c.currentTime + .01;

    function filtro(tipo, f, q){ const n = c.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q || .8; return n; }
    function fuenteRuido(){ const s = c.createBufferSource(); s.buffer = ruidoBase; s.loop = true; return s; }
    function rafaga(t, dur, tipo, f, vol, q){
      const s = fuenteRuido(), g = c.createGain(), n = filtro(tipo, f, q);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + .002);
      g.gain.setValueAtTime(vol, t + dur * .6);
      g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(n); n.connect(g); g.connect(destino);
      s.start(t, Math.random() * 2); s.stop(t + dur + .02);
    }
    function tono(t, f0, f1, dur, forma, vol, paso){
      const o = c.createOscillator(), g = c.createGain();
      o.type = forma;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .005);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      if(paso){ const n = filtro("bandpass", paso, 3); o.connect(n); n.connect(g); } else o.connect(g);
      g.connect(destino);
      o.start(t); o.stop(t + dur + .02);
    }

    return {
      // estática continua; se corta en seco con cortar()
      estatica(tipo, f, vol){
        const s = fuenteRuido(), n = filtro(tipo, f), g = c.createGain();
        g.gain.setValueAtTime(vol, c.currentTime);
        s.connect(n); n.connect(g); g.connect(destino);
        s.start(c.currentTime, Math.random() * 2);
        return {
          nivel(v){ g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(v, c.currentTime); },
          rampa(desde, hasta, seg){
            const t = c.currentTime;
            g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(desde, t); g.gain.linearRampToValueAtTime(hasta, t + seg);
          },
          tono(){},
          cortar(){ try { s.stop(); } catch(e){} g.disconnect(); }
        };
      },
      // zumbido eléctrico de 60 Hz (con armónicos para que se oiga en parlantes pequeños)
      zumbido(){
        const g = c.createGain(); g.connect(destino);
        const voces = [[60, .17], [120, .08], [180, .04], [300, .014]].map(([f, v]) => {
          const o = c.createOscillator(), gv = c.createGain();
          o.frequency.value = f; gv.gain.value = v; o.connect(gv); gv.connect(g); o.start();
          return { o, f };
        });
        let actual = 1;
        return {
          tono(factor, seg){
            const t = c.currentTime;
            voces.forEach(v => {
              v.o.frequency.cancelScheduledValues(t);
              v.o.frequency.setValueAtTime(v.f * actual, t);
              v.o.frequency.linearRampToValueAtTime(v.f * factor, t + seg);
            });
            actual = factor;
          },
          nivel(){}, rampa(){},
          cortar(){ voces.forEach(v => { try { v.o.stop(); } catch(e){} }); g.disconnect(); }
        };
      },
      clic(){ const t = ya(); rafaga(t, .016, "bandpass", 2200, .3, 1.4); tono(t + .006, 170, 60, .07, "sine", .2); },
      tic(grave){ rafaga(ya(), .013, "bandpass", grave ? 1500 : 2400, .13, 10); },
      bisagra(){
        const t = ya() + .15;
        for(let i = 0; i < 30; i++){
          const f = 290 + i * 8 + al(-25, 25);
          tono(t + i * .036 + al(0, .014), f, f * .93, .032, "sawtooth", .012 + .045 * Math.sin(Math.PI * (i + .5) / 30), 1000);
        }
      },
      chasquido(){ const t = ya(); rafaga(t, .06, "highpass", 3500, .2); rafaga(t + .028, .02, "bandpass", 5400, .17, 5); },
      pico(){ rafaga(ya(), .1, "highpass", 250, .2); },
      rasgado(vol){ const t = ya(); rafaga(t, al(.03, .13), "bandpass", al(400, 5000), vol, 3); tono(t, al(120, 2600), al(60, 900), al(.02, .07), "square", vol * .3); },
      apagado(){ const t = ya(); tono(t, 7600, 80, .62, "sine", .13); tono(t, 150, 28, .6, "sine", .3); rafaga(t, .09, "lowpass", 700, .2); },
      arranque(){ const t = ya(); tono(t, 60, 45, .35, "sine", .45); rafaga(t, .05, "lowpass", 1200, .2); tono(t + .4, 1000, 1000, .14, "square", .07); },
      pitido(f){ tono(ya(), f, f, .06, "square", .045); },
      // latigazo final: ruido saturado con el pico limitado exactamente a -6 dB
      estallido(){
        const t = ya(), s = fuenteRuido(), forma = c.createWaveShaper(), g = c.createGain();
        const curva = new Float32Array(1024);
        for(let i = 0; i < curva.length; i++) curva[i] = Math.tanh((i / 511.5 - 1) * 7) / Math.tanh(7);
        forma.curve = curva;
        g.gain.setValueAtTime(.5, t); g.gain.setValueAtTime(.5, t + .27); g.gain.linearRampToValueAtTime(0, t + .3);
        s.connect(forma); forma.connect(g); g.connect(destino);
        s.start(t); s.stop(t + .3);
      }
    };
  }

  // ================= Audio de fondo (archivo propio o video de YouTube) =================
  function apiYouTube(){
    if(window.YT && window.YT.Player) return Promise.resolve(window.YT);
    return new Promise((ok, mal) => {
      const antes = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if(antes) antes(); ok(window.YT); };
      if(document.getElementById("api-yt")) return;
      const s = crear("script");
      s.id = "api-yt"; s.src = "https://www.youtube.com/iframe_api";
      s.onerror = () => { s.remove(); mal(new Error("YouTube no disponible")); };
      document.head.appendChild(s);
    });
  }

  function crearMusica(){
    // YouTube exige que su reproductor se vea (mínimo 200×200), por eso va en una esquina
    const marco = crear("aside", "zk-emisora");
    marco.innerHTML = '<small>▮ señal no identificada</small><div class="zk-video"><div></div></div><em hidden>▲ toca el video para escuchar</em>';
    const pista = new Audio();
    let propia = false, jugador = null, listo = false, quiere = false, volumen = VOLUMEN, muerta = false, revision = 0, api = null;
    pista.preload = "auto"; pista.loop = true;
    pista.addEventListener("canplay", () => { propia = true; }, { once: true });
    pista.src = PISTA;

    function sonarAhora(){
      if(!quiere || muerta) return;
      if(propia){ pista.volume = volumen / 100; pista.play().catch(() => {}); }
      else if(listo){ jugador.setVolume(volumen); jugador.playVideo(); }
    }
    return {
      marco,
      cargar(){ api = apiYouTube(); api.catch(() => {}); },
      preparar(){
        if(propia || muerta || !api) return;
        api.then(YT => {
          if(muerta || propia) return;
          jugador = new YT.Player(marco.querySelector(".zk-video > div"), {
            videoId: VIDEO, host: "https://www.youtube-nocookie.com", width: 200, height: 200,
            playerVars: { controls: 0, disablekb: 1, playsinline: 1, rel: 0, loop: 1, playlist: VIDEO },
            events: {
              onReady(){ if(muerta) return; listo = true; sonarAhora(); },
              onStateChange(ev){
                if(ev.data === 1) marco.querySelector("em").hidden = true;
                if(ev.data === 0 && quiere) jugador.playVideo();
              },
              onError(){ marco.remove(); }
            }
          });
        }).catch(() => marco.remove());
      },
      sonar(){
        quiere = true;
        if(!propia) marco.classList.add("visible");
        sonarAhora();
        // si el navegador no dejó arrancar solo, se pide un toque sobre el video
        revision = setTimeout(() => {
          if(propia || !listo || !quiere) return;
          const estado = jugador.getPlayerState();
          marco.querySelector("em").hidden = estado === 1 || estado === 3;
        }, 3500);
      },
      volumen(v){ volumen = v; if(muerta) return; if(propia) pista.volume = v / 100; else if(listo) jugador.setVolume(v); },
      pausar(){ quiere = false; if(muerta) return; if(propia) pista.pause(); else if(listo) jugador.pauseVideo(); },
      ocultar(){ marco.classList.remove("visible"); },
      suspender(si){
        if(!quiere || muerta) return;
        if(!si) return sonarAhora();
        if(propia) pista.pause(); else if(listo) jugador.pauseVideo();
      },
      destruir(){
        if(muerta) return;
        muerta = true; quiere = false; listo = false;
        clearTimeout(revision);
        pista.pause(); pista.removeAttribute("src");
        if(jugador && jugador.destroy) try { jugador.destroy(); } catch(e){}
        marco.remove();
      }
    };
  }

  // ================= La escena =================
  async function iniciar(opciones){
    if(enCurso) return;
    enCurso = true;
    const op = opciones || {};
    const decir = op.decir || (() => {});
    const calmo = Alien.quieto();                    // FX apagado o "reducir movimiento": sin sacudidas ni destellos
    const raiz = document.documentElement;
    const app = document.getElementById("app"), cabecera = document.querySelector(".cabecera");
    const ruta = location.hash, altura = window.scrollY;
    let cortado = false, conSonido = Sonido.activo(), alEnter = null;
    const alCortar = [];

    const capa = crear("div", "zk-sec");
    capa.setAttribute("role", "dialog"); capa.setAttribute("aria-label", "Transmisión desconocida");
    const lienzo = crear("canvas", "zk-ruido"), escena = crear("div", "zk-escena");
    const musica = crearMusica();
    capa.append(escena, lienzo, musica.marco);
    document.body.appendChild(capa);
    raiz.classList.add("zk-secreto", "cargando");
    if(document.activeElement) document.activeElement.blur();
    musica.cargar();

    // ---------- Audio propio de la escena ----------
    let ac = null, maestro = null, sfx = null;
    function abrirAudio(){
      const C = window.AudioContext || window.webkitAudioContext;
      if(!C) return;
      if(!ac){ ac = new C(); maestro = ac.createGain(); maestro.connect(ac.destination); sfx = fabricarSonidos(ac, maestro); }
      if(ac.state === "suspended") ac.resume().catch(() => {});
    }
    if(conSonido) abrirAudio();
    const son = (nombre, ...x) => (conSonido && sfx ? sfx[nombre](...x) : null) || NADA;

    // ---------- Tiempo: se detiene solo si la pestaña no se ve ----------
    function cuadros(seg, fn){
      return new Promise((ok, mal) => {
        let t = 0, antes = null;
        (function paso(ahora){
          if(cortado) return mal(CORTE);
          if(ahora !== undefined){ if(antes !== null) t += Math.min(100, ahora - antes); antes = ahora; }
          const k = seg > 0 ? Math.min(1, t / (seg * 1000)) : 1;
          try { if(fn) fn(k, t); } catch(e){ return mal(e); }
          if(k >= 1) return ok();
          requestAnimationFrame(paso);
        })();
      });
    }
    const dormir = seg => cuadros(seg);

    // ---------- Nieve de televisor ----------
    let nivelNieve = 0, nieveAntes = 0;
    lienzo.width = 220; lienzo.height = 140;
    const pincel = lienzo.getContext("2d"), imagen = pincel.createImageData(220, 140);
    (function nevar(ahora){
      if(!capa.isConnected) return;
      if(ahora - nieveAntes > (calmo ? 300 : 50)){
        nieveAntes = ahora;
        if(nivelNieve > 0){
          const d = imagen.data;
          for(let i = 0; i < d.length; i += 4){ d[i] = d[i + 1] = d[i + 2] = Math.random() * 255; d[i + 3] = 255; }
          pincel.putImageData(imagen, 0, 0);
        }
      }
      lienzo.style.opacity = nivelNieve * (calmo ? .45 : 1);
      requestAnimationFrame(nevar);
    })(0);
    const nieve = v => { nivelNieve = v; };

    // ---------- Romper y reparar la página ----------
    const reemplazos = [], piezas = [];
    function trocearTexto(){
      [cabecera, app].forEach(zona => {
        const caminante = document.createTreeWalker(zona, NodeFilter.SHOW_TEXT), nodos = [];
        while(caminante.nextNode()){
          const n = caminante.currentNode, padre = n.parentElement;
          if(n.data.trim() && !(padre instanceof SVGElement) && !padre.closest(".hexa, .salida, zk-g")) nodos.push(n);
        }
        nodos.forEach(nodo => {
          const grupo = document.createElement("zk-g");
          grupo.dataset.zk = "";
          for(const ch of nodo.data){
            if(/\s/.test(ch)){ grupo.append(ch); continue; }
            const l = document.createElement("zk-l");
            l.textContent = ch; l.dataset.g = letra(); grupo.append(l);
            piezas.push({ l, u: Math.random(), mal: false });
          }
          nodo.replaceWith(grupo);
          reemplazos.push([grupo, nodo]);
        });
      });
    }
    function corromper(parte){
      piezas.forEach(p => {
        const mal = p.u < parte;
        if(mal !== p.mal){ p.mal = mal; p.l.className = mal ? "al" : ""; }
        else if(mal && Math.random() < .05) p.l.dataset.g = letra();
      });
    }
    let cortes = [];
    function crearCortes(){
      quitarCortes();
      if(calmo) return;
      cortes = [0, 1, 2].map(() => {
        const copia = app.cloneNode(true);
        copia.removeAttribute("id");
        copia.querySelectorAll("[id]").forEach(e => e.removeAttribute("id"));
        copia.className = "zk-corte"; copia.removeAttribute("style");
        copia.setAttribute("aria-hidden", "true"); copia.hidden = true;
        escena.appendChild(copia);
        return copia;
      });
    }
    function quitarCortes(){ cortes.forEach(c => c.remove()); cortes = []; }
    function moverCortes(k){
      const r = app.getBoundingClientRect();
      cortes.forEach(c => {
        if(k < .15 || Math.random() > .2 + k * .6){ c.hidden = true; return; }
        const alto = al(6, 14 + k * 80), y = al(0, window.innerHeight - alto);
        c.hidden = false;
        Object.assign(c.style, {
          left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px",
          clipPath: "inset(" + Math.max(0, y - r.top) + "px 0 " + Math.max(0, r.bottom - y - alto) + "px 0)",
          transform: "translateX(" + (al(-1, 1) * (14 + k * 90)).toFixed(0) + "px)",
          filter: "hue-rotate(" + Math.round(al(0, 360)) + "deg) saturate(2)"
        });
      });
    }
    function reparar(){
      quitarCortes();
      raiz.classList.remove("zk-roto");
      [app, cabecera].forEach(z => { z.style.transform = z.style.filter = z.style.transformOrigin = ""; });
      app.querySelectorAll(".zk-muerto").forEach(e => e.classList.remove("zk-muerto"));
      app.querySelectorAll("[style*='--zr']").forEach(e => ["--zx", "--zy", "--zr"].forEach(v => e.style.removeProperty(v)));
      reemplazos.splice(0).forEach(([grupo, nodo]) => { if(grupo.isConnected) grupo.replaceWith(nodo); });
      piezas.length = 0;
    }

    // ---------- 1. Se pierde la conexión ----------
    async function perderSenal(){
      const avisos = [[.04, "&gt; consulta no registrada ...", "alerta"], [.2, "! la señal se está debilitando", "error"],
        [.4, "! perdiendo enlace con el sistema", "error"], [.6, "! reintentando conexión ... fallo", "error"], [.78, "! sistema sin respuesta", "error"]];
      trocearTexto(); crearCortes();
      const fondo = son("estatica", "bandpass", 1700, 0);
      let ultimo = -1000;
      await cuadros(calmo ? 7 : 12, (p, ms) => {
        const k = Math.pow(p, 1.7);                  // empieza lento
        while(avisos.length && p >= avisos[0][0]){ const a = avisos.shift(); decir(a[1], a[2]); }
        if(ms - ultimo < 90) return;
        ultimo = ms;
        fondo.nivel(k * .12 * al(.5, 1.4));
        if(Math.random() < k * .4) son("rasgado", .04 + k * .1);
        nieve(k * .4);
        corromper(k * .5);
        const senal = document.getElementById("senal");
        if(senal) senal.textContent = Math.max(0, Math.round(98 * (1 - p * 1.05))) + "%";
        let filtro = "saturate(" + (1 - k * .75) + ") contrast(" + (1 + k * .4) + ") brightness(" + (1 - Math.max(0, p - .5) * 1.3) + ")";
        if(!calmo){
          const mueve = Math.random() < .2 + k * .65;
          const t = mueve ? "translate(" + (al(-1, 1) * k * k * 28).toFixed(1) + "px," + (al(-1, 1) * k * k * 7).toFixed(1) + "px) skewX(" + (al(-1, 1) * k * k * 5).toFixed(2) + "deg)" : "";
          app.style.transform = cabecera.style.transform = t;
          if(Math.random() < k * .35) filtro += " hue-rotate(" + Math.round(al(-110, 110) * k) + "deg)";
          moverCortes(k);
        }
        app.style.filter = cabecera.style.filter = filtro;
      });
      fondo.cortar();
    }

    // ---------- 2. La pantalla se apaga como un monitor viejo ----------
    async function apagarPantalla(){
      Sonido.pausar(true);
      son("apagado");
      quitarCortes(); nieve(0);
      if(calmo) await cuadros(.9, k => { capa.style.background = "rgba(0,0,0," + k + ")"; });
      else {
        const arriba = crear("div", "zk-telon arriba"), abajo = crear("div", "zk-telon abajo"), rayo = crear("div", "zk-rayo");
        escena.append(arriba, abajo, rayo);
        app.style.transform = "";
        app.style.transformOrigin = "50% " + (window.innerHeight / 2 - app.getBoundingClientRect().top) + "px";
        await cuadros(.36, k => {
          const e = k * k;
          arriba.style.height = abajo.style.height = (e * 50) + "%";
          app.style.transform = "scale(" + (1 + e * .07) + "," + Math.max(.02, 1 - e) + ")";
          app.style.filter = "brightness(" + (.5 + e * 3) + ")";
          rayo.style.opacity = e;
        });
        capa.style.background = "#000"; arriba.remove(); abajo.remove();
        await cuadros(.3, k => { rayo.style.transform = "translate(-50%,-50%) scaleX(" + (1 - k * .994) + ")"; });
        await cuadros(.6, k => { rayo.style.opacity = 1 - k; rayo.style.transform = "translate(-50%,-50%) scale(.006," + (1 + (1 - k) * 1.4) + ")"; });
        rayo.remove();
      }
      capa.style.background = "#000";
      reparar();
      await dormir(2);
    }

    // ---------- 3. Reinicio y botón Entrar ----------
    async function reiniciar(){
      musica.preparar();
      const bios = crear("div", "zk-bios");
      escena.appendChild(bios);
      son("arranque");
      await dormir(.9);
      const filas = ["ZK-BIOS 0.7  (C) ZENKAI CLUB STUDIOS", "", "MEMORIA ................. 640K OK", "ARCHIVO DE PODER ........ OK",
        "ENLACE MULTIVERSAL ...... PERDIDO", "SECTOR 07 ............... DAÑADO", "PROCESO DESCONOCIDO ..... ??", "", "REINICIANDO SISTEMA ..."];
      for(const f of filas){
        const mal = /PERDIDO|DAÑADO|\?\?/.test(f);
        bios.appendChild(crear("p", mal ? "mal" : "", f || " "));
        if(f) son("pitido", mal ? 220 : 1100);
        await dormir(f ? .45 : .25);
      }
      await dormir(.7);
      const puerta = crear("div", "zk-puerta");
      puerta.innerHTML = '<button type="button" class="zk-entrar">▶ Entrar</button><p>pulsa Enter</p><button type="button" class="zk-mudo">entrar sin sonido</button>';
      bios.appendChild(puerta);
      puerta.querySelector(".zk-entrar").focus({ preventScroll: true });
      await new Promise((ok, mal) => {
        alCortar.push(() => mal(CORTE));
        alEnter = conAudio => {
          alEnter = null;
          conSonido = conAudio;
          // se llama dentro del clic o la tecla: así el navegador deja sonar
          if(conAudio){ abrirAudio(); musica.sonar(); } else musica.destruir();
          son("clic");
          ok();
        };
        puerta.addEventListener("click", ev => {
          const b = ev.target.closest("button");
          if(b && alEnter) alEnter(!b.classList.contains("zk-mudo"));
        });
      });
      bios.remove();
    }

    // ---------- 4. Al entrar, todo está roto ----------
    async function sistemaRoto(){
      raiz.classList.add("zk-roto");
      window.scrollTo(0, 0);
      capa.style.background = "transparent";
      app.querySelectorAll(".monitor, .acceso, .hero h1, .lecturas div, .cinta").forEach(e => {
        e.style.setProperty("--zx", al(-24, 24).toFixed(0) + "px");
        e.style.setProperty("--zy", al(-16, 16).toFixed(0) + "px");
        e.style.setProperty("--zr", al(-3.5, 3.5).toFixed(1) + "deg");
      });
      const monitores = [...app.querySelectorAll(".monitor")].sort(() => Math.random() - .5);
      monitores.slice(0, 3).forEach(m => m.classList.add("zk-muerto"));
      trocearTexto(); corromper(.55); crearCortes();
      ["ERROR 0x07", "SIN SEÑAL", "SECTOR DAÑADO", "??????????", "ARCHIVO CORRUPTO", "ERROR 0x07", "¿OPERADOR?"].forEach((t, i) => {
        const e = crear("span", "zk-error", t);
        e.style.left = al(3, 72) + "%"; e.style.top = (9 + i * 9 + al(-3, 3)) + "%";
        escena.appendChild(e);
      });
      son("rasgado", .22);
      const fondo = son("estatica", "bandpass", 850, .03);
      let ultimo = -1000;
      await cuadros(8, (p, ms) => {
        if(ms - ultimo < 140) return;
        ultimo = ms;
        corromper(.45 + al(0, .25));
        nieve(Math.random() < .08 ? .3 : .09);
        if(Math.random() < .08) son("rasgado", .08);
        if(!calmo){
          app.style.transform = Math.random() < .2 ? "translate(" + al(-14, 14).toFixed(0) + "px," + al(-5, 5).toFixed(0) + "px)" : "";
          moverCortes(.4);
        }
      });
      son("chasquido"); fondo.cortar(); nieve(0);
      capa.style.background = "#000";
      escena.replaceChildren();
      reparar();
    }

    // ---------- 5. El mensaje ----------
    const msj = crear("div", "zk-msj"), col = crear("div", "zk-col");
    msj.appendChild(col);
    let numero = 0, mayor = 0, acercamiento = 1;
    const tamBase = () => Math.max(17, Math.min(25, window.innerWidth * .015 + 5));

    function encajar(){
      const e = getComputedStyle(msj);
      const libre = msj.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
      col.style.transform = "scale(" + Math.min(1, libre / Math.max(1, col.offsetHeight * 1.04)) * acercamiento + ")";
    }
    function limpiar(){ col.replaceChildren(); col.style.transform = ""; }
    function crearFrase(texto, tam){
      const t = tam || tamBase() * (1 + numero * .038);          // cada frase es un poco más grande
      numero++; mayor = Math.max(mayor, t);
      const p = crear("p", "zk-frase"), letras = [];
      p.style.fontSize = t.toFixed(1) + "px"; p.setAttribute("aria-label", texto);
      texto.split(" ").forEach((palabra, i) => {
        if(i) p.append(" ");
        const w = crear("span", "zk-pal"); w.setAttribute("aria-hidden", "true");
        for(const ch of palabra){ const l = crear("span", "zk-let cif", ch); l.dataset.g = letra(); w.append(l); letras.push(l); }
        p.append(w);
      });
      return { p, letras };
    }
    function descifrar(f, seg){
      const marcas = f.letras.map((l, i) => .28 + .72 * (i / f.letras.length * .65 + Math.random() * .35));
      let cambio = 0;
      return cuadros(seg, (k, ms) => {
        const mutar = ms - cambio > (calmo ? 400 : 75);
        if(mutar) cambio = ms;
        f.letras.forEach((l, i) => { if(k >= marcas[i]) l.classList.remove("cif"); else if(mutar) l.dataset.g = letra(); });
      });
    }
    // sola en el centro (limpia lo anterior), salvo que se pida en columna
    async function frase(texto, o = {}){
      if(!o.columna) limpiar();
      const f = crearFrase(texto, o.tam);
      col.appendChild(f.p); encajar();
      await descifrar(f, o.cifrar ?? Math.min(1.7, .6 + texto.length * .017));
      if(o.alLeer) o.alLeer();
      await dormir(o.leer ?? 1.1 + texto.length * .042);
      return f;
    }
    const columna = (texto, o = {}) => frase(texto, Object.assign({ columna: true, cifrar: .8, leer: .8 + texto.length * .025 }, o));

    async function vacio(seg, estatica, visual){
      limpiar();
      const s = estatica ? son("estatica", ...estatica) : NADA;
      nieve(visual || 0);
      await dormir(seg);
      s.cortar(); nieve(0);
    }
    function tictac(){
      let sigue = true, par = false;
      (async () => {
        try { while(sigue){ son("tic", par); par = !par; await dormir(par ? al(.44, .5) : al(.6, .78)); } } catch(e){}
      })();
      return () => { sigue = false; };
    }
    async function subrayar(f, palabra, seg){
      const w = [...f.p.querySelectorAll(".zk-pal")].find(x => x.textContent.toLowerCase() === palabra);
      const raya = crear("i", "zk-raya");
      w.appendChild(raya);
      await cuadros(seg, k => { raya.style.transform = "scaleX(" + k + ")"; });
    }

    async function mensaje(){
      escena.replaceChildren(msj);
      const zumbido = son("zumbido");
      await dormir(1.4);

      await frase("No sé si has dormido bien últimamente.");
      await vacio(1.5, ["highpass", 500, .085], .14);                       // estática blanca, seca

      await frase("¿Cuándo fue la última vez que despertaste sin recordar lo que soñaste?");
      limpiar(); son("clic"); await dormir(.5);

      await frase("¿Sigues comiendo a tus horas?");
      limpiar(); son("clic"); await dormir(.5);

      const pararReloj = tictac();                                          // tictac desfasado
      await frase("¿Has notado si los relojes de tu casa siguen marcando la misma hora?", { leer: 4.4 });
      pararReloj();
      await vacio(2, ["lowpass", 480, .27], .08);                            // estática grave y ahogada

      await frase("Tengo curiosidad por saber si todavía reconoces todos los sonidos que te rodean a diario.");
      await vacio(.5);

      await frase("Si alguna vez has sentido que una conversación termina.");
      await vacio(.5);

      await frase("¿Nunca te has preguntado por qué algunas puertas permanecen cerradas?", { alLeer: () => son("bisagra") });
      limpiar();
      const sube = son("estatica", "highpass", 300, .012);                  // la estática sube y se corta en seco
      sube.rampa(.012, .21, 3.5);
      await cuadros(3.5, k => nieve(.03 + k * k * .34));
      sube.cortar(); nieve(0);

      musica.volumen(0);                                                    // silencio incómodo: solo el zumbido
      await frase("¿No?", { cifrar: .5, leer: 4 });
      musica.volumen(VOLUMEN);

      limpiar();                                                            // desde aquí, en columna
      await columna("Hay cosas que uno encuentra sin buscar");
      await columna("Una moneda bajo la cama");
      await columna("Una fotografía");
      const llave = await columna("Una llave que no recuerda haber guardado", { leer: .5 });
      const suave = son("estatica", "highpass", 900, .022);
      nieve(.05);
      await subrayar(llave, "llave", 2.5);
      suave.cortar(); son("pico"); nieve(.75);
      await dormir(.1);
      nieve(0); limpiar();
      await dormir(.45);

      await columna("Una ventana abierta");
      await columna("Un nombre escrito en un papel.");
      await columna("Pequeñas coincidencias, supongo.");
      await columna("Aunque siempre me ha parecido");
      await columna("Curioso.", { leer: .6 });
      acercamiento = 1.02; col.classList.add("acercar"); encajar();
      const grave = son("estatica", "lowpass", 250, .46);
      nieve(.1);
      await dormir(2.5);
      grave.cortar(); nieve(0);

      limpiar();                                                            // sin aviso, y más rápido
      let altura = 1;
      for(const t of ["Dime", "¿Qué harías si mañana recordaras algo que nunca debiste saber?", "¿Lo mencionarías?",
                      "¿Lo investigarías?", "¿Tendrías la prudencia de dejarlo exactamente donde estaba?"]){
        altura *= 1.08;
        zumbido.tono(altura, .3);                                           // el zumbido sube con cada línea
        await columna(t, { cifrar: .35, leer: .45 + t.length * .032 });
      }
      await dormir(.8);
      son("chasquido");                                                     // la tensión se frena en seco
      await columna("¿Callarías?...", { cifrar: .6, leer: 0 });
      const baja = son("estatica", "highpass", 600, .11);                   // la estática baja hasta un susurro
      baja.rampa(.11, .006, 4);
      await cuadros(4, k => nieve(.16 * (1 - k) + .015));
      baja.cortar(); nieve(0);

      zumbido.tono(1, .8);                                                  // vuelve la calma del principio
      acercamiento = 1; col.classList.remove("acercar"); limpiar();
      await dormir(1);
      await frase("Por cierto", { leer: 1.8 });
      await vacio(.5);
      await frase("¿Hace cuánto no tienes una noche verdaderamente tranquila?", { leer: 3 });

      zumbido.cortar(); musica.pausar(); musica.ocultar();                  // silencio absoluto
      limpiar();
      await dormir(1.2);
      await frase("Espero que estés bien.", { tam: mayor * 1.1, cifrar: .6, leer: 2 });
    }

    // ---------- 6. Latigazo de cinta VHS (0,3 s) y regreso ----------
    async function latigazo(){
      son("estallido");
      if(calmo){ nieve(.5); return dormir(.3); }
      const copias = [0, 1, 2, 3].map(() => { const c = msj.cloneNode(true); c.classList.add("zk-copia"); escena.appendChild(c); return c; });
      const franjas = [0, 1, 2, 3, 4].map(() => { const f = crear("div", "zk-franja"); escena.appendChild(f); return f; });
      let ultimo = -100;
      await cuadros(.3, (k, ms) => {
        capa.classList.toggle("invertida", ms >= 90 && ms < 190);           // una sola inversión de color
        nieve(.3);
        if(ms - ultimo < 45) return;
        ultimo = ms;
        franjas.forEach(f => {
          f.style.top = al(0, 96) + "%"; f.style.height = al(3, 44).toFixed(0) + "px";
          f.style.transform = "translateX(" + al(-30, 30).toFixed(0) + "%)";
        });
        msj.style.transform = "translateX(" + al(-60, 60).toFixed(0) + "px) skewX(" + al(-14, 14).toFixed(0) + "deg)";
        copias.forEach(c => {
          const y = al(0, 88), h = al(4, 18);
          c.style.clipPath = "inset(" + y + "% 0 " + Math.max(0, 100 - y - h) + "% 0)";
          c.style.transform = "translateX(" + al(-160, 160).toFixed(0) + "px)";
        });
      });
    }

    // ---------- Salidas ----------
    function cortar(){ if(cortado) return; cortado = true; alCortar.splice(0).forEach(f => f()); }
    function tecla(ev){
      if(ev.ctrlKey || ev.metaKey || ev.altKey || /^(F\d+|Tab)$/.test(ev.key)) return;
      if(ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); return cortar(); }
      const propio = ev.target.classList && ev.target.classList.contains("zk-mudo");
      if(propio && (ev.key === "Enter" || ev.key === " ")) return;
      ev.preventDefault(); ev.stopPropagation();
      if(ev.key === "Enter" && !ev.repeat && alEnter) alEnter(true);
    }
    const alNavegar = () => { if(location.hash !== ruta) cortar(); };
    const alOcultar = () => {
      if(ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {});
      musica.suspender(document.hidden);
    };
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("hashchange", alNavegar);
    document.addEventListener("visibilitychange", alOcultar);

    try {
      await perderSenal();
      await apagarPantalla();
      await reiniciar();
      await sistemaRoto();
      await mensaje();
      await latigazo();
    } catch(e){
      if(e !== CORTE) console.error(e);
    } finally {
      // corte en un solo cuadro: vuelven la imagen y el sonido de siempre
      cortado = true;
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("hashchange", alNavegar);
      document.removeEventListener("visibilitychange", alOcultar);
      musica.destruir();
      if(ac){ maestro.disconnect(); ac.close().catch(() => {}); }
      reparar();
      capa.remove();
      raiz.classList.remove("zk-secreto", "cargando");
      if(location.hash === ruta) window.scrollTo({ top: altura, behavior: "instant" });
      if(op.alVolver) op.alVolver();
      Sonido.pausar(false);
      enCurso = false;
    }
  }

  return { iniciar, fabricarSonidos, activa: () => enCurso };
})();
