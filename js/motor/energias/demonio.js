// Ki de Demonio

function calculateDemonBoost(kiDemonio){
  if(kiDemonio < 5) return 0;
  const boostPercentage = (kiDemonio / 100) * 35;
  return boostPercentage;
}

function applyDemonBoost(statValue, demonBoost, statName){
  const multipliers = {
    "Fuerza": 0.997,      // 35% * 0.997 = 34.9%
    "Velocidad": 1.029,   // 35% * 1.029 = 36%
    "Potencial": 1.36,    // 35% * 1.36 = 47.6%
    "Durabilidad": 1.143  // 35% * 1.143 = 40%
  };
  
  const mult = multipliers[statName];
  if(!mult) return statValue;
  
  return Math.round(statValue * (1 + (demonBoost * mult) / 100));
}

function applyDemonDebuff(intelligenceValue, kiDemonio){
  if(kiDemonio < 5) return intelligenceValue;
  const debuffPercentage = (kiDemonio / 100) * 15;
  const debuffedValue = Math.round(intelligenceValue * (1 - debuffPercentage / 100));
  return Math.max(debuffedValue, 1);
}

function getDemonRank(pct){
  if(pct < 60) return {level: "Mortal", color: "rgba(139,0,0,0.6)"};
  if(pct < 86) return {level: "Demonio del Infierno", color: "rgba(220,20,60,0.7)"};
  if(pct < 93) return {level: "Demonio Noble del Infierno", color: "rgba(255,0,0,0.8)"};
  return {level: "Realeza del Infierno", color: "rgba(255,20,0,0.9)"};
}

function getDemonDesc(pct){
  if(pct < 60) return "Posees Ki de Demonio pero aún mantienes tu naturaleza mortal. El poder infernal fluye débilmente en ti, sin transformarte completamente.";
  if(pct < 86) return "Eres un Demonio del Infierno verdadero. Tu poder infernal es considerable y puedes transformarte en un demonio completo en momentos de necesidad.";
  if(pct < 93) return "Eres un Demonio Noble del Infierno, con poder considerable y prestigio entre tu raza. Tu naturaleza demoníaca es prácticamente pura.";
  return "Perteneces a la Familia Real del Infierno. Tu poder infernal es casi absoluto y tu linaje demoníaco es incontestable. Eres una entidad de realeza infernal.";
}
