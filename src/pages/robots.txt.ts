import type { APIRoute } from 'astro';

/** Todo lo publicado se puede indexar. El mapa del sitio solo existe con dominio configurado. */
export const GET: APIRoute = ({ site }) => {
  const lineas = ['User-agent: *', 'Allow: /'];
  if (site) lineas.push('', `Sitemap: ${new URL('/sitemap.xml', site).href}`);
  return new Response(`${lineas.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
