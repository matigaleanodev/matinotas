import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// El build de verificación incluye la vista técnica y las muestras sin tocar `dist/`.
const verificacion = process.env.MATINOTAS_VERIFICACION === '1';

export default defineConfig({
  output: 'static',
  outDir: process.env.MATINOTAS_OUT_DIR ?? (verificacion ? './dist-verificacion' : './dist'),
  vite: {
    plugins: [tailwindcss()],
    build: {
      rolldownOptions: { output: { comments: { legal: true } } },
    },
  },
});
