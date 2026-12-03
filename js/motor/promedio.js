// Promedio ponderado (p = personaje)

function calculateWeightedAverage(p, stats, kiBoost, demonBoost, purgBoost, voidBoost, hasVoid, pureBoost, goldPct){
  const weights = {
    "Fuerza": 1.35,
    "Velocidad": 1.2,
    "Stamina": 1.15,
    "Durabilidad": 1.2,
    "Potencial": 1.6,
    "Precisión": 0.92,
    "Inteligencia": 0.48
  };

  let totalWeight = 0;
  let weightedSum = 0;

  for(let i = 0; i < stats.length; i++){
    const name = stats[i][0];
    let value = stats[i][1];
    
    if(hasVoid){
      value = applyVoidBoost(p, value, voidBoost, name);
    } else {
      if(name === "Inteligencia" && demonBoost > 0){
        value = applyDemonDebuff(value, p.kiDemonio);
      }

      if(kiBoost > 0 && name !== "Inteligencia"){
        value = applyKiBoost(value, kiBoost, name);
      }

      if(goldPct > 0){
        value = applyGoldBoost(value, goldPct, name);
      }

      if(demonBoost > 0){
        value = applyDemonBoost(value, demonBoost, name);
      }

      if(purgBoost > 0){
        value = applyPurgatoryBoost(value, purgBoost, name);
      }

      if(pureBoost > 0){
        value = applyPureKiBoost(value, pureBoost, name, p.kiPuro);
      }
    }
    
    let weight = weights[name] || 1;
    
    if(weight > 0){
      weightedSum += value * weight;
      totalWeight += weight;
    }
  }

  return Math.round(weightedSum / totalWeight);
}
