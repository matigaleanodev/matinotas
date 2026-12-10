# Portada

La portada (`/`) se arma sola a partir de la colección `notas`. Publicar, destacar o despublicar una nota la cambia sin tocar código.

## Qué se muestra

`src/lib/portada/componer.ts` decide la selección con las consultas editoriales:

| Zona              | Contenido                                                                  | Tope |
| ----------------- | -------------------------------------------------------------------------- | ---- |
| Principales       | Notas con `destacada: true`, por fecha. Si no hay ninguna, la más reciente | 3    |
| Lo más reciente   | Las siguientes publicaciones por fecha, sin repetir las principales        | 4    |
| Sin publicaciones | Un estado vacío propio; no se muestran secciones ni enlaces a notas        | —    |

Las principales reciben un tratamiento según su posición, nunca según la nota: recorte de papel bordó, texto liviano y estampa con la imagen al costado. De cada nota se usa `titulo`, `resumen` (o el primer párrafo), `fecha`, `etiquetas`, `portada` si existe y la primera adhesiva de `recursos` como comentario al margen. Todo salvo el título es opcional.

Cada título enlaza a la [página de lectura](lectura.md) de su nota. Las portadas de verificación no pasan `enlaceDe`, así que su contenido provisional queda sin enlaces.

## Piezas

| Componente               | Responsabilidad                                                |
| ------------------------ | -------------------------------------------------------------- |
| `sitio/Encabezado`       | Navegación Portada / Notas y firma con el escudo               |
| `sitio/PieDeSitio`       | Cierre de página                                               |
| `portada/Portada`        | Composición y orden de lectura                                 |
| `portada/Presentacion`   | Título, anotación «Cuaderno creativo», subrayado y descripción |
| `portada/NotaPrincipal`  | Los tres tratamientos por posición                             |
| `portada/NotasRecientes` | Índice con línea de margen ligada al scroll                    |
| `portada/SinNotas`       | Estado vacío                                                   |

Se reutilizan `Adhesiva` (con el slot opcional `dibujo` para el boceto), `Subrayado`, `Comentario`, `Imagen` y los presets de movimiento. El papel bordó es la clase `.recorte-papel` de `global.css`, compartida con el destacado `recorte`.

## Movimiento

El título nunca se oculta. Al entrar se dibuja el subrayado, se escribe la anotación y se asienta la adhesiva; `data-retraso` (segundos) en un envoltorio ordena esa secuencia. El recorte gira apenas, las imágenes se apoyan y cada adhesiva llega después de su nota. La línea de margen de las recientes avanza con el scroll (`data-scrub="trazo"`). Con `prefers-reduced-motion: reduce` o sin JavaScript todo aparece en su estado final.

## Vista previa

`/verificacion/portada/<escenario>/` muestra la portada con contenido provisional (`completa`, `sin-notas`, `una-nota`, `sin-destacadas`, `extremos`). Existe en `npm run dev` y en `npm run build:verificacion`, nunca en `dist/`.
