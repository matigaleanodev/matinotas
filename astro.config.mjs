import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';

// El build de verificación incluye las herramientas internas y las notas de prueba sin tocar
// `dist/`.
const verificacion = process.env.MATINOTAS_VERIFICACION === '1';

// Las páginas internas viven en `src/verificacion/`, fuera de `src/pages/`, y solo se registran
// en desarrollo y en verificación. En producción no entran al build: ni sus rutas, ni sus
// scripts, ni sus estilos, ni sus imágenes.
const RUTAS_INTERNAS = [
  ['/verificacion/[...id]', '[...id].astro'],
  ['/verificacion/laboratorio', 'laboratorio/index.astro'],
  ['/verificacion/portada/[escenario]', 'portada/[escenario].astro'],
];

export const herramientasInternas = {
  name: 'matinotas:herramientas-internas',
  hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command !== 'dev' && !verificacion) return;
      for (const [pattern, archivo] of RUTAS_INTERNAS) {
        injectRoute({ pattern, entrypoint: `./src/verificacion/${archivo}` });
      }
    },
  },
};

// `astro build` y `astro check` reescriben `.astro/content-assets.mjs` sin las muestras, y un
// `astro dev` abierto sobre la misma carpeta se queda sin sus imágenes
// (`LocalImageUsedWrongly`). Cuando eso pasa, el servidor vuelve a generar el archivo.
export const reponerImagenesEnDesarrollo = {
  name: 'matinotas:reponer-imagenes-en-desarrollo',
  hooks: {
    'astro:server:setup': ({ server, refreshContent, logger }) => {
      const mapa = join(server.config.root, '.astro', 'content-assets.mjs');
      let reponiendo = false;
      server.watcher.on('change', async (ruta) => {
        if (ruta !== mapa || reponiendo || !refreshContent) return;
        if (readFileSync(mapa, 'utf8').includes('%2Fmuestras%2F')) return;
        reponiendo = true;
        try {
          await rm(mapa, { force: true });
          await refreshContent();
          logger.info('Imágenes de las muestras repuestas después de un build o check');
        } finally {
          reponiendo = false;
        }
      });
    },
  },
};

export default defineConfig({
  output: 'static',
  outDir: process.env.MATINOTAS_OUT_DIR ?? (verificacion ? './dist-verificacion' : './dist'),
  integrations: [herramientasInternas, reponerImagenesEnDesarrollo],
  vite: {
    plugins: [tailwindcss()],
    build: {
      rolldownOptions: { output: { comments: { legal: true } } },
    },
  },
});
