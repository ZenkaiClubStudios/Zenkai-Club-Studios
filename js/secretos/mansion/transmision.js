// Fases 1 a 5: las ventanas que invaden la página y la transmisión de Sam.
// Las frases y las pausas (en segundos) están en consola(): se editan ahí mismo.
const MansionTransmision = (function(){
  const al = (a, b) => a + Math.random() * (b - a);
  function crear(etiqueta, clase, texto){
    const e = document.createElement(etiqueta);
    if(clase) e.className = clase;
    if(texto) e.textContent = texto;
    return e;
  }

  // ================= Fase 1: la página sigue viva mientras brotan las ventanas =================
  const BROTES = [
    ["ADVERTENCIA", ["> ACTIVIDAD NO AUTORIZADA.", "> CONTENIDO CLASIFICADO.", "> NO SE RECOMIENDA CONTINUAR."]],
    ["TRANSMISIÓN INTERCEPTADA", ["> USUARIO: DESCONOCIDO", "> ADVERTENCIA: TRANSMISIÓN INTERCEPTADA.", "> RASTREANDO ORIGEN..."]],
    ["SEÑAL ENTRANTE", ["> ORIGEN: DESCONOCIDO.", "> NUEVA SEÑAL DETECTADA.", "> INICIANDO CONEXIÓN..."]]
  ];

  async function invasion(esc){
    const zona = crear("div", "mz-ventanas"), bloqueo = crear("div", "mz-bloqueo");
    document.body.appendChild(zona);
    esc.alLimpiar(() => { zona.remove(); document.documentElement.classList.remove("mz-sincursor"); });

    function ventana(titulo, lineas){
      const v = crear("aside", "mz-ventana");
      v.innerHTML = "<header></header><div></div>";
      v.querySelector("header").textContent = "▮ " + titulo;
      zona.appendChild(v);
      const cuerpo = v.querySelector("div");
      const decir = t => cuerpo.appendChild(crear("p", /ADVERTENCIA|NO SE RECOMIENDA/.test(t) ? "alerta" : "", t));
      lineas.forEach(decir);
      return { v, cuerpo, decir };
    }

    // primera ventana, en una esquina de arriba
    const uno = ventana("CONSOLA DE COMANDOS — SISTEMA DE TRANSMISIÓN", []);
    uno.v.classList.add("esq-1");
    esc.audio.pitido(980, .05);
    if(!esc.conSonido()){
      const b = crear("button", "mz-audio", "▶ activar audio de la transmisión");
      b.type = "button";
      b.addEventListener("click", () => { esc.activarSonido(); esc.audio.pitido(); b.remove(); });
      uno.v.appendChild(b);
    }
    const textos = ["> INICIANDO CONEXIÓN...", "> CONEXIÓN ESTABLECIDA.", "> USUARIO: DESCONOCIDO", "> ADVERTENCIA: TRANSMISIÓN INTERCEPTADA.",
      "> ADVERTENCIA: CONTENIDO CLASIFICADO.", "> ADVERTENCIA: NO SE RECOMIENDA CONTINUAR.", "> SISTEMA: EL GUERRERO MALDITO — SAM."];
    await esc.linea(3.4, [.35, .8, 1.25, 1.75, 2.25, 2.75, 3.4].map((t, i) => [t, () => { uno.decir(textos[i]); esc.audio.tecla(); }]));
    await esc.dormir(5);                                       // aparente normalidad

    ventana("TRANSMISIÓN INTERCEPTADA", ["> SEÑAL ENTRANTE...", "> ORIGEN: DESCONOCIDO."]).v.classList.add("esq-2");
    esc.audio.pitido(1180, .055);
    await esc.dormir(3);
    ventana("TRANSMISIÓN INTERCEPTADA", ["> NO CIERRE LA CONEXIÓN.", "> SEÑAL ENTRANTE..."]).v.classList.add("esq-3");
    esc.audio.pitido(1320, .06);
    await esc.dormir(.45);

    // brotan una tras otra, cada vez más rápido, hasta tapar la vista
    const columnas = window.innerWidth < 700 ? 2 : 4, filas = window.innerWidth < 700 ? 7 : 6;
    const celdas = [];
    for(let f = 0; f < filas; f++) for(let k = 0; k < columnas; k++) celdas.push([k, f]);
    celdas.sort(() => Math.random() - .5);
    const total = Math.min(26, celdas.length + 6), eventos = [];
    for(let i = 0; i < total; i++){
      const t = 2.5 * (1 - Math.pow(1 - i / total, 1.9));       // intervalos cada vez más cortos
      eventos.push([t, () => {
        const [titulo, frases] = BROTES[i % BROTES.length];
        const [k, f] = celdas[i % celdas.length];
        const v = ventana(titulo, [frases[Math.floor(Math.random() * frases.length)], frases[(i + 1) % frases.length]]).v;
        v.classList.add("brote");
        const ancho = v.offsetWidth, alto = v.offsetHeight;
        v.style.left = Math.max(4, Math.min(window.innerWidth - ancho - 4, (k + .5) / columnas * window.innerWidth - ancho / 2 + al(-50, 50))) + "px";
        v.style.top = Math.max(4, Math.min(window.innerHeight - alto - 4, (f + .5) / filas * window.innerHeight - alto / 2 + al(-30, 30))) + "px";
        esc.audio.pitido(1000 + i * 55, .045 + i * .0015);
        if(i === Math.floor(total * .45)){ zona.prepend(bloqueo); document.documentElement.classList.add("mz-sincursor"); }
      }]);
    }
    await esc.linea(2.75, eventos);

    // corte seco: todo desaparece de golpe
    esc.audio.silencio();
    esc.audio.chasquido(.8);
    zona.remove();
    document.documentElement.classList.remove("mz-sincursor");
    esc.tomarControl();
  }

  // ================= Fases 2 a 5: la consola =================
  const RITMOS = { duda: [95, 170], normal: [48, 66], apurado: [34, 50], ansioso: [24, 38], lento: [105, 150], ultimo: [150, 230] };

  async function consola(esc){
    const negro = crear("div", "mz-negro");
    negro.innerHTML = '<canvas class="mz-grano" width="200" height="120"></canvas><div class="mz-zoom"><section class="mz-consola">' +
      '<header>CONSOLA DE COMANDOS — SISTEMA DE TRANSMISIÓN</header><div class="mz-log" aria-live="polite"></div></section></div>';
    esc.raiz.appendChild(negro);
    const zoom = negro.querySelector(".mz-zoom"), caja = negro.querySelector(".mz-consola"), log = negro.querySelector(".mz-log");
    const cursor = crear("span", "mz-cursor", "█");
    const vacia = crear("p"); vacia.appendChild(cursor); log.appendChild(vacia);

    // grano tenue
    const grano = negro.querySelector(".mz-grano"), pincel = grano.getContext("2d"), imagen = pincel.createImageData(200, 120);
    let antes = 0;
    (function moler(ahora){
      if(!grano.isConnected) return;
      if(ahora - antes > (esc.calmo ? 400 : 70) && +grano.style.opacity > 0){
        antes = ahora;
        const d = imagen.data;
        for(let i = 0; i < d.length; i += 4){ d[i] = d[i + 1] = d[i + 2] = Math.random() * 255; d[i + 3] = 255; }
        pincel.putImageData(imagen, 0, 0);
      }
      requestAnimationFrame(moler);
    })(0);
    const ponerGrano = v => { grano.style.opacity = v; };

    function acercar(escala, seg, curva){
      if(esc.calmo) return;                                     // con FX apagado no hay acercamiento
      zoom.style.transition = "transform " + seg + "s " + (curva || "linear");
      zoom.style.transform = "scale(" + escala + ")";
    }
    function renglon(clase){
      if(vacia.isConnected) vacia.remove();
      const p = crear("p", clase);
      log.appendChild(p);
      while(log.children.length > 40) log.firstElementChild.remove();
      return p;
    }
    function instantaneo(texto, clase){
      const p = renglon(clase);
      p.append("> " + texto, cursor);
      return p;
    }
    const sistema = (...textos) => { textos.forEach(t => instantaneo(t, "sis")); esc.audio.pitido(760, .018); };
    const error = (texto, clase) => instantaneo(texto, "err" + (clase ? " " + clase : ""));

    // escribe letra a letra; "pausas" permite detenerse en un punto exacto
    async function escribir(p, texto, ritmo, o){
      o = o || {};
      const [a, b] = RITMOS[ritmo];
      const marca = document.createTextNode("");
      p.append(marca, cursor);
      const tiempos = [];
      let t = 0;
      for(let i = 0; i < texto.length; i++){
        t += al(a, b);
        if(ritmo === "duda" && texto[i - 1] === " " && Math.random() < .5) t += al(220, 480);
        if(o.pausa && i === o.pausa[0]) t += o.pausa[1] * 1000;
        tiempos.push(t);
      }
      let n = 0, ultimaTecla = 0;
      cursor.classList.add("fijo");
      await esc.cuadros(t / 1000, (k, ms) => {
        let cambio = false;
        while(n < tiempos.length && ms >= tiempos[n]){ n++; cambio = true; }
        // durante la pausa exacta el cursor parpadea
        const detenido = o.pausa && n === o.pausa[0];
        cursor.classList.toggle("fijo", !detenido);
        if(cambio){
          marca.data = texto.slice(0, n);
          if(o.alAvanzar) o.alAvanzar();
          if(!o.mudo && texto[n - 1] !== " " && ms - ultimaTecla > 45){ ultimaTecla = ms; esc.audio.tecla(); }
        }
      });
      marca.data = texto;
      cursor.classList.remove("fijo");
    }
    async function dice(texto, ritmo, o){
      o = o || {};
      const p = renglon("voz" + (o.clase ? " " + o.clase : ""));
      p.append("> " + (o.sam ? "SAM: " : ""));
      await escribir(p, texto, ritmo || "normal", o);
      await esc.dormir(o.despues === undefined ? .55 : o.despues);
      return p;
    }
    const sam = (texto, ritmo, o) => dice(texto, ritmo, Object.assign({ sam: true }, o));
    const efecto = (clase, ms) => { caja.classList.remove(clase); void caja.offsetWidth; caja.classList.add(clase); if(ms) esc.luego(ms / 1000, () => caja.classList.remove(clase)); };

    // ---------- Fase 2: primer contacto (zoom 100 % → 108 %) ----------
    let zumbido = esc.audio.zumbidoGrave(.032, 2);
    getComputedStyle(zoom).transform;                           // fija el punto de partida (100 %)
    acercar(1.08, 21);
    await esc.dormir(1.5);
    sistema("NUEVA SEÑAL DETECTADA.", "ORIGEN: DESCONOCIDO.");
    await esc.dormir(.5);
    await dice("¿HAY ALGUIEN AHÍ?", "duda", { despues: 0 });
    await esc.dormir(2);

    esc.audio.pitidoError(); error("ERROR: MENSAJE NO RECONOCIDO.");
    await esc.dormir(.6);
    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.35);
    await dice("POR FAVOR...", "duda", { despues: 0 });
    await esc.dormir(1.5);

    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.35);
    await dice("NO SÉ CUÁNTO TIEMPO LLEVO AQUÍ.", "normal", { despues: 0 });
    await esc.dormir(1.2);

    sistema("NUEVA SEÑAL DETECTADA.");
    await dice("¿PUEDEN ESCUCHARME?", "ansioso", { despues: .2 });
    await dice("¿HAY ALGUIEN RECIBIENDO ESTO?", "ansioso", { despues: .7 });

    efecto("alerta", 700);                                      // el sistema intenta retomar el control
    for(let i = 0; i < 3; i++){ esc.audio.pitidoError(.11); await esc.dormir(.22); }
    error("ADVERTENCIA: ACTIVIDAD NO AUTORIZADA.");
    await esc.dormir(.55);
    sistema("INTENTANDO RESTABLECER CONTROL...");
    await esc.dormir(1.3);
    esc.audio.pitidoError(); error("ERROR.");
    await esc.dormir(1);

    // ---------- Fase 3: la advertencia (zoom 108 % → 116 %) ----------
    acercar(1.16, 33);
    zumbido.vol(.056, 4); ponerGrano(.055);
    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.35);
    await dice("NO DEBERÍAN ESTAR AQUÍ.", "normal", { despues: 0 });
    await esc.dormir(1);

    sistema("NUEVA SEÑAL DETECTADA.");
    await dice("ESCUCHEN, NO TENGO MUCHO TIEMPO.", "apurado", { despues: .2 });
    await dice("LA MANSIÓN YA NO ES SEGURA.", "apurado", { despues: 0 });
    await esc.dormir(1.2);

    sistema("NUEVA SEÑAL DETECTADA.");
    await dice("NO CONFÍEN EN LO QUE VEAN.", "apurado", { despues: .25 });
    await dice("NO CONFÍEN EN LOS QUE PAREZCAN NORMALES.", "apurado", { despues: 0 });
    await esc.dormir(2);

    sistema("NUEVA SEÑAL DETECTADA.");
    await dice("YUMMI SIGUE AQUÍ.", "normal", { despues: .45 });
    // escribe «ELLA...», se queda 1 segundo y termina despacio
    await dice("ELLA... TODAVÍA ME RECONOCE.", "lento", { pausa: [7, 1], despues: 1 });

    const corta = esc.audio.estatica(.16, { hp: 600 });
    efecto("distorsion"); ponerGrano(.3);
    await esc.dormir(.2);
    corta.parar(); caja.classList.remove("distorsion"); ponerGrano(.065);
    await esc.dormir(.35);

    esc.audio.pitidoError(); error("ERROR: PÉRDIDA PARCIAL DE SEÑAL.");
    await esc.dormir(.7);
    sistema("NUEVA SEÑAL DETECTADA.");
    await dice("POR FAVOR, SI ALGUIEN ESTÁ LEYENDO ESTO...", "apurado", { despues: .3 });
    await dice("NECESITO QUE ENCUENTREN LOS ARCHIVOS.", "apurado", { despues: .3 });
    await dice("LOS EXPERIMENTOS.", "normal", { despues: .35 });
    await dice("LA INFORMACIÓN SOBRE LA CURA.", "normal", { despues: 0 });
    await esc.dormir(1.5);

    zumbido.parar(.05); ponerGrano(0);                          // entra limpia, sin ruido de fondo
    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.4);
    await dice("NO FUE UN ACCIDENTE.", "normal", { mudo: true, despues: 0 });
    await esc.dormir(2);

    // ---------- Fase 4: quiebre y proximidad (zoom 116 % → 128 %, acelerando) ----------
    acercar(1.28, 37.5, "cubic-bezier(.45,.05,.8,.6)");
    zumbido = esc.audio.zumbidoGrave(.056, .8); ponerGrano(.08);
    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.35);
    await dice("CREO QUE ALGO ME HA ENCONTRADO.", "normal", { clase: "aberrada", despues: .12 });

    efecto("tiembla", 650);                                     // tres errores en menos de 0,6 s
    await esc.linea(.5, [0, .2, .4].map(t => [t, () => { error("ERROR: DISPOSITIVO EXTERNO CONECTADO.", "fuerte"); esc.audio.pitidoGrave(); }]));
    await esc.dormir(.15);
    zumbido.parar(.05);
    await esc.dormir(1.5);
    zumbido = esc.audio.zumbidoGrave(.12, 1.6); zumbido.tono(.74, 2); ponerGrano(.1);

    await sam("¿HOLA...?", "duda");
    await sam("¿SIGUE ALGUIEN AHÍ?", "normal");
    await sam("NO PUEDO ABRIR LA PUERTA.", "normal");
    await sam("ESTÁ JUSTO AL OTRO LADO.", "lento", { despues: .4 });

    const puntos = renglon("voz");                              // solo tres puntos, esperando
    puntos.append("> SAM: ");
    const marca = document.createTextNode(""); puntos.append(marca, cursor);
    await esc.linea(2.5, [.35, 1, 1.65].map((t, i) => [t, () => { marca.data = ".".repeat(i + 1); }]));

    await sam("SI RECIBEN ESTO...", "normal");
    await sam("NO VENGAN A BUSCARME.", "lento", { despues: 0 });
    await esc.dormir(1.5);
    esc.audio.chasquido(.22);
    await esc.dormir(.3);
    sistema("NUEVA SEÑAL DETECTADA.");
    await esc.dormir(.4);
    await sam("YA NO ESTOY SOLO.", "lento", { despues: .8 });

    efecto("parpadeo", 800);                                    // parpadea dos veces, como sin energía
    zumbido.vol(.02, .1); esc.luego(.25, () => zumbido.vol(.12, .05)); esc.luego(.45, () => zumbido.vol(.012, .08)); esc.luego(.65, () => zumbido.vol(.1, .05));
    await esc.dormir(.85);
    error("ERROR: CONEXIÓN INTERRUMPIDA.", "fuerte"); error("ERROR: USUARIO DESCONECTADO.", "fuerte"); instantaneo("ÚLTIMO MENSAJE RECIBIDO:", "sis");
    esc.audio.pitidoGrave();
    await esc.dormir(.28);
    esc.audio.silencio(); ponerGrano(0);                        // silencio absoluto
    await esc.dormir(1.4);

    // el último mensaje ocupa casi todo el ancho
    const fin = renglon("voz final");
    const frase = "SAM: ...¿POR QUÉ SIGUES LLAMANDO A LA PUERTA?";
    const medida = crear("span", "mz-medida", "> " + frase);
    log.appendChild(medida);
    const base = parseFloat(getComputedStyle(medida).fontSize);
    let tam = base * (log.clientWidth * .96) / medida.offsetWidth;
    medida.remove();
    if(tam < 19) tam = Math.min(27, log.clientWidth / 13);      // pantallas angostas: en dos o tres renglones
    else fin.classList.add("una");
    fin.style.fontSize = tam.toFixed(1) + "px";
    fin.append("> ");
    await escribir(fin, frase, "ultimo", { mudo: true });

    // ---------- Fase 5: congelado, negro y salto a las cámaras ----------
    cursor.classList.add("fijo");
    const quieta = getComputedStyle(zoom).transform;            // el acercamiento se detiene donde va
    zoom.style.transition = "none"; zoom.style.transform = quieta;
    await esc.dormir(2.5);
    negro.replaceChildren();
    await esc.dormir(1.5);
    negro.remove();
  }

  return { invasion, consola };
})();
