# Producción

Matinotas se publica en `https://notas.matiasgaleano.dev` como un Worker de Cloudflare que solo sirve archivos estáticos.

## Arquitectura de publicación

```text
nota o cambio → PR a dev → release/X.Y.Z → PR a main → GitHub Actions → Cloudflare Workers
```

Astro genera `dist/` y Wrangler lo sube como recursos estáticos del Worker `matinotas`. No hay servidor, base de datos ni código que corra por visita. La configuración está en [`wrangler.jsonc`](../wrangler.jsonc): la página `404.html` responde las direcciones inexistentes, y `workers.dev` y las URLs de preview están desactivados para que exista un único origen público.

## Dominio y DNS

`notas.matiasgaleano.dev` está declarado como _custom domain_ del Worker. Cloudflare crea y administra su registro DNS y su certificado en la zona `matiasgaleano.dev`; no se crean registros a mano y no se tocan otros nombres de la zona. Antes del primer despliegue, `notas` no puede tener un registro propio: al correr sin terminal, Wrangler reemplaza sin preguntar el que encuentre.

La zona inyecta automáticamente Cloudflare Web Analytics en sus sitios. Una _Configuration Rule_ con `Hostname equals notas.matiasgaleano.dev` y **Disable Real User Monitoring** lo apaga solo para este sitio, que no usa analítica y cuya política de contenido bloquearía ese script. La verificación posterior al despliegue falla si el HTML servido difiere del compilado.

## Variables y secretos

| Nombre                  | Dónde                             | Uso                                                   |
| ----------------------- | --------------------------------- | ----------------------------------------------------- |
| `MATINOTAS_SITE_URL`    | `ci.yml` y `build-and-deploy.yml` | Origen público de las direcciones absolutas del sitio |
| `CLOUDFLARE_ACCOUNT_ID` | Secreto del entorno `production`  | Cuenta de Cloudflare donde vive el Worker             |
| `CLOUDFLARE_API_TOKEN`  | Secreto del entorno `production`  | Publicar el Worker y administrar su dominio           |
| `DEV_SYNC_PAT`          | Secreto del repositorio           | Abrir el PR que sincroniza `main` con `dev`           |

El entorno `production` de GitHub solo admite `main` y no tiene revisores: el merge autorizado de la release es la aprobación.

El token de Cloudflare es personalizado y lleva solo: **Account › Workers Scripts › Edit** en la cuenta, y **Zone › Workers Routes › Edit** y **Zone › Zone › Read** limitados a `matiasgaleano.dev`. Para crear el entorno y cargar o rotar los secretos, desde la raíz del repositorio:

```sh
bash scripts/setup-github-secrets.sh
```

## Workflows

| Workflow               | Cuándo            | Qué hace                                                                     |
| ---------------------- | ----------------- | ---------------------------------------------------------------------------- |
| `ci.yml`               | PR y push a `dev` | Lint, formato, tipos, pruebas, build, Playwright y el sitio sobre `wrangler` |
| `branch-policy.yml`    | PR                | Comprueba las ramas permitidas                                               |
| `build-and-deploy.yml` | push a `main`     | Valida, compila con el dominio, publica y verifica el sitio publicado        |
| `release.yml`          | push a `main`     | Crea el tag `vX.Y.Z` y la GitHub Release                                     |
| `sync-dev.yml`         | push a `main`     | Abre e integra el PR de `main` hacia `dev`                                   |

`build-and-deploy.yml` y `release.yml` corren en paralelo: si el despliegue falla, la release puede existir igual. La publicación termina cuando `build and deploy` queda en verde. El despliegue se hace solo desde el workflow; la ejecución manual desde `main` sirve para reintentarlo.

## Publicar una nota nueva

1. Desde `dev` actualizado: `git switch -c feat/nota-mi-tema`.
2. Escribí la nota siguiendo la [guía de contenido](contenido.md) y mirala con `npm run dev`. Dejala con `estado: publicada` y su `fecha`.
3. `npm run lint && npm run format:check && npm run check && npm test && npm run test:e2e`.
4. Commit, push y PR a `dev`. Integrarlo cuando los checks estén en verde.
5. Publicar una [release](#hacer-una-release) (una nota nueva es una versión menor, por ejemplo `1.1.0`).

## Actualizar una nota

Igual que una nota nueva, en una rama `fix/nota-mi-tema`: editá el texto, completá `actualizada` con la fecha del cambio y no cambies su id, que es la URL. Se publica con una versión de parche (`1.0.1`).

## Hacer una release

```sh
git switch dev && git pull
git switch -c release/X.Y.Z
npm version X.Y.Z --no-git-tag-version
# En CHANGELOG.md, escribir las notas bajo "## X.Y.Z"
node scripts/release.mjs check release/X.Y.Z
```

Commit, push y PR a `main`. Al integrarlo se publican el sitio, el tag y la GitHub Release, y se abre la sincronización hacia `dev`. Las reglas completas están en [AGENTS.md](../AGENTS.md#releases).

## Verificar después de cada despliegue

El workflow ya comprueba, contra el dominio público: portada, listado y cada nota; que el HTML sea el compilado; canónicas, Open Graph, Twitter Card y datos estructurados; sitemap, RSS y robots; favicon, fuentes y recursos; cabeceras de seguridad y caché; y que las direcciones inexistentes, las muestras, los borradores y las vistas internas respondan 404.

Para repetirlo desde el commit publicado:

```sh
npm ci
MATINOTAS_SITE_URL=https://notas.matiasgaleano.dev npm run build
npm run verify:site
```

Además, abrí el sitio en un teléfono y en escritorio: animaciones, imágenes y anotaciones, enlaces del pie y consola sin errores.

## Volver atrás

- **Inmediato:** en Cloudflare, **Workers & Pages › matinotas › Deployments › Rollback** a la versión anterior (el mensaje de cada versión es el commit). Cada versión lleva todos sus archivos, así que no se mezclan. Equivale a `npx wrangler rollback <version-id>`.
- **Desde GitHub:** en la ejecución anterior de `build and deploy` que quedó en verde, **Re-run all jobs** vuelve a publicar ese commit (GitHub lo permite durante 30 días).
- **Definitivo:** revertir el cambio en una rama `fix/` hacia `dev` y publicar una release nueva. El siguiente despliegue reemplaza cualquier rollback manual.

La primera versión no tiene una anterior: para retirar el sitio se quita el dominio en **Workers & Pages › matinotas › Settings › Domains & Routes**. Los tags publicados no se mueven ni se borran.

## Caché

| Recurso                                          | `Cache-Control`                       |
| ------------------------------------------------ | ------------------------------------- |
| HTML, `sitemap.xml`, `rss.xml`, `robots.txt`     | `public, max-age=0, must-revalidate`  |
| `/_astro/*` (CSS, JavaScript, fuentes, imágenes) | `public, max-age=31536000, immutable` |

El navegador revalida el HTML en cada visita, así que una publicación se ve enseguida. Todo lo que está en `/_astro/` lleva un hash de su contenido en el nombre: si cambia, cambia la dirección. La regla de `_headers` alcanza también a un 404 bajo `/_astro/`, de modo que un navegador que pida un archivo inexistente recuerda esa respuesta para esa dirección.

## Cabeceras de seguridad

[`public/_headers`](../public/_headers) define la política de contenido, las cabeceras básicas y la caché. `astro preview` no las aplica; `npm run preview:worker` (después de `npm run build`) sí.

La política autoriza por hash el único script incrustado (el de `BaseLayout.astro`). Si ese script cambia, la prueba de artefactos falla y muestra el hash nuevo. Los estilos van siempre en archivos (`build.inlineStylesheets: 'never'`).

## Qué entra en `dist/`

`npm run build` publica la portada, el listado, las notas con `estado: publicada` sin `prueba: true`, la página 404, `robots.txt`, `_headers` y los recursos que esas páginas usan. Las muestras, los borradores, las notas pendientes, el laboratorio y las vistas de verificación quedan fuera, incluidas sus imágenes y sus utilidades de CSS (ver `src/verificacion/estilos.css`). `tests/e2e/artefacto.spec.ts` lo comprueba sobre los archivos generados.

Excluir un borrador del build no lo vuelve privado: su fuente es visible en el repositorio público.

## Dirección del sitio

Las direcciones absolutas salen de `MATINOTAS_SITE_URL`, un origen `https` sin ruta. Sin la variable, el build sale con título y descripción por página, pero sin canónicas, `og:url`, imagen para compartir, datos estructurados, `sitemap.xml` ni `rss.xml`. La imagen para compartir de una nota es su portada o su primera imagen; si no tiene, `src/assets/compartir.png`.

## Fuentes

Instrument Serif y Caveat se sirven en WOFF2, recortadas a Latin, Latin Extended-A, puntuación tipográfica y algunos símbolos. Un carácter fuera de ese conjunto usa la fuente de reemplazo.

## Costos y límites

El sitio usa el plan gratuito de Cloudflare y GitHub Actions en un repositorio público: costo previsto cero (el dominio `matiasgaleano.dev` ya existe y se renueva aparte).

- Los pedidos a recursos estáticos son gratuitos e ilimitados. El límite de 100.000 pedidos diarios del plan aplica a Workers con código, que acá no hay.
- Hasta 20.000 archivos por versión y 25 MiB por archivo.
- El rollback alcanza a las versiones recientes (hasta 100).

Referencias: [límites de Workers](https://developers.cloudflare.com/workers/platform/limits/) y [facturación de recursos estáticos](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
