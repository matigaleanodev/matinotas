# Registro de cambios

Cada release toma sus notas de la sección `## X.Y.Z` correspondiente.

## Sin publicar

- Base técnica del sitio estático con la identidad tipográfica y de color de Matinotas.
- Arquitectura editorial de Notas: colección Markdown validada, recursos gráficos tipados, exclusión de borradores del build y guía de autoría.
- Componentes gráficos de Notas (imágenes con anotaciones y flechas, notas adhesivas, destacados y composiciones) y Motion Design con GSAP y ScrollTrigger: presets declarativos, movimiento reducido y lectura sin JavaScript.
- Sistema de componentes editoriales y lenguaje de movimiento: adhesivas con franja, doblez y sujeción, recortes con sombra, subrayados de resaltador y tinta dibujables, comentarios manuscritos, tokens de movimiento por categoría, presets `trazar` y `escribir`, movimiento ligado al scroll opt-in y laboratorio interno (`/verificacion/laboratorio/`) fuera de `dist/`.
- Los recursos animados no parpadean antes de que GSAP cargue, las flechas de comentarios apilados del mismo lado se anclan a su comentario y el apilado lateral resiste fuentes de reemplazo más anchas que Caveat.
- Dirección de arte de las tres primeras notas: dibujos manuscritos originales (`caminata`, `subrayado-bicolor`, `descartes`, `disco`) que se construyen o avanzan con el scroll, subrayados dentro del párrafo (`==así==`), frases `manuscrito` y `rodeado`, adhesivas que salen al margen en escritorio ancho, capturas de Daywave comentadas y las portadas A y B comentadas una por una.
- Notas de prueba marcadas con `prueba: true`: visibles en desarrollo y en verificación, excluidas del build de producción junto con las herramientas internas.
