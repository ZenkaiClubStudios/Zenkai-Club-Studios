// Gráfico de radar en SVG (sin librerías externas)

const ARCOIRIS = ["#ff00ff", "#ff0080", "#ffb400", "#00ffff", "#0080ff", "#8000ff", "#ff00ff"];

function dibujarRadar(lienzo, pie, etiquetas, series, ocultas){
  const W = 480, H = 380, cx = W / 2, cy = H / 2, R = 140;
  const visibles = series.filter(s => !ocultas.has(s.label));
  const mayor = Math.max(100, ...visibles.flatMap(s => s.data).filter(Number.isFinite));
  const paso = mayor <= 100 ? 20 : Math.pow(10, Math.floor(Math.log10(mayor))) / 2;
  const tope = Math.ceil(mayor / paso) * paso;
  const punto = (i, r) => {
    const a = -Math.PI / 2 + i * 2 * Math.PI / etiquetas.length;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const xy = (i, r) => punto(i, r).map(n => n.toFixed(1)).join(",");

  let defs = "", cuerpo = "";
  for(let k = 1; k <= 5; k++) cuerpo += '<circle class="r-anillo" cx="' + cx + '" cy="' + cy + '" r="' + (R * k / 5) + '"/>';
  etiquetas.forEach((t, i) => {
    const [x, y] = punto(i, R + 14);
    const ancla = Math.abs(x - cx) < 5 ? "middle" : x > cx ? "start" : "end";
    cuerpo += '<line class="r-eje" x1="' + cx + '" y1="' + cy + '" x2="' + punto(i, R)[0] + '" y2="' + punto(i, R)[1] + '"/>' +
      '<text class="r-etiqueta" x="' + x + '" y="' + (y + 4) + '" text-anchor="' + ancla + '">' + t + "</text>";
  });

  visibles.forEach((s, n) => {
    const stops = s.arcoiris ? ARCOIRIS : s.fill;
    defs += '<linearGradient id="rg' + n + '" x1="0" y1="0" x2="1" y2="1">' +
      stops.map((c, j) => '<stop offset="' + (stops.length < 2 ? 0 : j / (stops.length - 1)) + '" stop-color="' + c + '"' + (s.arcoiris ? ' stop-opacity=".4"' : "") + "/>").join("") + "</linearGradient>";
    const puntos = s.data.map((v, i) => xy(i, R * Math.max(0, Number(v) || 0) / tope));
    const color = s.arcoiris ? "#fff" : s.color;
    cuerpo += '<polygon points="' + puntos.join(" ") + '" fill="url(#rg' + n + ')" stroke="' + color + '" stroke-width="' + (s.arcoiris ? 4 : s.width) + '" stroke-dasharray="' + (s.dash || "") + '" stroke-linejoin="round"/>';
    cuerpo += puntos.map((pt, i) => {
      const [x, y] = pt.split(",");
      return '<circle class="r-punto" cx="' + x + '" cy="' + y + '" r="3.5" fill="' + color + '"><title>' + etiquetas[i] + " · " + s.label + ": " + s.data[i] + "</title></circle>";
    }).join("");
  });

  lienzo.innerHTML =
    '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Gráfico de estadísticas"><defs>' + defs + "</defs>" + cuerpo + "</svg>";
  pie.innerHTML =
    '<div class="r-leyenda">' + series.map(s =>
      '<button type="button" data-serie="' + s.label + '" aria-pressed="' + !ocultas.has(s.label) + '"><i style="background:' + s.color + '"></i>' + (s.tachado ? "<s>" + s.tachado + "</s> " : "") + s.label + "</button>").join("") + "</div>" +
    '<div class="r-lectura" aria-live="polite">Toca o pasa el cursor por un punto para ver su valor</div>';
}
