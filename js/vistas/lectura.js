// Lectura de poder: al entrar a una ficha los números suben desde cero
// y la señal va cambiando de nivel mientras se acerca al promedio real.
// Cada estadística crece a su ritmo; primero el poder base y luego cada potenciador encima.
// Los más fuertes guardan una sorpresa: la lectura parece terminar y de golpe sale el resto.

const Lectura = (function(){
  // desde: promedio mínimo del nivel · tiempo: segundos que dura la subida de un personaje sin potenciadores
  const NIVELES = [
    { id: "estable",     nombre: "Estable",                   desde: 0,   tiempo: 2.2 },
    { id: "moderado",    nombre: "Moderado",                  desde: 50,  tiempo: 2.5 },
    { id: "elevado",     nombre: "Elevado",                   desde: 70,  tiempo: 2.9 },
    { id: "advertencia", nombre: "Advertencia",               desde: 80,  tiempo: 3.3 },
    { id: "peligro",     nombre: "Peligro",                   desde: 95,  tiempo: 3.8 },
    { id: "anomalia",    nombre: "Anomalía multidimensional", desde: 200, tiempo: 4.2 },
    { id: "fuera",       nombre: "Fuera de escala",           desde: 300, tiempo: 4.4 }
  ];
  const SIN = { id: "sin", nombre: "Sin lectura" };
  const FUERA = NIVELES.length - 1;
  const BASE = 2;        // segundos del poder base cuando después vienen potenciadores
  const EXTRA = [1.6, 1.15];   // segundos de cada potenciador: si es uno solo / si son varios
  const HUECO = .3;      // respiro antes de que arranque cada potenciador
  const FRENO = .18;     // segundos en cámara lenta al cruzar a un nivel nuevo
  const ROTURA = 2;      // segundos en que la lectura «se rompe» (solo fuera de escala)
  const SORPRESA = 150;  // desde este promedio la lectura finge que terminó y se guarda poder
  const CALMA = 1;       // segundos que se queda quieta, como si ya estuviera
  const LATIDO = .45;    // el latido que avisa que algo viene
  const ESTALLIDO = 1.1; // segundos en que sale todo lo que faltaba
  const REMATE = .6;     // y un instante para verlo completo
  const ESPERA = .35;    // deja terminar el cambio de pantalla
  const CENTRO = [240, 190];   // centro del gráfico de radar
  const BASURA = ["###", "ERR", "999+", "?!?", "∞", "▓▓▓"];

  const nivelDe = v => typeof v !== "number" ? -1 : NIVELES.reduce((n, x, i) => v >= x.desde ? i : n, 0);

  // ---------- Cómo crece cada punta ----------
  // Todas arrancan a la vez, pero cada una con su genio: las flojas salen primero y luego se
  // arrastran; las fuertes tardan en tomar vuelo, las rebasan y siguen hasta su máximo.
  function curvas(cambios){
    const orden = cambios.map((d, i) => i).sort((a, b) => Math.abs(cambios[a]) - Math.abs(cambios[b]));
    const mayor = Math.max(1, ...cambios.map(Math.abs));
    return cambios.map((d, i) => {
      const peso = .6 * orden.indexOf(i) / Math.max(1, cambios.length - 1) + .4 * Math.abs(d) / mayor;
      const tarda = Math.max(0, Math.min(1, peso + (Math.random() - .5) * .3));
      const brio = 2.2 + Math.random() * .8, aguante = 1.6 + Math.random() * .5;
      const fuerza = .45 + Math.random() * .35, vueltas = 1 + Math.floor(Math.random() * 2), fase = Math.random() * 6.283;
      const meta = peso > .85 ? 1 : .84 + Math.random() * .16;      // no todas llegan en el mismo instante
      return u => {
        let x = Math.min(1, u / meta);
        // tirones y frenadas, sin retroceder nunca
        x += fuerza * (Math.sin(6.283 * vueltas * x + fase) - Math.sin(fase)) / (6.283 * vueltas);
        x = Math.max(0, Math.min(1, x));
        return (1 - tarda) * (1 - Math.pow(1 - x, brio)) + tarda * Math.pow(x, aguante);
      };
    });
  }

  // Promedio del motor sin sumar ningún potenciador: sirve para situar cada etapa
  const promedioDe = datos => calculateWeightedAverage({}, STAT_NAMES.map((n, i) => [n, Number(datos[i]) || 0]), 0, 0, 0, 0, false, 0, 0);

  // Una etapa por serie del radar: el poder base primero y encima cada potenciador.
  // La última termina exactamente en los números de la ficha.
  function planear(f, series){
    const fin = nivelDe(f.promedio), n = series.length;
    const finales = f.filas.map(x => x.oculto ? 0 : x.valor);
    const pesos = series.map(s => promedioDe(s.data));
    const promedios = series.map((s, k) => {
      if(k === n - 1) return f.promedio;
      if(!k) return pesos[0];
      const recorrido = pesos[n - 1] - pesos[0];
      return recorrido ? Math.round(pesos[0] + (f.promedio - pesos[0]) * (pesos[k] - pesos[0]) / recorrido) : f.promedio;
    });
    const hasta = series.map((s, k) => k === n - 1 ? finales : s.data.map(v => Number(v) || 0));
    // Con tanto poder, el medidor «termina» bastante antes: si puede, un nivel por debajo del real
    let sorpresa = null;
    if(f.promedio >= SORPRESA){
      const tope = Math.round(Math.max(f.promedio * .44, Math.min(f.promedio * .68, NIVELES[fin].desde - 3 - Math.random() * 6)));
      sorpresa = { tope, parte: tope / f.promedio };
    }
    return { fin, sorpresa, etapas: series.map((s, k) => ({
      serie: s,
      desde: k ? hasta[k - 1] : finales.map(() => 0), hasta: hasta[k],
      de: k ? promedios[k - 1] : 0, a: promedios[k],
      dur: (n === 1 ? NIVELES[fin].tiempo : !k ? BASE : EXTRA[n === 2 ? 0 : 1]) * (!sorpresa ? 1 : k === n - 1 ? 1 : .85)
    })) };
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
  // La ficha debe estar ya pintada con f y con esas series. alFinal() repinta los valores exactos.
  function iniciar(ficha, f, series, alFinal){
    if(Alien.quieto()) return { activa: () => false, terminar(){}, cancelar(){} };

    const $ = s => ficha.querySelector(s);
    const caja = $(".identidad"), cabecera = $(".ficha-cabecera"), saltar = $(".lec-saltar");
    const cifra = $('[data-s="promedio"]'), cajaRango = $('[data-s="rango"]'), aura = $('[data-s="aura"]');
    const maximo = Math.max(100, ...f.filas.map(x => x.oculto ? 0 : x.valor));
    const filas = [...ficha.querySelectorAll('[data-s="stats"] tr')].map((tr, i) => ({
      oculto: f.filas[i].oculto,
      numero: tr.querySelector(".stat-value"), barra: tr.querySelector(".stat-bar i"), placa: tr.querySelector(".badge")
    }));

    // El radar ya está dibujado completo: se guardan sus puntas para moverlas una por una
    const puntas = [...ficha.querySelectorAll(".radar .r-punto")];
    const radar = [...ficha.querySelectorAll(".radar polygon")].map((forma, k) => ({
      forma, texto: forma.getAttribute("points"),
      final: forma.getAttribute("points").split(" ").map(p => p.split(",").map(Number)),
      puntos: puntas.slice(k * filas.length, (k + 1) * filas.length)
    }));
    function moverRadar(k, de, curva, escala){
      const r = radar[k];
      if(!r) return;
      const ahora = r.final.map((a, i) => {
        const o = de ? de[i] : CENTRO, q = curva[i], e = escala ? escala[i] : 1;
        return [0, 1].map(j => CENTRO[j] + (o[j] + (a[j] - o[j]) * q - CENTRO[j]) * e);
      });
      r.forma.setAttribute("points", ahora.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" "));
      r.puntos.forEach((c, i) => { c.setAttribute("cx", ahora[i][0].toFixed(1)); c.setAttribute("cy", ahora[i][1].toFixed(1)); });
    }
    const verRadar = (k, si) => { const r = radar[k]; if(r) [r.forma, ...r.puntos].forEach(el => el.style.opacity = si ? "" : "0"); };
    const leyenda = nombre => ficha.querySelectorAll(".r-leyenda button").forEach(b => b.classList.toggle("lec-activa", b.dataset.serie === nombre));

    const medido = typeof f.promedio === "number";
    const plan = medido ? planear(f, series) : { fin: -1, etapas: [{ dur: 2.4 }] };
    let activa = true, cuadro = 0, nivel = null, rota = false;
    let k = 0, u = 0, abierta = null, espera = ESPERA, freno = 0, quiebre = ROTURA, antes = 0;
    const parte = plan.sorpresa ? plan.sorpresa.parte : 1;   // cuánto del poder enseña antes de la sorpresa
    let fase = "", crono = 0, salidas = null, visto = 0;
    const ultima = { tic: 0, ruido: 0, sirena: 0, alien: 0 };
    const cada = (nombre, ahora, ms) => { if(ahora - ultima[nombre] < ms) return false; ultima[nombre] = ahora; return true; };
    const pendientes = [], sobras = new Set();

    // ---- efectos que duran un momento ----
    function momento(el, clase, ms){
      el.classList.remove(clase); void el.offsetWidth; el.classList.add(clase);
      pendientes.push(setTimeout(() => el.classList.remove(clase), ms));
    }
    function capa(clase, ms, dentro, padre){
      const d = document.createElement("div");
      d.className = clase; d.setAttribute("aria-hidden", "true"); d.innerHTML = dentro || "";
      (padre || document.body).appendChild(d); sobras.add(d);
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
    function pintarStats(valores){
      filas.forEach((s, i) => {
        if(s.oculto) return;
        const v = Math.floor(valores[i] + 1e-6), r = getRank(v);
        s.numero.textContent = v;
        s.barra.style.transform = "scaleX(" + Math.max(0, Math.min(1, valores[i] / maximo)).toFixed(4) + ")";
        s.placa.className = "badge badge-" + r.cls;
        s.placa.textContent = r.letter;
      });
    }
    function ponerNivel(n, ahora){
      if(n === nivel) return false;
      const subio = nivel !== null && n > nivel;
      nivel = n; marcar(caja, n); avisar(n); ultima.tic = ahora + 150;
      if(subio) freno = FRENO;
      return true;
    }

    // Empieza una etapa: la forma nueva sale desde la anterior
    function abrir(etapa){
      abierta = etapa;
      etapa.curvas = curvas(etapa.hasta.map((v, i) => v - etapa.desde[i]));
      verRadar(k, true);
      if(!k) return;
      decir(caja, "+ " + etapa.serie.label);
      ficha.style.setProperty("--lec-ki", etapa.serie.arcoiris ? "#fff" : etapa.serie.color);
      caja.classList.add("lec-potencia");
      leyenda(etapa.serie.label);
      filas.forEach((s, i) => s.numero.classList.toggle("lec-sube", etapa.hasta[i] !== etapa.desde[i]));
      Sonido.tocar("potenciar");
    }
    // El número grande, su rango y su señal
    function mostrar(valor, ahora){
      const mostrado = Math.floor(valor + 1e-6), cambio = mostrado !== visto;
      visto = mostrado;
      cifra.textContent = mostrado;
      pintarRango(getRank(mostrado));
      if(!ponerNivel(nivelDe(mostrado), ahora) && cambio && cada("tic", ahora, 80)) Sonido.tocar("contar", Math.min(1, valor / (f.promedio || 1)));
    }
    function avanzar(etapa, ahora){
      // si hay sorpresa, la última etapa se va frenando como quien ya llegó
      const v = plan.sorpresa && k === plan.etapas.length - 1 ? 1 - Math.pow(1 - u, 1.9) : u;
      const q = etapa.curvas.map(c => v >= 1 ? 1 : c(v));
      pintarStats(etapa.desde.map((x, i) => (x + (etapa.hasta[i] - x) * q[i]) * parte));
      moverRadar(k, k ? radar[k - 1] && radar[k - 1].final : null, q, filas.map(() => parte));
      // el promedio avanza según lo que llevan recorrido todas juntas
      let hecho = 0, total = 0;
      etapa.hasta.forEach((x, i) => { const d = Math.abs(x - etapa.desde[i]); hecho += d * q[i]; total += d; });
      mostrar((u >= 1 ? etapa.a : etapa.de + (etapa.a - etapa.de) * (total ? hecho / total : v)) * parte, ahora);
    }

    // ---- La sorpresa: finge terminar, se queda quieta y suelta lo que faltaba ----
    function fingir(){
      decir(caja, "Lectura completa");
      saltar.hidden = true;
      caja.classList.remove("lec-potencia");
      leyenda(null);
      filas.forEach(s => s.numero.classList.remove("lec-sube"));
      Sonido.tocar("lectura");
    }
    function latir(){
      decir(caja, "…");
      momento(caja, "lec-latido", LATIDO * 1000);
      Sonido.tocar("latido");
    }
    function estallar(){
      salidas = filas.map((s, i) => i * .03).sort(() => Math.random() - .5);   // cada punta sale un pelín distinto
      saltar.hidden = false;
      decir(caja, "¡Poder oculto!");
      caja.classList.add("lec-oculto");
      ficha.style.setProperty("--lec-ki", "#fff");
      filas.forEach(s => s.numero.classList.add("lec-sube"));
      capa("lec-fogonazo", 700);
      if($(".r-caja")) capa("lec-ondas", 1300, "<i></i><i></i><i></i>", $(".r-caja"));
      franjas(650);
      momento(cabecera, "lec-temblor", 700);
      Sonido.tocar("estallido");
    }
    function soltar(t, ahora){
      const q = salidas.map(d => 1 - Math.pow(1 - Math.max(0, Math.min(1, (t - d) / (.82 - d))), 4));
      const escala = q.map(x => t >= 1 ? 1 : parte + (1 - parte) * x);
      pintarStats(f.filas.map((x, i) => x.oculto ? 0 : x.valor * escala[i]));
      radar.forEach((r, n) => moverRadar(n, null, r.final.map(() => 1), escala));
      let hecho = 0, total = 0;
      f.filas.forEach((x, i) => { if(!x.oculto){ hecho += x.valor * q[i]; total += x.valor; } });
      mostrar(f.promedio * (t >= 1 || !total ? 1 : parte + (1 - parte) * hecho / total), ahora);
    }
    function sorprender(dt, ahora){
      crono += dt;
      if(!fase){ fase = "calma"; fingir(); }
      else if(fase === "calma"){ if(crono >= CALMA){ fase = "latido"; crono = 0; latir(); } }
      else if(fase === "latido"){ if(crono >= LATIDO){ fase = "estallido"; crono = 0; estallar(); } }
      else { soltar(Math.min(1, crono / ESTALLIDO), ahora); if(crono >= ESTALLIDO + REMATE) fase = "hecha"; }
    }

    // Más allá de 300 el medidor no aguanta
    function romper(ahora){
      if(!rota){
        rota = true;
        decir(caja, "Error de medición");
        caja.classList.remove("lec-potencia", "lec-oculto");
        filas.forEach(s => s.numero.classList.remove("lec-sube"));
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

    // Promedio "??": el medidor busca y no encuentra nada (lo que sí se sabe va creciendo)
    const aCiegas = medido ? null : curvas(f.filas.map(x => x.oculto ? 0 : x.valor));
    function buscar(ahora){
      const q = aCiegas.map(c => c(u));
      pintarStats(f.filas.map((x, i) => x.oculto ? 0 : x.valor * q[i]));
      radar.forEach((r, n) => moverRadar(n, null, q));
      if(!cada("ruido", ahora, 110)) return;
      cifra.textContent = String(10 + Math.floor(Math.random() * 989));
      pintarRango({ letter: "?", desc: "Buscando señal", cls: "F" });
      caja.querySelectorAll(".lec-bloques i").forEach(b => b.classList.toggle("on", Math.random() < .35));
      Sonido.tocar("contar", Math.random());
    }

    function paso(ahora){
      const dt = antes ? Math.min(.1, Math.max(0, (ahora - antes) / 1000)) : 0;
      antes = ahora;
      if(espera > 0) espera -= dt;
      else if(k < plan.etapas.length){
        const etapa = plan.etapas[k];
        if(medido && abierta !== etapa) abrir(etapa);
        u = Math.min(1, u + dt * (freno > 0 ? .3 : 1) / etapa.dur);
        freno -= dt;
        if(medido) avanzar(etapa, ahora); else buscar(ahora);
        if(u >= 1){ k++; if(k < plan.etapas.length){ u = 0; espera = HUECO; } }
      }
      else if(plan.sorpresa && fase !== "hecha") sorprender(dt, ahora);
      else if(plan.fin === FUERA && quiebre > 0){ quiebre -= dt; romper(ahora); }
      else return terminar();
      cuadro = requestAnimationFrame(paso);
    }

    // ---- arranque y salida ----
    function empezar(){ antes = 0; cuadro = requestAnimationFrame(paso); }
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
      caja.classList.remove("lec-parpadeo", "lec-potencia", "lec-latido", "lec-oculto");
      radar.forEach((r, n) => { moverRadar(n, null, r.final.map(() => 1)); r.forma.setAttribute("points", r.texto); verRadar(n, true); });
      filas.forEach(s => s.numero.classList.remove("lec-sube"));
      leyenda(null);
      saltar.hidden = true;
    }
    function terminar(){
      if(!activa) return;
      const llego = medido && k >= plan.etapas.length && (!plan.sorpresa || fase === "hecha");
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
    pintarStats(filas.map(() => 0));
    radar.forEach((r, n) => { moverRadar(n, null, r.final.map(() => 0)); verRadar(n, !medido || !n); });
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

  return { NIVELES, SORPRESA, nivelDe, htmlEstado, htmlSenal, fijar, iniciar };
})();
