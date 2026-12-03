// Poder Dorado
// Se enciende como los demás Ki, tiene su propio porcentaje y asegura un mínimo
// de Ki Dimensional (DORADO_KI_MINIMO, en registro.js). El Vacío lo devora.

// Cuánto sube cada estadística con el Poder Dorado al 100 % (al 50 % es la mitad)
const DORADO_AL_100 = { "Fuerza": 35.3, "Velocidad": 36.2, "Stamina": 40.2, "Potencial": 25, "Durabilidad": 20 };

// Mientras está encendido, este nombre reemplaza al del Ki Dimensional
const NOMBRE_DORADO = "<s>Ki Dimensional</s> Poder Dorado";

const doradoActivo = p => !!p.poderDorado.active && !p.kiVacio.active;

function applyGoldBoost(statValue, goldPct, statName){
  const alCien = DORADO_AL_100[statName];
  if(!alCien || !goldPct) return statValue;
  return Math.round(statValue * (1 + (alCien * goldPct / 100) / 100));
}

function getGoldRank(pct){
  if(pct < 60) return {level: "Portador del Destello"};
  if(pct < 86) return {level: "Guerrero Dorado"};
  if(pct < 93) return {level: "Noble Dorado"};
  return {level: "Soberano Dorado"};
}

function getGoldDesc(pct){
  if(pct < 60) return "El oro apenas despierta en ti. Un destello recorre tu cuerpo y lo fortalece, aunque todavía va y viene.";
  if(pct < 86) return "Tu aura dorada ya responde a tu voluntad. Fuerza, velocidad y resistencia crecen juntas mientras brillas.";
  if(pct < 93) return "El oro te envuelve por completo y se mantiene estable. Pocos logran sostener un combate largo contra tu brillo.";
  return "Eres la cima del Poder Dorado. Hasta el Ki Dimensional cambia de nombre ante ti y fluye como oro puro.";
}
