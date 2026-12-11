// Comprueba el sitio servido por Cloudflare: páginas, 404, metadatos, caché, cabeceras y que no
// haya contenido de prueba. Compara contra `dist/`, así que primero hay que compilar con
// MATINOTAS_SITE_URL. Uso: node scripts/verify-site.mjs [origen]  (por defecto el dominio público)
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const configuracion = readFileSync('wrangler.jsonc', 'utf8');
const sitio = `https://${/"pattern":\s*"([^"]+)"/.exec(configuracion)[1]}`;
const origen = (process.argv[2] ?? sitio).replace(/\/$/, '');
const REVALIDAR = 'public, max-age=0, must-revalidate';
const INMUTABLE = 'public, max-age=31536000, immutable';
const fallas = [];
const exigir = (condicion, mensaje) => condicion || fallas.push(mensaje);

/** Ids de las notas de una carpeta, con su texto. */
function notas(carpeta) {
  return readdirSync(carpeta, { recursive: true })
    .filter((ruta) => ruta.endsWith('.md'))
    .map((ruta) => ({
      id: ruta.replace(/(\/index)?\.md$/, ''),
      texto: readFileSync(join(carpeta, ruta), 'utf8'),
    }));
}
const publica = ({ texto }) => /^estado: publicada$/m.test(texto) && !/^prueba: true$/m.test(texto);
const todas = notas('src/content/notas');
const publicadas = todas.filter(publica).map(({ id }) => id);
const ocultas = [...todas.filter((nota) => !publica(nota)), ...notas('src/content/muestras')].map(
  ({ id }) => id,
);

async function pedir(ruta) {
  const respuesta = await fetch(origen + ruta, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15_000),
  });
  return {
    estado: respuesta.status,
    cabecera: (nombre) => respuesta.headers.get(nombre) ?? '',
    cuerpo: await respuesta.text(),
  };
}

function exigirCabeceras(ruta, r) {
  exigir(r.cabecera('content-security-policy').includes("default-src 'none'"), `${ruta}: sin CSP`);
  exigir(r.cabecera('x-content-type-options') === 'nosniff', `${ruta}: sin nosniff`);
  exigir(r.cabecera('x-frame-options') === 'DENY', `${ruta}: sin X-Frame-Options`);
  exigir(r.cabecera('referrer-policy') !== '', `${ruta}: sin Referrer-Policy`);
  exigir(r.cabecera('permissions-policy') !== '', `${ruta}: sin Permissions-Policy`);
  exigir(
    r.cabecera('strict-transport-security').includes('max-age='),
    `${ruta}: sin Strict-Transport-Security`,
  );
}

const PROVISIONAL = /localhost|127\.0\.0\.1|\.workers\.dev|ejemplo\.test|\/verificacion\//;
const recursos = new Set();
const paginas = ['/', '/notas/', ...publicadas.map((id) => `/notas/${id}/`)];

for (const ruta of paginas) {
  const r = await pedir(ruta);
  exigir(r.estado === 200, `${ruta}: estado ${r.estado}`);
  exigir(r.cabecera('content-type').startsWith('text/html'), `${ruta}: no es HTML`);
  exigir(
    r.cabecera('cache-control') === REVALIDAR,
    `${ruta}: caché ${r.cabecera('cache-control')}`,
  );
  exigirCabeceras(ruta, r);
  exigir(
    r.cuerpo === readFileSync(join('dist', ruta, 'index.html'), 'utf8'),
    `${ruta}: el HTML servido no es el de dist/ (otra versión o contenido inyectado)`,
  );
  const url = sitio + ruta;
  exigir(r.cuerpo.includes(`<link rel="canonical" href="${url}">`), `${ruta}: canónica`);
  exigir(r.cuerpo.includes(`<meta property="og:url" content="${url}">`), `${ruta}: og:url`);
  exigir(r.cuerpo.includes(`<meta property="og:image" content="${sitio}/`), `${ruta}: og:image`);
  exigir(r.cuerpo.includes('name="twitter:card"'), `${ruta}: Twitter Card`);
  if (publicadas.some((id) => ruta === `/notas/${id}/`)) {
    exigir(r.cuerpo.includes('"@type":"BlogPosting"'), `${ruta}: sin datos estructurados`);
  }
  exigir(!PROVISIONAL.test(r.cuerpo), `${ruta}: menciona una dirección provisional o interna`);
  for (const [, recurso] of r.cuerpo.matchAll(/(\/_astro\/[^"'\s,)]+)/g)) recursos.add(recurso);
}

const favicon = [...recursos].find((ruta) => /\/favicon\.[^/]+\.svg$/.test(ruta));
exigir(favicon, 'sin favicon');

// Las fuentes solo aparecen dentro del CSS.
for (const hoja of [...recursos].filter((ruta) => ruta.endsWith('.css'))) {
  const { cuerpo } = await pedir(hoja);
  for (const [, recurso] of cuerpo.matchAll(/url\(["']?(\/_astro\/[^"')]+)/g))
    recursos.add(recurso);
}
exigir(
  [...recursos].some((ruta) => ruta.endsWith('.woff2')),
  'sin fuentes',
);
for (const recurso of recursos) {
  const r = await pedir(recurso);
  exigir(r.estado === 200, `${recurso}: estado ${r.estado}`);
  exigir(
    r.cabecera('cache-control') === INMUTABLE,
    `${recurso}: caché ${r.cabecera('cache-control')}`,
  );
}

for (const archivo of ['/sitemap.xml', '/rss.xml', '/robots.txt']) {
  const r = await pedir(archivo);
  exigir(r.estado === 200, `${archivo}: estado ${r.estado}`);
  exigir(r.cabecera('cache-control') === REVALIDAR, `${archivo}: caché`);
  exigir(r.cuerpo === readFileSync(join('dist', archivo), 'utf8'), `${archivo}: difiere de dist/`);
  exigir(r.cuerpo.includes(sitio), `${archivo}: no usa ${sitio}`);
  exigir(!PROVISIONAL.test(r.cuerpo), `${archivo}: menciona una dirección provisional o interna`);
}

const inexistentes = [
  '/no-existe/',
  '/_astro/no-existe.js',
  '/verificacion/',
  '/verificacion/laboratorio/',
  '/verificacion/portada/completa/',
  ...ocultas.flatMap((id) => [`/notas/${id}/`, `/verificacion/${id}/`]),
];
for (const ruta of inexistentes) {
  const r = await pedir(ruta);
  exigir(r.estado === 404, `${ruta}: debería responder 404 y respondió ${r.estado}`);
  exigirCabeceras(ruta, r);
  if (!ruta.startsWith('/_astro/')) {
    exigir(
      r.cuerpo === readFileSync('dist/404.html', 'utf8'),
      `${ruta}: no es la página 404 propia`,
    );
  }
}

if (fallas.length) {
  console.error(`Fallas en ${origen}:\n${fallas.map((linea) => `- ${linea}`).join('\n')}`);
  process.exit(1);
}
console.log(
  `Sitio verificado en ${origen}: ${paginas.length} páginas, ${recursos.size} recursos y ` +
    `${inexistentes.length} direcciones que responden 404.`,
);
