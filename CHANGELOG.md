# Registro de cambios

Cada release toma sus notas de la sección `## X.Y.Z` correspondiente.

## 1.1.2

Corrección del despliegue. El sitio no cambia.

- **Verificación con dominio raíz.** La espera posterior al despliegue encuentra la zona DNS de `matinotas.com`, así el despliegue termina con la verificación completa del sitio publicado.

## 1.1.1

Matinotas estrena dominio propio. Las notas no cambian.

- **Nueva dirección.** El sitio vive en [matinotas.com](https://matinotas.com). Las direcciones de `notas.matiasgaleano.dev` y `www.matinotas.com` redirigen a la misma página en el dominio nuevo, así los enlaces viejos siguen funcionando.
- **Metadatos al día.** Canónicas, vistas previas al compartir, mapa del sitio y RSS usan el dominio nuevo.

## 1.1.0

Tres notas nuevas y una opción más para componer frases manuscritas.

- **Nuevas notas.** «La misma receta, otro cuaderno», «Una playa nunca es la misma» y «Nora, mi lugar para experimentar».
- **Frases manuscritas centradas.** El destacado `manuscrito` admite `centrado: true` para ubicarse en el centro de la columna en lugar de correrse al margen. Las notas existentes no cambian.

## 1.0.1

Actualización de la presentación del repositorio. El sitio no cambia.

- **README renovado.** Suma una captura de una página de lectura y el diagrama de cómo se publica el sitio, hecho con Archify y enlazado a su versión interactiva.
- **README en inglés.** `README.en.md` con el mismo contenido y un selector de idioma en ambos.

## 1.0.0

Primera versión de **Matinotas**, el cuaderno creativo de Matías Galeano: un lugar para contar ideas, proyectos y procesos, pensado para leerse sin saber nada de programación. Está en [notas.matiasgaleano.dev](https://notas.matiasgaleano.dev).

### Qué trae

- **Un cuaderno editorial personal.** Papel color crema, tipografía manuscrita y notas que conviven sin categorías rígidas.
- **Portada y listado.** La portada presenta las notas destacadas y recientes; en Notas están todas.
- **Lectura cómoda en cualquier pantalla.** Del teléfono al escritorio, con las anotaciones acomodadas a cada ancho.
- **Recursos gráficos y anotaciones a mano.** Dibujos originales, notas adhesivas, subrayados, frases rodeadas y capturas comentadas con flechas.
- **Animaciones editoriales.** Los trazos se dibujan y los papeles se asientan a medida que avanzás, sin interrumpir la lectura.
- **Accesibilidad.** Navegación por teclado, textos alternativos, contenido legible sin JavaScript y respeto por la preferencia de movimiento reducido.
- **Para seguirlo y compartirlo.** Feed RSS, mapa del sitio y vista previa con imagen al compartir un enlace.

### Las tres primeras notas

- **Un lugar para mis ideas**: una caminata, media hora de charla y qué tipo de cosas quiero contar acá.
- **Una canción por día**: la historia detrás de Daywave y su regla de una canción compartida por fecha.
- **Diseñar también es descartar**: de dónde salen las dos rayas que están debajo de Matinotas.

### Debajo del capó

Sitio estático hecho con Astro, publicado en Cloudflare Workers con despliegue automático y verificado. Sin cuentas, cookies ni analítica.
