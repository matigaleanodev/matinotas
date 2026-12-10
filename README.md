# Matinotas

Cuaderno creativo de Matías Galeano. Su colección de Notas reúne proyectos, ideas, reflexiones y experimentos.

El proyecto genera un sitio estático con Astro, TypeScript y Tailwind CSS. La página inicial comprueba la configuración y los recursos de marca.

## Desarrollo local

Con Node.js y npm, usá la versión de Node fijada en `.nvmrc`.

```sh
npm ci
npm run dev
```

`npm run check` valida Astro y TypeScript. `npm run build` genera `dist/` y `npm run preview` sirve el resultado localmente.

Los tokens viven en `src/styles/global.css`. Instrument Serif y Caveat se distribuyen con sus licencias SIL OFL 1.1 en `src/assets/fonts/`.

## Pruebas

```sh
npm test
npm run test:watch
npm run test:coverage
npx playwright install chromium
npm run test:e2e
```

Playwright compila y sirve la salida estática para probarla con Chromium. En Linux, si faltan bibliotecas del navegador, usá `npx playwright install --with-deps chromium`.

La página de comprobación usa GSAP y su plugin ScrollTrigger desde un script nativo de Astro. GSAP se rige por su [licencia estándar](https://gsap.com/community/standard-license/). Vitest y su proveedor V8 usan MIT. Playwright usa Apache 2.0.

<!-- prueba -->
