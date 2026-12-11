import { expect, test } from 'vitest';
import config, { herramientasInternas, urlDelSitio } from '../../astro.config.mjs';

function rutasRegistradas(command: 'dev' | 'build' | 'preview' | 'sync') {
  const rutas: string[] = [];
  herramientasInternas.hooks['astro:config:setup']({
    command,
    injectRoute: ({ pattern }: { pattern: string }) => rutas.push(pattern),
  });
  return rutas;
}

test('Astro generates static output', () => {
  expect(config.output).toBe('static');
});

test('el desarrollo local registra las herramientas internas', () => {
  expect(rutasRegistradas('dev')).toEqual([
    '/verificacion/[...id]',
    '/verificacion/laboratorio',
    '/verificacion/portada/[escenario]',
  ]);
});

test('el build de producción no registra ninguna', () => {
  expect(rutasRegistradas('build')).toEqual([]);
});

test('sin dirección configurada no se asume ningún dominio', () => {
  expect(urlDelSitio(undefined)).toBeUndefined();
  expect(urlDelSitio('')).toBeUndefined();
});

test('la dirección del sitio es un origen https sin ruta', () => {
  expect(urlDelSitio('https://ejemplo.test/')).toBe('https://ejemplo.test');
  for (const valor of ['http://ejemplo.test', 'https://ejemplo.test/blog', 'ejemplo.test']) {
    expect(() => urlDelSitio(valor), valor).toThrow();
  }
});
