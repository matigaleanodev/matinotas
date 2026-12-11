import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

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
//
// Mientras hay un build en curso no se toca: ese build lee el mismo archivo para empaquetar, y
// reponerlo antes de tiempo metería las imágenes de muestras y borradores en producción.
// Cada build deja su propia marca (su PID), así uno que se interrumpe no borra la de otro.
const marcasDeBuild = (raiz) => join(raiz, '.astro', 'builds-en-curso');
const ESPERA_MAXIMA_MS = 5 * 60 * 1000;

function sigueVivo(pid) {
  try {
    // La señal 0 no envía nada: solo falla si el proceso ya no existe.
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function hayBuildEnCurso(raiz) {
  const carpeta = marcasDeBuild(raiz);
  if (!existsSync(carpeta)) return false;
  return readdirSync(carpeta).some((marca) => {
    const ruta = join(carpeta, marca);
    // Una marca vieja es de un proceso interrumpido cuyo PID reutilizó otro.
    const reciente = Date.now() - (statSync(ruta, { throwIfNoEntry: false })?.mtimeMs ?? 0);
    if (reciente < ESPERA_MAXIMA_MS && sigueVivo(Number(marca))) return true;
    rmSync(ruta, { force: true });
    return false;
  });
}

export const reponerImagenesEnDesarrollo = {
  name: 'matinotas:reponer-imagenes-en-desarrollo',
  hooks: {
    'astro:config:setup': ({ command, config }) => {
      if (command !== 'build') return;
      const raiz = fileURLToPath(config.root);
      const marca = join(marcasDeBuild(raiz), String(process.pid));
      mkdirSync(marcasDeBuild(raiz), { recursive: true });
      writeFileSync(marca, '');
      process.once('exit', () => rmSync(marca, { force: true }));
    },
    'astro:server:setup': ({ server, refreshContent, logger }) => {
      const raiz = server.config.root;
      const mapa = join(raiz, '.astro', 'content-assets.mjs');
      let reponiendo = false;
      server.watcher.on('change', async (ruta) => {
        if (ruta !== mapa || reponiendo || !refreshContent) return;
        reponiendo = true;
        try {
          while (hayBuildEnCurso(raiz)) await esperar(250);
          if (readFileSync(mapa, 'utf8').includes('%2Fmuestras%2F')) return;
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

/**
 * Dirección pública del sitio. Sin ella el build sale sin canónicas, mapa del sitio ni RSS: el
 * dominio definitivo se decide al publicar, no acá.
 */
export function urlDelSitio(valor) {
  if (!valor) return undefined;
  const url = new URL(valor);
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
    throw new Error(`MATINOTAS_SITE_URL debe ser un origen https sin ruta: «${valor}»`);
  }
  return url.origin;
}

const sitio = urlDelSitio(process.env.MATINOTAS_SITE_URL);

// El mapa del sitio y el RSS solo se registran cuando hay direcciones absolutas que listar.
const rutasConDominio = {
  name: 'matinotas:rutas-con-dominio',
  hooks: {
    'astro:config:setup': ({ injectRoute }) => {
      if (!sitio) return;
      for (const archivo of ['sitemap.xml', 'rss.xml']) {
        injectRoute({ pattern: `/${archivo}`, entrypoint: `./src/seo/${archivo}.ts` });
      }
    },
  },
};

/** Nombres de las imágenes de las muestras que ninguna nota real usa. */
function imagenesSoloDeMuestras() {
  const nombres = (carpeta) =>
    new Set(
      readdirSync(new URL(carpeta, import.meta.url), { recursive: true })
        .filter((ruta) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(ruta))
        .map((ruta) => basename(ruta, extname(ruta))),
    );
  const reales = nombres('./src/content/notas/');
  return [...nombres('./src/content/muestras/')].filter((nombre) => !reales.has(nombre));
}

// Última barrera: si por cualquier motivo una imagen de muestra llega al build de producción,
// el build falla en vez de publicarla.
export const impedirMuestrasEnProduccion = {
  name: 'matinotas:impedir-muestras-en-produccion',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (verificacion) return;
      const archivos = await readdir(fileURLToPath(dir), { recursive: true });
      const prohibidas = imagenesSoloDeMuestras();
      const filtradas = archivos.filter((ruta) =>
        prohibidas.some((nombre) => basename(ruta).startsWith(`${nombre}.`)),
      );
      if (filtradas.length > 0) {
        throw new Error(
          `El build de producción incluye imágenes de muestras: ${filtradas.join(', ')}. ` +
            'Cerrá otros builds en curso y volvé a compilar.',
        );
      }
    },
  },
};

/**
 * Anuncia en el HTML los módulos que cada página va a pedir en cadena (entrada → movimiento →
 * GSAP), para que el navegador los descargue a la vez.
 */
const precargarModulos = {
  name: 'matinotas:precargar-modulos',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const raiz = fileURLToPath(dir);
      const paginas = (await readdir(raiz, { recursive: true })).filter((r) => r.endsWith('.html'));
      for (const pagina of paginas) {
        const ruta = join(raiz, pagina);
        const html = await readFile(ruta, 'utf8');
        const entradas = [...html.matchAll(/<script type="module" src="([^"]+)"/g)].map(
          (m) => m[1],
        );
        const modulos = new Set(entradas);
        // Un `Set` admite crecer mientras se recorre: así se siguen los imports en cadena.
        for (const modulo of modulos) {
          const codigo = await readFile(join(raiz, modulo), 'utf8');
          for (const [, nombre] of codigo.matchAll(
            /(?:from|import)\s*\(?\s*["'`]\.\/([^"'`]+\.js)/g,
          )) {
            modulos.add(`${modulo.slice(0, modulo.lastIndexOf('/'))}/${nombre}`);
          }
        }
        if (modulos.size === 0) continue;
        const enlaces = [...modulos].map((m) => `<link rel="modulepreload" href="${m}">`).join('');
        await writeFile(ruta, html.replace('</head>', `${enlaces}</head>`));
      }
    },
  },
};

export default defineConfig({
  site: sitio,
  // Sin estilos incrustados en el HTML, la política de seguridad no necesita `unsafe-inline`.
  build: { inlineStylesheets: 'never' },
  output: 'static',
  outDir: process.env.MATINOTAS_OUT_DIR ?? (verificacion ? './dist-verificacion' : './dist'),
  integrations: [
    herramientasInternas,
    reponerImagenesEnDesarrollo,
    rutasConDominio,
    precargarModulos,
    impedirMuestrasEnProduccion,
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      rolldownOptions: { output: { comments: { legal: true } } },
    },
  },
});
