// Movimiento y sonidos que acompañan toda la página
const Reloj = (function(){
  // Un solo bucle de animación compartido, para no gastar de más
  const tareas = new Set();
  let andando = false;
  function paso(ahora){
    tareas.forEach(t => { if(ahora - t.ultimo >= t.cada){ t.ultimo = ahora; t.fn(ahora); } });
    if(tareas.size) requestAnimationFrame(paso); else andando = false;
  }
  return {
    cada(ms, fn){
      const t = { cada: ms, fn, ultimo: 0 };
      tareas.add(t);
      if(!andando){ andando = true; requestAnimationFrame(paso); }
      return () => tareas.delete(t);
    }
  };
})();

// ---------- Lluvia de símbolos de fondo ----------
const Lluvia = (function(){
  const lienzo = document.createElement("canvas");
  lienzo.id = "lluvia"; lienzo.setAttribute("aria-hidden", "true");
  document.body.prepend(lienzo);
  const ctx = lienzo.getContext("2d");
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const PASO = 15;                       // separación entre columnas (se dibuja a media resolución)
  let columnas = [], parar = null, furiaHasta = 0;

  function medir(){
    lienzo.width = Math.ceil(window.innerWidth / 2);
    lienzo.height = Math.ceil(window.innerHeight / 2);
    columnas = Array.from({ length: Math.ceil(lienzo.width / PASO) }, (_, i) => ({ x: i * PASO + 2, y: -Math.random() * lienzo.height * 2, v: 5 + Math.random() * 8 }));
  }

  function dibujar(ahora){
    if(document.documentElement.classList.contains("cargando")) return;
    const furia = ahora < furiaHasta;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.17)";
    ctx.fillRect(0, 0, lienzo.width, lienzo.height);
    ctx.globalCompositeOperation = "source-over";
    ctx.font = '12px "Zenkai Alien", monospace';
    columnas.forEach((c, i) => {
      c.y += furia ? c.v * 2.2 : c.v;
      if(c.y < 0) return;
      ctx.fillStyle = furia ? "#5dff9a" : i % 11 === 0 ? "#ff2bd6" : Math.random() < .03 ? "#fcee0a" : "#00f0ff";
      ctx.fillText(LETRAS[Math.floor(Math.random() * LETRAS.length)], c.x, c.y);
      if(c.y > lienzo.height && (furia || Math.random() > .9)){ c.y = -Math.random() * lienzo.height; c.v = 5 + Math.random() * 8; }
    });
  }

  function ajustar(){
    const quieto = Alien.quieto();
    lienzo.hidden = quieto;
    if(quieto && parar){ parar(); parar = null; }
    if(!quieto && !parar){ medir(); parar = Reloj.cada(66, dibujar); }
  }
  window.addEventListener("resize", () => { if(parar) medir(); });
  window.addEventListener("zk:fx", ajustar);
  ajustar();

  return {
    matrix(){
      furiaHasta = performance.now() + 8000;
      document.documentElement.classList.add("modo-matrix");
      columnas.forEach(c => c.y = -Math.random() * lienzo.height * .6);
      setTimeout(() => document.documentElement.classList.remove("modo-matrix"), 8000);
    }
  };
})();

// ---------- Cambio de pantalla ----------
(function(){
  const barrido = document.createElement("div");
  barrido.className = "barrido"; barrido.setAttribute("aria-hidden", "true");
  barrido.innerHTML = "<i></i><i></i><i></i>";
  document.body.appendChild(barrido);
  const reiniciar = (el, clase) => { el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase); };

  window.addEventListener("zk:vista", ev => {
    if(Alien.quieto()) return;
    const app = document.getElementById("app");
    reiniciar(app, "entra");
    if(!ev.detail.primera){ reiniciar(barrido, "activo"); Sonido.tocar("transicion"); }
    app.querySelectorAll(".titulo-vista, .identidad h1, .hero h1").forEach(el => Alien.traducir(el, 900));
  });

  // ---------- Sonidos de la interfaz ----------
  let ultimo = null, cuando = 0;
  document.addEventListener("pointerover", ev => {
    const t = ev.target.closest && ev.target.closest("a, button, .r-punto");
    if(t && t !== ultimo && performance.now() - cuando > 70){ cuando = performance.now(); Sonido.tocar("pasar"); }
    ultimo = t;
  });
  document.addEventListener("click", ev => {
    if(ev.target.closest("#app a, #app button, .cabecera a, #atras, #fx, .intercepto")) Sonido.tocar("clic");
  });
})();

// ---------- Transmisiones interceptadas ----------
(function(){
  let actual = null;
  function cerrar(){ if(actual){ actual.remove(); actual = null; } }

  function interceptar(){
    const ocupado = document.hidden || Alien.quieto() || document.documentElement.classList.contains("cargando") ||
      (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName));
    if(!ocupado && !actual && PERSONAJES.length){
      const r = PERSONAJES[Math.floor(Math.random() * PERSONAJES.length)];
      const p = crearPersonaje(r.creador, r.datos), f = calcularFicha(p);
      actual = document.createElement("aside");
      actual.className = "intercepto rank-" + f.rango.cls;
      actual.innerHTML = '<button type="button" aria-label="Cerrar">×</button>' +
        '<a href="#/p/' + encodeURIComponent(p.id) + '"><small>▮ transmisión interceptada</small><strong>' + esc(p.name) + "</strong>" +
        "<span>Rango " + f.rango.letter + " · " + esc(String(f.promedio)) + " · " + f.rango.desc + "</span></a>";
      document.body.appendChild(actual);
      const mia = actual;
      mia.querySelector("button").addEventListener("click", cerrar);
      mia.querySelector("a").addEventListener("click", () => setTimeout(cerrar, 0));
      Alien.traducir(mia.querySelector("strong"), 1100);
      Sonido.tocar("aviso");
      setTimeout(() => { if(actual === mia) cerrar(); }, 7000);
    }
    setTimeout(interceptar, 24000 + Math.random() * 20000);
  }
  setTimeout(interceptar, 18000);
  window.addEventListener("zk:fx", () => { if(Alien.quieto()) cerrar(); });
})();
