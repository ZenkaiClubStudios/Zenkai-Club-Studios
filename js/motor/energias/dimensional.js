// Ki Dimensional y Magia

function calculateKiBoost(kiDimensional, magia){
  let availableKi = kiDimensional;
  
  if(magia && magia.active) {
    const kiUsagePercentage = calculateMagicKiUsage(magia.control, magia.tipo);
    // El uso es un PORCENTAJE del Ki Dimensional que tienes
    const kiConsumed = (kiDimensional * kiUsagePercentage) / 100;
    availableKi = Math.max(0, kiDimensional - kiConsumed);
  }
  
  if(availableKi < 5) return 0;
  
  // Resto del código igual...
  const boostMinimo = 10;
  const boostMaximo = 1000;
  const rangoKi = 95;
  const exponente = 0.68;
  
  const adjustedKi = availableKi - 5;
  const progreso = adjustedKi / rangoKi;
  
  const factorEscalado = Math.pow(progreso, exponente);
  const boostTotal = boostMinimo + ((boostMaximo - boostMinimo) * factorEscalado);
  
  return boostTotal;
}

function applyKiBoost(statValue, kiBoost, statName){
  if(statName === "Inteligencia") return statValue;
  return Math.round(statValue * (1 + kiBoost / 100));
}

function calculateMagicKiUsage(magiaControl, magiaTipo){
  let baseUsage = 0;
  
  if(magiaTipo === "destructiva"){
    baseUsage = 45;
  } else {
    baseUsage = 15;
  }
  
  const controlReduction = (magiaControl / 100) * 0.6;
  const finalUsage = baseUsage * (1 - controlReduction);
  
  return Math.max(finalUsage, 5);
}

function getMagicControlLevel(control){
  if(control <= 40) return {level: "Bajo", color: "rgba(255,50,50,1)", risk: "crítico"};
  if(control <= 70) return {level: "Moderado", color: "rgba(255,140,0,1)", risk: "alto"};
  return {level: "Alto", color: "rgba(255,200,0,1)", risk: "moderado"};
}

function getMagicRiskDescription(control, tipo){
  const isDestructive = tipo === "destructiva";
  
  if(control <= 40){
    if(isDestructive){
      return "⚠️ PELIGRO EXTREMO: Tu control sobre la Magia Destructiva es peligrosamente bajo. El Ki Dimensional fluye sin restricción a través de tu cuerpo, causando daño masivo a tus células. La muerte por colapso dimensional es casi inevitable si continúas usando magia en este estado.";
    }
    return "⚠️ PELIGRO CRÍTICO: Tu bajo control sobre la Magia Constante te expone a niveles peligrosos de Ki Dimensional. Tu cuerpo no está preparado para manejar esta energía. Existe un riesgo muy alto de daño permanente o muerte por exposición prolongada.";
  }
  
  if(control <= 70){
    if(isDestructive){
      return "⚠️ RIESGO ALTO: Tu control moderado sobre la Magia Destructiva reduce el peligro, pero sigues expuesto a daño considerable. El Ki Dimensional todavía puede dañar tu cuerpo seriamente. Se recomienda extrema precaución y entrenamiento adicional.";
    }
    return "⚠️ RIESGO MODERADO: Con control moderado, puedes manejar la Magia Constante con cierta seguridad, pero aún existe riesgo de daño. El uso prolongado puede causar fatiga extrema y daño acumulativo. Procede con cautela.";
  }
  
  if(isDestructive){
    return "⚠️ RIESGO PRESENTE: Aunque tu control es alto, la Magia Destructiva SIEMPRE conlleva riesgo mortal. Has minimizado el peligro significativamente, pero la exposición al Ki Dimensional nunca es 100% segura. Un maestro verdadero, pero aún mortal.";
  }
  return "✓ RIESGO BAJO: Tu alto control sobre la Magia Constante te permite usarla de forma relativamente segura. El riesgo de muerte es mínimo, aunque la exposición prolongada sigue requiriendo precaución. Has alcanzado un nivel de dominio respetable.";
}

function applyMagicBoost(val, statName, magia) {
  if(!magia || !magia.active) return val;
  
  // La magia SOLO afecta el POTENCIAL
  if(statName !== "Potencial") return val;
  
  const control = magia.control || 50;
  
  // Calcular boost basado en el control de magia
  let potentialBoost = 0;
  
  if(control < 20) {
    // Poco control = boost mínimo o nulo
    potentialBoost = control * 0.5; // 0% a 10% de boost
  } else if(control <= 50) {
    // Control moderado-bajo
    potentialBoost = 10 + ((control - 20) * 1.9); // 10% a 55% de boost
  } else if(control <= 80) {
    // Control alto
    potentialBoost = 55 + ((control - 50) * 2.4); // 55% a 115% de boost
  } else {
    // Control maestro
    potentialBoost = 115 + ((control - 80) * 4); // 115% a 175% de boost
  }
  
  // Tipo de magia afecta el boost máximo
  if(magia.tipo === "destructiva") {
    potentialBoost *= 1.9; // 20% más de boost para magia destructiva
  }
  
  return Math.min(Math.round(val * (1 + potentialBoost / 100)), 100);
}
