// Personajes de Kate
// stats: Fuerza, Velocidad, Stamina, Potencial, Precisión, Durabilidad, Inteligencia

registrarPersonajes("Kate", [
  {
    id: "001-la-bioandroide",
    name: "001 - La BioAndroide",
    stats: [76, 75, 78, 89, 85, 94, 42],
    kiDimensional: 4,
    magia: { active: false, control: 73, tipo: "constante" },
  },
  {
    id: "ely",
    name: "Ely",
    stats: [23, 20, 19, 18, 85, 21, 68],
    kiDimensional: 17,
    magia: { active: true, control: 87, tipo: "destructiva" },
    kiPuro: { active: false, tipo: "maligno", rango: "arcangel", pureza: 0, corrupcion: 97 },
  },
  {
    id: "emilia",
    name: "Emilia",
    stats: [12, 15, 24, 32, 54, 25, 38],
    kiDimensional: 12,
    magia: { active: false, control: 73, tipo: "constante" },
  },
  {
    id: "helena",
    name: "Helena",
    stats: [42, 57, 54, 32, 54, 73, 38],
    kiDimensional: 8,
    magia: { active: true, control: 73, tipo: "constante" },
  },
  {
    id: "lu-la-reina-del-purgatorio",
    name: "Lu - La Reina del Purgatorio",
    stats: [93, 92, 87, 45, 93, 91, 43],
    kiDimensional: 3,
    kiPurgatorio: 98,
    kiVacio: { active: true, carga: 80, nivelDestruccion: 7 },
    magia: { active: false, control: 73, tipo: "constante" },
  },
  {
    id: "pandora",
    name: "Pandora",
    stats: [74, 82, 91, 78, 51, 92, 36],
    kiDimensional: 2,
    kiDemonio: 10,
    magia: { active: false, control: 73, tipo: "constante" },
  },
  {
    id: "shu-la-ultima-angel",
    name: "Shu - La Ultima Angel",
    stats: [103, 87, 78, 76, 85, 102, 40],
    kiDimensional: 7,
    magia: { active: false, control: 73, tipo: "constante" },
    kiPuro: { active: true, tipo: "maligno", rango: "arcangel", pureza: 0, corrupcion: 97 },
  },
  {
    id: "yummi-la-princesa-del-infierno",
    name: "Yummi - La Princesa del Infierno",
    stats: [158, 145, 201, 180, 94, 174, 39],
    kiDimensional: 4,
    kiDemonio: 96,
    magia: { active: false, control: 73, tipo: "constante" },
  },
]);
