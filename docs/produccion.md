# Preparación para producción

El sitio todavía no está publicado. Esta guía reúne lo que el build ya resuelve y lo que falta decidir antes de la primera release.

## Qué entra en `dist/`

`npm run build` publica la portada, el listado, las notas con `estado: publicada` sin `prueba: true`, la página 404, `robots.txt`, las cabeceras (`_headers`) y los recursos que esas páginas usan. Las muestras, los borradores, las notas pendientes, el laboratorio y las vistas de verificación quedan fuera, incluidas sus imágenes y sus utilidades de CSS (ver `src/verificacion/estilos.css`). `tests/e2e/artefacto.spec.ts` lo comprueba sobre los archivos generados.

Excluir un borrador del build no lo vuelve privado: su fuente es visible en el repositorio público.

## Dirección del sitio

Las direcciones absolutas salen de `MATINOTAS_SITE_URL`, un origen `https` sin ruta:

```sh
MATINOTAS_SITE_URL=https://dominio-elegido npm run build
```

| Con la variable                                                | Sin la variable                 |
| -------------------------------------------------------------- | ------------------------------- |
| URL canónica, `og:url`, imagen para compartir y Twitter Card   | Título y descripción por página |
| Datos estructurados `BlogPosting` en cada nota                 | No se generan                   |
| `sitemap.xml`, `rss.xml` y la línea `Sitemap:` en `robots.txt` | `robots.txt` sin mapa del sitio |

La imagen para compartir de una nota es su portada o su primera imagen; si no tiene, `src/assets/compartir.png`.

## Cabeceras de seguridad

`public/_headers` usa el formato de Cloudflare y define la política de contenido, las cabeceras básicas y la caché de `/_astro/*`. `astro preview` no las aplica.

La política autoriza por hash el único script incrustado (el de `BaseLayout.astro`). Si ese script cambia, la prueba de artefactos falla y muestra el hash nuevo. Los estilos van siempre en archivos (`build.inlineStylesheets: 'never'`).

## Fuentes

Instrument Serif y Caveat se sirven en WOFF2, recortadas a Latin, Latin Extended-A, puntuación tipográfica y algunos símbolos. Un carácter fuera de ese conjunto usa la fuente de reemplazo.

## Antes de la primera release

- [ ] Confirmar el dominio y definir `MATINOTAS_SITE_URL` en el entorno de build.
- [ ] Configurar el despliegue en Cloudflare Workers con recursos estáticos. Hoy `build-and-deploy.yml` no despliega. La configuración necesita `assets.directory: "./dist"` y `assets.not_found_handling: "404-page"` para que la página 404 se sirva con su estado.
- [ ] Evitar que la dirección `workers.dev` y las vistas previas queden indexadas.
- [ ] Revisar la imagen para compartir.
- [ ] Elegir el número de la primera versión y pasar las notas de `CHANGELOG.md` a esa sección.
- [ ] Comprobar las cabeceras en el sitio desplegado.
- [ ] Probar con un lector de pantalla, en Firefox, en Safari y en un teléfono físico.
