// Registro de personajes. Los datos llegan desde data/personajes.js.

const STAT_NAMES = ["Fuerza", "Velocidad", "Stamina", "Potencial", "Precisión", "Durabilidad", "Inteligencia"];
const LOGO_CLUB = "https://i.imgur.com/5Z7SpAw.png";

// Valores por defecto: en los archivos de datos solo se escribe lo que cambia
// El Poder Dorado, encendido, asegura al menos este Ki Dimensional
const DORADO_KI_MINIMO = 7;

const KI_DEFECTO = {
  kiDimensional: 0,
  kiDemonio: 0,
  kiPurgatorio: 0,
  kiVacio: { active: false, carga: 80, nivelDestruccion: 7 },
  poderDorado: { active: false, porcentaje: 50 },
  magia: { active: false, control: 64, tipo: "constante" },
  kiEspiritual: { active: false, tipo: "normal", objetivo: { active: true, nombre: "Tai Long", stats: [58, 59, 65, 70, 63, 64] }, anexion: { boostPercentage: 20 }, entidad: { cristalesActivos: false, controlMental: 75, toleranciaKiDimensional: 25, corrupcionMental: 30 } },
  kiPuro: { active: false, tipo: "normal", rango: "angel", pureza: 64, corrupcion: 25 }
};

const PERSONAJES = [];
const CREADORES = [];

function crearPersonaje(creador, datos){
  const base = JSON.parse(JSON.stringify(KI_DEFECTO));
  const p = Object.assign(base, JSON.parse(JSON.stringify(datos)));
  ["kiVacio", "magia", "kiEspiritual", "kiPuro", "poderDorado"].forEach(k => {
    p[k] = Object.assign({}, KI_DEFECTO[k], datos[k] || {});
    p[k] = JSON.parse(JSON.stringify(p[k]));
  });
  // Queda el mayor entre su Ki Dimensional y el mínimo (con Vacío no recibe nada)
  if(p.poderDorado.active && !p.kiVacio.active) p.kiDimensional = Math.max(p.kiDimensional, DORADO_KI_MINIMO);
  p.stats = STAT_NAMES.map((n, i) => [n, datos.stats[i]]);
  p.logoPath = datos.logoPath || LOGO_CLUB;
  p.creador = creador;
  return p;
}

function registrarPersonajes(creador, lista){
  if(!CREADORES.includes(creador)) CREADORES.push(creador);
  lista.forEach(datos => PERSONAJES.push({ creador: creador, datos: datos, id: datos.id }));
}

// Formato de data/personajes.js: una sola lista donde cada personaje dice su creador
function cargarPersonajes(lista){
  lista.forEach(d => {
    const datos = Object.assign({}, d);
    delete datos.creador;
    registrarPersonajes(d.creador || "Otros", [datos]);
  });
}

// Devuelve siempre una copia nueva (el Ki de Vacío modifica sus valores en vivo)
function obtenerPersonaje(id){
  const r = PERSONAJES.find(x => x.id === id);
  return r ? crearPersonaje(r.creador, r.datos) : null;
}
