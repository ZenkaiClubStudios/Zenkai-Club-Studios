// Secreto de la consola de mando: «vdlr».
// No aparece en "ayuda". Primero la página sigue viva mientras la invaden ventanas
// (transmision.js), luego la transmisión de Sam y al final las cámaras de la mansión (camaras.js).
// Esta parte solo lleva el tiempo, el sonido, la salida con Esc y deja todo como estaba.
const Mansion = (function(){
  const CORTE = { corte: true };                     // salida anticipada (Esc o cambio de página)
  let enCurso = false;

  async function iniciar(opciones){
    if(enCurso) return;
    enCurso = true;
    const op = opciones || {};
    const calmo = Alien.quieto();                    // FX apagado o "reducir movimiento": sin sacudidas ni destellos
    const html = document.documentElement;
    const raiz = document.createElement("div");
    raiz.className = "mz-capa" + (calmo ? " calmo" : "");
    raiz.setAttribute("role", "dialog"); raiz.setAttribute("aria-label", "Transmisión interceptada");
    const alLimpiar = [];
    let cortado = false, tomado = false, ruta = null, altura = 0;

    // ---------- Sonido ----------
    const crudos = MansionAudio.descargar();         // los audios se bajan mientras empieza la escena
    let ac = null, audio = MansionAudio.MUDO;
    function abrirAudio(){
      const C = window.AudioContext || window.webkitAudioContext;
      if(!C) return;
      if(!ac){
        try {
          ac = new C();
          audio = MansionAudio.crear(ac, ac.destination, crudos);
        } catch(e){ console.error(e); audio = MansionAudio.MUDO; return; }
      }
      if(ac.state === "suspended" && !document.hidden) ac.resume().catch(() => {});
    }
    if(Sonido.activo()) abrirAudio();                // dentro del mismo Enter: el navegador deja sonar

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
    // línea de tiempo: eventos [segundo, función] disparados en orden
    async function linea(seg, eventos, cuadro){
      const cola = (eventos || []).slice().sort((a, b) => a[0] - b[0]);
      await cuadros(seg, (k, ms) => {
        const t = k >= 1 ? seg : ms / 1000;
        while(cola.length && cola[0][0] <= t) cola.shift()[1]();
        if(cuadro) cuadro(t);
      });
    }
    const luego = (seg, fn) => { dormir(seg).then(fn).catch(e => { if(e !== CORTE) console.error(e); }); };

    // ---------- Salidas ----------
    function cortar(){ cortado = true; }
    function tecla(ev){
      if(ev.ctrlKey || ev.metaKey || ev.altKey || /^(F\d+|Tab)$/.test(ev.key)) return;
      if(ev.key === "Escape"){ ev.preventDefault(); ev.stopPropagation(); return cortar(); }
      if(tomado){ ev.preventDefault(); ev.stopPropagation(); }     // antes del corte la página sigue siendo tuya
    }
    const alNavegar = () => { if(tomado && location.hash !== ruta) cortar(); };
    const alOcultar = () => { if(ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); };
    window.addEventListener("keydown", tecla, true);
    window.addEventListener("hashchange", alNavegar);
    document.addEventListener("visibilitychange", alOcultar);
    html.classList.add("mz-invasion");

    // el corte: desde aquí la pantalla es de la transmisión
    function tomarControl(){
      if(tomado) return;
      tomado = true;
      ruta = location.hash; altura = window.scrollY;
      Sonido.pausar(true);
      if(document.activeElement) document.activeElement.blur();
      document.body.appendChild(raiz);
      html.classList.add("zk-secreto", "cargando");
    }

    const esc = {
      get audio(){ return audio; },
      conSonido: () => !!ac,
      activarSonido: abrirAudio,
      linea, dormir, cuadros, luego,
      alLimpiar: fn => alLimpiar.push(fn),
      tomarControl, raiz, calmo
    };

    try {
      await MansionTransmision.invasion(esc);
      await MansionTransmision.consola(esc);
      await MansionCamaras.recorrer(esc);
    } catch(e){
      if(e !== CORTE) console.error(e);
    } finally {
      // corte en un solo cuadro: vuelven la imagen y el sonido de siempre
      cortado = true;
      window.removeEventListener("keydown", tecla, true);
      window.removeEventListener("hashchange", alNavegar);
      document.removeEventListener("visibilitychange", alOcultar);
      alLimpiar.splice(0).forEach(f => f());
      if(ac){ audio.silencio(); ac.close().catch(() => {}); }
      raiz.remove();
      html.classList.remove("mz-invasion", "mz-sincursor");
      if(tomado){
        html.classList.remove("zk-secreto", "cargando");
        if(location.hash === ruta) window.scrollTo({ top: altura, behavior: "instant" });
      }
      if(op.alVolver) op.alVolver();
      if(tomado) Sonido.pausar(false);
      enCurso = false;
    }
  }

  return { iniciar, activa: () => enCurso };
})();
