import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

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

export default defineConfig({
  output: 'static',
  outDir: process.env.MATINOTAS_OUT_DIR ?? (verificacion ? './dist-verificacion' : './dist'),
  integrations: [herramientasInternas],
  vite: {
    plugins: [tailwindcss()],
    build: {
      rolldownOptions: { output: { comments: { legal: true } } },
    },
  },
});
