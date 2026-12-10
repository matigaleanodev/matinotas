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

En escritorio ancho (desde 76 rem) los comentarios `izquierda` y `derecha` salen al margen y se apilan solos sin superponerse; los de `arriba` y `abajo` reservan su espacio. En pantallas angostas pasan al flujo, bajo la imagen o sobre ella según `movil`, y se numeran cuando hay más de uno. La anotación aparece marcada en la imagen con un círculo y una flecha; la lista completa de comentarios queda asociada a la imagen para lectores de pantalla.

## Destacados y composiciones

```yaml
- id: frase-central
  tipo: destacado
  texto: Una sola canción deja espacio para escuchar.
  tratamiento: marcador # marcador | recorte

- id: captura-con-nota
  tipo: composicion
  variante: captura-con-adhesiva # captura-con-adhesiva | imagenes-en-pareja
  elementos: [captura-principal, adhesiva-idea]
```

Cada variante exige una combinación: `captura-con-adhesiva` es una imagen más una adhesiva; `imagenes-en-pareja` son dos imágenes. Los elementos se colocan colocando la composición, no por separado.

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

El movimiento acompaña la lectura: ocurre una vez, no cambia el tamaño ni el lugar de nada y con `prefers-reduced-motion: reduce` no se ejecuta. Sin JavaScript, todo el contenido se ve igual.

Los subrayados, flechas y comentarios sueltos (`Subrayado`, `Flecha`, `Comentario`) no son recursos del contenido: son primitivas de los componentes del sitio y se ven en el laboratorio `/verificacion/laboratorio/` (solo en `npm run dev` y `npm run build:verificacion`). Las notas siguen usando únicamente los recursos descritos arriba.

## Etiquetas y relaciones

- Las etiquetas se registran en `src/content/etiquetas.json` (`"id": { "nombre": "Nombre visible" }`). Usá ids sin acentos y un nombre visible único. En la nota: `etiquetas: [diseno, ia]`.
- `relacionadas: [otra-nota]` vincula notas por su id. Una nota publicada solo puede relacionarse con notas publicadas.

## Qué se ve hoy

Todos los recursos y variantes del esquema tienen presentación: imagen con marco según `formato` (captura, fotografía, boceto, ilustración), anotaciones con flecha, adhesivas con cinta o chinche, destacados con marcador o recorte, y las dos composiciones. La muestra `muestra-catalogo` los reúne todos; se ve en `npm run dev` o en el build de verificación, en `/verificacion/muestra-catalogo/`.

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

`src/content/muestras/` contiene notas de prueba. Solo se cargan en `npm run dev` y en `npm run build:verificacion`; nunca en el sitio. No son contenido de lanzamiento.
