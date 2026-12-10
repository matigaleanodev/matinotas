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
  cierre: boolean;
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
  const etiqueta: Etiqueta = {
    cierre: nombre[1] === '/',
    nombre: nombre[2].toLowerCase(),
    atributos: [],
  };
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

const REEMPLAZO = '\uFFFD';

/** Convierte un punto de código numérico como lo hace el navegador: inválido o fuera de rango, U+FFFD. */
function puntoDeCodigo(numero: number): string {
  const valido =
    Number.isInteger(numero) &&
    numero > 0 &&
    numero <= 0x10ffff &&
    !(numero >= 0xd800 && numero <= 0xdfff);
  return valido ? String.fromCodePoint(numero) : REEMPLAZO;
}

/** Decodifica una sola vez las entidades numéricas y `&amp;`, sin volver a decodificar el resultado. */
function decodificar(valor: string): string {
  return valor.replace(
    /&#x([0-9a-f]{1,8});?|&#(\d{1,10});?|&amp;/gi,
    (coincidencia: string, hex?: string, dec?: string) => {
      if (hex !== undefined) return puntoDeCodigo(parseInt(hex, 16));
      if (dec !== undefined) return puntoDeCodigo(Number(dec));
      return coincidencia === '&amp;' ? '&' : coincidencia;
    },
  );
}

/** Entidades con nombre: solo `&amp;` se admite en un enlace; cualquier otra puede disfrazar un separador. */
const ENTIDAD_CON_NOMBRE = /&(?!amp;)[a-z][a-z0-9]*;/i;

/** Enlaces permitidos: https, http, mailto, anclas y rutas del propio sitio. */
export function enlacePermitido(href: string): boolean {
  if (ENTIDAD_CON_NOMBRE.test(href)) return false;
  const limpio = decodificar(href)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000- \u007f-\u009f]/g, '');
  return /^(https?:\/\/|mailto:|#|\/(?![/\\]))/i.test(limpio);
}

const CLASES_PRE = new Set([
  'astro-code',
  'astro-code-themes',
  'shiki',
  'github-dark',
  'github-light',
  'github-dark-dimmed',
  'css-variables',
]);
const CLASES_SPAN = new Set(['line', 'highlighted']);
const PROPIEDADES_ESTILO =
  /^(color|background-color|font-style|font-weight|text-decoration|overflow-x|--shiki-[a-z-]+)$/i;
const VALORES_ESTILO =
  /^(#[0-9a-f]{3,8}|rgba?\([0-9., %]{1,40}\)|var\(--shiki-[a-z-]+\)|inherit|auto|none|normal|italic|bold|underline|line-through|[1-9]00)$/i;

function claseValida(nombre: string, valor: string): boolean {
  const permitidas = nombre === 'pre' ? CLASES_PRE : CLASES_SPAN;
  const clases = valor.trim().split(/\s+/);
  return clases.length > 0 && clases.every((clase) => permitidas.has(clase));
}

/** Acepta solo las declaraciones de color y tipografía que emite el resaltado de sintaxis. */
function estiloValido(valor: string): boolean {
  return valor
    .split(';')
    .map((declaracion) => declaracion.trim())
    .filter(Boolean)
    .every((declaracion) => {
      const separador = declaracion.indexOf(':');
      if (separador === -1) return false;
      const propiedad = declaracion.slice(0, separador).trim();
      const contenido = declaracion.slice(separador + 1).trim();
      return PROPIEDADES_ESTILO.test(propiedad) && VALORES_ESTILO.test(contenido);
    });
}

/** Devuelve la descripción de cada elemento no permitido; vacío si el HTML es aceptable. */
export function problemasDeHtml(html: string): string[] {
  const problemas = new Set<string>();
  let dentroDePre = false;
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
    const { nombre, atributos, cierre } = lectura.etiqueta;
    if (nombre === 'pre') dentroDePre = !cierre;
    // Los `span` solo los genera el resaltado de sintaxis, dentro de un bloque de código; uno
    // escrito a mano en el cuerpo sería HTML de autor.
    if (nombre === 'span' && !dentroDePre) {
      problemas.add('<span> fuera de un bloque de código: el cuerpo no admite HTML');
    }
    const permitidos = Object.hasOwn(ETIQUETAS_PERMITIDAS, nombre)
      ? ETIQUETAS_PERMITIDAS[nombre]
      : undefined;
    if (!permitidos) {
      problemas.add(`etiqueta <${nombre}> no permitida`);
    } else {
      for (const [atributo, valor] of atributos) {
        if (!permitidos.includes(atributo)) {
          problemas.add(`atributo «${atributo}» no permitido en <${nombre}>`);
        } else if (atributo === 'href' && !enlacePermitido(valor)) {
          problemas.add(`enlace no permitido: ${valor.slice(0, 40)}`);
        } else if (atributo === 'style' && !estiloValido(valor)) {
          problemas.add(`estilo no permitido en <${nombre}>`);
        } else if (atributo === 'class' && !claseValida(nombre, valor)) {
          problemas.add(`clase no permitida en <${nombre}>`);
        }
      }
    }
    i = html.indexOf('<', lectura.fin);
  }
  return [...problemas];
}
