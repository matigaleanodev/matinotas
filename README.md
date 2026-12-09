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
