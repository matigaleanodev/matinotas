import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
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

/** Corre `astro build` en un directorio aparte, con el entorno indicado. */
function compilar(destino: string, entorno: Record<string, string>) {
  rmSync(destino, { recursive: true, force: true });
  const astro = fileURLToPath(new URL('../../node_modules/astro/bin/astro.mjs', import.meta.url));
  const env: NodeJS.ProcessEnv = { ...process.env, MATINOTAS_OUT_DIR: destino };
  delete env.MATINOTAS_VERIFICACION;
  const resultado = spawnSync(process.execPath, [astro, 'build'], {
    encoding: 'utf8',
    env: { ...env, ...entorno },
  });
  expect(resultado.status, resultado.stderr + resultado.stdout).toBe(0);
}

// Se leen del disco para que una nota de prueba nueva quede cubierta sin tocar este archivo.
const muestras = archivos('src/content/muestras')
  .filter((ruta) => ruta.endsWith('.md'))
  .map((ruta) => ({
    id: ruta.replace(/(\/index)?\.md$/, ''),
    texto: readFileSync(join('src/content/muestras', ruta), 'utf8'),
  }));

const escapar = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test.describe('artefacto de producción (dist/)', () => {
  test('no menciona ninguna nota de prueba: ni id ni título, en ningún archivo', () => {
    expect(muestras.length).toBeGreaterThan(0);
    for (const { id, texto } of muestras) {
      const titulo = /^titulo: (.+)$/m.exec(texto)?.[1];
      expect(titulo, id).toBeTruthy();
      expect(contiene('dist', new RegExp(`${escapar(id)}|${escapar(titulo!)}`)), id).toEqual([]);
    }
  });

  test('no enlaza las herramientas internas', () => {
    expect(contiene('dist', /\/verificacion\b|data-laboratorio/)).toEqual([]);
  });

  for (const ruta of [
    '/verificacion/',
    '/verificacion/laboratorio/',
    '/verificacion/portada/completa/',
    ...muestras.flatMap(({ id }) => [`/notas/${id}/`, `/verificacion/${id}/`]),
  ]) {
    test(`responde 404 en ${ruta}`, async ({ request }) => {
      expect((await request.get(ruta)).status()).toBe(404);
    });
  }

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
  test('conserva las herramientas internas', () => {
    const paginas = archivos('dist-verificacion');
    for (const ruta of [
      'verificacion/index.html',
      'verificacion/laboratorio/index.html',
      'verificacion/portada/completa/index.html',
    ]) {
      expect(paginas, ruta).toContain(ruta);
    }
  });

  test('lista las notas de prueba publicadas junto a las reales', () => {
    const listado = readFileSync('dist-verificacion/notas/index.html', 'utf8');
    for (const { id, texto } of muestras) {
      const publicada = /^estado: publicada$/m.test(texto);
      expect(listado.includes(`/notas/${id}/`), id).toBe(publicada);
    }
  });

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
      compilar(destino, { NODE_ENV: entorno, MATINOTAS_VERIFICACION: '1' });
      expect(archivos(destino).some((ruta) => ruta.endsWith('muestra-daywave/index.html'))).toBe(
        true,
      );
      expect(contiene(destino, /centinela|muestra-borrador|muestra-pendiente/i)).toEqual([]);
      rmSync(destino, { recursive: true, force: true });
    });
  }
});

test.describe('la marca `prueba: true`', () => {
  // Una nota publicada y marcada, puesta junto a las reales solo mientras dura la prueba.
  const carpeta = 'src/content/notas/zz-marca-de-prueba';
  const destino = join('test-results', 'build-marca');

  test.afterEach(() => {
    rmSync(carpeta, { recursive: true, force: true });
    rmSync(destino, { recursive: true, force: true });
  });

  test('deja fuera de producción la página, el texto y las imágenes, esté donde esté', () => {
    mkdirSync(carpeta, { recursive: true });
    copyFileSync(
      'src/content/muestras/muestra-catalogo/boceto.png',
      join(carpeta, 'zz-imagen-marcada.png'),
    );
    writeFileSync(
      join(carpeta, 'index.md'),
      [
        '---',
        'titulo: ZZ-TITULO-MARCADO',
        'estado: publicada',
        'prueba: true',
        'fecha: 2030-01-01',
        'destacada: true',
        'portada: { imagen: ./zz-imagen-marcada.png, alt: Boceto }',
        '---',
        '',
        'ZZ-CUERPO-MARCADO.',
        '',
      ].join('\n'),
    );

    compilar(destino, {});

    expect(archivos(destino)).toContain('notas/index.html');
    expect(contiene(destino, /zz-marca-de-prueba|zz-imagen-marcada|ZZ-[A-Z]+-MARCADO/i)).toEqual(
      [],
    );
  });
});
