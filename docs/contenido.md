# Guía de contenido

Cómo escribir y publicar una Nota. El contrato completo está en [arquitectura editorial](arquitectura-editorial.md) y en `src/lib/notas/esquema.ts`. Las plantillas para copiar están en [`docs/plantillas/`](plantillas/).

## Crear una nota

1. Elegí el id: minúsculas, números y guiones, sin acentos, espacios ni subcarpetas (`mi-nota`). Es el nombre del archivo y la futura URL. Mantenelo estable. Los archivos deben ser `.md`; `.mdx` y `.markdown` se rechazan.
2. Sin imágenes: `src/content/notas/mi-nota.md`. Con imágenes: `src/content/notas/mi-nota/index.md` y las imágenes en la misma carpeta.
3. Copiá una plantilla y completala. Una nota nueva es un `borrador` hasta que cambies su estado.
4. Mirala con `npm run dev` en `http://localhost:4321/verificacion/mi-nota/`. Es una vista técnica, no el diseño del producto.

## Nota breve

Alcanza con esto:

```md
---
titulo: Lo que pienso de las capturas
estado: publicada
fecha: 2026-12-10
---

Un párrafo, dos o tres. Sin imágenes ni recursos.
```

`resumen` se toma del primer párrafo si no lo escribís. `tipo`, `etiquetas` y el resto son opcionales.

## Nota extensa

Usá `##` para subtítulos. El cuerpo es Markdown puro: negrita, cursiva, listas, citas, código y enlaces `https`, `mailto`, `#ancla` o rutas del sitio. No se admite HTML, comentarios HTML ni enlaces con otros esquemas. Declarás los recursos en `recursos` y los colocás en el texto con una línea propia, separada por líneas en blanco:

```md
[[recurso:captura-principal]]
```

El marcador solo funciona en su propia línea (un ejemplo escrito dentro de código se ignora). Un recurso declarado y no colocado en una nota publicada es un error, y cada recurso se coloca una sola vez.

### Subrayar dentro de un párrafo

Para subrayar un fragmento del texto, encerralo entre dobles signos igual:

```md
Soy Matías Galeano, hago aplicaciones y ==este es mi cuaderno==.
```

Se ve con el subrayado bicolor de la marca (franja amarilla y línea bordó) y, con movimiento, se dibuja al llegar a él. El fragmento es texto plano de un solo renglón del archivo y sin espacios en los bordes: `== así ==`, un fragmento con cursiva o con un enlace adentro quedan como están. Usalo poco, para dos o tres frases por nota: si todo está subrayado, nada lo está. En el resumen derivado las marcas desaparecen.

## Imágenes

```yaml
recursos:
  - id: captura-principal
    tipo: imagen
    imagen: ./captura-principal.png
    alt: Qué muestra la imagen, para quien no la ve
    pie: Texto opcional bajo la imagen
    formato: captura # captura | fotografia | boceto | ilustracion
```

- El `alt` es obligatorio. El `pie` es opcional.
- Guardá la imagen en la carpeta de la propia nota. No uses `public/`, rutas fuera de la carpeta ni `![](…)` en el cuerpo.
- Usá una resolución suficiente (1600 px de ancho o más para capturas): Astro genera las variantes.
- Revisá que no muestre datos privados y que tengas derecho a publicarla.

## Nota adhesiva

```yaml
- id: adhesiva-idea
  tipo: adhesiva
  texto: una nota para escuchar
  color: amarillo # amarillo | rosa | salvia
  inclinacion: izquierda # izquierda | derecha | recta
  tamano: medio # chico | medio
  tipografia: manuscrita # manuscrita | impresa
  intencion: comentario # comentario | aclaracion | pausa | idea
  ancla: { recurso: captura-principal, posicion: abajo-derecha }
  movimiento: asentar
```

Para una adhesiva suelta, `lugar: margen-izquierdo` o `lugar: margen-derecho` la saca al margen en escritorio ancho (desde 76 rem), junto al párrafo que sigue, sin ocupar lugar en la columna. En pantallas más angostas queda en la columna, del lado elegido. Por omisión (`columna`) va en el flujo del texto. Una adhesiva con `ancla` no admite `lugar`: se queda junto a su imagen.

Todo salvo `id`, `tipo` y `texto` tiene un valor por defecto. `ancla` coloca la adhesiva sobre una esquina o borde de una imagen, y solo tiene efecto dentro de una composición `captura-con-adhesiva` (la adhesiva y su imagen se declaran juntas). Una adhesiva suelta se lee como una nota más, sin importar su `ancla`. No se escribe CSS: solo se elige entre las variantes.

## Anotaciones sobre una captura

Dentro de un recurso `imagen`:

```yaml
anotaciones:
  - texto: el mensaje central
    punto: { x: 0.5, y: 0.4 } # 0–1, relativo a la imagen: x desde la izquierda, y desde arriba
    lado: derecha # izquierda | derecha | arriba | abajo (margen en escritorio)
    movil: bajo-imagen # bajo-imagen | sobre-imagen
    flecha: curva # curva | recta | ninguna
    variante: manuscrita # manuscrita | marcador
    movimiento: dibujar # dibujar | despues
```

Una flecha necesita `punto`. Podés usar hasta cuatro anotaciones por imagen.

En escritorio ancho (desde 76 rem) los comentarios `izquierda` y `derecha` salen al margen y se apilan solos sin superponerse; los de `arriba` y `abajo` reservan su espacio. En pantallas angostas pasan al flujo, bajo la imagen o sobre ella según `movil`, y se numeran cuando hay más de uno. La anotación aparece marcada en la imagen con un círculo. En pantallas angostas la flecha solo se dibuja si el punto está cerca del borde por donde sale (`y` desde 0,8 para `bajo-imagen`, hasta 0,2 para `sobre-imagen`), para no tachar la captura. Poné el punto en un espacio libre junto al detalle, no encima del texto. La lista completa de comentarios queda asociada a la imagen para lectores de pantalla.

## Destacados y composiciones

```yaml
- id: frase-central
  tipo: destacado
  texto: Una sola canción deja espacio para escuchar.
  tratamiento: marcador # marcador | recorte | manuscrito | rodeado

- id: la-032
  tipo: destacado
  texto: La 032.
  tratamiento: rodeado
  rodea: '032' # la parte del texto que se encierra en un círculo

- id: captura-con-nota
  tipo: composicion
  variante: captura-con-adhesiva # captura-con-adhesiva | imagenes-en-pareja
  elementos: [captura-principal, adhesiva-idea]
```

- `marcador`: resaltador amarillo y subrayado bicolor.
- `recorte`: la frase sobre un papel bordó recortado.
- `manuscrito`: la frase escrita a mano, más grande, entre dos esquinas trazadas; en escritorio ancho se corre un poco hacia el margen. Para una frase que el autor dice en voz baja, fuera del renglón.
- `rodeado`: una línea corta en grande con una parte encerrada en un círculo a mano. `rodea` es obligatorio con este tratamiento, tiene que aparecer en `texto` y no se usa con los demás.
- `centrado: true` (opcional, solo con `manuscrito`): centra la frase en la columna en lugar de correrla al margen.

Cada variante de composición exige una combinación: `captura-con-adhesiva` es una imagen más una adhesiva; `imagenes-en-pareja` son dos imágenes. Los elementos se colocan colocando la composición, no por separado.

## Dibujos

Un dibujo es una ilustración manuscrita original del catálogo del sitio, en tinta sobre el papel de la página. El contenido elige cuál y escribe sus rótulos; el trazo vive en el componente.

```yaml
- id: la-caminata
  tipo: dibujo
  dibujo: caminata
  descripcion: Dibujo a mano de una caminata que sale de una casa a las 18:00, se detiene media hora en una esquina y vuelve a las 19:00.
  rotulos: ['18:00', 'media hora de charla', '19:00']
  pie: Texto opcional bajo el dibujo
  movimiento: recorrer # construir | recorrer
```

| Dibujo              | Qué muestra                                                         | Rótulos, en orden, con su largo máximo                    |
| ------------------- | ------------------------------------------------------------------- | --------------------------------------------------------- |
| `caminata`          | Casa, ida, dos personas charlando en una esquina rodeada, vuelta    | salida (12), pausa (24), regreso (12)                     |
| `subrayado-bicolor` | Una palabra con el subrayado de la marca y sus medidas              | palabra (12), resaltador (24), tinta (16), medidas (40)   |
| `descartes`         | Tres hojas con la misma estructura, unidas por una guía, tachadas   | primera (12), segunda (12), tercera (12), guía (40)       |
| `disco`             | Un disco con un número en la etiqueta y tres flechas que lo señalan | etiqueta (4), izquierda (22), derecha (22), de abajo (40) |

- `descripcion` es obligatoria: es lo que oye quien no ve el dibujo. Incluí los rótulos.
- Cada lugar admite los caracteres que indica la tabla, para que el rótulo no pise el dibujo ni al de al lado; la validación lo comprueba. Un rótulo que falta deja su lugar vacío.
- Un rótulo largo se achica con el dibujo en pantallas angostas: preferí dos o tres palabras.
- Agregar un dibujo nuevo es sumar su componente en `src/components/notas/dibujos/`, su entrada en `DIBUJOS` del esquema, esta tabla, el laboratorio y las pruebas.

## Movimiento

`movimiento` es una variante semántica y opcional por recurso; cada tipo admite las suyas. No se describen animaciones en el contenido.

| Valor         | Recurso     | Qué hace al entrar en la ventana                                   |
| ------------- | ----------- | ------------------------------------------------------------------ |
| `girar-suave` | imagen      | Aparece con un leve giro y un desplazamiento corto                 |
| `asentar`     | adhesiva    | Cae y se pega con un pequeño ajuste de tamaño                      |
| `marcar`      | destacado   | El marcador barre la frase y se dibuja el subrayado (o el recorte) |
| `secuencia`   | composición | Sus elementos entran uno tras otro, en orden de lectura            |
| `dibujar`     | anotación   | Marca, flecha (desde la cola hacia la punta) y texto, en ese orden |
| `despues`     | anotación   | El comentario completo aparece un instante después de la imagen    |
| `construir`   | dibujo      | Se dibuja trazo a trazo y escribe sus rótulos, una vez             |
| `recorrer`    | dibujo      | Avanza y retrocede con el scroll, sin fijar la página              |

Con `marcar`, el destacado `manuscrito` se escribe de izquierda a derecha y después se trazan sus esquinas; el `rodeado` se apoya y el círculo se traza alrededor de la parte elegida. Los subrayados dentro de un párrafo (`==así==`) se dibujan solos al llegar a ellos: no llevan `movimiento`.

El movimiento acompaña la lectura: ocurre una vez (salvo `recorrer`, que sigue al scroll), no cambia el tamaño ni el lugar de nada y con `prefers-reduced-motion: reduce` no se ejecuta. Sin JavaScript, todo el contenido se ve igual.

Los subrayados, flechas y comentarios sueltos (`Subrayado`, `Flecha`, `Comentario`) no son recursos del contenido: son primitivas de los componentes del sitio y se ven en el laboratorio `/verificacion/laboratorio/` (solo en `npm run dev` y `npm run build:verificacion`). Las notas siguen usando únicamente los recursos descritos arriba.

## Etiquetas y relaciones

- Las etiquetas se registran en `src/content/etiquetas.json` (`"id": { "nombre": "Nombre visible" }`). Usá ids sin acentos y un nombre visible único. En la nota: `etiquetas: [diseno, ia]`.
- `relacionadas: [otra-nota]` vincula notas por su id. Una nota publicada solo puede relacionarse con notas publicadas.

## Qué se ve hoy

Todos los recursos y variantes del esquema tienen presentación: imagen con marco según `formato` (captura, fotografía, boceto, ilustración), anotaciones con flecha, adhesivas con cinta o chinche, en la columna o al margen, destacados con marcador, recorte, a mano o rodeados, los cuatro dibujos, los subrayados dentro del texto y las dos composiciones. La muestra `muestra-catalogo` los reúne todos; se ve en `npm run dev` o en el build de verificación, en `/verificacion/muestra-catalogo/`.

## En la portada

`destacada: true` lleva la nota a las posiciones principales (hasta tres, las más nuevas primero). `portada` agrega su imagen, con un `alt` que describa lo que se ve, y la primera adhesiva de `recursos` aparece como comentario al margen. Conviene que `resumen` tenga una o dos frases. El detalle está en [portada](portada.md).

## Estados y publicación

| Estado      | Significado                                        |
| ----------- | -------------------------------------------------- |
| `borrador`  | En preparación. No se publica.                     |
| `pendiente` | Terminada, a la espera de la aprobación del autor. |
| `publicada` | Visible en el sitio. Necesita `fecha`.             |

Para publicar: cambiá el estado a `publicada`, completá la `fecha` y abrí un PR. La aprobación editorial es del autor. Si actualizás una nota publicada, completá `actualizada`.

Una nota que no está `publicada` no aparece en el sitio compilado, pero **su archivo es visible en este repositorio público**. No subas material personal, confidencial o no autorizado, ni siquiera como borrador.

## Validar

```sh
npm run check         # tipos, esquemas y contenido
npm run build         # falla con la lista de problemas del contenido
npm test              # pruebas unitarias
npm run test:e2e      # compila y prueba los artefactos en el navegador
```

Si el contenido es inválido, el build indica la nota y el problema (también ante un id mal formado, una imagen fuera de la carpeta de la nota o HTML en el cuerpo). Los errores comunes son un campo con un valor fuera de la lista, un marcador sin recurso, una relación hacia una nota inexistente o no publicada, y HTML o imágenes `![]()` en el cuerpo.

El build solo valida las notas **publicadas**: descarta las demás antes de revisar su cuerpo, de modo que un marcador roto en un borrador no lo detiene. Los errores de los borradores se ven con `npm run dev`: el servidor los registra en la terminal al editar, sin bloquear la previsualización de las otras notas. Al publicar una nota, el build la valida completa.

## Contenido de muestra

Una nota con `prueba: true` se ve en `npm run dev` y en `npm run build:verificacion`, y nunca en el sitio: ni su página, ni su texto, ni sus imágenes. Sirve como referencia visual permanente.

`src/content/muestras/` reúne esas notas y exige la marca en todas. Para sumar otra, creala ahí con `prueba: true`. Las publicadas llevan fechas de los primeros días de enero de 2026, así quedan debajo de las reales en el listado.
