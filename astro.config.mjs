import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// El build de verificación incluye la vista técnica y las muestras sin tocar `dist/`.
const verificacion = process.env.MATINOTAS_VERIFICACION === '1';

// Astro empaqueta los scripts de toda página, aunque no genere rutas. El script del laboratorio
// se vacía fuera del build de verificación para que no quede ni un archivo suyo en `dist/`.
const sinLaboratorio = {
  name: 'matinotas:sin-laboratorio',
  apply: 'build',
  enforce: 'pre',
  transform(_codigo, id) {
    if (!verificacion && id.includes('ControlesLaboratorio.astro') && id.includes('type=script')) {
      return { code: 'export {};', map: null };
    }
    return null;
  },
};

// Los datos de las vistas internas importan imágenes de muestra. Vite las copiaría al artefacto
// aunque esas rutas no se generen, así que fuera del build de verificación se reemplazan.
const IMAGEN_DE_MUESTRA = /^import (\w+) from '[^']*content\/muestras\/[^']+\.png';$/gm;
export const sinImagenesDeMuestra = {
  name: 'matinotas:sin-imagenes-de-muestra',
  apply: 'build',
  enforce: 'pre',
  transform(codigo, id) {
    if (verificacion || !/\/pages\/verificacion\/.+\/_datos\.ts$/.test(id)) return null;
    return {
      code: codigo.replace(
        IMAGEN_DE_MUESTRA,
        "const $1 = { src: '', width: 1, height: 1, format: 'png' };",
      ),
      map: null,
    };
  },
};

export default defineConfig({
  output: 'static',
  outDir: process.env.MATINOTAS_OUT_DIR ?? (verificacion ? './dist-verificacion' : './dist'),
  vite: {
    plugins: [tailwindcss(), sinLaboratorio, sinImagenesDeMuestra],
    build: {
      rolldownOptions: { output: { comments: { legal: true } } },
    },
  },
});
