/**
 * Subrayados dentro de un párrafo. En Markdown el autor encierra un fragmento entre dobles
 * signos igual (`==así==`) y la página lo muestra como `<mark data-subrayado>`, con el trazo
 * bicolor de la marca (ver `mark[data-subrayado]` en global.css).
 *
 * Se aplica sobre el HTML ya renderizado y validado, solo en los nodos de texto: nunca dentro
 * de una etiqueta (sus atributos incluidos, aunque tengan `>` entre comillas) ni de un bloque
 * de código. El fragmento es texto plano de un solo renglón, sin espacios en los bordes y no
 * pegado a una palabra ni a otro `=`; `== así ==`, `a==b==c` o un fragmento con cursiva quedan
 * como están, y la validación del cuerpo los señala (`dobleIgualSuelto`). El texto capturado
 * no puede contener `<`, `>` ni `=`: lo único que se agrega es la etiqueta `<mark>`, así que
 * el autor sigue sin poder escribir HTML.
 */

const FRAGMENTO = /(?<![\p{L}\p{N}=])==(?=\S)([^=<>\n]*?\S)==(?![\p{L}\p{N}=])/gu;
const ETIQUETA = /(<(?:[^>"']|"[^"]*"|'[^']*')*>)/;
const CODIGO = /^<\/?(code|pre)[\s>]/i;

/** Aplica `transformar` solo al texto que está fuera de etiquetas y de bloques de código. */
function enElTexto(html: string, transformar: (texto: string) => string): string {
  let enCodigo = 0;
  return html
    .split(ETIQUETA)
    .map((parte) => {
      if (parte.startsWith('<')) {
        if (CODIGO.test(parte)) enCodigo += parte.startsWith('</') ? -1 : 1;
        return parte;
      }
      return enCodigo > 0 ? parte : transformar(parte);
    })
    .join('');
}

export function subrayarHtml(html: string): string {
  return enElTexto(html, (texto) => texto.replace(FRAGMENTO, '<mark data-subrayado>$1</mark>'));
}

/** El texto sin las marcas de subrayado, para resúmenes y metadatos. */
export function sinSubrayados(texto: string): string {
  return texto.replace(FRAGMENTO, '$1');
}

/**
 * Los `==` que quedarían a la vista en la página porque no forman un subrayado válido, fuera
 * del código. Sirve para que un subrayado mal escrito falle la validación en vez de publicarse.
 */
export function dobleIgualSuelto(html: string): string[] {
  const sueltos: string[] = [];
  enElTexto(subrayarHtml(html), (texto) => {
    for (const linea of texto.split('\n')) if (linea.includes('==')) sueltos.push(linea.trim());
    return texto;
  });
  return sueltos;
}
