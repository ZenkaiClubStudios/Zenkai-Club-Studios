// Sonidos sintetizados con WebAudio: no hay archivos de audio.
// El navegador solo deja sonar después de un clic o una tecla.
const Sonido = (function(){
  let ctx = null, salida = null, efectos = null, zumbido = null, relojChirrido = null;
  let activo = true;
  let retenido = false;   // una escena especial calla la página sin cambiar la preferencia
  try { activo = localStorage.getItem("zenkai-sonido") !== "off"; } catch(e){}

  // ---------- Fábrica de efectos (sirve también para un contexto sin altavoces) ----------
  function fabricar(c, destino){
    const ruidoBase = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const datos = ruidoBase.getChannelData(0);
    for(let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

    function envolvente(t, dur, vol, ataque){
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + (ataque || .008));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      return g;
    }
    function conectar(nodo, lado){
      if(lado && c.createStereoPanner){
        const p = c.createStereoPanner(); p.pan.value = lado; nodo.connect(p); p.connect(destino);
      } else nodo.connect(destino);
    }
    function tono(t, f0, f1, dur, forma, vol, lado, ataque){
      const o = c.createOscillator(), g = envolvente(t, dur, vol, ataque);
      o.type = forma;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      o.connect(g); conectar(g, lado);
      o.start(t); o.stop(t + dur + .02);
    }
    function ruido(t, dur, tipo, f0, f1, vol, q, ataque){
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = envolvente(t, dur, vol, ataque);
      s.buffer = ruidoBase; s.loop = true;
      f.type = tipo; f.Q.value = q || 1;
      f.frequency.setValueAtTime(f0, t);
      f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      s.connect(f); f.connect(g); conectar(g, 0);
      s.start(t, Math.random()); s.stop(t + dur + .02);
    }
    const NOTAS = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5, 1568];
    const nota = () => NOTAS[Math.floor(Math.random() * NOTAS.length)];
    const lado = () => Math.random() * 1.6 - .8;

    return {
      pasar(t){ tono(t, 2400, 1700, .035, "square", .06); },
      clic(t){ tono(t, 900, 420, .08, "square", .12); tono(t + .035, 1800, 1750, .06, "triangle", .12); },
      tecla(t){ ruido(t, .022, "highpass", 2600, 4200, .09); tono(t, 1300 + Math.random() * 500, 900, .02, "square", .025); },
      glitch(t){
        for(let i = 0; i < 6; i++) tono(t + i * .028, 200 + Math.random() * 3000, 200 + Math.random() * 3000, .022, i % 2 ? "square" : "sawtooth", .05, lado());
        ruido(t, .14, "bandpass", 3000, 700, .07, 3);
      },
      transicion(t){
        ruido(t, .3, "bandpass", 280, 4200, .16, 2.2);
        tono(t, 150, 55, .28, "sine", .25);
        tono(t + .12, nota() * 2, nota(), .1, "square", .04, lado());
      },
      entrada(t){                                             // entrar a la red: golpe, subida y lluvia de datos
        tono(t, 110, 32, 1.4, "sine", .6);
        ruido(t, .5, "lowpass", 1800, 90, .35);
        tono(t + .1, 55, 440, 2.6, "sawtooth", .07, -.3, 1.8);
        tono(t + .1, 55.7, 447, 2.6, "sawtooth", .07, .3, 1.8);
        ruido(t + .2, 2.4, "bandpass", 220, 7000, .13, 6, 1.7);
        for(let i = 0; i < 70; i++){
          const cuando = t + .15 + Math.pow(i / 70, .7) * 2.9;
          const f = nota() * (Math.random() < .35 ? 2 : 1);
          tono(cuando, f, f * (Math.random() < .3 ? .5 : 1), .03 + Math.random() * .07, "square", .018 + Math.random() * .022, lado());
        }
      },
      dato(t, avance){
        const f = nota() * (.7 + (avance || 0));
        tono(t, f, f, .035, "square", .04, lado());
        tono(t + .045, f * 1.5, f * 1.5, .03, "square", .025, lado());
      },
      acceso(t){
        [440, 659.25, 880, 1318.5].forEach((f, i) => {
          tono(t + i * .075, f, f, .5, "square", .055);
          tono(t + i * .075, f * 2.005, f * 2.005, .7, "triangle", .06, i % 2 ? .5 : -.5);
        });
        tono(t, 80, 40, .6, "sine", .4);
      },
      aviso(t){ tono(t, 1320, 1320, .08, "square", .06); tono(t + .12, 1760, 1760, .12, "square", .06); },
      contar(t, avance){ const f = 240 + (avance || 0) * 900; tono(t, f, f * 1.05, .035, "square", .022); },   // lectura de poder subiendo
      nivel(t, n){                                            // un aviso distinto por cada nivel de señal
        if(n <= 0) tono(t, 520, 520, .26, "sine", .16, 0, .025);
        else if(n === 1) tono(t, 700, 700, .18, "triangle", .15);
        else if(n === 2) tono(t, 1046.5, 1046.5, .17, "square", .07);
        else if(n === 3){ tono(t, 1318.5, 1318.5, .1, "square", .085); tono(t + .15, 1318.5, 1318.5, .14, "square", .085); }
        else if(n === 4){
          for(let i = 0; i < 2; i++){ tono(t + i * .28, 560, 900, .14, "sawtooth", .11); tono(t + i * .28 + .14, 900, 560, .14, "sawtooth", .11); }
          tono(t, 95, 45, .45, "sine", .32);
        } else {
          tono(t, 120, 34, n === 5 ? .8 : 1.3, "sine", .5);
          ruido(t, n === 5 ? .45 : .9, "bandpass", 3200, 300, .15, 3);
          for(let i = 0; i < 9; i++) tono(t + i * .04, 200 + Math.random() * 3000, 200 + Math.random() * 3000, .03, i % 2 ? "square" : "sawtooth", .05, lado());
        }
      },
      potenciar(t){ tono(t, 170, 760, .42, "sawtooth", .09, 0, .12); tono(t + .06, 340, 1520, .36, "square", .035, 0, .12); ruido(t, .4, "bandpass", 350, 3600, .1, 4, .2); },
      sirena(t){ tono(t, 620, 1240, .27, "sawtooth", .1, -.45); tono(t + .27, 1240, 620, .26, "sawtooth", .1, .45); ruido(t, .13, "highpass", 2000, 5200, .06); },
      lectura(t){ tono(t, 880, 880, .09, "triangle", .1); tono(t + .09, 1318.5, 1318.5, .22, "triangle", .1); },
      latido(t){                                              // el poder oculto está por salir
        [0, .22].forEach((d, i) => { tono(t + d, 92, 40, .17, "sine", .45 + i * .12); tono(t + d, 184, 90, .09, "triangle", .12); });
      },
      estallido(t){                                           // y sale de golpe
        tono(t, 170, 28, 1.3, "sine", .55);
        ruido(t, .9, "lowpass", 5200, 120, .28);
        ruido(t, .75, "bandpass", 420, 6200, .12, 3, .25);
        tono(t, 220, 1760, .85, "sawtooth", .06, -.35, .3);
        tono(t + .01, 223, 1790, .85, "sawtooth", .06, .35, .3);
        for(let i = 0; i < 14; i++){ const f = nota() * 2; tono(t + .08 + i * .055, f, f * 1.5, .06, "square", .024, lado()); }
      },
      error(t){ tono(t, 190, 80, .28, "sawtooth", .18); tono(t, 196, 84, .28, "square", .09); }
    };
  }

  // ---------- Motor ----------
  function preparar(){
    if(ctx) return true;
    const C = window.AudioContext || window.webkitAudioContext;
    if(!C) return false;
    try {
      ctx = new C();
      salida = ctx.createGain(); salida.gain.value = .85;
      const limite = ctx.createDynamicsCompressor();
      salida.connect(limite); limite.connect(ctx.destination);
      efectos = fabricar(ctx, salida);
    } catch(e){ ctx = null; return false; }
    return true;
  }

  function desbloquear(){
    if(!activo || retenido || !preparar()) return;
    if(ctx.state === "suspended" && !document.hidden) ctx.resume().catch(() => {});
    ambiente();
  }

  function tocar(nombre, extra){
    if(!activo || retenido || !ctx || ctx.state !== "running" && ctx.state !== "suspended") return;
    if(document.hidden || !efectos[nombre]) return;
    efectos[nombre](ctx.currentTime + .005, extra);
  }

  // Zumbido de fondo de la terminal, muy bajo, con chirridos sueltos
  function ambiente(){
    if(zumbido || !ctx || !activo) return;
    const g = ctx.createGain(), filtro = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), prof = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(.05, ctx.currentTime + 5);
    filtro.type = "lowpass"; filtro.frequency.value = 210; filtro.Q.value = 7;
    lfo.frequency.value = .09; prof.gain.value = 90;
    lfo.connect(prof); prof.connect(filtro.frequency);
    const voces = [55, 55.45, 110.3].map(f => { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(filtro); o.start(); return o; });
    filtro.connect(g); g.connect(salida); lfo.start();
    zumbido = { g, nodos: voces.concat(lfo) };
    (function chirrido(){
      relojChirrido = setTimeout(() => { if(ctx.state === "running") tocar("dato", Math.random()); chirrido(); }, 4000 + Math.random() * 7000);
    })();
  }

  function callar(){
    clearTimeout(relojChirrido);
    if(!zumbido) return;
    zumbido.nodos.forEach(n => { try { n.stop(); } catch(e){} });
    zumbido.g.disconnect(); zumbido = null;
  }

  function poner(valor){
    activo = !!valor;
    try { localStorage.setItem("zenkai-sonido", activo ? "on" : "off"); } catch(e){}
    if(activo){ desbloquear(); tocar("clic"); }
    else { callar(); if(ctx) ctx.suspend().catch(() => {}); }
  }

  function pausar(valor){
    retenido = !!valor;
    if(!ctx) return;
    if(retenido) ctx.suspend().catch(() => {});
    else if(activo && !document.hidden){ ctx.resume().catch(() => {}); ambiente(); }
  }

  document.addEventListener("visibilitychange", () => {
    if(!ctx || !activo || retenido) return;
    (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });
  // Primer gesto del usuario en cualquier parte
  ["pointerdown", "keydown"].forEach(n => document.addEventListener(n, desbloquear, { capture: true }));

  return { activo: () => activo, poner, pausar, desbloquear, tocar, fabricar, estado: () => ctx ? ctx.state : "sin-crear" };
})();
