// Letras alienígenas: un texto se descompone en símbolos y se traduce de vuelta.
// El texto original conserva su espacio, así que nada se mueve de sitio.
const Alien = (function(){
  const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Textos que de vez en cuando "fallan" solos
  const CANDIDATOS = ".marca, .menu a, .hero h1, .saludo, .acceso h2, .acceso-ir, .monitor h3, .consola-titulo, .titulo-vista, " +
    ".grupo h2, .tarjeta-texto strong, .identidad h1, .panel h3, .rank-sub, .noticia h2, .lecturas dt";

  const quieto = () => document.documentElement.classList.contains("sin-fx") || reducido.matches;
  const simbolo = () => LETRAS[Math.floor(Math.random() * LETRAS.length)];

  function traducir(el, ms){
    if(!el || !el.isConnected || el.dataset.alien || quieto()) return;
    const caminante = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodos = [];
    while(caminante.nextNode()) if(caminante.currentNode.data.trim()) nodos.push(caminante.currentNode);
    const largo = nodos.reduce((a, n) => a + n.data.length, 0);
    if(!largo || largo > 90) return;

    el.dataset.alien = "1";
    const letras = [];
    // Etiquetas propias (zk-g, zk-l) para no chocar con estilos de <span>
    const cambios = nodos.map(nodo => {
      const grupo = document.createElement("zk-g");
      for(const c of nodo.data){
        if(/\s/.test(c)){ grupo.appendChild(document.createTextNode(c)); continue; }
        const l = document.createElement("zk-l");
        l.className = "al"; l.textContent = c; l.dataset.g = simbolo();
        grupo.appendChild(l); letras.push(l);
      }
      nodo.replaceWith(grupo);
      return [grupo, nodo];
    });

    const total = ms || 650, inicio = performance.now();
    const reloj = setInterval(() => {
      const p = (performance.now() - inicio) / total;
      if(p >= 1 || quieto()){
        clearInterval(reloj);
        cambios.forEach(([grupo, nodo]) => { if(grupo.isConnected) grupo.replaceWith(nodo); });
        delete el.dataset.alien;
        return;
      }
      const corte = Math.max(0, (p - .3) / .7) * letras.length;
      letras.forEach((l, i) => { if(i < corte) l.className = ""; else l.dataset.g = simbolo(); });
    }, 55);
  }

  function visible(el){
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  }

  function alAzar(){
    if(!quieto() && !document.hidden && !document.documentElement.classList.contains("cargando")){
      const lista = [...document.querySelectorAll(CANDIDATOS)].filter(visible);
      const cuantos = Math.random() < .3 ? 2 : 1;
      for(let i = 0; i < cuantos && lista.length; i++){
        traducir(lista.splice(Math.floor(Math.random() * lista.length), 1)[0], 380 + Math.random() * 420);
      }
      if(typeof Sonido !== "undefined" && Math.random() < .18) Sonido.tocar("glitch");
    }
    setTimeout(alAzar, 1400 + Math.random() * 2600);
  }
  setTimeout(alAzar, 2500);

  // Al pasar el cursor por un acceso o una tarjeta
  let anterior = null;
  document.addEventListener("pointerover", ev => {
    const caja = ev.target.closest && ev.target.closest(".acceso, .tarjeta");
    if(caja && caja !== anterior) traducir(caja.querySelector("h2, strong"), 320);
    anterior = caja;
  });

  return { traducir, quieto };
})();
