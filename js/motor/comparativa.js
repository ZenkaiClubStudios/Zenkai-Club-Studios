// Comparativa de Ki, dependencia de energía y nivel de amenaza (solo datos)

const KI_TIPOS = {
  "base": "Un usuario sin Ki especial, dependiendo únicamente de sus habilidades naturales y entrenamiento físico.",
  "dimensional": "Esencia que envuelve todo el Multiverso. Solo accesible por Guardianes o seres con contacto directo con el Multiverso.",
  "magic": "Una imitación del Ki Dimensional creada por antiguos profetas. Permite manipular la materia y el espacio a cierta escala, pero expone al usuario al Ki Dimensional.",
  "demon": "Ki prestigioso otorgado a los demonios al nacer o a través de tratos. Una contraparte del Ki Dimensional que rige la naturaleza del Multiverso.",
  "purgatory": "Ki de Demonio purificado por la felicidad. Los habitantes del Purgatorio lo dominan sin los efectos negativos del Ki de Demonio.",
  "void": "Consecuencia de absorber energía residual tras la destrucción de una dimensión. Denso como un agujero negro.",
  "pure": "Ki de la raza angelical. Solo se percibe por aquellos con corazón bueno y puro. Brilla como luz blanca y poco densa.",
  "pure-maligno": "Ki Puro corrompido por tristeza, rencor o venganza. Un regalo de La Presentadora que vuelve al portador agresivo e inestable.",
  "pure-purgatory": "Ki Puro nacido de la felicidad. Más resplandeciente que el Ki Puro normal.",
  "dorado": "Aura de oro que despierta Ki Dimensional en el cuerpo del portador y lo reclama como propio, potenciando fuerza, velocidad y resistencia."
};

function barrasKi(p){
  const hasVoid = !!p.kiVacio.active;
  const hasPure = !!p.kiPuro.active;
  const base = calculateWeightedAverage(p, p.stats, 0, 0, 0, 0, false, 0);
  const barra = (total, clase, etiqueta) => ({
    base, extra: total - base, clase, etiqueta,
    pctBase: (base / total) * 100, pctExtra: ((total - base) / total) * 100
  });
  const dorado = doradoActivo(p);
  const oro = dorado ? p.poderDorado.porcentaje : 0;
  const prom = (kb, db, pb, vb, v, pu) => calculateWeightedAverage(p, p.stats, kb, db, pb, vb, v, pu, oro);

  const hayKi = hasVoid || p.kiDimensional >= 5 || p.kiDemonio >= 5 || p.kiPurgatorio >= 5 || hasPure;
  if(!hayKi) return [{ base, soloBase: true, etiqueta: "Base" }];
  if(hasVoid){
    const vb = calculateVoidBoost(p.kiVacio.carga, p.kiVacio.nivelDestruccion);
    return [barra(prom(0, 0, 0, vb, true, 0), "ki-boost-void", "Ki de Vacío")];
  }

  const barras = [];
  const dim = () => p.kiDimensional >= 5 ? calculateKiBoost(p.kiDimensional) : 0;
  const dem = () => p.kiDemonio >= 5 ? calculateDemonBoost(p.kiDemonio) : 0;
  const pur = () => p.kiPurgatorio >= 5 ? calculatePurgatoryBoost(p.kiPurgatorio) : 0;

  if(p.kiDimensional >= 5)
    barras.push(barra(prom(calculateKiBoost(p.kiDimensional, p.magia), 0, 0, 0, false, 0), dorado ? "ki-boost-dorado" : "ki-boost-dimensional",
      (dorado ? "<s>Ki Dimensional</s><br>Poder Dorado" : "Ki Dimensional") + "<br>(" + p.kiDimensional + "%)"));
  if(p.kiDemonio >= 5)
    barras.push(barra(prom(dim(), calculateDemonBoost(p.kiDemonio), 0, 0, false, 0), "ki-boost-demon", "Ki de Demonio<br>(" + p.kiDemonio + "%)"));
  if(p.kiPurgatorio >= 5)
    barras.push(barra(prom(dim(), dem(), calculatePurgatoryBoost(p.kiPurgatorio), 0, false, 0), "ki-boost-purgatory", "Ki del<br>Purgatorio<br>(" + p.kiPurgatorio + "%)"));
  if(hasPure){
    const t = p.kiPuro.tipo;
    barras.push(barra(prom(dim(), dem(), pur(), 0, false, calculatePureKiBoost(p.kiPuro)),
      t === "maligno" ? "ki-boost-pure-maligno" : t === "purgatorio" ? "ki-boost-pure-purgatorio" : "ki-boost-pure",
      t === "maligno" ? "Ki Puro<br>Maligno" : t === "purgatorio" ? "Ki Puro del<br>Purgatorio" : "Ki Puro"));
  }
  return barras;
}

function listaKi(p){
  const hasVoid = !!p.kiVacio.active;
  const hasPure = !!p.kiPuro.active;
  const dorado = doradoActivo(p);
  const esMago = p.magia.active && p.kiDimensional >= 5;
  const sinNada = p.kiDimensional < 5 && p.kiDemonio < 5 && p.kiPurgatorio < 5 && !hasVoid && !hasPure && !p.magia.active;
  const lista = [{ tipo: "base", valor: sinNada ? 100 : 0, nombre: "Estado Base" }];

  if(esMago) lista.push({ tipo: "magic", valor: p.kiDimensional * (1 + (p.magia.control / 100) * 0.5), nombre: (dorado ? NOMBRE_DORADO : "Ki Dimensional") + "/Magia", mago: true });
  else if(p.kiDimensional >= 5 && !dorado) lista.push({ tipo: "dimensional", valor: p.kiDimensional, nombre: "Ki Dimensional" });
  if(dorado) lista.push({ tipo: "dorado", valor: Math.max(p.kiDimensional, p.poderDorado.porcentaje), nombre: NOMBRE_DORADO });
  if(p.kiDemonio >= 5) lista.push({ tipo: "demon", valor: p.kiDemonio, nombre: "Ki de Demonio" });
  if(p.kiPurgatorio >= 5) lista.push({ tipo: "purgatory", valor: p.kiPurgatorio, nombre: "Ki del Purgatorio" });
  if(hasVoid) lista.push({ tipo: "void", valor: p.kiVacio.carga, nombre: "Ki de Vacío" });
  if(hasPure){
    const t = p.kiPuro.tipo;
    lista.push({
      tipo: t === "maligno" ? "pure-maligno" : t === "purgatorio" ? "pure-purgatory" : "pure",
      valor: t === "normal" ? p.kiPuro.pureza : t === "maligno" ? p.kiPuro.corrupcion : 80,
      nombre: t === "maligno" ? "Ki Puro Maligno" : t === "purgatorio" ? "Ki Puro del Purgatorio" : "Ki Puro"
    });
  }
  return lista;
}

function nivelAmenaza(p, lista, dominante){
  const r = (nivel, texto) => ({ nivel, texto });

  if(dominante.mago){
    const control = p.magia.control, kd = p.kiDimensional;
    if(p.magia.tipo === "destructiva"){
      if(kd >= 70 && control >= 70) return r("critical", "☠ CRÍTICO - Maestro Destructivo");
      if(control < 40) return r("critical", "☠ CRÍTICO - Autodestructivo");
      if(control < 70) return r("dangerous", "⚠ PELIGROSO - Volátil");
      return r("dangerous", "⚠ PELIGROSO - Letal Controlado");
    }
    if(control < 30) return r("moderate", "⚡ MODERADO - Inestable");
    if(control < 60) return r("moderate", "⚡ MODERADO");
    if(kd >= 70 && control >= 70) return r("dangerous", "⚠ PELIGROSO - Mago Experto");
    if(kd >= 50 && control >= 80) return r("moderate", "⚡ MODERADO - Controlado");
    return r("stable", "✓ Estable");
  }

  if(p.kiVacio.active && p.kiVacio.carga > 70) return r("critical", "☠ CRÍTICO");
  const max = Math.max(0, ...lista.filter(k => k.tipo !== "base").map(k => k.valor));
  const total = (p.kiDimensional >= 5 ? calculateKiBoost(p.kiDimensional, p.magia) : 0) +
                (p.kiDemonio >= 5 ? calculateDemonBoost(p.kiDemonio) : 0) +
                (p.kiPurgatorio >= 5 ? calculatePurgatoryBoost(p.kiPurgatorio) : 0);
  if(max >= 80 || total >= 100) return r("critical", "☠ CRÍTICO");
  if(max >= 70 || total >= 70) return r("dangerous", "⚠ PELIGROSO");
  if(max >= 40 || total >= 40) return r("moderate", "⚡ MODERADO");
  return r("stable", "✓ Estable");
}

function calcularComparativa(p){
  if((p.kiEspiritual.active && !p.kiVacio.active) || p.stats.some(s => s[1] === "??")) return { desconocida: true };
  const lista = listaKi(p);
  const dominante = lista.reduce((a, b) => b.valor > a.valor ? b : a);
  let descripcion = KI_TIPOS[dominante.tipo];
  if(dominante.mago){
    const destructiva = p.magia.tipo === "destructiva";
    descripcion += " <strong>Tipo:</strong> Magia " + (destructiva ? "Destructiva" : "Constante") + ". <strong>Control:</strong> " + p.magia.control + "%.";
    if(destructiva) descripcion += " ⚠ Alta exposición al Ki Dimensional, daña al usuario.";
  }
  return {
    barras: barrasKi(p),
    dominante, descripcion,
    glitch: dominante.tipo === "purgatory" && !!p.kiVacio.active,
    amenaza: nivelAmenaza(p, lista, dominante)
  };
}
