// Rangos (F → Z+) y perfil cognitivo

const rankDescriptions = {
  F: "Las personas con este rango no destacan particularmente en habilidades extraordinarias, pero representan el punto de partida y el estándar común a través de la mayoría de dimensiones. Son los cimientos sobre los que todo otro poder se construye.",
  E: "Las personas con este rango poseen entrenamiento y cierto talento. Usualmente son vistos como soldados, artistas marciales o combatientes experimentados. Superan al humano promedio en capacidades físicas y estratégicas.",
  D: "Las personas con este rango sobresalen por habilidades excepcionales que superan ampliamente las de los mortales comunes. Son vistos como superhéroes... o amenazas capaces de alterar el equilibrio de una nación entera.",
  C: "Las personas con este rango son considerados monstruos en potencia. Su poder y habilidades son tan inmensos que pueden causar destrucción masiva, arrasando ciudades o incluso borrando civilizaciones enteras del mapa.",
  B: "Las personas con este rango son auténticas bestias de poder. Escapan por completo de la escala humana, y su sola presencia puede alterar ecosistemas. Son capaces de destruir mundos enteros con su fuerza.",
  A: "Las personas con este rango pueden ser confundidas con deidades. Su poder es tan colosal que podrían alterar la vida en una galaxia completa. Dado el tiempo y la intención suficiente, podrían moldear sistemas estelares a su voluntad.",
  S: "Las personas con este rango sobrepasan los límites de lo imaginable para los mortales. Solo auténticos dioses podrían operar en este nivel. Su poder es tal, que pueden llegar a destruir universos enteros con su fuerza. Estos seres pueden proteger... o para destruir. Auténticos dioses.",
  SS: "Las personas con este rango están más allá de la lógica y la comprensión. Son entidades que desafían las leyes mismas de la existencia con su poder, con una cantidad de Ki Dimensional, o de poder bruto, tan elevada que son capaces de afectar múltiples universos simultáneamente, inclusive llegando a afectar la Dimensión de alguna forma. Verdaderos demonios o deidades absolutas.",
  Z: "Las personas con este rango operan en un plano completamente ajeno a toda razón o posibilidad. Su poder trasciende dimensiones, llegando a aguantar cantidades casi infinitas de Ki Dimensional; todo es posible para ellos. Para los simples mortales, enfrentarse a una entidad de este nivel es tan absurdo como intentar desafiar el infinito.",
  Zplus: "Las personas con este rango han superado toda frontera imaginable del poder. Su existencia no puede ser medida ni contenida por ninguna escala conocida, pues operan más allá del tiempo, del espacio y de las dimensiones mismas. Su Ki trasciende el concepto mismo de fuerza, expandiéndose a través de realidades infinitas y desafiando las leyes del tiempo y el espacio. Para este pronto su existencia pasa a ser absoluta, quiere decir, solo existe una versión de ellos en las infinitas realidades. Su poder no solo altera Dimensiones, cada movimiento suyo sacude la existencia misma. Son la encarnación definitiva del poder absoluto."
};

function getRank(v){
  if(v <= 29) return {letter:"F", desc:"Nivel Humano", cls:"F"};
  if(v <= 39) return {letter:"E", desc:"Nivel Estructural", cls:"E"};
  if(v <= 49) return {letter:"D", desc:"Nivel País", cls:"D"};
  if(v <= 59) return {letter:"C", desc:"Nivel Tectónico", cls:"C"};
  if(v <= 69) return {letter:"B", desc:"Nivel Planetario", cls:"B"};
  if(v <= 79) return {letter:"A", desc:"Nivel Galáctico", cls:"A"};
  if(v <= 84) return {letter:"S", desc:"Nivel Universal", cls:"S"};
  if(v <= 94) return {letter:"SS", desc:"Nivel Multiversal", cls:"SS"};
  if(v < 200) return {letter:"Z", desc:"Nivel Dimensional", cls:"Z"};
  return {letter:"Z+", desc:"Nivel Multidimensional", cls:"Zplus"};
}

function getCognitiveAnalysis(intelligenceValue, rankLetter){
  const analyses = {
    F: {
      low: "Inteligencia Limitada: Con menos del 20% de capacidad cognitiva, este personaje confía principalmente en instintos y fuerza bruta. El razonamiento complejo no es su fuerte.",
      medium: "Inteligencia Básica: Entre 20-25%, posee habilidades de pensamiento muy básicas. Puede seguir órdenes simples pero carece de profundidad estratégica.",
      high: "Inteligencia Funcional: Entre 26-29%, muestra capacidad de aprendizaje limitada pero funcional. Puede adaptarse a situaciones simples."
    },
    E: {
      low: "Inteligencia Combativa Básica: Entre 30-33%, depende de entrenamiento repetitivo más que de innovación táctica. Efectivo pero predecible.",
      medium: "Inteligencia Táctica Elemental: Entre 34-36%, este guerrero puede leer el campo de batalla con competencia básica. Conoce cuándo atacar y cuándo retirarse.",
      high: "Inteligencia Estructural: Entre 37-39%, combina experiencia con pensamiento analítico básico. Puede anticipar movimientos enemigos simples."
    },
    D: {
      low: "Inteligencia Instintiva: Entre 40-43%, su poder compensa la falta de genio estratégico. Opera más por reflejos perfeccionados que por planificación compleja.",
      medium: "Inteligencia Competente: Entre 44-46%, equilibra fuerza y cerebro. Puede elaborar planes efectivos aunque no sean particularmente innovadores.",
      high: "Inteligencia Avanzada: Entre 47-49%, es un estratega capaz que complementa su poder con tácticas bien pensadas."
    },
    C: {
      low: "Poder sobre Intelecto: Entre 50-53%, este monstruo confía en devastación pura con algo de cálculo. La sutileza no es prioritaria cuando tienes tanto poder.",
      medium: "Inteligencia Destructiva: Entre 54-56%, puede planificar ataques coordinados. Su mente funciona en términos de máximo daño con eficiencia calculada.",
      high: "Inteligencia Táctica Superior: Entre 57-59%, combina poder catastrófico con planificación estratégica. Un enemigo verdaderamente peligroso."
    },
    B: {
      low: "Fuerza Primordial Calculada: Entre 60-63%, es una bestia de poder con astucia creciente. Su intelecto complementa su fuerza devastadora.",
      medium: "Inteligencia Planetaria: Entre 64-66%, puede comprender sistemas complejos y ecosistemas. Su mente opera a escala continental.",
      high: "Intelecto Avanzado: Entre 67-69%, es tan peligroso mentalmente como lo es físicamente. Puede planificar la conquista de mundos."
    },
    A: {
      low: "Mente Galáctica Emergente: Entre 70-73%, posee capacidades cognitivas que superan a casi cualquier ser mortal. Comprende conceptos cósmicos.",
      medium: "Inteligencia Galáctica: Entre 74-76%, muestra capacidades analíticas extraordinarias. Puede diseñar planes a escala galáctica con maestría.",
      high: "Genio Cósmico: Entre 77-79%, es un verdadero estratega galáctico. Su mente puede comprender y manipular sistemas estelares completos."
    },
    S: {
      low: "Intelecto Universal: Entre 80-81%, posee capacidades cognitivas que desafían la comprensión mortal. Puede procesar información a niveles universales.",
      medium: "Inteligencia Sobrehumana: Entre 82-83%, su intelecto trascendental le permite comprender conceptos de naturaleza universal con claridad absoluta.",
      high: "Mente Omnisciente: Entre 84%, su intelecto alcanza niveles donde conocimiento y predicción se fusionan. Una mente universal verdadera."
    },
    SS: {
      low: "Consciencia Multiversal: Entre 85-89%, su capacidad cognitiva trasciende dimensiones. Comprende conceptos más allá de la lógica tridimensional.",
      medium: "Inteligencia Multidimensional: Entre 90-92%, comprende la naturaleza misma de la existencia multiversal. Su pensamiento afecta múltiples realidades.",
      high: "Intelecto Absoluto: Entre 93-94%, su mente abarca múltiples realidades simultáneamente. Puede procesar información de infinitos universos."
    },
    Z: {
      low: "Inteligencia Dimensional: Sobre 95%, piensa más allá de toda lógica conocida. Su mente existe en un plano donde el pensamiento y la realidad convergen.",
      medium: "Consciencia Trascendental: Con este nivel, su intelecto puede reescribir las reglas del pensamiento mismo. Opera fuera de toda comprensión mortal.",
      high: "Omnisciencia Absoluta: En la cúspide del poder mental, su intelecto abarca toda existencia posible. Para mortales, su pensamiento es indistinguible de la omnisciencia total."
    }
  };

  if(!analyses[rankLetter]){ return null; }

  let level = "low";
  const ranges = {
    F: { medium: 20, high: 26 },
    E: { medium: 34, high: 37 },
    D: { medium: 44, high: 47 },
    C: { medium: 54, high: 57 },
    B: { medium: 64, high: 67 },
    A: { medium: 74, high: 77 },
    S: { medium: 82, high: 84 },
    SS: { medium: 90, high: 93 },
    Z: { medium: 97, high: 99 }
  };

  if(ranges[rankLetter]){
    if(intelligenceValue >= ranges[rankLetter].high) level = "high";
    else if(intelligenceValue >= ranges[rankLetter].medium) level = "medium";
  }

  return analyses[rankLetter][level];
}
