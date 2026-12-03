// Personajes de Bauti
// stats: Fuerza, Velocidad, Stamina, Potencial, Precisión, Durabilidad, Inteligencia

registrarPersonajes("Bauti", [
  {
    id: "bauti",
    name: "Bauti",
    stats: [71, 73, 74, 76, 68, 75, 32],
    kiDimensional: 2,
    magia: { active: false, control: 83, tipo: "constante" },
    kiPuro: { active: true, tipo: "normal", rango: "angel", pureza: 82, corrupcion: 25 },
  },
  {
    id: "rock",
    name: "Rock",
    stats: [64, 55, 63, 55, 67, 74, 32],
    kiDimensional: 2,
    magia: { active: false, control: 83, tipo: "constante" },
    kiPuro: { active: true, tipo: "normal", rango: "angel", pureza: 64, corrupcion: 25 },
  },
]);
