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

const NOMBRE = /^(\/?)([a-zA-Z][a-zA-Z0-9-]{0,31})/;
const ESPACIO = /\s/;

interface Etiqueta {
  nombre: string;
  atributos: [string, string][];
}

/**
 * Recorre las etiquetas del HTML con un lector lineal (sin expresiones regulares anidadas, que
 * podrían retroceder de forma exponencial). Devuelve `undefined` si el marcado está mal formado.
 */
function leerEtiqueta(
  html: string,
  inicio: number,
): { etiqueta: Etiqueta; fin: number } | undefined {
  const nombre = NOMBRE.exec(html.slice(inicio + 1, inicio + 40));
  if (!nombre) return undefined;
  const etiqueta: Etiqueta = { nombre: nombre[2].toLowerCase(), atributos: [] };
  let i = inicio + 1 + nombre[0].length;
  while (i < html.length) {
    while (ESPACIO.test(html[i] ?? '')) i++;
    if (html[i] === '>') return { etiqueta, fin: i + 1 };
    if (html[i] === '/' && html[i + 1] === '>') return { etiqueta, fin: i + 2 };
    const desde = i;
    while (i < html.length && !/[\s=>/]/.test(html[i])) i++;
    if (i === desde) return undefined;
    const atributo = html.slice(desde, i).toLowerCase();
    while (ESPACIO.test(html[i] ?? '')) i++;
    let valor = '';
    if (html[i] === '=') {
      i++;
      while (ESPACIO.test(html[i] ?? '')) i++;
      const comilla = html[i];
      if (comilla === '"' || comilla === "'") {
        const cierre = html.indexOf(comilla, i + 1);
        if (cierre === -1) return undefined;
        valor = html.slice(i + 1, cierre);
        i = cierre + 1;
      } else {
        const comienzo = i;
        while (i < html.length && !/[\s>]/.test(html[i])) i++;
        valor = html.slice(comienzo, i);
      }
    }
    etiqueta.atributos.push([atributo, valor]);
  }
  return undefined;
}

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
  const problemas = new Set<string>();
  let i = html.indexOf('<');
  while (i !== -1) {
    if (html.startsWith('<!--', i)) {
      problemas.add('comentario HTML');
      const cierre = html.indexOf('-->', i + 4);
      i = html.indexOf('<', cierre === -1 ? html.length : cierre + 3);
      continue;
    }
    const lectura = leerEtiqueta(html, i);
    if (!lectura) {
      problemas.add('marcado HTML mal formado');
      i = html.indexOf('<', i + 1);
      continue;
    }
    const { nombre, atributos } = lectura.etiqueta;
    const permitidos = ETIQUETAS_PERMITIDAS[nombre];
    if (!permitidos) {
      problemas.add(`etiqueta <${nombre}> no permitida`);
    } else {
      for (const [atributo, valor] of atributos) {
        if (!permitidos.includes(atributo)) {
          problemas.add(`atributo «${atributo}» no permitido en <${nombre}>`);
        } else if (atributo === 'href' && !enlacePermitido(valor)) {
          problemas.add(`enlace no permitido: ${valor.slice(0, 40)}`);
        }
      }
    }
    i = html.indexOf('<', lectura.fin);
  }
  return [...problemas];
}
