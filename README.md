# Zenkai Club Studios

Sitio estático (HTML, CSS y JavaScript). No necesita instalar ni compilar nada.

## Publicar en GitHub Pages

1. Sube **el contenido** de esta carpeta a la raíz del repositorio (`index.html` debe quedar en la raíz).
2. En el repositorio: *Settings → Pages → Build and deployment → Deploy from a branch*.
3. Elige la rama `main`, carpeta `/ (root)`, y guarda.

Para verlo en tu PC basta con abrir `index.html` con doble clic.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `data/personajes/` | Un archivo por creador, solo con los datos de sus personajes |
| `data/noticias.js` | Las noticias |
| `js/motor/` | Cálculos: rangos, promedio y cada tipo de Ki |
| `js/ui/` | Paneles y gráfico de radar |
| `js/vistas/` | Pantallas: inicio, listado, ficha, noticias |
| `css/` | Estilos separados por zona |
| `assets/` | Icono y fuentes |

## Pantalla de carga

Está en `js/carga.js`. La duración se cambia en la constante `DURACION` y los textos en la lista `registro`.
Se salta con un clic o cualquier tecla, y no aparece si el botón FX está en OFF.

## Agregar un personaje

Abre el archivo de su creador en `data/personajes/` y agrega un bloque:

```js
  {
    id: "nombre-unico",          // sin espacios ni tildes
    name: "Nombre visible",
    stats: [50, 50, 50, 50, 50, 50, 40],
    // Fuerza, Velocidad, Stamina, Potencial, Precisión, Durabilidad, Inteligencia
    kiDimensional: 8,
    // Opcionales:
    // kiDemonio: 0,
    // kiPurgatorio: 0,
    // magia: { active: true, control: 70, tipo: "constante" },          // o "destructiva"
    // kiVacio: { active: true, carga: 80, nivelDestruccion: 7 },
    // kiPuro: { active: true, tipo: "normal", rango: "angel", pureza: 80, corrupcion: 0 },
    // kiEspiritual: { active: true, tipo: "normal", objetivo: { active: true, nombre: "X", stats: [50,50,50,50,50,50] } },
    // logoPath: "https://...",   // imagen propia del personaje
  },
```

## Creador nuevo

Crea `data/personajes/nombre.js` con `registrarPersonajes("Nombre", [ ... ]);`
y agrega su línea `<script ... defer></script>` en `index.html`.
