import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Inspecciona los artefactos compilados: `dist/` (producción) y `dist-verificacion/`.
const TEXTO = new Set(['.html', '.css', '.js', '.mjs', '.json', '.xml', '.txt', '.svg', '.map']);

function archivos(raiz: string, actual = raiz): string[] {
  return readdirSync(actual).flatMap((nombre) => {
    const ruta = join(actual, nombre);
    return statSync(ruta).isDirectory() ? archivos(raiz, ruta) : [relative(raiz, ruta)];
  });
}

function contiene(raiz: string, patron: RegExp): string[] {
  return archivos(raiz).filter(
    (archivo) =>
      patron.test(archivo) ||
      (TEXTO.has(extname(archivo)) && patron.test(readFileSync(join(raiz, archivo), 'utf8'))),
  );
}

test.describe('artefacto de producción (dist/)', () => {
  test('no incluye la vista técnica ni contenido de muestra', () => {
    const rutas = archivos('dist');
    expect(rutas.filter((ruta) => ruta.startsWith('verificacion'))).toEqual([]);
    expect(contiene('dist', /muestra-|centinela/i)).toEqual([]);
    expect(
      contiene('dist', /contenido provisional|prueba-captura|data-aviso-provisional/i),
    ).toEqual([]);
  });

  test('publica exactamente las páginas de las notas reales', () => {
    expect(
      archivos('dist')
        .filter((ruta) => ruta.endsWith('.html'))
        .sort(),
    ).toEqual([
      'index.html',
      'notas/disenar-tambien-es-descartar/index.html',
      'notas/index.html',
      'notas/un-lugar-para-mis-ideas/index.html',
      'notas/una-cancion-por-dia/index.html',
    ]);
  });

  test('no copia las imágenes de prueba de las vistas internas', () => {
    expect(
      archivos('dist').filter((ruta) =>
        /(^|\/)(boceto|captura-hoy|captura-historial)\./.test(ruta),
      ),
    ).toEqual([]);
  });

  test('es estático: sin entrypoints de servidor', () => {
    const rutas = archivos('dist');
    expect(rutas.filter((ruta) => /(^|\/)(server|_worker\.js|entry\.mjs)/.test(ruta))).toEqual([]);
    expect(rutas).toContain('index.html');
    expect(rutas).toContain('notas/index.html');
  });
});

test.describe('artefacto de verificación (dist-verificacion/)', () => {
  test('genera las rutas de las notas publicadas y de ninguna otra', () => {
    const paginas = archivos('dist-verificacion').filter((ruta) => ruta.endsWith('.html'));
    // Las notas reales que se publiquen se suman a las muestras; los borradores y las
    // pendientes no tienen ruta.
    for (const ruta of [
      'index.html',
      'notas/index.html',
      'notas/un-lugar-para-mis-ideas/index.html',
      'notas/una-cancion-por-dia/index.html',
      'notas/disenar-tambien-es-descartar/index.html',
      'notas/muestra-daywave/index.html',
      'notas/muestra-ideas-a-medias/index.html',
      'notas/muestra-reflexion-breve/index.html',
      'verificacion/index.html',
      'verificacion/muestra-daywave/index.html',
      'verificacion/muestra-ideas-a-medias/index.html',
      'verificacion/muestra-reflexion-breve/index.html',
    ]) {
      expect(paginas, ruta).toContain(ruta);
    }
    expect(paginas.filter((ruta) => /muestra-(borrador|pendiente)/.test(ruta))).toEqual([]);
    expect(
      paginas.filter(
        (ruta) => !/^((notas(\/[a-z0-9-]+)?|verificacion(\/.+)?)\/)?index\.html$/.test(ruta),
      ),
    ).toEqual([]);
  });

  test('no contiene borradores ni pendientes: ni texto, ni rutas, ni imágenes exclusivas', () => {
    expect(contiene('dist-verificacion', /centinela|muestra-borrador|muestra-pendiente/i)).toEqual(
      [],
    );
  });

  test('conserva los recursos de las notas publicadas', () => {
    const imagenes = archivos('dist-verificacion').filter((ruta) => ruta.endsWith('.webp'));
    expect(imagenes.some((ruta) => ruta.includes('captura-hoy'))).toBe(true);
    expect(imagenes.some((ruta) => ruta.includes('boceto'))).toBe(true);
  });

  test('es estático: sin entrypoints de servidor', () => {
    const rutas = archivos('dist-verificacion');
    expect(rutas.filter((ruta) => /(^|\/)(server|_worker\.js|entry\.mjs)/.test(ruta))).toEqual([]);
  });
});

test.describe('el filtro de publicación no depende del entorno', () => {
  for (const entorno of ['development', 'test', 'production']) {
    test(`NODE_ENV=${entorno} tampoco publica borradores ni pendientes`, () => {
      const destino = join('test-results', `build-${entorno}`);
      rmSync(destino, { recursive: true, force: true });
      const astro = fileURLToPath(
        new URL('../../node_modules/astro/bin/astro.mjs', import.meta.url),
      );
      const resultado = spawnSync(process.execPath, [astro, 'build'], {
        encoding: 'utf8',
        env: {
          ...process.env,
          NODE_ENV: entorno,
          MATINOTAS_VERIFICACION: '1',
          MATINOTAS_OUT_DIR: destino,
        },
      });
      expect(resultado.status, resultado.stderr + resultado.stdout).toBe(0);
      expect(archivos(destino).some((ruta) => ruta.endsWith('muestra-daywave/index.html'))).toBe(
        true,
      );
      expect(contiene(destino, /centinela|muestra-borrador|muestra-pendiente/i)).toEqual([]);
      rmSync(destino, { recursive: true, force: true });
    });
  }
});
