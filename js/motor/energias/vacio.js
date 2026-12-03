// Ki de Vacío

function calculateVoidBoost(carga, nivelDestruccion){
  let baseBoost = 0;
  if(carga <= 20) baseBoost = -10;
  else if(carga <= 40) baseBoost = 0;
  else if(carga <= 60) baseBoost = 20;
  else if(carga <= 80) baseBoost = 40;
  else baseBoost = 65;
  
  const multipliers = {
    1: 1.0, 2: 1.0, 3: 1.0,
    4: 1.3, 5: 1.3, 6: 1.3,
    7: 1.6, 8: 1.6, 9: 1.6,
    10: 2.0
  };
  
  return baseBoost * (multipliers[nivelDestruccion] || 1.0);
}

function getStaminaModifier(nivelDestruccion){
  if(nivelDestruccion <= 3) return -0.35;
  if(nivelDestruccion <= 5) return -0.20;
  if(nivelDestruccion <= 7) return 0;
  if(nivelDestruccion <= 8) return 0.15;
  if(nivelDestruccion <= 9) return 0.30;
  return 0.50;
}

function applyVoidBoost(p, statValue, voidBoost, statName){
  const multipliers = {
    "Fuerza": 1.8,
    "Velocidad": 1.5,
    "Stamina": 0.8,
    "Potencial": 2.2,
    "Precisión": 0.8,
    "Durabilidad": 1.7,
    "Inteligencia": 0.5
  };
  
  const mult = multipliers[statName] || 1.0;
  
  if(statName === "Stamina"){
    const staminaPenalty = getStaminaModifier(p.kiVacio.nivelDestruccion);
    return Math.round(statValue * (1 + (voidBoost * mult) / 100 + staminaPenalty));
  }
  
  return Math.round(statValue * (1 + (voidBoost * mult) / 100));
}

function getVoidChargeStatus(carga){
  if(carga <= 20) return {status: "CRÍTICO", color: "rgba(200,0,0,1)", desc: "Tu poder está casi agotado. Debes destruir urgentemente."};
  if(carga <= 40) return {status: "Bajo", color: "rgba(255,100,0,1)", desc: "Necesitas destruir pronto para mantener tu poder."};
  if(carga <= 60) return {status: "Medio", color: "rgba(255,180,0,1)", desc: "Tu poder está estable pero necesitarás destruir eventualmente."};
  if(carga <= 80) return {status: "Alto", color: "rgba(255,200,80,1)", desc: "Tu Ki de Vacío fluye con gran intensidad."};
  return {status: "MÁXIMO", color: "rgba(255,220,100,1)", desc: "Tu poder rivaliza con el Ki Dimensional mismo."};
}

function getVoidDestructionLevel(nivel){
  const levels = {
    1: "Iniciado del Vacío",
    2: "Iniciado del Vacío",
    3: "Iniciado del Vacío",
    4: "Destructor Planetario",
    5: "Destructor Planetario",
    6: "Destructor Planetario",
    7: "Aniquilador Dimensional",
    8: "Aniquilador Dimensional",
    9: "Aniquilador Dimensional",
    10: "Devorador del Multiverso"
  };
  return levels[nivel] || "Desconocido";
}

function calculateVoidDrainRate(nivelDestruccion, currentCarga){
  if(currentCarga >= 100){
    return 2.0;
  }
  
  if(nivelDestruccion >= 9) return 0.01;
  if(nivelDestruccion >= 6) return 0.15;
  
  if(currentCarga > 70){
    return 0.5;
  }
  return 0.3;
}

function calculateVoidRegenRate(nivelDestruccion, currentCarga){
  if(nivelDestruccion < 7) return 0;
  
  if(currentCarga >= 90 && currentCarga <= 100){
    return 0;
  }
  
  const regenRates = {
    7: 0.08,
    8: 0.15,
    9: 0.25,
    10: 0.40
  };
  
  return regenRates[nivelDestruccion] || 0;
}
