/**
 * Valida el HTML que produce el renderizado Markdown de una nota. Es una lista de permitidos
 * sobre el resultado final (no sobre el texto fuente): cualquier HTML crudo, comentario,
 * atributo de evento o enlace con un esquema no permitido queda fuera, sin importar cómo se
 * haya escrito en el Markdown.
 */

const ETIQUETAS_PERMITIDAS: Record<string, readonly string[]> = {
  p: [],
  br: [],
  hr: [],
  em: [],
  strong: [],
  del: [],
  sup: [],
  sub: [],
  blockquote: [],
  ul: [],
  ol: ['start'],
  li: [],
  a: ['href', 'title'],
  h1: ['id'],
  h2: ['id'],
  h3: ['id'],
  h4: ['id'],
  h5: ['id'],
  h6: ['id'],
  // Resaltado de sintaxis de los bloques de código.
  pre: ['class', 'style', 'tabindex', 'data-language'],
  code: [],
  span: ['class', 'style'],
};

const ETIQUETA =
  /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>/g;
const ATRIBUTO = /([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function decodificar(valor: string): string {
  return valor
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec: string) => String.fromCodePoint(Number(dec)))
    .replace(/&colon;/gi, ':')
    .replace(/&amp;/g, '&');
}

/** Enlaces permitidos: https, http, mailto, anclas y rutas del propio sitio. */
export function enlacePermitido(href: string): boolean {
  const limpio = decodificar(href)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000- \u007f-\u009f]/g, '');
  return /^(https?:\/\/|mailto:|#|\/(?!\/))/i.test(limpio);
}

/** Devuelve la descripción de cada elemento no permitido; vacío si el HTML es aceptable. */
export function problemasDeHtml(html: string): string[] {
  const problemas: string[] = [];
  if (html.includes('<!--')) problemas.push('comentario HTML');

  const sinEtiquetas = html.replace(ETIQUETA, (_completa, nombre: string, atributos: string) => {
    const etiqueta = nombre.toLowerCase();
    const permitidos = ETIQUETAS_PERMITIDAS[etiqueta];
    if (!permitidos) {
      problemas.push(`etiqueta <${etiqueta}> no permitida`);
      return '';
    }
    for (const [, atributo, doble, simple, sinComillas] of atributos.matchAll(ATRIBUTO)) {
      const nombreAtributo = atributo.toLowerCase();
      const valor = doble ?? simple ?? sinComillas ?? '';
      if (!permitidos.includes(nombreAtributo)) {
        problemas.push(`atributo «${nombreAtributo}» no permitido en <${etiqueta}>`);
      } else if (nombreAtributo === 'href' && !enlacePermitido(valor)) {
        problemas.push(`enlace no permitido: ${valor.slice(0, 40)}`);
      }
    }
    return '';
  });

  // Cualquier «<» que quede es una etiqueta mal formada o intentada.
  if (/<[a-zA-Z!/?]/.test(sinEtiquetas)) problemas.push('marcado HTML mal formado');
  return [...new Set(problemas)];
}
