import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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
  delete env.MATINOTAS_SITE_URL;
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

const reales = archivos('src/content/notas')
  .filter((ruta) => ruta.endsWith('.md'))
  .filter((ruta) => {
    const texto = readFileSync(join('src/content/notas', ruta), 'utf8');
    return /^estado: publicada$/m.test(texto) && !/^prueba: true$/m.test(texto);
  })
  .map((ruta) => ruta.replace(/(\/index)?\.md$/, ''));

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
    ).toEqual(
      [
        '404.html',
        'index.html',
        'notas/index.html',
        ...reales.map((id) => `notas/${id}/index.html`),
      ].sort(),
    );
  });

  test('no lleva utilidades de CSS que solo usan las vistas internas', () => {
    expect(contiene('dist', /\.max-w-5xl\b/)).toEqual([]);
    expect(contiene('dist-verificacion', /\.max-w-5xl\b/)).not.toEqual([]);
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
        (ruta) =>
          ruta !== '404.html' &&
          !/^((notas(\/[a-z0-9-]+)?|verificacion(\/.+)?)\/)?index\.html$/.test(ruta),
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

test.describe('cabeceras de seguridad', () => {
  test('la política autoriza exactamente los scripts incrustados que publica', () => {
    const cabeceras = readFileSync('dist/_headers', 'utf8');
    const scripts = new Set<string>();
    for (const pagina of archivos('dist').filter((ruta) => ruta.endsWith('.html'))) {
      const html = readFileSync(join('dist', pagina), 'utf8');
      // Sin estilos incrustados: `style-src` no admite `unsafe-inline`.
      expect(html, pagina).not.toMatch(/<style[\s>]/);
      for (const [, codigo] of html.matchAll(/<script>([\s\S]*?)<\/script\b[^>]*>/gi)) {
        scripts.add(`'sha256-${createHash('sha256').update(codigo!).digest('base64')}'`);
      }
    }
    expect([...scripts].sort()).toEqual(
      [...cabeceras.matchAll(/'sha256-[^']+'/g)].map(([hash]) => hash).sort(),
    );
  });
});

test.describe('metadatos sin dominio configurado', () => {
  test('no inventa direcciones: ni canónica, ni mapa del sitio, ni RSS', () => {
    expect(contiene('dist', /rel="canonical"|property="og:url"|property="og:image"/)).toEqual([]);
    expect(archivos('dist')).not.toContain('sitemap.xml');
    expect(archivos('dist')).not.toContain('rss.xml');
    expect(readFileSync('dist/robots.txt', 'utf8')).not.toContain('Sitemap:');
  });

  test('cada página pública tiene título y descripción propios', () => {
    const vistos = new Set<string>();
    for (const pagina of archivos('dist').filter((ruta) => ruta.endsWith('index.html'))) {
      const html = readFileSync(join('dist', pagina), 'utf8');
      const titulo = /<title>([^<]+)<\/title>/.exec(html)?.[1];
      const descripcion = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
      expect(titulo, pagina).toBeTruthy();
      expect(descripcion, pagina).toBeTruthy();
      vistos.add(`${titulo}|${descripcion}`);
    }
    expect(vistos.size).toBe(reales.length + 2);
  });
});

test.describe('metadatos con dominio configurado', () => {
  const destino = join('test-results', 'build-con-dominio');
  const origen = 'https://ejemplo.test';
  const leer = (ruta: string) => readFileSync(join(destino, ruta), 'utf8');
  // Un solo build para las tres comprobaciones.
  test.describe.configure({ mode: 'serial' });
  test.beforeAll(() => compilar(destino, { MATINOTAS_SITE_URL: origen }));
  test.afterAll(() => rmSync(destino, { recursive: true, force: true }));

  test('el mapa del sitio y el RSS listan solo lo publicado', () => {
    const esperadas = ['/', '/notas/', ...reales.map((id) => `/notas/${id}/`)];
    const mapa = [...leer('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);
    expect(mapa.sort()).toEqual(esperadas.map((ruta) => origen + ruta).sort());
    const canal = [...leer('rss.xml').matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map(
      ([, url]) => url,
    );
    expect(canal.sort()).toEqual(reales.map((id) => `${origen}/notas/${id}/`).sort());
    expect(leer('robots.txt')).toContain(`Sitemap: ${origen}/sitemap.xml`);
    expect(contiene(destino, /muestra-|centinela/i)).toEqual([]);
  });

  test('cada nota tiene canónica, datos estructurados e imagen para compartir existente', () => {
    for (const id of reales) {
      const html = leer(`notas/${id}/index.html`);
      expect(html).toContain(`<link rel="canonical" href="${origen}/notas/${id}/">`);
      const imagen = /property="og:image" content="([^"]+)"/.exec(html)?.[1];
      expect(imagen, id).toMatch(new RegExp(`^${origen}/_astro/.+\\.jpg$`));
      expect(archivos(destino)).toContain(imagen!.slice(origen.length + 1));
      const datos = JSON.parse(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]!,
      ) as Record<string, unknown>;
      expect(datos['@type']).toBe('BlogPosting');
      expect(datos.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  test('la página de error no se indexa', () => {
    expect(leer('404.html')).toContain('content="noindex, nofollow"');
    expect(leer('404.html')).not.toContain('rel="canonical"');
  });
});
