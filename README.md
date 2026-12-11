# Matinotas

Cuaderno creativo de Matías Galeano. Su colección de Notas reúne proyectos, ideas, reflexiones y experimentos.

El proyecto genera un sitio estático con Astro, TypeScript y Tailwind CSS. La [portada](docs/portada.md), el listado y las [páginas de lectura](docs/lectura.md) se arman a partir de las notas publicadas.

## Desarrollo local

Con Node.js y npm, usá la versión de Node fijada en `.nvmrc`.

```sh
npm ci
npm run dev
```

`npm run lint` y `npm run format:check` validan el código; `npm run format` aplica el formato. `npm run check` valida Astro y TypeScript. `npm run build` genera `dist/` y `npm run preview` sirve el resultado localmente. Lo que falta para publicar, la variable `MATINOTAS_SITE_URL` y las cabeceras de seguridad están en [preparación para producción](docs/produccion.md).

Las Notas se escriben en Markdown con recursos gráficos tipados. Ver la [guía de contenido](docs/contenido.md) y la [arquitectura editorial](docs/arquitectura-editorial.md). `npm run dev` muestra las notas, incluso borradores, en `/verificacion/`; esa vista técnica y las muestras de prueba no forman parte de `dist/`.

Los tokens viven en `src/styles/global.css`. Instrument Serif y Caveat se distribuyen con sus licencias SIL OFL 1.1 en `src/assets/fonts/`.

## Pruebas

```sh
npm test
npm run test:watch
npm run test:coverage
npx playwright install chromium
npm run test:e2e
```

Playwright compila `dist/` y `dist-verificacion/` (`npm run build:verificacion`) y sirve ambas para probarlas con Chromium. En Linux, si faltan bibliotecas del navegador, usá `npx playwright install --with-deps chromium`.

El movimiento usa GSAP y su plugin ScrollTrigger desde un script nativo de Astro. GSAP se rige por su [licencia estándar](https://gsap.com/community/standard-license/). Vitest y su proveedor V8 usan MIT. Playwright usa Apache 2.0.

## Contribución y releases

`dev` recibe ramas `feat/` y `fix/`; `main` recibe `release/X.Y.Z`. Las reglas y el proceso de publicación están en [AGENTS.md](AGENTS.md) y las notas de cada versión en [CHANGELOG.md](CHANGELOG.md).
