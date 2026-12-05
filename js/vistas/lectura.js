// Lectura de poder: al entrar a una ficha los números suben desde cero
// y la señal va cambiando de nivel mientras se acerca al promedio real.

const Lectura = (function(){
  // desde: promedio mínimo del nivel · tiempo: segundos que dura la subida si ahí termina
  // peso: qué parte de esa subida se lleva el tramo (más peso = se recorre más despacio)
  const NIVELES = [
    { id: "estable",     nombre: "Estable",                   desde: 0,   tiempo: 1.8, peso: 1.3 },
    { id: "moderado",    nombre: "Moderado",                  desde: 50,  tiempo: 2.2, peso: .8 },
    { id: "elevado",     nombre: "Elevado",                   desde: 70,  tiempo: 2.7, peso: .65 },
    { id: "advertencia", nombre: "Advertencia",               desde: 80,  tiempo: 3.2, peso: .85 },
    { id: "peligro",     nombre: "Peligro",                   desde: 95,  tiempo: 3.8, peso: 1.15 },
    { id: "anomalia",    nombre: "Anomalía multidimensional", desde: 200, tiempo: 4.4, peso: 1 },
    { id: "fuera",       nombre: "Fuera de escala",           desde: 300, tiempo: 4.6, peso: 1.15 }
  ];
  const SIN = { id: "sin", nombre: "Sin lectura" };
  const FUERA = NIVELES.length - 1;
  const PAUSA = .22;     // segundos detenido al cruzar a un nivel nuevo
  const ROTURA = 2.4;    // segundos en que la lectura «se rompe» (solo fuera de escala)
  const ESPERA = .35;    // deja terminar el cambio de pantalla
  const BASURA = ["###", "ERR", "999+", "?!?", "∞", "▓▓▓"];

  const nivelDe = v => typeof v !== "number" ? -1 : NIVELES.reduce((n, x, i) => v >= x.desde ? i : n, 0);

  // Un tramo por cada nivel recorrido, con una pausa corta en cada cruce
  function planear(meta){
    const fin = nivelDe(meta);
    const pesos = NIVELES.slice(0, fin + 1).map((x, i) => {
      if(i < fin || !i) return x.peso;
      const techo = i < FUERA ? NIVELES[i + 1].desde : 450;
      return x.peso * Math.max(.35, Math.min(1, (meta - x.desde) / (techo - x.desde)));
    });
    const suma = pesos.reduce((a, b) => a + b, 0), movimiento = NIVELES[fin].tiempo - PAUSA * fin;
    let t = 0;
    const tramos = pesos.map((peso, i) => {
      const dur = movimiento * peso / suma;
      const tramo = { t0: t, t1: t + dur, v0: NIVELES[i].desde, v1: i === fin ? meta : NIVELES[i + 1].desde, ultimo: i === fin };
      t += dur + PAUSA;
      return tramo;
    });
    return { fin, tramos, dur: t - PAUSA };
  }
  function valorEn(plan, t){
    let v = 0;
    for(const s of plan.tramos){
      if(t < s.t0) break;
      const k = Math.min(1, (t - s.t0) / (s.t1 - s.t0));
      v = s.v0 + (s.v1 - s.v0) * (s.ultimo ? 1 - Math.pow(1 - k, 2.2) : k);
    }
    return v;
  }

  // ---------- Piezas que van dentro de la ficha ----------
  const htmlEstado = () => '<div class="lec-estado"><span></span><button type="button" class="lec-saltar" hidden>Saltar ›</button></div>';
  const htmlSenal = () => '<div class="lec-senal" role="status"><div class="lec-bloques" aria-hidden="true">' +
    "<i></i>".repeat(NIVELES.length) + '</div><strong class="lec-nombre"></strong></div>';

  const decir = (caja, texto) => { const e = caja.querySelector(".lec-estado span"); if(e.textContent !== texto) e.textContent = texto; };
  function marcar(caja, n){
    const x = n < 0 ? SIN : NIVELES[n], nombre = caja.querySelector(".lec-nombre");
    caja.dataset.lec = x.id;
    if(nombre.textContent !== x.nombre) nombre.textContent = x.nombre;
    caja.querySelectorAll(".lec-bloques i").forEach((b, i) => b.classList.toggle("on", i <= n));
  }
  // Señal quieta, ya con el valor final
  function fijar(ficha, promedio){
    const caja = ficha.querySelector(".identidad");
    marcar(caja, nivelDe(promedio));
    decir(caja, typeof promedio === "number" ? "Lectura completa" : "Lectura fallida");
  }

  // ---------- La subida ----------
  // La ficha debe estar ya pintada con f. alFinal() tiene que repintar los valores exactos.
  function iniciar(ficha, f, alFinal){
    if(Alien.quieto()) return { activa: () => false, terminar(){}, cancelar(){} };

    const $ = s => ficha.querySelector(s);
    const caja = $(".identidad"), cabecera = $(".ficha-cabecera"), saltar = $(".lec-saltar");
    const cifra = $('[data-s="promedio"]'), cajaRango = $('[data-s="rango"]'), aura = $('[data-s="aura"]');
    const maximo = Math.max(100, ...f.filas.map(x => x.oculto ? 0 : x.valor));
    const filas = [...ficha.querySelectorAll('[data-s="stats"] tr')].map((tr, i) => ({
      valor: f.filas[i].valor, oculto: f.filas[i].oculto,
      numero: tr.querySelector(".stat-value"), barra: tr.querySelector(".stat-bar i"), placa: tr.querySelector(".badge")
    }));
    const radar = () => ficha.querySelectorAll(".radar polygon, .radar .r-punto");

    const medido = typeof f.promedio === "number";
    const plan = medido ? planear(f.promedio) : { fin: -1, dur: 2 };
    let activa = true, cuadro = 0, inicio = 0, nivel = null, rota = false;
    const ultima = { tic: 0, ruido: 0, sirena: 0, alien: 0 };
    const cada = (nombre, ahora, ms) => { if(ahora - ultima[nombre] < ms) return false; ultima[nombre] = ahora; return true; };
    const pendientes = [], sobras = new Set();

    // ---- efectos que duran un momento ----
    function momento(el, clase, ms){
      el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase);
      pendientes.push(setTimeout(() => el.classList.remove(clase), ms));
    }
    function capa(clase, ms, dentro){
      const d = document.createElement("div");
      d.className = clase; d.setAttribute("aria-hidden", "true"); d.innerHTML = dentro || "";
      document.body.appendChild(d); sobras.add(d);
      pendientes.push(setTimeout(() => { d.remove(); sobras.delete(d); }, ms));
    }
    function franjas(ms){
      capa("lec-glitch", ms, Array.from({ length: 6 }, () => '<i style="top:' + Math.round(Math.random() * 95) + "%;height:" +
        (2 + Math.round(Math.random() * 34)) + "px;animation-delay:-" + Math.random().toFixed(2) + 's"></i>').join(""));
    }
    function avisar(n){
      Sonido.tocar("nivel", n);
      if(n === 3) momento(caja, "lec-parpadeo", 950);
      if(n === 4){ momento(cabecera, "lec-temblor", 700); capa("lec-borde", 1050); }
      if(n >= 5){ momento(cabecera, "lec-roto", 1000); franjas(1000); }
    }

    // ---- lo que se ve en cada cuadro ----
    function pintarRango(r){
      cajaRango.className = "rank-card-top rank-" + r.cls;
      cajaRango.querySelector(".rank-letter").textContent = r.letter;
      cajaRango.querySelector(".rank-sub").textContent = r.desc;
      aura.className = "aura aura-" + r.cls;
    }
    function pintarStats(k){
      filas.forEach(s => {
        if(s.oculto) return;
        const v = Math.floor(s.valor * k + 1e-6), r = getRank(v);
        s.numero.textContent = v;
        s.barra.style.transform = "scaleX(" + (Math.max(0, s.valor * k) / maximo).toFixed(4) + ")";
        s.placa.className = "badge badge-" + r.cls;
        s.placa.textContent = r.letter;
      });
      radar().forEach(el => el.style.transform = "scale(" + k.toFixed(4) + ")");
    }

    function subir(t, ahora){
      const v = valorEn(plan, t), mostrado = Math.floor(v + 1e-6);
      cifra.textContent = mostrado;
      pintarRango(getRank(mostrado));
      pintarStats(f.promedio ? Math.min(1, v / f.promedio) : 1);
      const n = nivelDe(mostrado);
      if(n !== nivel){ nivel = n; marcar(caja, n); avisar(n); ultima.tic = ahora + 150; }
      else if(cada("tic", ahora, 80)) Sonido.tocar("contar", v / (f.promedio || 1));
    }

    // Más allá de 300 el medidor no aguanta
    function romper(ahora){
      if(!rota){
        rota = true;
        decir(caja, "Error de medición");
        pintarStats(1);
        cabecera.classList.add("lec-colapso");
        franjas(ROTURA * 1000);
        capa("lec-borde lec-borde-largo", ROTURA * 1000);
      }
      if(cada("ruido", ahora, 120)){
        cifra.textContent = Math.random() < .45 ? f.promedio : Math.random() < .5 ? BASURA[Math.floor(Math.random() * BASURA.length)] : 300 + Math.floor(Math.random() * 700);
      }
      if(cada("sirena", ahora, 540)) Sonido.tocar("sirena");
      if(cada("alien", ahora, 760)) [...ficha.querySelectorAll(".identidad h1, .creador, .rank-sub, .lec-nombre, .stat-name, .stats h3")].forEach(el => Alien.traducir(el, 640));
    }

    // Promedio "??": el medidor busca y no encuentra nada
    function buscar(t, ahora){
      pintarStats(Math.min(1, t / plan.dur));
      if(!cada("ruido", ahora, 110)) return;
      cifra.textContent = String(10 + Math.floor(Math.random() * 989));
      pintarRango({ letter: "?", desc: "Buscando señal", cls: "F" });
      const bloques = caja.querySelectorAll(".lec-bloques i");
      bloques.forEach(b => b.classList.toggle("on", Math.random() < .35));
      Sonido.tocar("contar", Math.random());
    }

    function paso(ahora){
      const t = (ahora - inicio) / 1000;
      if(t >= 0){
        if(!medido){ if(t >= plan.dur) return terminar(); buscar(t, ahora); }
        else if(t < plan.dur) subir(t, ahora);
        else if(plan.fin === FUERA && t < plan.dur + ROTURA){
          if(nivel !== FUERA){ nivel = FUERA; marcar(caja, FUERA); avisar(FUERA); }
          romper(ahora);
        }
        else return terminar();
      }
      cuadro = requestAnimationFrame(paso);
    }

    // ---- arranque y salida ----
    function empezar(){
      inicio = performance.now() + ESPERA * 1000;
      cuadro = requestAnimationFrame(paso);
    }
    const porGesto = () => terminar();
    const porTecla = ev => { if(ev.key === "Escape") terminar(); };
    const porFx = () => { if(Alien.quieto()) terminar(); };

    function cerrar(){
      activa = false;
      cancelAnimationFrame(cuadro);
      pendientes.forEach(clearTimeout);
      sobras.forEach(d => d.remove()); sobras.clear();
      window.removeEventListener("zk:listo", empezar);
      window.removeEventListener("keydown", porTecla);
      window.removeEventListener("zk:fx", porFx);
      ficha.removeEventListener("click", porGesto, true);
      ficha.removeEventListener("input", porGesto, true);
      ficha.classList.remove("leyendo");
      ["lec-temblor", "lec-roto", "lec-colapso"].forEach(c => cabecera.classList.remove(c));
      caja.classList.remove("lec-parpadeo");
      radar().forEach(el => el.style.transform = "");
      saltar.hidden = true;
    }
    function terminar(){
      if(!activa) return;
      const llego = medido && nivel === plan.fin;
      cerrar();
      ficha.classList.add("revelada");
      alFinal();
      // si se saltó antes de llegar, suena el aviso del nivel final
      if(!medido) Sonido.tocar("error");
      else Sonido.tocar(llego ? "lectura" : "nivel", plan.fin);
    }

    ficha.classList.add("leyendo");
    saltar.hidden = false;
    decir(caja, "Calculando…");
    cifra.textContent = "0";
    pintarRango(getRank(0));
    pintarStats(0);
    marcar(caja, -1);
    caja.querySelector(".lec-nombre").textContent = "—";

    ficha.addEventListener("click", porGesto, true);     // un toque en la ficha la salta
    ficha.addEventListener("input", porGesto, true);
    window.addEventListener("keydown", porTecla);
    window.addEventListener("zk:fx", porFx);
    // con la pantalla de carga encima, se espera a que se quite
    if(document.documentElement.classList.contains("cargando")) window.addEventListener("zk:listo", empezar, { once: true });
    else empezar();

    return { activa: () => activa, terminar, cancelar(){ if(activa) cerrar(); } };
  }

  return { NIVELES, nivelDe, htmlEstado, htmlSenal, fijar, iniciar };
})();
