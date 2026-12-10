# Listado y lectura

Las dos páginas se arman solas a partir de la colección `notas`. Solo las notas con `estado: publicada` aparecen y tienen ruta.

## Listado

`/notas/` reúne todas las publicaciones, de la más reciente a la más antigua, con fecha, título y resumen. Reutiliza `portada/NotasRecientes` sin su encabezado. Sin publicaciones muestra el mismo estado vacío que la portada.

## Página de lectura

`/notas/<id>/` muestra, en este orden:

1. Enlace de regreso al listado.
2. Título.
3. `resumen`, solo si la nota lo declara. El resumen derivado del primer párrafo no se muestra para no leerlo dos veces.
4. `fecha`, `actualizada` y `etiquetas`, cuando existen.
5. El cuerpo, con sus recursos gráficos.
6. `enlaces`, si la nota los declara.
7. «Para seguir leyendo», con las notas de `relacionadas` que estén publicadas.

El campo `portada` se usa en la portada del sitio y no se repite en la lectura: una imagen que forme parte de la nota se declara en `recursos`.

El texto va en una columna angosta, de modo que en pantallas anchas las anotaciones tienen margen a los costados de las capturas. `notas/Lectura` da estilo solo a lo que genera Markdown; los recursos gráficos conservan el suyo.
