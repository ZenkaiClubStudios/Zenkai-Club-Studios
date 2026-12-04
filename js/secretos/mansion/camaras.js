// Fase 6: el registro de las 9 cámaras, el informe automático y «señal perdida».
// Cada cámara es una función con su línea de tiempo: [segundo, qué pasa].
const MansionCamaras = (function(){
  const NOMBRES = ["ENTRADA PRINCIPAL", "COCINA", "SALÓN PRINCIPAL", "PASILLO INFERIOR", "HABITACIÓN DE SEGURIDAD", "GARAJE", "ESCALERAS", "PASILLO SUPERIOR", "ÚLTIMO DISPOSITIVO ACTIVO"];
  const SALAS = [["entrada", "vestibulo"], ["cocina", "cocina"], ["salon", "salon"], ["pasillo", "pasillo"], ["oficina", "oficina"], ["garaje", "garaje"], ["escaleras", "escaleras"], ["bloqueada", "pasillo"], ["estrecho", "estrecho"]];
  const HORAS = [1, 19, 64, 107, 133, 176, 211, 242, 278];   // segundo del registro en que entra cada una
  const al = (a, b) => a + Math.random() * (b - a);
  const tramo = (t, desde, hasta) => Math.max(0, Math.min(1, (t - desde) / (hasta - desde)));
  const hora = s => [0, Math.floor(s / 60), Math.floor(s % 60)].map(n => String(n).padStart(2, "0")).join(":");
  function crear(etiqueta, clase, texto){
    const e = document.createElement(etiqueta);
    if(clase) e.className = clase;
    if(texto) e.textContent = texto;
    return e;
  }

  async function recorrer(esc){
    const tope = esc.dormir(6); tope.catch(() => {});        // por si la conexión es lenta: no esperar de más
    await Promise.race([esc.audio.listo, tope]);
    const cam = crear("div", "mz-cam");
    cam.innerHTML = '<div class="mz-marco"><canvas></canvas><div class="mz-movs"></div></div>' +
      '<header><span class="mz-rec">[REC ●]</span><b>[REGISTRO DE SEGURIDAD — MANSIÓN / SISTEMA DE VIGILANCIA]</b><small>[MODO: VISIÓN NOCTURNA (IR) — AUDIO MONO COMPRIMIDO]</small></header>' +
      '<div class="mz-rotulo"></div><div class="mz-centro"></div>' +
      '<footer><p><time></time> — <span></span></p><div class="mz-medidor"><em>AUDIO</em>' + "<i></i>".repeat(18) + "</div>" +
      "<ol>" + NOMBRES.map((n, i) => "<li>0" + (i + 1) + "</li>").join("") + "</ol></footer>";
    esc.raiz.appendChild(cam);
    const $ = s => cam.querySelector(s);
    const vista = MansionVista.crear($("canvas"));
    const movs = $(".mz-movs"), rotulo = $(".mz-rotulo"), centro = $(".mz-centro"), reloj = $("time"), nombre = $("footer p span");
    const barras = [...cam.querySelectorAll(".mz-medidor i")], tira = [...cam.querySelectorAll("ol li")];
    let s = MansionVista.limpio(), base = 0, sonando = [], zumbido = null;
    const A = () => esc.audio;                                // puede activarse o no según el usuario
    const calmo = esc.calmo;

    // dibujo y medidor de audio, a cada fotograma
    let antes = 0, nivel = 0;
    (function pintar(ahora){
      if(!cam.isConnected) return;
      if(!s.fps || ahora - antes > 1000 / s.fps){ antes = ahora; vista.pintar(s); }
      nivel = Math.max(A().nivel(), nivel * .88);
      const prendidas = Math.round(Math.max(0, (20 * Math.log10(nivel + 1e-6) + 62) / 60) * barras.length);
      barras.forEach((b, i) => b.classList.toggle("on", i < prendidas));
      requestAnimationFrame(pintar);
    })(0);

    function movimiento(x, y, w, h){
      const m = crear("div", "mz-mov", "[MOVIMIENTO DETECTADO]");
      Object.assign(m.style, { left: x + "%", top: y + "%", width: w + "%", height: h + "%" });
      movs.appendChild(m);
      return m;
    }
    const sinMovimiento = () => movs.replaceChildren();
    function aviso(texto, clase){ centro.appendChild(crear("p", clase || "", texto)); }
    function pantallaError(num, texto, pos){
      s.negro = true; sinMovimiento(); rotulo.textContent = ""; centro.replaceChildren(); aviso(texto, "error");
      A().arrancada(pos);
      tira[num - 1].className = "caida";
    }
    const guardar = h => { sonando.push(h); return h; };
    const soltar = () => { sonando.splice(0).forEach(h => h.parar(.04)); };

    // entra una cámara: rótulo sobre negro que dice dónde estamos y luego la imagen, apenas visible
    function preparar(num, o){
      o = o || {};
      s = MansionVista.limpio();
      s.sala = SALAS[num - 1][0]; s.camara = num; s.estable = 0;
      A().sala(SALAS[num - 1][1]);
      base = HORAS[num - 1];
      reloj.textContent = hora(base); nombre.textContent = "CÁMARA 0" + num + " | " + NOMBRES[num - 1];
      centro.replaceChildren(); sinMovimiento();
      rotulo.innerHTML = "<small>" + hora(base) + "</small><b>CÁMARA 0" + num + "</b><span>" + NOMBRES[num - 1] + "</span>";
      tira.forEach((li, i) => { if(li.className !== "caida") li.className = i === num - 1 ? "activa" : ""; });
      if(!zumbido && !o.sinZumbido){ zumbido = A().zumbidoCamara(.034, .1); }
    }
    // línea de tiempo de una cámara, con su reloj y la aparición de la imagen
    function filmar(seg, eventos, cuadro, o){
      o = o || {};
      const desde = o.rotulo === undefined ? 1.35 : o.rotulo;
      return esc.linea(seg, eventos, t => {
        reloj.textContent = hora(base + t);
        rotulo.style.opacity = 1 - tramo(t, desde, desde + .35);
        s.estable = tramo(t, desde, desde + (o.aparece || .6));
        if(cuadro) cuadro(t);
      });
    }
    async function cambiar(){
      soltar(); sinMovimiento(); rotulo.textContent = "";
      s.negro = false; s.sala = "bloqueada"; s.ruido = .55; s.estable = 0;
      centro.replaceChildren(); aviso("[CAMBIANDO DE CÁMARA...]", "cambio");
      A().cambio();
      await esc.dormir(.75);
      centro.replaceChildren();
    }
    const quitarZumbido = () => { if(zumbido){ zumbido.parar(.03); zumbido = null; } };
    function sacudir(t, desde, fuerza){                       // temblor corto de la imagen tras un golpe
      const k = 1 - tramo(t, desde, desde + .35);
      if(t >= desde && k > 0 && !calmo) s.panX = al(-1, 1) * fuerza * k;
    }

    // ---------- Las nueve cámaras ----------
    async function camara1(){
      preparar(1, { sinZumbido: true });
      A().cctv();                                             // encendido de golpe
      zumbido = A().zumbidoCamara(.038, .05);
      A().recorte("campanas", { db: -12.5 });                 // campanadas y tictac lejanos; sigue sonando en la cocina
      await filmar(11.4, [[5.6, () => A().servo(1.5, -.5)], [8.6, () => A().servo(1.5, .5)]], t => {
        const k = tramo(t, 0, 3);
        s.ruido = .5 - .41 * k; s.desfase = calmo ? 0 : (1 - k) * 26;
        s.panX = -17 * tramo(t, 5.6, 7.1) + 17 * tramo(t, 8.6, 10.1);
      }, { rotulo: 2.3, aparece: 1 });
    }
    async function camara2(){
      preparar(2);
      let caja = null;
      await filmar(10.85, [
        [1.5, () => { caja = movimiento(72, 52, 18, 30); A().pitido(1500, .03); }],
        [2.9, sinMovimiento],
        [3.9, () => A().metalCae([3.2, -1, 1.2])],
        [4.8, () => zumbido && zumbido.vol(.012, .3)],
        [5.7, () => A().silla([-2.6, -1, -1.2], 2.1)],        // las sillas de la imagen no se mueven
        [8.05, () => { A().recorte("subida-impacto", { db: -5 }); zumbido && zumbido.vol(.034, 1); }]
      ], t => {
        s.barrido = t < .85 ? t / .85 : null;
        if(caja) caja.style.visibility = Math.floor(t * 6) % 2 ? "hidden" : "visible";
        s.desfase = t > 9.9 && !calmo ? tramo(t, 9.9, 10.8) * 22 : 0;
      }, { rotulo: 1, aparece: .4 });
    }
    async function camara3(){
      preparar(3);
      let tele, gritos, voz;
      await filmar(13.6, [
        [0, () => { tele = guardar(A().estatica(.02, { hp: 2600, pos: [-3, 0, -6], eco: .5 })); }],
        [.9, () => { gritos = guardar(A().recorte("panico-lejano", { db: 0, hp: 260, lp: 1700, pos: [4, 0, -2.5], eco: .8 })); }],
        [5.8, () => { voz = guardar(A().recorte("panico-lejano", { db: 2, rate: .45, desde: 6.5, dur: 4.6, lp: 720, distorsion: 2.5, pos: [-3, .3, -4], eco: .8, entra: .6 })); }],
        [10.7, () => A().golpeCristal([3.4, .3, -1.4])],
        [11.15, () => A().golpeCristal([3.4, .3, -1.4])],
        [11.6, () => A().golpeCristal([3.4, .3, -1.4])],
        [11.9, () => { [tele, gritos, voz].forEach(h => h.parar(.01)); zumbido && zumbido.vol(0, .01); }],   // la tele se corta en seco
        [12.45, () => zumbido && zumbido.vol(.034, .1)]
      ]);
    }
    async function camara4(){
      preparar(4);
      const pasos = [[1.7, -2.2, 1], [2.9, -3.4, .95], [4.1, -5, .9], [5.4, -7, .8], [6.7, -9.5, .7], [8, -13, .55]];
      await filmar(14.6, pasos.map(([t, z, v], i) => [t, () => A().paso([i % 2 ? .35 : -.35, -1.4, z], v * 1.25)]).concat([
        [9, () => A().enfoque()],
        [10.9, () => { A().recorte("vibracion", { db: -2 }); A().chisporroteo(3.2, .75); }]     // pegado al micrófono, sin eco
      ]), t => {
        s.lineas = true; s.ruido = .11;
        s.foco = tramo(t, 9, 10.4);
        s.enfoque = t > 9 && t < 10.6 ? Math.abs(Math.sin((t - 9) * 6)) * (1 - tramo(t, 10.2, 10.6)) : 0;
        s.panX = calmo ? 0 : Math.sin(t * 31) * (t > 10.9 && t < 14 ? 3 : .8);
        s.desfase = t > 10.9 && t < 14 && !calmo ? al(0, 9) : 0;
      });
    }
    async function camara5(){
      preparar(5);
      const agudo = A().estatica(.17, { hp: 3200 });
      let cortado = false;
      const silla = () => { const a = s.silla; A().crujidoSilla([Math.sin(a) * 1.3, -.8, -1.6 + Math.cos(a) * .6]); };
      await filmar(15.2, [
        [.38, () => agudo.parar(.01)],
        [1.1, silla], [3.9, silla], [6.8, silla], [9.7, silla],
        [1.9, () => A().recorte("respiracion", { db: -9 })],   // muy bajo y pegado al micrófono
        [2.7, () => A().unas([1.6, -.6, .7])], [4.1, () => A().unas([1.7, -.6, .7])], [5.2, () => A().unas([1.5, -.6, .8])],
        [11.75, () => { A().silencio(); zumbido = null; cortado = true; }],                      // la sombra corta el audio
        [12.9, () => pantallaError(5, "[ERROR: DISPOSITIVO DESCONECTADO]", [.5, .3, -.8])]
      ], t => {
        s.silla = t * .42;
        s.sombra = t > 11.55 && t < 12 ? tramo(t, 11.55, 12) : null;
        if(cortado && t > 12 && t < 12.9) s.negro = true;
      }, { rotulo: .9, aparece: .3 });
    }
    async function camara6(){
      preparar(6);
      const golpes = [[1.5, 1], [2.15, 1.15], [2.6, .9], [3.35, 1.3]];
      await filmar(28.6, golpes.map(([t, v]) => [t, () => A().puertaMetal([-3.2, 0, -2.6], v)]).concat([
        [4.1, () => A().vidrio([-1.6, .4, -2.4])],
        [5, () => guardar(A().recorte("quejidos", { db: 2, lp: 780, pos: [2.2, -.5, 2.6], eco: .8 }))],     // detrás de una pared
        [16, () => A().golpeSeco([1.4, -1.5, 1.8], 1.15)],
        [17.8, () => guardar(A().recorte("humedo", { db: -6, pos: [-1.4, -1, -1.8], eco: .35 }))],
        [18.2, () => guardar(A().arrastre([-3, -1.4, -2], [2.6, -1.4, -.8], 5))],
        [24.2, () => A().respiroLeve([.9, -.4, -1])], [25.6, () => A().respiroLeve([.8, -.4, -.9])],
        [26.8, () => { soltar(); pantallaError(6, "[ERROR: PÉRDIDA DE CONEXIÓN]", [-.8, .4, -.6]); }]
      ]), t => {
        if(s.negro) return;
        s.inclinacion = .35; s.panX = 0;
        golpes.forEach(([g]) => sacudir(t, g, 11));
        sacudir(t, 16, 8);
      });
    }
    async function camara7(){
      preparar(7);
      A().recorte("persecucion", { db: -6 });                  // el tictac marca la persecución
      const lentos = [1.02, 2.07, 3.1, 4.13, 5.17];
      const rapidos = [6.2, 6.7, 7.15, 7.52, 7.86, 8.15, 8.4, 8.52, 8.72, 8.82, 9.0, 9.1, 9.25, 9.36, 9.5, 9.58, 9.7, 9.78];
      const pasos = lentos.concat(rapidos);
      const eventos = pasos.map((t, i) => [t, () => {
        const k = i / pasos.length;
        A().paso([al(-.8, .8), -4 + k * 3.2, -6 + k * 4.5], .75 + k * .6);
        if(i > 1){ sinMovimiento(); movimiento(al(22, 55), al(70, 88) - k * 62, al(16, 30), al(12, 22)); }
      }]);
      await filmar(14.1, eventos.concat([
        [9.95, sinMovimiento],
        [10.15, () => A().baranda([-2, -.8, -2])],
        [10.95, () => A().baranda([-1.2, .7, -1.2])],
        [11.95, () => { A().estruendo(); A().recorte("grunido-agudo", { db: -1, distorsion: 2.5 }); }],
        [13.35, () => pantallaError(7, "[DISPOSITIVO FUERA DE LÍNEA]", [.7, .5, -.7])]
      ]), t => {
        if(s.negro) return;
        s.fps = 6; s.lineas = true; s.ruido = t > 12.85 ? 1 : .13;      // el último cuadro es ruido blanco
        s.panX = 0; sacudir(t, 10.15, 7); sacudir(t, 10.95, 10); sacudir(t, 11.95, 26);
        s.desfase = t > 11.95 && !calmo ? 30 : 0;
      }, { rotulo: .8, aparece: .25 });
    }
    async function camara8(){
      preparar(8);
      A().recorte("acelera", { db: -7 });
      guardar(A().estatica(.018, { hp: 1200 }));
      await filmar(9.5, [
        [1.55, () => A().toqueCarcasa(.7)],
        [3.35, () => A().toqueCarcasa(1.2)],
        [4.6, () => A().recorte("resoplido", { db: -1 })],     // pegado al micrófono
        [5.7, () => { A().chisporroteo(2.3, 1); A().cables(2.3); }],
        [7.85, () => guardar(A().estatica(.2, { hp: 500 }))],
        [8.15, () => { soltar(); quitarZumbido(); pantallaError(8, "[ERROR CRÍTICO: CONEXIÓN INTERRUMPIDA]", [0, .6, -.5]); }]
      ], t => { if(!s.negro){ s.ruido = t > 7.85 ? .9 : .07; } }, { rotulo: 1.1 });
    }
    // las que quedaban se van apagando, una por una, a lo lejos
    async function arrancarResto(){
      centro.replaceChildren(); s.negro = true;
      const donde = [[-7, .5, -5], [7, 0, -4], [-4, 1, 6], [3, -.5, -9]];
      A().sala("pasillo");
      await esc.linea(3.1, donde.map((p, i) => [.45 + i * .62, () => { A().arrancada(p); tira[i].className = "caida"; }]));
    }
    async function camara9(){
      A().silencio(); zumbido = null;
      preparar(9, { sinZumbido: true });                       // silencio absoluto: ni el zumbido
      let uno, dos, presion, rugido, grito, multiplicar = 0;
      await filmar(22.25, [
        [6.2, () => { uno = A().recorte("tras-puerta-1", { db: -13, lp: 480, pos: [0, 0, -5], eco: .8, entra: 1.6 }); }],
        [8, () => uno.vol(.5, 1.6)],
        [9.5, () => { dos = A().recorte("tras-puerta-2", { db: -5, lp: 760, pos: [0, 0, -4], eco: .8, entra: .7 }); }],
        [10, () => { presion = A().presion(6); }],
        [13.5, () => { s.puerta = .13; }],
        [13.75, () => A().recorte("climax", { db: 0 })],
        [15.9, () => { A().golpePuerta([0, 0, -3.6], 1); s.puerta = .2; }],
        [17.6, () => A().golpePuerta([0, 0, -3], 1.35)],
        [18.6, () => A().soporte(2.6)],
        [19.2, () => { rugido = A().recorte("rugido", { db: 3, distorsion: 3 }); }],
        [20.1, () => { grito = A().recorte("alarido", { db: 1, distorsion: 7 }); }],
        [21.95, () => { A().impactoLente(); A().recorte("golpe-final", { db: 0 }); }]
      ], t => {
        s.ruido = .05 + .1 * tramo(t, 19, 21.9);
        s.desfase = !calmo && t > 13.2 && t < 13.55 ? 55 : (t > 20.3 && !calmo ? 24 : 0);
        if(t > 17.6) s.puerta = .2 + .8 * tramo(t, 17.6, 17.9);
        s.panX = 0; sacudir(t, 15.9, 13); sacudir(t, 17.6, 18);
        if(t > 17.65 && t < 21.9 && t - multiplicar > (calmo ? .9 : .11)){        // el marco rojo se multiplica
          multiplicar = t;
          movimiento(al(0, 68), al(4, 70), al(18, 36), al(14, 30)).classList.add("rojo");
        }
        s.inclinacion = (calmo ? .12 : .4) * tramo(t, 18.6, 21.8);
        s.bloques = tramo(t, 20.5, 21.9);
        s.impacto = t > 21.9 ? .05 + tramo(t, 21.9, 22.1) : 0;
      }, { rotulo: 1.4 });
      [uno, dos, presion, rugido, grito].forEach(h => h && h.parar(.03));
      s.negro = true; sinMovimiento(); centro.replaceChildren(); rotulo.textContent = "";
      await esc.linea(3.9, [
        [.75, () => aviso("[ERROR]", "error")], [1.3, () => aviso("[ERROR]", "error")],
        [1.85, () => { aviso("[ERROR: DISPOSITIVO DESTRUIDO]", "error"); tira[8].className = "caida"; }]
      ]);
      await esc.dormir(3);                                     // tres segundos de silencio total
    }

    // ---------- Informe automático, ruido blanco y señal perdida ----------
    async function informe(){
      cam.remove();
      const hoja = crear("div", "mz-informe"), cuerpo = crear("div");
      hoja.appendChild(cuerpo); esc.raiz.appendChild(hoja);
      A().silencio();
      async function renglon(texto, o){
        o = o || {};
        const p = crear("p", o.clase || "");
        const marca = document.createTextNode(""), cursor = crear("span", "mz-cursor fijo", "█");
        p.append(marca, cursor); cuerpo.appendChild(p);
        cuerpo.scrollTop = cuerpo.scrollHeight;
        const total = texto.length * (o.vel || .024);
        await esc.cuadros(total, k => { marca.data = texto.slice(0, Math.ceil(k * texto.length)); cuerpo.scrollTop = cuerpo.scrollHeight; });
        await esc.dormir(o.despues === undefined ? .38 : o.despues);
        cursor.remove();
      }
      await renglon("[SISTEMA DE VIGILANCIA — INFORME AUTOMÁTICO]", { clase: "titulo", despues: .9 });
      await renglon("Estado de cámaras: 0/9 disponibles.");
      await renglon("Estado de audio: Sin respuesta.");
      await renglon("Estado de red: Conexión interrumpida.");
      await renglon("Último registro recibido: 00:05:09.");
      await renglon("Causa de desconexión: Desconocida.", { despues: .8 });
      await renglon("...", { vel: .45, despues: .9 });
      await renglon("ADVERTENCIA:", { clase: "rojo", despues: .5 });
      await renglon("Se ha detectado actividad no autorizada dentro de las instalaciones.", { despues: .55 });
      await renglon("No se recomienda ingresar al recinto.", { despues: .55 });
      await renglon("No se recomienda intentar restablecer la conexión.", { despues: 1.3 });
      await renglon("SI PUEDE VER ESTA TRANSMISIÓN, ABANDONE EL ÁREA INMEDIATAMENTE.", { clase: "rojo grande", vel: .05, despues: 4 });

      // corte seco: 0,2 s de ruido blanco y apagado total
      hoja.remove();
      const blanco = crear("canvas", "mz-blanco");
      blanco.width = 240; blanco.height = 150;
      esc.raiz.appendChild(blanco);
      const x = blanco.getContext("2d"), img = x.createImageData(240, 150);
      const llenar = () => { const d = img.data; for(let i = 0; i < d.length; i += 4){ d[i] = d[i + 1] = d[i + 2] = Math.random() * (calmo ? 90 : 255); d[i + 3] = 255; } x.putImageData(img, 0, 0); };
      llenar(); A().ruidoFinal();
      await esc.cuadros(.2, llenar);
      blanco.remove();
      await esc.dormir(1.6);
      esc.raiz.appendChild(crear("div", "mz-perdida", "[SEÑAL PERDIDA.]"));
      await esc.dormir(4.2);
    }

    await camara1();
    await cambiar(); await camara2();
    await cambiar(); await camara3();
    await cambiar(); await camara4();
    await cambiar(); await camara5();
    await cambiar(); await camara6();
    await cambiar(); await camara7();
    await cambiar(); await camara8();
    await arrancarResto();
    await camara9();
    await informe();
  }

  return { recorrer, NOMBRES };
})();
