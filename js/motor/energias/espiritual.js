// Ki Espiritual

function getSpiritType(tipo){
  if(tipo === "normal") return {name: "Espíritu Normal", color: "rgba(0,200,255,1)"};
  if(tipo === "anexion") return {name: "Espíritu con Anexión", color: "rgba(186,85,211,1)"};
  return {name: "La Entidad", color: "rgba(100,255,150,1)"};
}

function applySpiritCopy(baseStats, spiritData){
  // LA ENTIDAD: Tiene stats propios, todos los físicos son ?? pero se potencian internamente
  if(spiritData.tipo === "entidad"){
    return baseStats.map((s) => {
      if(s[0] === "Inteligencia"){
        // Boost por corrupción mental (visible)
        return [s[0], s[1] + Math.round((spiritData.entidad.corrupcionMental / 100) * s[1])];
      }
      // Stats físicos existen pero se muestran como ??
      return [s[0], "??"];
    });
  }
  
  // ESPÍRITU NORMAL Y ANEXIÓN: copian al objetivo
  if(!spiritData.objetivo.active){
    // No está copiando: retorna ?? para stats físicos
    return baseStats.map((s) => {
      if(s[0] === "Inteligencia"){
        return s; // Inteligencia siempre visible
      }
      return [s[0], "??"];
    });
  }
  
  // Está copiando: aplicar stats del objetivo
  const targetStats = spiritData.objetivo.stats;
  return baseStats.map((s, i) => {
    if(s[0] === "Inteligencia"){
      return s; // Inteligencia del espíritu, no copiada
    }
    
    // Stats físicos copiados
    let copiedValue = targetStats[i];
    
    if(spiritData.tipo === "anexion"){
      // Anexión: supera al objetivo
      const boost = spiritData.anexion.boostPercentage / 100;
      copiedValue = Math.round(copiedValue * (1 + boost));
    }
    // "normal" copia exactamente sin modificar
    
    return [s[0], copiedValue];
  });
}

function getSpiritWarning(tipo){
  if(tipo === "normal"){
    return "⚠️ VULNERABILIDAD CRÍTICA: Como espíritu, eres extremadamente vulnerable al Ki Dimensional. El contacto directo con esta energía puede destruir tu esencia por completo. Evita enfrentamientos con usuarios de Ki Dimensional a toda costa.";
  }
  if(tipo === "anexion"){
    return "⚠️ PRECAUCIÓN: Aunque la Anexión te ha fortalecido considerablemente, sigues siendo vulnerable al Ki Dimensional. Tu resistencia es mayor que un espíritu normal, pero el riesgo de destrucción persiste.";
  }
  return "✓ TOLERANCIA PARCIAL: Como Entidad, has desarrollado una resistencia única al Ki Dimensional. Puedes tolerar niveles bajos de exposición, pero sigues siendo vulnerable a concentraciones altas.";
}

function getEntityCognitiveAnalysis(){
  return "🌑 Perfil de La Entidad: Tu naturaleza como ser incompleto, carente de vida y alma, ha alterado fundamentalmente tu cognición. La corrupción de tu forma no viva no deteriora tu mente, sino que la transforma en algo antinatural. Operas fuera de los parámetros normales de inteligencia mortal, con una consciencia distorsionada que procesa información de maneras incomprensibles para los vivos. Tu mente corrupta es a la vez tu maldición y tu mayor ventaja.";
}

function calculateEntityAverage(baseStats, spiritData){
  // La Entidad usa sus stats base pero los potencia con su Ki
  const weights = {
    "Fuerza": 1.6,
    "Velocidad": 1.8,
    "Stamina": 1.9,
    "Durabilidad": 1.7,
    "Potencial": 1.6,
    "Precisión": 0.92,
    "Inteligencia": 0.46
  };
  
  let totalWeight = 0;
  let weightedSum = 0;
  
  for(let i = 0; i < baseStats.length; i++){
    const name = baseStats[i][0];
    let value = baseStats[i][1];
    
    // Boost por naturaleza de La Entidad
    if(name === "Inteligencia"){
      value = value + Math.round((spiritData.entidad.corrupcionMental / 100) * value);
    } else {
      // Stats físicos se potencian con cristales y control mental
      const entityBoost = (spiritData.entidad.controlMental / 100) * 0.35; // +35% máximo
      const crystalBoost = spiritData.entidad.cristalesActivos ? 0.15 : 0; // +15% si cristales activos
      value = Math.round(value * (1 + entityBoost + crystalBoost));
    }
    
    let weight = weights[name] || 1;
    
    if(weight > 0){
      weightedSum += value * weight;
      totalWeight += weight;
    }
  }
  
  return Math.round(weightedSum / totalWeight);
}
