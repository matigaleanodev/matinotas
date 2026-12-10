// Compila el sitio con la vista técnica y las muestras de prueba en `dist-verificacion/`.
// Mantiene las reglas de producción: las notas no publicadas no se cargan.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const astro = fileURLToPath(new URL('../node_modules/astro/bin/astro.mjs', import.meta.url));
const resultado = spawnSync(process.execPath, [astro, 'build'], {
  stdio: 'inherit',
  env: { ...process.env, MATINOTAS_VERIFICACION: '1' },
});

process.exit(resultado.status ?? 1);
