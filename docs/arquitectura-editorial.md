# Arquitectura editorial

Matinotas publica una única colección, **Notas**. Cada nota es un archivo Markdown con frontmatter validado. Los recursos gráficos propios (imágenes con anotaciones, adhesivas, destacados, dibujos, composiciones) se declaran como datos tipados en ese frontmatter y se colocan en el texto con un marcador. El contenido nunca contiene HTML, CSS ni código.

Para escribir notas, ver la [guía de contenido](contenido.md).

## Formato elegido: Markdown con recursos tipados

| Alternativa                      | Resultado con casos concretos                                                                                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Markdown + recursos tipados**  | Elegida. Una reflexión breve necesita título, estado y fecha. Una nota extensa combina texto, capturas, adhesiva, anotación y relación. Todo el frontmatter pasa por un esquema; el texto queda legible y sin escapes.    |
| MDX                              | Rechazada. En una prueba, `export const x = process.env.HOME` terminó en el HTML compilado y `<Adhesiva color="fucsia-inexistente">` compiló sin error. Importa código y no valida las propiedades. Suma una dependencia. |
| JSON por bloques                 | Rechazada para el texto. Los párrafos largos quedan en cadenas escapadas y los cambios son ilegibles. La idea de bloques tipados se conserva en `recursos`.                                                               |
| Markdown sin recursos            | Insuficiente: no puede representar las anotaciones ni las adhesivas que definen la identidad.                                                                                                                             |
| Markdown con directivas (remark) | Descartada por ahora: agrega una dependencia y las propiedades quedarían fuera del esquema. El marcador `[[recurso:id]]` se puede migrar a una directiva sin tocar los recursos.                                          |

Límite conocido: declarar un recurso y colocarlo son dos pasos. A cambio, el esquema valida todo lo que no es prosa.

## Estructura

```text
src/content.config.ts          Colecciones, carga, filtro de publicación y validación entre notas
src/content/notas/             Notas reales: <id>.md o <id>/index.md con sus imágenes
src/content/muestras/          Contenido de prueba, fuera del build de producción
src/content/etiquetas.json     Registro de etiquetas (id → nombre visible)
src/lib/notas/esquema.ts       Contrato: esquemas Zod y tipos
src/lib/notas/consultas.ts     Operaciones puras: publicadas, orden, destacadas, relaciones, etiquetas
src/lib/notas/validacion.ts    Reglas entre notas y sobre el cuerpo
src/lib/notas/cuerpo.ts        Marcadores de recursos y resumen derivado
src/lib/notas/subrayado.ts     Subrayados `==así==` sobre el HTML ya validado
src/lib/notas/repositorio.ts   Único punto que lee las colecciones desde las páginas
src/components/notas/          Componentes mínimos que prueban el contrato (no son el diseño final)
src/verificacion/              Herramientas internas, solo en `npm run dev` y en el build de verificación
```

Las páginas no consultan `astro:content` directamente: usan `repositorio.ts` y las funciones de `consultas.ts`.

## Modelo de una nota

| Campo          | Necesidad                                                                                  |
| -------------- | ------------------------------------------------------------------------------------------ |
| `titulo`       | Obligatorio                                                                                |
| `estado`       | `borrador` (por defecto), `pendiente`, `publicada`                                         |
| `fecha`        | Obligatoria si está `publicada`                                                            |
| `actualizada`  | Opcional, no anterior a `fecha`                                                            |
| `resumen`      | Opcional: se deriva del primer párrafo                                                     |
| `tipo`         | Opcional, interno: `proyecto`, `idea`, `boceto`, `reflexion`, `experimento`, `herramienta` |
| `etiquetas`    | Opcional: ids del registro                                                                 |
| `relacionadas` | Opcional: ids de otras notas publicadas                                                    |
| `destacada`    | Opcional                                                                                   |
| `portada`      | Opcional: `imagen` y `alt`                                                                 |
| `enlaces`      | Opcional: solo `https`                                                                     |
| `recursos`     | Opcional: lista de recursos tipados                                                        |

El id y el slug son el nombre del archivo o de la carpeta. Si una nota se renombra, la validación señala las referencias rotas. El esquema rechaza campos desconocidos, de modo que un error de tipeo falla en lugar de ignorarse.

## Recursos y composiciones

`recursos` es una unión discriminada por `tipo`. Cada recurso tiene un `id` único dentro de la nota y solo elige entre variantes finitas.

- `imagen`: `imagen`, `alt`, `pie`, `formato` (`captura`, `fotografia`, `boceto` o `ilustracion`, sin tildes) y hasta cuatro `anotaciones`. Una anotación tiene `texto`, un `punto` normalizado `{ x, y }` entre 0 y 1 relativo a la imagen, `lado` del margen en escritorio, `movil` (bajo o sobre la imagen), `flecha` y `variante`.
- `adhesiva`: `texto`, `color` de la paleta, `tipografia`, `inclinacion`, `tamano`, `intencion`, un `ancla` semántica respecto de otro recurso o un `lugar` (columna o uno de los márgenes), nunca los dos.
- `destacado`: `texto` y `tratamiento` (marcador, recorte, manuscrito o rodeado). `rodeado` exige `rodea`, una parte literal del texto.
- `dibujo`: uno de los dibujos del catálogo `DIBUJOS` (`caminata`, `subrayado-bicolor`, `descartes`, `disco`), una `descripcion` obligatoria, hasta tantos `rotulos` como lugares tenga ese dibujo, cada uno con el largo máximo que su lugar admite, y un `pie` opcional. Los SVG son originales y viven en `src/components/notas/dibujos/`; el contenido no dibuja ni posiciona nada.
- `composicion`: una `variante` finita que agrupa de 2 a 4 recursos en orden de lectura. No se anidan ni se comparten.

Dentro del texto, `==fragmento==` se convierte en `<mark data-subrayado>` después de validar el HTML renderizado (`subrayado.ts`, aplicado en `CuerpoNota.astro`). Se hace sobre el HTML y no con un plugin de Markdown porque Astro 7 procesa Markdown con Sätteri y los plugins remark exigirían otra dependencia. Solo toca nodos de texto fuera de `code` y `pre`, de modo que el autor sigue sin poder escribir HTML.

El significado vive en los datos y la disposición en el componente. La posición de una anotación es semántica y el orden del HTML es siempre el orden de lectura, de modo que el comentario puede ir al margen en escritorio y bajo la imagen en móvil.

Agregar un tipo de recurso, una variante o un valor de enum es un cambio aditivo: las notas existentes siguen siendo válidas. Renombrar o quitar valores requiere migrar las notas.

## Estados y exclusión de borradores

Solo `publicada` sin `prueba: true` llega al sitio; el build de verificación suma las notas de prueba publicadas. El filtro se aplica al cargar la colección y falla cerrado: solo `astro dev` conserva borradores y muestras; build, check y sync los descartan sin depender de `NODE_ENV` (hay una prueba con tres valores). En el build las notas `borrador` y `pendiente` no existen para Astro. No tienen rutas, no entran en listados, destacadas, relaciones ni metadatos, y sus imágenes no se procesan ni se emiten. Una nota publicada que apunta a una nota no publicada falla el build.

No hay publicación programada. Una fecha futura no publica nada: el sitio es estático y publicar es integrar la nota con `estado: publicada` y desplegar.

Excluir una nota del sitio compilado **no la vuelve privada**. Si su archivo fuente está en este repositorio público, cualquiera puede leerlo. El material personal, confidencial o no autorizado no debe versionarse aquí, tampoco como borrador.

## Imágenes

Las imágenes viven junto a su nota y se declaran en `recursos` o en `portada`, con texto alternativo obligatorio. Astro las valida, lee sus dimensiones, las optimiza y genera variantes responsive con lazy loading y dimensiones reservadas. No se usa `public/` ni Markdown `![]()` en el cuerpo, de modo que cada imagen del artefacto proviene de una nota publicada. Sin CDN ni servicios externos.

## Validación

1. **Esquema (Zod)**: campos, valores, imágenes, coordenadas, ids y reglas internas de la nota.
2. **Cargador** (`content.config.ts`): ids y extensiones de archivo, duplicados, relaciones, etiquetas, marcadores, imágenes fuera de la carpeta de la nota y el HTML ya renderizado, contra una lista de etiquetas, atributos y esquemas de enlace permitidos (`html.ts`). Los `style` y `class` solo se aceptan con las declaraciones y nombres que emite el resaltado de sintaxis, y los enlaces rechazan entidades con nombre distintas de `&amp;`. Se conserva este validador propio porque rechaza (falla el build) en vez de sanitizar y se contrastó con Chromium; si las notas llegaran de autores no confiables o se ampliaran las etiquetas, conviene parsear con un parser HTML estándar y validar el árbol. Corre en cada sync y build, aunque ninguna página lea la colección.
3. **Pruebas**: Vitest para esquemas, consultas y validación; Playwright sobre `dist/` y `dist-verificacion/`.

`reference()` de Astro solo registra un error cuando una referencia no existe. La validación del cargador es la que hace fallar el build.

## Motion Design

Cada recurso admite un `movimiento` semántico, limitado por tipo. Los componentes lo exponen como `data-movimiento`; ningún archivo de contenido define timelines, duraciones ni código. Los presets viven en `src/lib/movimiento/presets.ts` (datos puros, con pruebas) y los ejecuta `src/scripts/movimiento.ts` con GSAP y ScrollTrigger, que se importa de forma dinámica solo en las páginas que tienen recursos animados. El HTML y el CSS ya muestran todo; el script parte de un estado anterior y vuelve a él una vez, al entrar en la ventana, animando `transform`, `opacity` y revelados con `clip-path` (más el barrido del marcador, que solo repinta el fondo y no cambia el diseño). Para que un elemento visible en el primer pantallazo no se vea un instante antes de su entrada, un script mínimo en `<head>` marca `html.espera-movimiento` solo cuando hay JavaScript y no se pidió movimiento reducido; el CSS oculta entonces los recursos animados y `movimiento.ts` retira la marca antes de armar los estados iniciales (también si la carga de GSAP falla, y a los 3 s como seguro). Sin JavaScript o con movimiento reducido la marca no existe y todo se ve desde el HTML. Con `prefers-reduced-motion: reduce` no hace nada. El estado es observable en `html[data-movimiento="activo|reducido"]` y `data-movimiento-estado="pendiente|completo"`, y al desmontar (`astro:before-swap`) se revierten timelines, ScrollTriggers y estilos. Los dibujos se construyen parte por parte: cada trazo, rótulo o relleno del SVG lleva `data-paso` y `planificarDibujo` encadena sus entradas con solape, en el orden del documento. `construir` lo hace una vez al entrar; `recorrer` liga la misma línea de tiempo al scroll (con `scrub`, sin fijar la sección), por eso no marca `data-movimiento-estado`. Los subrayados del texto barren `--barrido` y `--barrido-tinta`, que solo cambian el tamaño del fondo. Para agregar un movimiento: ampliar `MOVIMIENTOS` en el esquema, definir su preset, cubrirlo en las pruebas y documentarlo en la guía de contenido.

### Primitivas gráficas y laboratorio

Además de los recursos del contenido, `src/components/notas/` ofrece primitivas para composiciones propias del sitio: `Subrayado` (variante `destacado` o `titulo`, con trazo de resaltador y de tinta dibujables), `Flecha` y `Comentario` (texto manuscrito o de marcador, con flecha opcional). Se componen con los mismos tokens (`--tinta-manuscrita`, `--giro-*`, `--capa-*`, `--respiro-*`, tokens de adhesiva y recorte en `global.css`) y los mismos presets (`trazar`, `escribir`, `marcar`, `asentar`, `girar-suave`, `secuencia`). El movimiento ligado al scroll (`data-scrub="trazo|capas"`) es opt-in por marcado, nunca desde el contenido, y no altera el scroll nativo.

El laboratorio (`/verificacion/laboratorio/`) muestra todas las variantes con los componentes reales y botones «Repetir movimiento» por sección (`ControlesLaboratorio.astro`). Existe en `npm run dev` y en `npm run build:verificacion`; su página vive en `src/verificacion/`, que `astro.config.mjs` solo registra en esos dos casos, así que ni sus scripts ni sus estilos entran al build de producción. `tests/e2e/laboratorio.spec.ts` comprueba que nada suyo llegue a `dist/`.

## Vista técnica y artefactos

`npm run build` genera `dist/` sin muestras ni vista técnica. `npm run build:verificacion` genera `dist-verificacion/` con las muestras y `/verificacion/`, aplicando las mismas reglas de publicación. `npm run test:e2e` compila ambos y comprueba, entre otras cosas, que el contenido, las rutas y las imágenes de un borrador no aparezcan en ningún artefacto y que no existan entrypoints de servidor.

## Limitaciones

- Los componentes de `src/components/notas/` son mínimos y no definen el diseño final. Hoy solo resuelven visualmente los comentarios al margen izquierdo y derecho; `arriba`, `abajo`, `sobre-imagen`, `flecha`, `variante`, `ancla` y las variantes de composición se validan y se exponen como `data-*`.
- Las adhesivas al margen flotan fuera de la columna desde 76 rem. Si el párrafo que sigue es más corto que la adhesiva, ella sigue bajando por el margen junto a lo siguiente; no se reserva alto.
- Los rótulos de un dibujo son texto SVG: escalan con el dibujo y en 320 px quedan cerca de 16 px. La descripción accesible es la que se lee en voz alta.
- `entry.rendered.html` (HTML que Astro guarda por entrada) es la base para insertar recursos; si cambia, el marcador `[[recurso:id]]` puede migrar a una directiva.
- Una imagen se declara con `alt` obligatorio: no hay imágenes decorativas.
- La imagen de `portada` se emite al artefacto aunque ningún componente la muestre todavía.
- `fecha` se guarda como medianoche UTC: formateala en UTC.
- No hay páginas públicas de Notas ni de etiquetas, buscador, RSS ni sitemap.
- Una nota puede estar en un solo idioma.
- Las coordenadas de las anotaciones se definen a mano; no hay editor visual.

## Decisiones de composición

- **Orden en móvil.** `sobre-imagen` usa `order` de CSS para mostrar el comentario sobre la imagen, pero el DOM conserva imagen y luego comentarios. No se cambia: los comentarios son texto no interactivo (sin foco, por lo que no hay desajuste de tabulación), la imagen los referencia con `aria-describedby` y se numeran cuando hay más de uno, de modo que ningún lector pierde sentido. Con comentarios mezclados (`sobre-imagen` y bajo la imagen) la numeración visual puede leerse 2, imagen, 1; la numeración sigue identificando cada comentario.
- **Flechas con comentarios apilados.** Cuando varios comentarios comparten lado, el desplazado lleva una flecha en caída que baja del marcador a su primera línea, y su cola termina antes del número.
- **Alto estimado y Caveat.** El apilado lateral estima el alto del texto (`estimarAlto`) con una constante conservadora (0,7 rem por carácter), con Caveat (unos 0,38 em por carácter) sobra aire y con una fuente de reemplazo de ancho similar a DejaVu Sans no hay superposiciones, que es lo que comprueba una prueba E2E. Una fuente cursiva aún más ancha podría subestimar textos largos; no se cubre porque Caveat se declara con `font-display: swap` y la pila cae a fuentes más angostas en los sistemas habituales.
