// Cálculo completo de una ficha. Aquí no se toca el DOM.

function calcularEstado(p){
  const hasSpirit = !!p.kiEspiritual.active;
  const hasPure = !!p.kiPuro.active;
  const hasVoid = !!p.kiVacio.active;
  const hasGold = doradoActivo(p);
  return {
    hasSpirit, hasPure, hasVoid, hasGold,
    goldPct: hasGold ? p.poderDorado.porcentaje : 0,
    pureBoost: hasPure && !hasVoid && !hasSpirit ? calculatePureKiBoost(p.kiPuro) : 0,
    kiBoost: hasVoid ? 0 : calculateKiBoost(p.kiDimensional, p.magia),
    demonBoost: hasVoid ? 0 : calculateDemonBoost(p.kiDemonio),
    purgBoost: hasVoid ? 0 : calculatePurgatoryBoost(p.kiPurgatorio),
    voidBoost: hasVoid ? calculateVoidBoost(p.kiVacio.carga, p.kiVacio.nivelDestruccion) : 0,
    hasDemonBoost: !hasVoid && p.kiDemonio >= 5,
    hasPurgBoost: !hasVoid && p.kiPurgatorio >= 5
  };
}

// Valor final de una estadística con todos los Ki activos
function valorFinal(p, e, nombre, v){
  if(e.hasVoid) return applyVoidBoost(p, v, e.voidBoost, nombre);
  if(nombre === "Inteligencia" && e.hasDemonBoost){
    let x = applyDemonDebuff(v, p.kiDemonio);
    if(e.hasPurgBoost) x = applyPurgatoryBoost(x, e.purgBoost, nombre);
    return x;
  }
  let x = v;
  // El orden importa: Magia → Dimensional → Dorado → Demonio → Purgatorio → Puro
  if(p.magia.active && nombre !== "Inteligencia") x = applyMagicBoost(x, nombre, p.magia);
  if(e.kiBoost > 0 && nombre !== "Inteligencia") x = applyKiBoost(x, e.kiBoost, nombre);
  if(e.goldPct > 0) x = applyGoldBoost(x, e.goldPct, nombre);
  if(e.hasDemonBoost) x = applyDemonBoost(x, e.demonBoost, nombre);
  if(e.hasPurgBoost) x = applyPurgatoryBoost(x, e.purgBoost, nombre);
  if(e.pureBoost > 0) x = applyPureKiBoost(x, e.pureBoost, nombre, p.kiPuro);
  return x;
}

function inteligenciaFinal(p, e, v){
  if(e.hasVoid) return applyVoidBoost(p, v, e.voidBoost, "Inteligencia");
  let x = e.hasDemonBoost ? applyDemonDebuff(v, p.kiDemonio) : v;
  if(e.hasPurgBoost) x = applyPurgatoryBoost(x, e.purgBoost, "Inteligencia");
  if(e.pureBoost > 0 && !e.hasSpirit){
    const efecto = getPureCognitiveEffect(p.kiPuro, x);
    if(efecto.loss) x -= efecto.loss;
    else if(efecto.gain) x += efecto.gain;
  }
  return x;
}

function calcularFicha(p){
  const e = calcularEstado(p);
  const visibles = e.hasSpirit && !e.hasVoid ? applySpiritCopy(p.stats, p.kiEspiritual) : p.stats;
  let intBase = 0, intFinal = 0, desconocidos = false;

  const filas = visibles.map(([nombre, v]) => {
    const oculto = v === "??";
    if(oculto) desconocidos = true;
    if(nombre === "Inteligencia" && !oculto){
      intBase = v;
      intFinal = inteligenciaFinal(p, e, v);
    }
    const valor = oculto ? v : valorFinal(p, e, nombre, v);
    const rango = oculto ? { letter: "?", desc: "Desconocido", cls: "F" } : getRank(valor);
    return { nombre, valor, rango, oculto };
  });

  if(p.stats.some(s => s[1] === "??")) desconocidos = true;   // base sin medir: no hay promedio

  let promedio;
  if(p.stats.some(s => s[1] === "??")) promedio = "??";
  else if(e.hasSpirit && p.kiEspiritual.tipo === "entidad") promedio = calculateEntityAverage(p.stats, p.kiEspiritual);
  else if(desconocidos) promedio = "??";
  else promedio = calculateWeightedAverage(p, p.stats, e.kiBoost, e.demonBoost, e.purgBoost, e.voidBoost, e.hasVoid, e.pureBoost, e.goldPct);

  const rango = desconocidos ? { letter: "?", desc: "Nivel Desconocido", cls: "F" } : getRank(promedio);
  return { e, filas, promedio, rango, desconocidos, intBase, intFinal };
}
