// Personajes de Kj
// stats: Fuerza, Velocidad, Stamina, Potencial, Precisión, Durabilidad, Inteligencia

registrarPersonajes("Kj", [
  {
    id: "agathion",
    name: "Agathion",
    stats: [35, 32, 34, 21, 64, 11, 57],
    kiDimensional: 10,
    magia: { active: true, control: 83, tipo: "constante" },
    kiPuro: { active: false, tipo: "normal", rango: "angel", pureza: 50, corrupcion: 25 },
  },
  {
    id: "dani-el-humano",
    name: "Dani - El humano",
    stats: [23, 27, 14, 25, 57, 23, 31],
    magia: { active: false, control: 83, tipo: "constante" },
    kiPuro: { active: false, tipo: "normal", rango: "angel", pureza: 50, corrupcion: 25 },
  },
  {
    id: "kai",
    name: "Kai",
    stats: [67, 68, 75, 53, 35, 55, 31],
    kiDimensional: 3,
    magia: { active: false, control: 83, tipo: "constante" },
    kiPuro: { active: false, tipo: "normal", rango: "angel", pureza: 50, corrupcion: 25 },
  },
]);
