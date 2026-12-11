import type { APIRoute } from 'astro';
import { rutaDeNota } from '../lib/notas/consultas';
import { notasPublicas } from '../lib/notas/repositorio';
import { escaparXml } from '../lib/sitio/xml';

/** Portada, listado y notas publicadas. Se registra solo con dominio configurado. */
export const GET: APIRoute = async ({ site }) => {
  const notas = await notasPublicas();
  const paginas = [
    { ruta: '/', fecha: undefined },
    { ruta: '/notas/', fecha: undefined },
    ...notas.map((nota) => ({
      ruta: rutaDeNota(nota),
      fecha: nota.data.actualizada ?? nota.data.fecha,
    })),
  ];
  const urls = paginas.map(({ ruta, fecha }) => {
    const modificada = fecha ? `<lastmod>${fecha.toISOString().slice(0, 10)}</lastmod>` : '';
    return `  <url><loc>${escaparXml(new URL(ruta, site).href)}</loc>${modificada}</url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
