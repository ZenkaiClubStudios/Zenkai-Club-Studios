// Ki del Purgatorio

function calculatePurgatoryBoost(kiPurgatorio){
  if(kiPurgatorio < 5) return 0;
  const boostPercentage = (kiPurgatorio / 100) * 28;
  return boostPercentage;
}

function applyPurgatoryBoost(statValue, purgBoost, statName){
  const multipliers = {
    "Fuerza": 1.264,      // 28% * 1.264 = 35.4%
    "Velocidad": 1.296,   // 28% * 1.296 = 36.3%
    "Potencial": 0.5,     // 28% * 0.5 = 14%
    "Precisión": 0.725,   // 28% * 0.725 = 20.3%
    "Inteligencia": 0.4   // 28% * 0.4 = 11.2%
  };
  
  const mult = multipliers[statName];
  if(!mult) return statValue;
  
  return Math.round(statValue * (1 + (purgBoost * mult) / 100));
}

function getPurgatoryRank(pct){
  if(pct < 60) return {level: "Portador Afligido", color: "rgba(40,80,200,0.45)"};
  if(pct < 86) return {level: "Demonio del Purgatorio", color: "rgba(60,120,255,0.6)"};
  if(pct < 93) return {level: "Noble del Purgatorio", color: "rgba(90,160,255,0.75)"};
  return {level: "Realeza del Purgatorio", color: "rgba(130,200,255,0.9)"};
}

function getPurgatoryDesc(pct){
  if(pct < 60) return "Eres un alma marcada por la tristeza. El Ki del Purgatorio fluye débilmente, otorgando serenidad y cambios leves.";
  if(pct < 86) return "Tu alma pertenece al Purgatorio. Tu poder nace de la melancolía y el rencor; su energía es fría y sostenida.";
  if(pct < 93) return "Eres un Noble del Purgatorio. Tu Ki azul brinda dominio sereno y profundo, moldeado por la pena y la resolución.";
  return "Perteneces a la Realeza del Purgatorio. Tu Ki es antiguo y poderoso, nutrido por siglos de rencor y tristezas transformadas en fuerza.";
}
