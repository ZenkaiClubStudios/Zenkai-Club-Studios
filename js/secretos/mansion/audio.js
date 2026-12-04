// Sonido de la escena de la mansión: recortes de audio + efectos sintetizados,
// colocados en el espacio (audífonos) y con el eco de cada habitación.
const MansionAudio = (function(){
  const RUTA = "assets/audio/mansion/";
  const NOMBRES = ["campanas", "subida-impacto", "persecucion", "acelera", "climax", "golpe-final",
    "panico-lejano", "quejidos", "alarido",
    "vibracion", "resoplido", "grunido-agudo", "humedo", "tras-puerta-1", "tras-puerta-2", "rugido", "respiracion"];
  // eco de cada lugar: [duración en s, brillo (Hz), fuerza]
  const SALAS = { ninguna: [.05, 8000, 0], vestibulo: [1.7, 5200, .9], cocina: [.7, 7000, .8], salon: [.9, 2800, .8],
    pasillo: [2.2, 3600, 1], oficina: [.35, 4500, .6], garaje: [2.1, 6000, 1], escaleras: [1.8, 4800, 1], estrecho: [2.6, 2600, 1] };

  // se descargan al empezar; se decodifican cuando hay contexto de audio
  function descargar(){
    const lista = {};
    NOMBRES.forEach(n => { lista[n] = fetch(RUTA + n + ".mp3").then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); });
    return lista;
  }

  const MANIJA = { parar(){}, vol(){}, mover(){}, filtro(){}, tono(){} };
  const MUDO = new Proxy({ listo: Promise.resolve(), nivel: () => 0 }, { get: (o, k) => k in o ? o[k] : () => MANIJA });

  function crear(c, destino, crudos){
    const al = (a, b) => a + Math.random() * (b - a);
    const dB = v => Math.pow(10, v / 20);
    const ya = () => c.currentTime + .01;

    // ---------- Salida: techo en -3 dB y medidor ----------
    const techo = c.createWaveShaper(), medidor = c.createAnalyser();
    const curva = new Float32Array(2048);
    for(let i = 0; i < curva.length; i++){
      const x = i / (curva.length - 1) * 2 - 1, a = Math.abs(x);
      curva[i] = a < .5 ? x : Math.sign(x) * (.5 + .2 * Math.tanh((a - .5) / .2));
    }
    techo.curve = curva; medidor.fftSize = 1024;
    techo.connect(medidor); medidor.connect(destino);

    // todo pasa por un "grupo": al descartarlo, el silencio es inmediato (eco incluido)
    let grupo = null, ecos = {}, vivos = new Set(), sala = "ninguna";
    function nuevoGrupo(){ grupo = c.createGain(); grupo.connect(techo); ecos = {}; vivos = new Set(); }
    nuevoGrupo();

    function ruidoBuffer(seg){
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * seg), c.sampleRate), d = b.getChannelData(0);
      for(let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }
    const blanco = ruidoBuffer(3);

    function eco(nombre){
      if(!ecos[nombre]){
        const [dur, brillo, fuerza] = SALAS[nombre];
        const n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(2, n, c.sampleRate);
        for(let k = 0; k < 2; k++){
          const d = b.getChannelData(k);
          for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8) * (i < c.sampleRate * .012 ? .2 : 1);
        }
        const conv = c.createConvolver(), f = c.createBiquadFilter(), g = c.createGain();
        conv.buffer = b; f.type = "lowpass"; f.frequency.value = brillo; g.gain.value = fuerza;
        conv.connect(f); f.connect(g); g.connect(grupo);
        ecos[nombre] = conv;
      }
      return ecos[nombre];
    }
    function poner(param, v, t){ param.setValueAtTime(v, t === undefined ? c.currentTime : t); }
    function situar(p, pos, t){
      if(p.positionX){ poner(p.positionX, pos[0], t); poner(p.positionY, pos[1], t); poner(p.positionZ, pos[2], t); }
      else p.setPosition(pos[0], pos[1], pos[2]);
    }
    // cadena común: filtros → volumen → posición → salida y eco
    function cadena(o){
      const entrada = c.createGain(), vol = c.createGain(), nodos = [entrada, vol];
      let punta = entrada, filtro = null, panner = null;
      const meter = n => { punta.connect(n); punta = n; nodos.push(n); };
      [["highpass", o.hp], ["lowpass", o.lp], ["bandpass", o.bp]].forEach(([tipo, f]) => {
        if(!f) return;
        const n = c.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = o.q || .8;
        meter(n); if(tipo === "lowpass") filtro = n;
      });
      if(o.distorsion){
        const s = c.createWaveShaper(), cv = new Float32Array(1024);
        for(let i = 0; i < cv.length; i++) cv[i] = Math.tanh((i / 511.5 - 1) * o.distorsion) / Math.tanh(o.distorsion) * .6;
        s.curve = cv; meter(s);
      }
      vol.gain.value = o.vol === undefined ? 1 : o.vol;
      punta.connect(vol); punta = vol;
      if(o.pos){
        panner = c.createPanner();
        panner.panningModel = "HRTF"; panner.distanceModel = "inverse"; panner.refDistance = 1; panner.rolloffFactor = .75;
        situar(panner, o.pos); meter(panner);
      }
      punta.connect(grupo);
      if(o.eco && sala !== "ninguna"){
        const envio = c.createGain(); envio.gain.value = o.eco; punta.connect(envio); envio.connect(eco(sala)); nodos.push(envio);
      }
      return { entrada, vol, filtro, panner };
    }
    function manija(cad, fuentes){
      const m = {
        parar(seg){
          const t = c.currentTime;
          cad.vol.gain.cancelScheduledValues(t); cad.vol.gain.setValueAtTime(cad.vol.gain.value, t); cad.vol.gain.linearRampToValueAtTime(0, t + (seg || .02));
          fuentes.forEach(f => { try { f.stop(t + (seg || .02) + .02); } catch(e){} });
        },
        vol(v, seg){
          const t = c.currentTime;
          cad.vol.gain.cancelScheduledValues(t); cad.vol.gain.setValueAtTime(cad.vol.gain.value, t); cad.vol.gain.linearRampToValueAtTime(v, t + (seg || .02));
        },
        mover(pos, seg){
          const p = cad.panner;
          if(!p) return;
          if(!p.positionX) return p.setPosition(pos[0], pos[1], pos[2]);
          const t = c.currentTime;
          [p.positionX, p.positionY, p.positionZ].forEach((q, i) => { q.cancelScheduledValues(t); q.setValueAtTime(q.value, t); q.linearRampToValueAtTime(pos[i], t + (seg || .02)); });
        },
        filtro(f, seg){
          if(!cad.filtro) return;
          const t = c.currentTime;
          cad.filtro.frequency.cancelScheduledValues(t); cad.filtro.frequency.setValueAtTime(cad.filtro.frequency.value, t); cad.filtro.frequency.linearRampToValueAtTime(f, t + (seg || .02));
        },
        tono(){}
      };
      return m;
    }
    function registrar(f){ vivos.add(f); f.onended = () => vivos.delete(f); }

    // ---------- Piezas básicas ----------
    function rafaga(t, dur, o){                       // golpe de ruido filtrado
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), cad = cadena({ pos: o.pos, eco: o.eco });
      s.buffer = blanco; s.loop = true; f.type = o.tipo || "bandpass"; f.Q.value = o.q || 1;
      poner(f.frequency, o.f, t); if(o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(o.vol, t + (o.ataque || .003));
      g.gain.exponentialRampToValueAtTime(.0005, t + dur);
      s.connect(f); f.connect(g); g.connect(cad.entrada);
      s.start(t, Math.random() * 2); s.stop(t + dur + .02); registrar(s);
    }
    function nota(t, f0, f1, dur, o){                 // tono con caída
      const s = c.createOscillator(), g = c.createGain(), cad = cadena({ pos: o.pos, eco: o.eco, lp: o.lp, bp: o.bp, q: o.q });
      s.type = o.forma || "sine";
      s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(15, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.vol, t + (o.ataque || .004)); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
      s.connect(g); g.connect(cad.entrada);
      s.start(t); s.stop(t + dur + .02); registrar(s);
    }
    function continuo(fuentes, o){                    // sonido sostenido; devuelve manija
      const cad = cadena(Object.assign({}, o, { vol: 0 }));
      fuentes.forEach(([f, v]) => { const g = c.createGain(); g.gain.value = v; f.connect(g); g.connect(cad.entrada); f.start(ya()); registrar(f); });
      const m = manija(cad, fuentes.map(x => x[0]));
      m.vol(o.vol, o.entra || .02);
      return m;
    }
    const osc = (f, forma) => { const o = c.createOscillator(); o.type = forma || "sine"; o.frequency.value = f; return o; };
    const ruidoLoop = () => { const s = c.createBufferSource(); s.buffer = blanco; s.loop = true; return s; };

    // ---------- Recortes de audio ----------
    const buffers = {};
    const listo = Promise.all(NOMBRES.map(n => Promise.resolve(crudos && crudos[n]).then(datos => {
      if(!datos) return;
      return new Promise(ok => c.decodeAudioData(datos.slice(0), b => { buffers[n] = b; ok(); }, () => ok()));
    })));

    const api = {
      listo, buffers,
      sala(n){ sala = SALAS[n] ? n : "ninguna"; },
      silencio(){ const g = grupo, v = vivos; nuevoGrupo(); g.disconnect(); v.forEach(f => { try { f.stop(); } catch(e){} }); },
      nivel(){
        const d = new Float32Array(medidor.fftSize);
        if(!medidor.getFloatTimeDomainData) return 0;
        medidor.getFloatTimeDomainData(d);
        let p = 0; for(let i = 0; i < d.length; i += 2) p = Math.max(p, Math.abs(d[i]));
        return p;
      },
      // o: db, pos, lp, hp, bp, eco, rate, entra, desde, dur, distorsion, loop
      recorte(nombre, o){
        o = o || {};
        const b = buffers[nombre];
        if(!b) return MANIJA;
        const s = c.createBufferSource(), cad = cadena(Object.assign({}, o, { vol: 0 }));
        s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1;
        s.connect(cad.entrada);
        const t = ya();
        cad.vol.gain.setValueAtTime(o.entra ? 0 : dB(o.db || 0), t);
        if(o.entra) cad.vol.gain.linearRampToValueAtTime(dB(o.db || 0), t + o.entra);
        s.start(t, o.desde || 0); if(o.dur) s.stop(t + o.dur);
        registrar(s);
        return manija(cad, [s]);
      },

      // ---------- Transmisión ----------
      pitido(f, vol){ nota(ya(), f || 1180, f || 1180, .09, { forma: "square", vol: vol || .045 }); },
      pitidoError(vol){ const t = ya(); nota(t, 230, 220, .14, { forma: "square", vol: vol || .13 }); nota(t, 307, 300, .14, { forma: "square", vol: (vol || .13) * .6 }); },
      pitidoGrave(){ const t = ya(); nota(t, 120, 96, .17, { forma: "sawtooth", vol: .2, lp: 1400 }); },
      tecla(){ rafaga(ya(), .018, { f: al(2600, 4200), vol: .05, q: 2 }); },
      chasquido(vol){
        const t = ya(), v = vol || 1;
        rafaga(t, .07, { tipo: "highpass", f: 2200, vol: .45 * v });
        rafaga(t + .035, .03, { f: 5200, vol: .35 * v, q: 4 });
        nota(t, 2400, 80, .09, { forma: "sawtooth", vol: .16 * v });
      },
      zumbidoGrave(vol, entra){
        const a = osc(47), b = osc(94.6), s = osc(47.7, "sawtooth"), f = c.createBiquadFilter();
        f.type = "lowpass"; f.frequency.value = 170; s.connect(f);
        const salida = c.createGain(); f.connect(salida);
        const cad = cadena({ vol: 0 });
        [[a, .5], [b, .22]].forEach(([o, v]) => { const g = c.createGain(); g.gain.value = v; o.connect(g); g.connect(cad.entrada); });
        const gs = c.createGain(); gs.gain.value = .45; salida.connect(gs); gs.connect(cad.entrada);
        [a, b, s].forEach(o => { o.start(); registrar(o); });
        const m = manija(cad, [a, b, s]);
        m.vol(vol, entra || 1);
        m.tono = (factor, seg) => [[a, 47], [b, 94.6], [s, 47.7]].forEach(([o, base]) => {
          const t = c.currentTime;
          o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.linearRampToValueAtTime(base * factor, t + (seg || 1));
        });
        return m;
      },
      estatica(vol, o){
        o = o || {};
        const s = ruidoLoop();
        return continuo([[s, 1]], { vol, hp: o.hp, lp: o.lp, bp: o.bp, q: o.q, pos: o.pos, eco: o.eco, entra: o.entra });
      },

      // ---------- Cámaras ----------
      cctv(){                                                     // relé que cierra y monitor que enciende
        const t = ya();
        rafaga(t, .05, { f: 1500, vol: 1, q: .7 }); nota(t, 130, 38, .22, { vol: .6 });
        rafaga(t + .085, .035, { f: 2700, vol: .75, q: 2 }); nota(t + .09, 620, 610, .12, { forma: "triangle", vol: .12 });
        nota(t + .03, 300, 7800, .3, { vol: .07, ataque: .05 });
      },
      zumbidoCamara(vol, entra){ return continuo([[osc(60), .5], [osc(120), .25], [osc(180), .12], [osc(7350), .012]], { vol, entra: entra || .05 }); },
      cambio(){
        const t = ya();
        rafaga(t, .03, { f: 2100, vol: .55, q: 1.5 }); nota(t, 160, 55, .1, { vol: .3 });
        rafaga(t + .04, .42, { tipo: "highpass", f: 700, vol: .28, ataque: .01 });
      },
      servo(dur, x){                                              // motor de la cámara girando
        const t = ya(), cad = cadena({ pos: [x || 0, .6, -.5], bp: 950, q: 1.6, eco: .25 });
        const o = osc(155, "sawtooth"), lfo = osc(31, "square"), prof = c.createGain(), g = c.createGain();
        o.frequency.setValueAtTime(95, t); o.frequency.linearRampToValueAtTime(172, t + .25);
        o.frequency.setValueAtTime(172, t + dur - .2); o.frequency.linearRampToValueAtTime(80, t + dur);
        prof.gain.value = .05; lfo.connect(prof); prof.connect(g.gain);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.17, t + .08); g.gain.setValueAtTime(.17, t + dur - .08); g.gain.linearRampToValueAtTime(0, t + dur);
        o.connect(g); g.connect(cad.entrada);
        [o, lfo].forEach(n => { n.start(t); n.stop(t + dur + .05); registrar(n); });
        rafaga(t, .03, { f: 1800, vol: .12, q: 3, pos: [x || 0, .6, -.5] });
        rafaga(t + dur, .04, { f: 1200, vol: .18, q: 3, pos: [x || 0, .6, -.5], eco: .3 });
      },
      metalCae(pos){
        let t = ya();
        [[0, 1], [.19, .55], [.31, .35], [.39, .2], [.45, .12]].forEach(([d, v]) => {
          [523, 1381, 2217, 3170].forEach((f, i) => nota(t + d, f * al(.98, 1.02), f * .995, .55 * v + .08 - i * .02, { vol: .36 * v / (i * .5 + 1), pos, eco: .6 }));
          rafaga(t + d, .03, { f: 3800, vol: .75 * v, pos, eco: .6 });
        });
      },
      silla(pos, dur){                                            // arrastre áspero sobre baldosa
        let t = ya();
        const fin = t + dur;
        while(t < fin){
          const d = al(.018, .045);
          rafaga(t, d, { f: al(320, 520), q: 5, vol: al(.5, 1.2), pos, eco: .5 });
          if(Math.random() < .5) nota(t, al(610, 700), al(560, 640), d * 1.5, { forma: "sawtooth", vol: .035, pos, eco: .5, bp: 1100, q: 4 });
          t += d * al(.65, 1.05);
        }
      },
      golpeCristal(pos){ const t = ya(); nota(t, 1740, 1690, .09, { vol: .2, pos, eco: .6 }); rafaga(t, .022, { f: 2600, vol: .5, q: 2, pos, eco: .6 }); nota(t, 190, 120, .07, { vol: .45, pos, eco: .4 }); },
      paso(pos, vol){                                             // pie descalzo y pesado
        const t = ya(), v = vol || 1;
        rafaga(t, .17, { tipo: "lowpass", f: 210, vol: .9 * v, pos, eco: .65 });
        nota(t, 82, 38, .2, { vol: .55 * v, pos, eco: .35 });
        rafaga(t + .012, .035, { f: 1450, vol: .17 * v, q: 1.2, pos, eco: .8 });
      },
      enfoque(){
        let t = ya();
        [[.22, 1200, 1750], [.14, 1750, 1350], [.3, 1350, 2050], [.1, 2050, 1900]].forEach(([d, a, b]) => {
          nota(t, a / 4, b / 4, d, { forma: "sawtooth", vol: .06, bp: 1500, q: 3, ataque: .03 }); rafaga(t + d, .012, { f: 4200, vol: .1, q: 3 }); t += d + .12;
        });
      },
      chisporroteo(dur, vol){ const t = ya(); for(let i = 0; i < dur * 16; i++) rafaga(t + Math.random() * dur, al(.004, .02), { tipo: "highpass", f: al(1800, 6000), vol: al(.08, .35) * (vol || 1) }); },
      unas(pos){ const t = ya(); [0, .13, .25, .36].forEach((d, i) => { rafaga(t + d + al(0, .02), .018, { f: 3100, vol: .2 - i * .02, q: 3, pos, eco: .3 }); nota(t + d, 420, 300, .04, { vol: .07, pos, eco: .3 }); }); },
      crujidoSilla(pos){
        let t = ya();
        for(let i = 0; i < 14; i++){ nota(t, 340 + i * 11 + al(-30, 30), 320 + i * 11, .035, { forma: "sawtooth", vol: .012 + .05 * Math.sin(Math.PI * (i + .5) / 14), pos, bp: 900, q: 4, eco: .3 }); t += .034 + al(0, .012); }
      },
      arrancada(pos){                                             // una cámara que arrancan de la pared
        const t = ya();
        rafaga(t, .24, { f: 420, f1: 3400, q: 3, vol: .5, pos, eco: .6 });
        nota(t + .2, 150, 45, .22, { vol: .45, pos, eco: .5 });
        rafaga(t + .22, .05, { tipo: "highpass", f: 2600, vol: .5, pos, eco: .5 });
        for(let i = 0; i < 9; i++) rafaga(t + .26 + Math.random() * .42, al(.006, .02), { tipo: "highpass", f: al(2500, 7000), vol: al(.1, .35), pos, eco: .4 });
      },
      puertaMetal(pos, vol){
        const t = ya(), v = vol || 1;
        nota(t, 96, 44, .35, { vol: .75 * v, pos, eco: .5 });
        rafaga(t, .1, { tipo: "lowpass", f: 800, vol: .8 * v, pos, eco: .8 });
        [187, 311, 463, 742].forEach((f, i) => nota(t, f * al(.97, 1.03), f * .985, .9 - i * .15, { forma: "triangle", vol: .16 * v / (1 + i * .4), pos, eco: .9 }));
      },
      vidrio(pos){
        const t = ya();
        rafaga(t, .22, { tipo: "highpass", f: 2800, vol: .65, pos, eco: .6 });
        for(let i = 0; i < 34; i++){ const f = al(2100, 8400); nota(t + Math.pow(Math.random(), 1.7) * .85, f, f * .99, al(.025, .12), { vol: al(.015, .085), pos, eco: .6 }); }
      },
      golpeSeco(pos, vol){ const t = ya(), v = vol || 1; nota(t, 68, 27, .45, { vol: .8 * v, pos, eco: .4 }); rafaga(t, .2, { tipo: "lowpass", f: 320, vol: .9 * v, pos, eco: .6 }); },
      arrastre(de, a, dur){                                       // algo pesado y húmedo por el cemento
        const s = ruidoLoop(), lfo = osc(2.3), prof = c.createGain(), pulso = c.createGain();
        pulso.gain.value = .55; prof.gain.value = .45; lfo.connect(prof); prof.connect(pulso.gain); s.connect(pulso);
        const cad = cadena({ lp: 520, pos: de, eco: .45, vol: 0 });
        pulso.connect(cad.entrada);
        [s, lfo].forEach(n => { n.start(ya()); registrar(n); });
        const m = manija(cad, [s, lfo]);
        m.vol(.75, .7); m.mover(a, dur);
        const t = ya(), medio = [(de[0] + a[0]) / 2, de[1], de[2]];
        for(let i = 0; i < dur * 3; i++) nota(t + Math.random() * dur, al(90, 190), 50, al(.05, .13), { vol: al(.05, .16), pos: medio, eco: .4 });
        return m;
      },
      respiroLeve(pos){ const t = ya(); rafaga(t, 1.1, { f: 480, f1: 300, q: 1.8, vol: .035, ataque: .5, pos, eco: .4 }); },
      baranda(pos){ const t = ya(); [392, 1079, 1760, 2630].forEach((f, i) => nota(t, f, f * .99, 1.1 - i * .22, { vol: .2 / (1 + i * .5), pos, eco: .8 })); rafaga(t, .05, { f: 900, vol: .7, pos, eco: .8 }); },
      estruendo(){
        const t = ya();
        rafaga(t, .75, { tipo: "lowpass", f: 3800, f1: 160, vol: 1.3, eco: .5 });
        nota(t, 78, 24, .8, { vol: .9 });
        nota(t, 320, 55, .35, { forma: "sawtooth", vol: .3 });
      },
      toqueCarcasa(vol){                                          // dedo/golpe sobre la propia cámara
        const t = ya(), v = vol || 1;
        nota(t, 168, 74, .3, { vol: .65 * v, pos: [0, .5, -.3] });
        nota(t, 322, 285, .17, { forma: "triangle", vol: .2 * v, pos: [0, .5, -.3] });
        rafaga(t, .016, { f: 1900, vol: .6 * v, pos: [0, .5, -.3] });
      },
      cables(dur){
        const t = ya();
        nota(t, 88, 205, dur, { forma: "sawtooth", vol: .13, bp: 760, q: 8, ataque: dur * .7, pos: [.5, .9, -.5], eco: .3 });
        for(let i = 0; i < 12; i++) rafaga(t + Math.pow(Math.random(), .5) * dur, al(.006, .025), { tipo: "highpass", f: al(2200, 6000), vol: al(.12, .4), pos: [al(-1, 1), .8, -.5] });
      },
      presion(dur){                                               // presión grave que crece sin ruido claro
        const a = osc(33), b = osc(36.4), s = ruidoLoop(), f = c.createBiquadFilter();
        f.type = "lowpass"; f.frequency.value = 95; s.connect(f); const g = c.createGain(); g.gain.value = 2.2; f.connect(g);
        s.start(); registrar(s);
        const cad = cadena({ vol: 0 });
        [[a, .5], [b, .45]].forEach(([o, v]) => { const x = c.createGain(); x.gain.value = v; o.connect(x); x.connect(cad.entrada); o.start(); registrar(o); });
        g.connect(cad.entrada);
        const m = manija(cad, [a, b, s]);
        m.vol(.55, dur);
        return m;
      },
      golpePuerta(pos, vol){ const t = ya(), v = vol || 1; nota(t, 112, 52, .3, { vol: .8 * v, pos, eco: .7 }); rafaga(t, .09, { tipo: "lowpass", f: 900, vol: .9 * v, pos, eco: .9 }); nota(t, 260, 190, .12, { forma: "triangle", vol: .2 * v, pos, eco: .7 }); },
      soporte(dur){                                               // el soporte metálico cediendo
        let t = ya();
        const fin = t + dur;
        while(t < fin){ nota(t, al(190, 260), al(150, 210), al(.06, .16), { forma: "sawtooth", vol: al(.05, .13), bp: 1300, q: 7, pos: [al(-.8, .8), .8, -.4] }); t += al(.09, .24); }
      },
      impactoLente(){
        const t = ya();
        rafaga(t, .14, { tipo: "highpass", f: 1500, vol: 1.1 });
        nota(t, 120, 30, .5, { vol: 1 });
        for(let i = 0; i < 14; i++){ const f = al(2400, 7600); nota(t + Math.random() * .2, f, f * .98, al(.02, .09), { vol: al(.04, .14) }); }
      },
      ruidoFinal(){                                               // 0,2 s de ruido blanco
        const t = ya(), s = ruidoLoop(), g = c.createGain();
        g.gain.setValueAtTime(.42, t); g.gain.setValueAtTime(.42, t + .19); g.gain.linearRampToValueAtTime(0, t + .2);
        s.connect(g); g.connect(grupo); s.start(t); s.stop(t + .2); registrar(s);
      }
    };
    return api;
  }

  return { NOMBRES, descargar, crear, MUDO };
})();
