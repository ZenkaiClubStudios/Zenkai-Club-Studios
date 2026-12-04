// Imágenes de las cámaras: dibujos muy tenues en visión nocturna, "donde apenas se ve algo".
// Todo se traza en un lienzo de 480×270; el estado lo mueve camaras.js.
const MansionVista = (function(){
  const W = 480, H = 270;
  const al = (a, b) => a + Math.random() * (b - a);

  function crear(lienzo){
    lienzo.width = W; lienzo.height = H;
    const c = lienzo.getContext("2d");
    // tres cuadros de grano ya hechos, para no calcular ruido en cada fotograma
    const granos = [0, 1, 2].map(() => {
      const g = document.createElement("canvas"); g.width = W; g.height = H;
      const x = g.getContext("2d"), img = x.createImageData(W, H), d = img.data;
      for(let i = 0; i < d.length; i += 4){ const v = Math.random() * 255; d[i] = v * .55; d[i + 1] = v; d[i + 2] = v * .65; d[i + 3] = 255; }
      x.putImageData(img, 0, 0);
      return g;
    });
    const escena = document.createElement("canvas"); escena.width = W; escena.height = H;
    const e = escena.getContext("2d");

    // ---------- Trazos ----------
    const tinta = a => "rgba(150,255,175," + a + ")";
    const sombra = a => "rgba(0,0,0," + a + ")";
    function linea(puntos, a, grosor){
      e.strokeStyle = tinta(a); e.lineWidth = grosor || 1; e.beginPath();
      puntos.forEach((p, i) => i ? e.lineTo(p[0], p[1]) : e.moveTo(p[0], p[1]));
      e.stroke();
    }
    function forma(puntos, relleno, borde){
      e.beginPath(); puntos.forEach((p, i) => i ? e.lineTo(p[0], p[1]) : e.moveTo(p[0], p[1])); e.closePath();
      if(relleno){ e.fillStyle = relleno; e.fill(); }
      if(borde){ e.strokeStyle = tinta(borde); e.lineWidth = 1; e.stroke(); }
    }
    const caja = (x, y, w, h, relleno, borde) => forma([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], relleno, borde);
    function ovalo(x, y, rx, ry, relleno, borde){
      e.beginPath(); e.ellipse(x, y, rx, ry, 0, 0, 7);
      if(relleno){ e.fillStyle = relleno; e.fill(); }
      if(borde){ e.strokeStyle = tinta(borde); e.lineWidth = 1; e.stroke(); }
    }
    function luz(x, y, r, a){
      const g = e.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, tinta(a)); g.addColorStop(1, tinta(0));
      e.fillStyle = g; e.fillRect(-40, -40, W + 80, H + 80);
    }
    // paredes, piso y techo de un cuarto visto de frente
    function cuarto(x0, y0, x1, y1, a){
      caja(x0, y0, x1 - x0, y1 - y0, null, a);
      [[x0, y0, -30, -30], [x1, y0, W + 30, -30], [x0, y1, -30, H + 30], [x1, y1, W + 30, H + 30]].forEach(([x, y, u, v]) => linea([[x, y], [u, v]], a));
    }
    function baldosas(y, a){
      for(let i = -6; i <= 6; i++) linea([[240 + i * 34, y], [240 + i * 112, H + 20]], a);
      [y + 14, y + 34, y + 62].forEach(v => linea([[-30, v], [W + 30, v]], a));
    }

    // ---------- Habitaciones ----------
    const SALAS = {
      entrada(){
        luz(240, 150, 250, .13); cuarto(130, 52, 350, 188, .2); baldosas(188, .09);
        caja(205, 78, 70, 110, sombra(.35), .36); linea([[240, 78], [240, 188]], .36);
        ovalo(232, 136, 2, 2, tinta(.5)); ovalo(248, 136, 2, 2, tinta(.5));
        caja(152, 86, 30, 46, null, .17); linea([[167, 86], [167, 132]], .14); caja(298, 86, 30, 46, null, .17); linea([[313, 86], [313, 132]], .14);
        for(let i = 0; i < 7; i++) linea([[350 + i * 20, 188 - i * 19], [350 + i * 20, 207 - i * 19], [370 + i * 20, 207 - i * 19]], .17);
        linea([[352, 150], [482, 26]], .22);
        linea([[100, 215], [100, 110]], .22); linea([[100, 118], [86, 130]], .2); linea([[100, 112], [114, 124]], .2); ovalo(100, 218, 14, 4, null, .2);
      },
      cocina(){
        luz(215, 130, 240, .12); cuarto(96, 46, 384, 176, .17); baldosas(176, .13);
        caja(104, 120, 150, 56, sombra(.4), .24); [142, 180, 218].forEach(x => linea([[x, 120], [x, 176]], .17));
        caja(110, 62, 120, 30, null, .17); caja(318, 72, 46, 104, sombra(.3), .24); linea([[318, 106], [364, 106]], .2);
        linea([[250, -10], [250, 70]], .2); forma([[236, 82], [264, 82], [257, 70], [243, 70]], null, .28);
        forma([[162, 190], [330, 190], [356, 214], [138, 214]], sombra(.45), .34);
        [[142, 214, 142, 262], [352, 214, 352, 262], [168, 214, 168, 240], [326, 214, 326, 240]].forEach(([a, b, x, y]) => linea([[a, b], [x, y]], .27));
        [[120, 196], [374, 196], [200, 168], [292, 168]].forEach(([x, y]) => { caja(x - 14, y - 36, 28, 36, null, .22); linea([[x - 14, y], [x + 14, y], [x + 14, y + 36]], .22); linea([[x - 14, y], [x - 14, y + 36]], .22); });
      },
      salon(){
        luz(250, 175, 190, .07); cuarto(110, 60, 370, 182, .09); baldosas(182, .04);
        forma([[70, 210], [78, 172], [196, 172], [204, 210], [204, 244], [70, 244]], sombra(.5), .17); linea([[70, 210], [204, 210]], .13); linea([[137, 172], [137, 210]], .11);
        forma([[330, 206], [336, 166], [396, 166], [404, 206], [404, 238], [330, 238]], sombra(.5), .13);
        caja(206, 94, 78, 50, sombra(.8), .24); caja(212, 144, 66, 24, null, .12);
        forma([[218, 99], [240, 99], [226, 138], [214, 138]], tinta(.045)); linea([[252, 120], [268, 120]], .07);   // el reflejo del cuarto vacío
        caja(300, 76, 46, 62, null, .13); linea([[323, 76], [323, 138]], .1); linea([[300, 107], [346, 107]], .1);
      },
      pasillo(s){
        const f = s.foco;
        luz(240, 160, 230, .12);
        for(let i = 0; i < 6; i++){ const k = Math.pow(.68, i); caja(240 - 250 * k, 135 - 150 * k, 500 * k, 300 * k, null, .21 * k + .04); }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => linea([[240 + x * 250, 135 + y * 150], [240 + x * 34, 135 + y * 20]], .2));
        [-1, 1].forEach(l => { forma([[240 + l * 214, 62], [240 + l * 156, 84], [240 + l * 156, 218], [240 + l * 214, 253]], null, .22); forma([[240 + l * 112, 99], [240 + l * 86, 108], [240 + l * 86, 177], [240 + l * 112, 193]], null, .15); });
        caja(206, 115, 68, 40, sombra(1));
        if(f > 0) ovalo(240, 135, 30 + f * 12, 20 + f * 8, sombra(.7 * f));
      },
      oficina(s){
        luz(240, 95, 220, .17);
        for(let f = 0; f < 3; f++) for(let k = 0; k < 3; k++){
          const x = 156 + k * 58, y = 16 + f * 36, n = f * 3 + k + 1;
          caja(x, y, 52, 31, tinta(n === s.camara ? .3 : .13), .4);
          linea([[x + 7, y + 22], [x + 19, y + 11], [x + 30, y + 18], [x + 45, y + 8]], .3);
          e.fillStyle = tinta(.65); e.font = "9px monospace"; e.fillText("0" + n, x + 3, y + 10);
        }
        forma([[92, 136], [388, 136], [420, 216], [60, 216]], sombra(.35), .28);
        caja(180, 150, 82, 24, null, .23); for(let i = 1; i < 7; i++) linea([[180 + i * 12, 152], [180 + i * 12, 172]], .12);
        ovalo(300, 164, 8, 11, null, .24); ovalo(128, 168, 13, 13, null, .26); caja(332, 148, 40, 30, null, .17);
        e.save(); e.translate(240, 236); e.rotate(s.silla);                 // la silla, vista desde arriba, aún girando
        ovalo(0, 0, 27, 25, sombra(.65), .33);
        e.strokeStyle = tinta(.5); e.lineWidth = 7; e.beginPath(); e.arc(0, 0, 33, .35, Math.PI - .35); e.stroke();
        [-1, 1].forEach(l => caja(l * 31 - 4, -18, 8, 28, sombra(.5), .3));
        e.restore();
      },
      garaje(){
        luz(200, 150, 260, .11); cuarto(80, 44, 400, 190, .15);
        caja(112, 62, 196, 128, sombra(.3), .26); for(let y = 76; y < 190; y += 14) linea([[112, y], [308, y]], .15);
        forma([[150, 238], [170, 196], [214, 172], [330, 170], [386, 200], [452, 212], [458, 246], [150, 250]], sombra(.6), .24);   // algo bajo una lona
        linea([[214, 172], [232, 210], [224, 248]], .13); linea([[330, 170], [348, 214], [366, 247]], .13);
        [82, 108, 134].forEach(y => linea([[326, y], [394, y]], .22)); [[334, 96], [352, 96], [372, 122], [340, 122]].forEach(([x, y]) => caja(x, y, 14, 12, null, .15));
        caja(20, 74, 40, 38, null, .18); linea([[20, 74], [42, 92], [34, 112]], .26); linea([[42, 92], [60, 86]], .2);
      },
      escaleras(){
        luz(240, 70, 230, .11);
        for(let i = 0; i < 11; i++){
          const k = i / 10, y = 262 - i * 20 + k * k * 22, m = 205 - i * 14.5;
          caja(240 - m, y - 11, m * 2, 11, sombra(.25), .25 - k * .15); linea([[240 - m + 13, y - 20], [240 + m - 13, y - 20]], .13 - k * .09);
        }
        linea([[12, 215], [180, 22]], .33, 2); linea([[468, 215], [300, 22]], .2);
        for(let i = 0; i < 8; i++){ const x = 22 + i * 21, y = 203 - i * 24; linea([[x, y], [x, y + 44 - i * 3]], .23 - i * .018); }
      },
      bloqueada(){},
      estrecho(s){
        luz(240, 150, 200, .13);
        for(let i = 0; i < 5; i++){ const k = Math.pow(.72, i); caja(240 - 150 * k, 138 - 150 * k, 300 * k, 300 * k, null, .13 * k + .04); }
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => linea([[240 + x * 150, 138 + y * 150], [240 + x * 36, 138 + y * 46]], .22));
        const p = s.puerta;                                               // 0 cerrada, 1 abierta del todo
        caja(212, 86, 56, 98, sombra(1), .35);
        const ancho = 56 * (1 - p), alza = 15 * p;
        if(ancho > 2){
          forma([[212, 86], [212 + ancho, 86 - alza], [212 + ancho, 184 + alza], [212, 184]], "rgb(7,22,12)", .45);
          linea([[212 + ancho * .16, 98], [212 + ancho * .84, 98 - alza * .6], [212 + ancho * .84, 128], [212 + ancho * .16, 128], [212 + ancho * .16, 98]], .18);
          ovalo(212 + ancho * .84, 138, 2, 2, tinta(.7));
        } else linea([[212, 86], [212, 184]], .45, 3);
      }
    };

    function impacto(k){                                    // algo golpea de lleno la lente
      const r = 40 + k * 330;
      const g = e.createRadialGradient(240, 135, r * .25, 240, 135, r);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.75, "rgba(0,0,0,.96)"); g.addColorStop(1, "rgba(0,0,0,0)");
      e.fillStyle = g; e.fillRect(0, 0, W, H);
      for(let i = 0; i < 13; i++){
        let a = i / 13 * 6.283 + (i % 3) * .17, x = 262, y = 118;
        const puntos = [[x, y]];
        for(let j = 0; j < 5; j++){ a += ((i * 7 + j * 5) % 9 - 4) * .07; x += Math.cos(a) * 44; y += Math.sin(a) * 38; puntos.push([x, y]); }
        e.strokeStyle = "rgba(220,255,225,.7)"; e.lineWidth = 1.4; e.beginPath(); puntos.forEach((p, n) => n ? e.lineTo(p[0], p[1]) : e.moveTo(p[0], p[1])); e.stroke();
      }
    }

    // ---------- Un fotograma ----------
    function pintar(s){
      c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
      if(s.negro) return;
      e.setTransform(1, 0, 0, 1, 0, 0);
      e.fillStyle = "#020a05"; e.fillRect(0, 0, W, H);
      e.save();
      e.translate(W / 2 + s.panX, H / 2); e.rotate(s.inclinacion); e.scale(1.07, 1.07); e.translate(-W / 2, -H / 2);
      (SALAS[s.sala] || SALAS.bloqueada)(s);
      e.restore();
      if(s.sombra !== null){                                // una silueta cruza muy cerca del lente
        const x = -190 + s.sombra * 860;
        const g = e.createRadialGradient(x, 150, 30, x, 150, 205);
        g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(.62, "rgba(0,0,0,.96)"); g.addColorStop(1, "rgba(0,0,0,0)");
        e.fillStyle = g; e.fillRect(0, 0, W, H);
      }
      if(s.impacto > 0) impacto(s.impacto);
      c.globalAlpha = s.estable;
      if(s.enfoque > 0) c.filter = "blur(" + (s.enfoque * 3).toFixed(1) + "px)";
      c.drawImage(escena, 0, 0);
      c.filter = "none"; c.globalAlpha = 1;
      // interferencias
      if(s.barrido !== null){
        const y = s.barrido * (H + 60) - 30;
        for(let k = 0; k < 7; k++){ const h = al(3, 13), v = y + al(-34, 26); c.drawImage(lienzo, 0, v, W, h, al(-55, 55), v, W, h); c.fillStyle = tinta(al(.03, .16)); c.fillRect(0, v, W, al(1, 3)); }
      }
      if(s.desfase) for(let y = 0; y < H; y += 18) c.drawImage(lienzo, 0, y, W, 18, (Math.random() - .5) * s.desfase, y, W, 18);
      if(s.lineas) for(let k = 0; k < 4; k++){ c.fillStyle = tinta(al(.04, .13)); c.fillRect(0, al(0, H), W, 1); }
      c.globalAlpha = s.ruido; c.drawImage(granos[Math.floor(Math.random() * 3)], 0, 0); c.globalAlpha = 1;
      if(s.bloques > 0){
        for(let i = 0; i < s.bloques * 150; i++){ const v = Math.floor(al(15, 120)); c.fillStyle = "rgb(" + v + "," + (v + 6) + "," + v + ")"; c.fillRect(Math.floor(al(0, 30)) * 16, Math.floor(al(0, 17)) * 16, 16 * Math.ceil(al(0, 3)), 16); }
      }
      const vi = c.createRadialGradient(240, 135, 90, 240, 135, 290);
      vi.addColorStop(0, "rgba(0,0,0,0)"); vi.addColorStop(1, "rgba(0,0,0,.85)");
      c.fillStyle = vi; c.fillRect(0, 0, W, H);
    }
    return { pintar };
  }

  // estado inicial de cada cámara
  const limpio = () => ({ sala: "bloqueada", camara: 0, negro: false, estable: 1, ruido: .09, panX: 0, inclinacion: 0, sombra: null,
    barrido: null, desfase: 0, lineas: false, enfoque: 0, foco: 0, silla: 0, puerta: 0, bloques: 0, impacto: 0 });

  return { crear, limpio };
})();
