import { expect, test } from 'vitest';
import config, { sinImagenesDeMuestra } from '../../astro.config.mjs';

test('Astro generates static output', () => {
  expect(config.output).toBe('static');
});

test('fuera de la verificación, los datos internos no importan imágenes de muestra', () => {
  const codigo = [
    "import foto from '../../../content/muestras/x/foto.png';",
    "import escudo from '../../../assets/brand/escudo-m.svg';",
  ].join('\n');
  const salida = sinImagenesDeMuestra.transform(
    codigo,
    '/r/src/pages/verificacion/portada/_datos.ts',
  );
  expect(salida?.code).not.toContain('content/muestras');
  expect(salida?.code).toContain('const foto =');
  expect(salida?.code).toContain('escudo-m.svg');
  expect(sinImagenesDeMuestra.transform(codigo, '/r/src/pages/index.astro')).toBeNull();
});
