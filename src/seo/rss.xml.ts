import type { APIRoute } from 'astro';
import { resumenDe, rutaDeNota } from '../lib/notas/consultas';
import { notasPublicas } from '../lib/notas/repositorio';
import { DESCRIPCION_DEL_SITIO, NOMBRE_DEL_SITIO } from '../lib/sitio/seo';
import { escaparXml } from '../lib/sitio/xml';

/** Canal RSS con título, resumen y fecha de cada nota publicada. */
export const GET: APIRoute = async ({ site }) => {
  const absoluta = (ruta: string) => escaparXml(new URL(ruta, site).href);
  const notas = await notasPublicas();
  const entradas = notas.map(
    (nota) => `    <item>
      <title>${escaparXml(nota.data.titulo)}</title>
      <link>${absoluta(rutaDeNota(nota))}</link>
      <guid>${absoluta(rutaDeNota(nota))}</guid>
      <pubDate>${nota.data.fecha!.toUTCString()}</pubDate>
      <description>${escaparXml(resumenDe(nota))}</description>
    </item>`,
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${NOMBRE_DEL_SITIO}</title>
    <link>${absoluta('/')}</link>
    <description>${escaparXml(DESCRIPCION_DEL_SITIO)}</description>
    <language>es-AR</language>
    <atom:link href="${absoluta('/rss.xml')}" rel="self" type="application/rss+xml" />
${entradas.join('\n')}
  </channel>
</rss>
`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  );
};
