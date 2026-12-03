// Series del gráfico de radar (solo datos y colores)

function seriesRadar(p, e){
  const series = [];
  const por = fn => p.stats.map(([nombre, v]) => v === "??" ? v : fn(nombre, v));
  const esInt = n => n === "Inteligencia";
  // Estadística física con el Ki Dimensional y, si está encendido, el Poder Dorado
  const conKi = (n, v) => {
    const x = e.kiBoost > 0 ? applyKiBoost(v, e.kiBoost, n) : v;
    return e.goldPct > 0 ? applyGoldBoost(x, e.goldPct, n) : x;
  };

  if(e.hasVoid){
    series.push({ label: "Ki Devorado", color: "#5b5b6e", fill: ["rgba(0,0,0,.4)"], dash: "8 4", width: 3,
      data: por((n, v) => {
        let x = v;
        if(esInt(n) && e.demonBoost > 0) x = applyDemonDebuff(x, p.kiDemonio);
        if(e.kiBoost > 0 && !esInt(n)) x = applyKiBoost(x, e.kiBoost, n);
        if(e.demonBoost > 0) x = applyDemonBoost(x, e.demonBoost, n);
        if(e.purgBoost > 0) x = applyPurgatoryBoost(x, e.purgBoost, n);
        return x;
      }) });
    series.push({ label: "Ki de Vacío", color: "#ff8c00", fill: ["rgba(255,140,0,.35)", "rgba(20,20,20,.5)"], width: 3,
      data: por((n, v) => applyVoidBoost(p, v, e.voidBoost, n)) });
  } else {
    const incierto = e.hasSpirit && (!p.kiEspiritual.objetivo.active || p.kiEspiritual.tipo === "entidad");
    series.push({ label: "Base", color: incierto ? "#969696" : "#00f0ff", fill: ["rgba(255,0,255,.28)", "rgba(0,255,255,.18)"],
      dash: incierto ? "8 4" : "", width: 2.4, data: por((n, v) => v) });

    if(e.kiBoost > 0 || e.hasGold){
      series.push({ label: e.hasGold ? "Poder Dorado" : "Ki Dimensional", tachado: e.hasGold ? "Ki Dimensional" : "",
        color: e.hasGold ? "#ffab00" : "#fcee0a",
        fill: e.hasGold ? ["rgba(255,171,0,.34)", "rgba(255,225,120,.18)"] : ["rgba(255,255,0,.25)", "rgba(255,200,0,.15)"],
        dash: "5 5", width: 2.4,
        data: por((n, v) => esInt(n) ? v : conKi(n, v)) });
    }
    if(e.demonBoost > 0){
      series.push({ label: "Ki de Demonio", color: "#ff2b4e", fill: ["rgba(220,20,60,.3)", "rgba(255,100,100,.2)"], dash: "3 3", width: 2.4,
        data: por((n, v) => {
          if(esInt(n)) return applyDemonDebuff(v, p.kiDemonio);
          return applyDemonBoost(conKi(n, v), e.demonBoost, n);
        }) });
    }
    if(e.purgBoost > 0){
      series.push({ label: "Ki del Purgatorio", color: "#5082ff", fill: ["rgba(80,130,255,.28)", "rgba(120,180,255,.18)"], dash: "4 4", width: 2.4,
        data: por((n, v) => {
          let x = v;
          if(esInt(n)){
            if(e.demonBoost > 0) x = applyDemonDebuff(x, p.kiDemonio);
            return applyPurgatoryBoost(x, e.purgBoost, n);
          }
          x = conKi(n, x);
          if(e.demonBoost > 0) x = applyDemonBoost(x, e.demonBoost, n);
          return applyPurgatoryBoost(x, e.purgBoost, n);
        }) });
    }
    if(e.pureBoost > 0){
      const t = p.kiPuro.tipo;
      series.push({
        label: t === "maligno" ? "Ki Puro Maligno" : t === "purgatorio" ? "Ki Puro del Purgatorio" : "Ki Puro",
        color: t === "maligno" ? "#ff2222" : t === "purgatorio" ? "#96c8ff" : "#fff0b4",
        fill: t === "maligno" ? ["rgba(255,0,0,.3)", "rgba(139,0,0,.2)"] : t === "purgatorio" ? ["rgba(150,200,255,.28)", "rgba(200,230,255,.18)"] : ["rgba(255,240,180,.28)", "rgba(255,255,255,.18)"],
        dash: "6 3", width: 2.4,
        data: por((n, v) => {
          let x = v;
          if(esInt(n)){
            const ef = getPureCognitiveEffect(p.kiPuro, x);
            if(ef.loss) x -= ef.loss; else if(ef.gain) x += ef.gain;
            return x;
          }
          if(p.magia.active) x = applyMagicBoost(x, n, p.magia);
          x = conKi(n, x);
          if(e.demonBoost > 0) x = applyDemonBoost(x, e.demonBoost, n);
          if(e.purgBoost > 0) x = applyPurgatoryBoost(x, e.purgBoost, n);
          return applyPureKiBoost(x, e.pureBoost, n, p.kiPuro);
        }) });
    }
    if(p.magia.active){
      series.push({ label: "Ki Mágico", color: "#ff2bd6", fill: ["rgba(255,0,255,.25)", "rgba(255,0,200,.2)"], dash: "10 5", width: 3,
        data: por((n, v) => {
          let x = applyMagicBoost(v, n, p.magia);
          if(!esInt(n)) x = conKi(n, x);
          if(esInt(n) && e.demonBoost > 0) x = applyDemonDebuff(x, p.kiDemonio);
          else if(e.demonBoost > 0) x = applyDemonBoost(x, e.demonBoost, n);
          if(e.purgBoost > 0) x = applyPurgatoryBoost(x, e.purgBoost, n);
          if(e.pureBoost > 0){
            if(esInt(n)){
              const ef = getPureCognitiveEffect(p.kiPuro, x);
              if(ef.loss) x -= ef.loss; else if(ef.gain) x += ef.gain;
            } else x = applyPureKiBoost(x, e.pureBoost, n, p.kiPuro);
          }
          return x;
        }) });
    }
  }

  const promedio = calculateWeightedAverage(p, p.stats, e.kiBoost, e.demonBoost, e.purgBoost, e.voidBoost, e.hasVoid, e.pureBoost, e.goldPct);
  if(promedio >= 200 && series.length) series[series.length - 1].arcoiris = true;
  return series;
}
