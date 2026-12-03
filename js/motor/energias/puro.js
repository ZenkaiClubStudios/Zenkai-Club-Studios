// Ki Puro

function getPureKiType(tipo, rango){
  if(tipo === "normal"){
    if(rango === "arcangel") return {name: "Arcángel Puro", color: "rgba(255,255,255,1)", brightness: "Fluorescente y Cegador"};
    return {name: "Ángel Puro", color: "rgba(255,240,180,1)", brightness: "Cálido y Luminoso"};
  }
  if(tipo === "purgatorio"){
    // En purgatorio se invierten los brillos
    if(rango === "arcangel") return {name: "Arcángel Puro del Purgatorio", color: "rgba(180,220,255,1)", brightness: "Cálido y Luminoso"};
    return {name: "Ángel Puro del Purgatorio", color: "rgba(150,200,255,1)", brightness: "Fluorescente y Cegador"};
  }
  return {name: "Ki Puro Maligno (Regalo de La Presentadora)", color: "rgba(255,100,100,1)", brightness: "Rojizo Fuerte con Destellos Blancos"};
}

function getPureKiRank(pureza, tipo, rango){
  if(tipo === "maligno"){
    // Ki Puro Maligno: a mayor porcentaje, más descontrol
    if(pureza < 30) return {level: "Corrupto Controlado", desc: "Tu corrupción es manejable. Mantienes cierto control sobre tu mentalidad, aunque la agresividad está presente."};
    if(pureza < 60) return {level: "Corrupto Inestable", desc: "La corrupción aumenta tu agresividad. Tu mentalidad se vuelve cada vez más errática e impredecible."};
    if(pureza < 85) return {level: "Corrupto Salvaje", desc: "Tu mente está dominada por la corrupción. La histeria y el descontrol son constantes. Tu poder crece pero tu cordura se desvanece."};
    return {level: "Corrupto Demente", desc: "Has perdido casi toda cordura. Tu mentalidad es completamente histérica y descontrolada. Eres puro caos y destrucción, un peligro incluso para ti mismo."};
  }
  
  if(tipo === "purgatorio"){
    // Ki Puro del Purgatorio (mismo sistema que normal)
    if(pureza < 71) return {level: "Alma del Purgatorio", desc: "Eres un alma que usa Ki Puro del Purgatorio, pero aún no has alcanzado el estatus angelical. Tu conexión con la felicidad te otorga poder, pero limitado."};
    if(pureza < 91) return {level: "Ángel del Purgatorio", desc: "Has alcanzado el rango de Ángel del Purgatorio. Tu Ki Puro nacido de la felicidad te otorga poder considerable y control sobre tus habilidades celestiales."};
    
    // Arcángeles del Purgatorio
    if(rango === "arcangel"){
      if(pureza < 51) return {level: "Arcángel del Purgatorio", desc: "Eres un Arcángel del Purgatorio - guerrero y mandatario celestial. Tu poder supera al de los ángeles comunes y tu dominio sobre el Ki Puro es excepcional."};
      if(pureza < 81) return {level: "Arcángel Puro del Purgatorio", desc: "Perteneces a los Arcángeles Puros del Purgatorio, los más poderosos de tu clase. Tu Ki nacido de la felicidad más profunda rivaliza con las fuerzas celestiales más antiguas."};
      return {level: "Consejo del Purgatorio", desc: "Eres parte del Consejo del Purgatorio, la fusión y cúspide del poder angelical. Gobiernas el Purgatorio junto a los demás miembros, siendo la autoridad máxima de tu reino."};
    }
    
    return {level: "Arcángel Joven del Purgatorio", desc: "Has alcanzado el rango de Arcángel, aunque aún eres joven en este estatus. Tu potencial es inmenso y tu poder sigue creciendo."};
  }
  
  // Ki Puro Normal (del Cielo)
  if(pureza < 71) return {level: "Alma del Cielo", desc: "Eres un alma que usa Ki Puro, pero aún no has alcanzado el estatus angelical. Tu pureza de corazón te permite acceder a este poder, aunque de forma limitada."};
  if(pureza < 91) return {level: "Ángel del Cielo", desc: "Has alcanzado el rango de Ángel. Tu pureza de corazón y tu conexión con el Ki Puro te otorgan poder celestial considerable."};
  
  // Arcángeles del Cielo
  if(rango === "arcangel"){
    if(pureza < 51) return {level: "Arcángel del Cielo", desc: "Eres un Arcángel - guerrero y mandatario del Cielo. Tu poder supera al de los ángeles comunes y tu dominio sobre el Ki Puro es excepcional."};
    if(pureza < 81) return {level: "Arcángel Puro", desc: "Perteneces a los Arcángeles Puros, los más poderosos del Cielo. Tu pureza absoluta y tu dominio del Ki Puro te sitúan entre las entidades celestiales más formidables."};
    return {level: "Consejo Celestial", desc: "Eres parte del Consejo Celestial, la fusión y cúspide del poder angelical. Gobiernas el Cielo junto a los demás miembros del Consejo, siendo la Familia Real celestial."};
  }
  
  return {level: "Arcángel Joven", desc: "Has alcanzado el rango de Arcángel, aunque aún eres joven en este estatus. Tu potencial es inmenso y tu poder sigue creciendo."};
}

function calculatePureKiBoost(pureData){
  if(pureData.tipo === "maligno"){
    const corruptionBoost = (pureData.corrupcion / 100) * 50;
    return corruptionBoost;
  }
  
  if(pureData.tipo === "purgatorio"){
    const baseBoost = pureData.rango === "arcangel" ? 35 : 25;
    return baseBoost;
  }
  
  // Ki Puro Normal
  const purityBoost = (pureData.pureza / 100) * (pureData.rango === "arcangel" ? 40 : 30);
  return purityBoost;
}

function applyPureKiBoost(statValue, pureBoost, statName, pureData){
  const isArchAngel = pureData.rango === "arcangel";
  
  const multipliers = {
    // Ángel Normal (30% boost)
    "Fuerza": isArchAngel ? 0.655 : 0.773,        // Ángel: 23.2% | Arcángel: 26.2%
    "Velocidad": isArchAngel ? 0.983 : 1.143,     // Ángel: 34.3% | Arcángel: 39.3%
    "Stamina": isArchAngel ? 0.683 : 0.777,       // Ángel: 23.3% | Arcángel: 27.3%
    "Potencial": isArchAngel ? 1.015 : 1.487,     // Ángel: 44.6% | Arcángel: 40.6%
    "Precisión": isArchAngel ? 0.858 : 0.810,     // Ángel: 24.3% | Arcángel: 34.3%
    "Durabilidad": isArchAngel ? 0.583 : 0.337,   // Ángel: 10.1% | Arcángel: 23.3%
    "Inteligencia": pureData.tipo === "maligno" ? 0.7 : (isArchAngel ? 0.55 : 0.407) // Ángel: 12.2% | Arcángel: 22%
  };
  
  const mult = multipliers[statName] || 1.0;
  return Math.round(statValue * (1 + (pureBoost * mult) / 100));
}

function getPureKiWarning(tipo, pureza, corrupcion){
  if(tipo === "maligno"){
    return "🔴 CORRUPCIÓN DEL KI PURO: Tu Ki Puro ha sido corrompido por La Presentadora. La tristeza, rencor o sed de venganza han transformado tu esencia angelical en algo errático e inestable. Tu mentalidad se vuelve agresiva y tu poder crece con tu corrupción, pero pierdes claridad mental.";
  }
  
  if(tipo === "purgatorio"){
    return "🩵 KI PURO DEL PURGATORIO: Tu Ki Puro nace de la felicidad y tiene un brillo más resplandeciente. A diferencia del Ki de Demonio del Purgatorio (nacido de tristeza), tu poder proviene de emociones positivas, otorgándote control y equilibrio únicos.";
  }
  
  if(pureza < 60){
    return "⚠️ REQUISITO DE PUREZA: Tu corazón no es lo suficientemente puro. El Ki Puro requiere bondad y pureza absoluta para manifestarse correctamente. Sin un corazón puro, el Ki puede escaparse de tus manos o no responder a tu voluntad.";
  }
  
  return "✨ CORAZÓN PURO: Tu bondad y pureza te permiten manifestar el Ki Puro correctamente. Solo aquellos con corazones buenos pueden percibir y dominar esta energía celestial.";
}

function getPureCognitiveEffect(pureData, intelligenceValue){
  if(pureData.tipo === "maligno"){
    const intelligenceLoss = Math.round((pureData.corrupcion / 100) * intelligenceValue * 0.3);
    return {
      loss: intelligenceLoss,
      description: "🔴 Corrupción Maligna: La corrupción de La Presentadora nubla tu juicio. Tu mentalidad agresiva e inestable reduce tu capacidad de razonamiento estratégico en " + intelligenceLoss + " puntos. El poder viene con caos mental."
    };
  }
  
  if(pureData.tipo === "purgatorio"){
    const intelligenceGain = Math.round((pureData.rango === "arcangel" ? 0.15 : 0.10) * intelligenceValue);
    return {
      gain: intelligenceGain,
      description: "🩵 Felicidad Celestial: El Ki Puro del Purgatorio, nacido de la felicidad, ilumina tu mente. Tu serenidad positiva aumenta tu capacidad cognitiva en " + intelligenceGain + " puntos, otorgándote claridad y sabiduría."
    };
  }
  
  const intelligenceGain = Math.round((pureData.pureza / 100) * (pureData.rango === "arcangel" ? 0.20 : 0.15) * intelligenceValue);
  return {
    gain: intelligenceGain,
    description: "✨ Pureza Divina: Tu corazón puro y bondadoso eleva tu consciencia. El Ki Puro fortalece tu mente con claridad celestial, aumentando tu inteligencia en " + intelligenceGain + " puntos."
  };
}
