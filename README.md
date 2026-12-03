# Zenkai Club Studios

Sitio estático (HTML, CSS y JavaScript) para GitHub Pages. No necesita instalar ni compilar nada.

Para verlo en tu PC basta con abrir `index.html` con doble clic.

## Panel de administración (`admin.html`)

No aparece en el menú ni en la consola. Se entra con un **enlace secreto**.

### Crear el enlace (una sola vez)

1. Abre `https://zenkaiclubstudios.github.io/Zenkai-Club-Studios/admin.html`
2. Toca **Soy el dueño: crear mi enlace secreto**.
3. Crea una llave en <https://github.com/settings/personal-access-tokens/new>:
   - *Repository access* → *Only select repositories* → `Zenkai-Club-Studios`
   - *Repository permissions* → *Contents* → *Read and write*
4. Pega la llave, genera el enlace y guárdalo como marcador.

```
 llave de GitHub ──► admin.html ──► enlace secreto (marcador) ──► PANEL
```

### Usarlo

```
 editar ──► Guardar ──► (queda pendiente) ──► PUBLICAR ──► 1–2 min ──► página actualizada
```

- Puedes crear, editar, duplicar y eliminar personajes, subir sus imágenes y publicar noticias.
- Nada cambia en la página hasta que pulsas **Publicar**.
- Si la página sigue mostrando lo viejo, espera unos minutos y presiona **Ctrl + F5**.

### Seguridad

- Quien tenga el enlace puede cambiar la página. No lo compartas.
- Si se filtra, borra la llave en GitHub (*Settings → Developer settings → Fine-grained tokens*) y crea otra.
- Cuando la llave caduque, crea una nueva y un enlace nuevo.

### Si además subes archivos por CMD

Lo que publicas desde el panel vive en `data/` y `assets/personajes/`.
Haz `git pull` antes de tocar nada y **no reemplaces el sitio con un zip viejo**, porque borraría esos cambios.

## Estructura

| Ruta | Qué hay |
|---|---|
| `data/personajes.js` | Todos los personajes (uno por línea, formato JSON) |
| `data/noticias.js` | Las noticias |
| `assets/personajes/` | Imágenes subidas desde el panel (aparece con la primera) |
| `js/motor/` | Cálculos: rangos, promedio y cada tipo de Ki |
| `js/ui/` | Paneles y gráfico de radar |
| `js/vistas/` | Pantallas: consola de inicio, listado, ficha, noticias |
| `js/admin/` | Panel de administración |
| `js/carga.js` | Pantalla de carga |
| `js/sonido.js` | Sonidos (se generan por código, no hay archivos de audio) |
| `js/alien.js`, `js/ambiente.js` | Letras alienígenas, lluvia de símbolos y transiciones |
| `css/` | Estilos separados por zona |

## Poder Dorado

Se enciende desde el panel y tiene su propio porcentaje (al 50 % sube la mitad).

| Estadística | Sube al 100 % |
|---|---|
| Fuerza | 35.3 % |
| Velocidad | 36.2 % |
| Stamina | 40.2 % |
| Potencial | 25 % |
| Durabilidad | 20 % |
| Precisión e Inteligencia | no cambian |

- Asegura al menos 7 % de Ki Dimensional (si el personaje tiene más, se queda con el suyo). En la ficha, «Ki Dimensional» sale tachado.
- El Ki de Vacío lo devora.
- Los porcentajes, rangos y descripciones se cambian en `js/motor/energias/dorado.js`; el 7 %, en `js/registro.js` (`DORADO_KI_MINIMO`).

## Consola del inicio

Escribe `ayuda` para ver las órdenes. También puedes escribir el nombre de un personaje para abrir su ficha.

## Sonido y efectos

- El navegador solo permite sonar después de un clic: por eso aparece **Iniciar conexión**.
- El botón **Sonido** silencia todo; el botón **FX** apaga las animaciones. La elección se recuerda.

## Pantalla de carga

La duración se cambia en la constante `DURACION` de `js/carga.js`. Se salta con un clic o una tecla.

## Publicar en GitHub Pages

El contenido de esta carpeta va en la raíz del repositorio, rama `main`
(*Settings → Pages → Deploy from a branch → main / root*).
