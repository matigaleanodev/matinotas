/**
 * Utilidades puras sobre el cuerpo Markdown de una nota. Los recursos tipados se colocan con
 * una línea propia `[[recurso:<id>]]` y el HTML renderizado se parte en esos puntos.
 */

import { sinSubrayados } from './subrayado';

const MARCADOR_LINEA = /^\[\[recurso:([a-z0-9]+(?:-[a-z0-9]+)*)\]\]$/;
const MARCADOR_HTML = /<p>\[\[recurso:([a-z0-9]+(?:-[a-z0-9]+)*)\]\]<\/p>/g;

export type Segmento = { tipo: 'html'; html: string } | { tipo: 'recurso'; id: string };

/**
 * Vacía los bloques de código (con cercos o sangrados) y, salvo que se pida conservarlo, también
 * el código en línea. Mantiene los números de línea.
 */
export function sinCodigo(markdown: string, enLinea: 'vaciar' | 'conservar' = 'vaciar'): string {
  let cerco: { caracter: string; largo: number } | undefined;
  let anteriorEnBlanco = true;
  let sangrado = false;
  return markdown
    .split('\n')
    .map((linea) => {
      const enBlanco = linea.trim() === '';
      const eraEnBlanco = anteriorEnBlanco;
      anteriorEnBlanco = enBlanco;
      const abre = /^\s{0,3}(`{3,}|~{3,})/.exec(linea);
      if (!cerco && abre) {
        cerco = { caracter: abre[1][0], largo: abre[1].length };
        return '';
      }
      if (cerco) {
        // Un cerco se cierra solo con el mismo carácter y al menos la misma longitud.
        const cierra = new RegExp(`^\\s{0,3}${cerco.caracter}{${cerco.largo},}\\s*$`).test(linea);
        if (cierra) cerco = undefined;
        return '';
      }
      // Un bloque sangrado (4 espacios o tabulación) empieza tras una línea en blanco y no
      // puede interrumpir un párrafo.
      if (!enBlanco && /^( {4}|\t)/.test(linea) && (eraEnBlanco || sangrado)) {
        sangrado = true;
        return '';
      }
      if (!enBlanco) sangrado = false;
      return linea.replace(/(`+)([^`]*)\1/g, enLinea === 'conservar' ? '$2' : '');
    })
    .join('\n');
}

export interface MarcadoresDelCuerpo {
  /** Ids colocados, en orden de aparición. */
  ids: string[];
  /** Descripción de cada marcador mal formado. */
  errores: string[];
}

export function leerMarcadores(markdown: string): MarcadoresDelCuerpo {
  const lineas = sinCodigo(markdown).split('\n');
  const ids: string[] = [];
  const errores: string[] = [];
  lineas.forEach((linea, indice) => {
    if (!linea.includes('[[recurso:')) return;
    const coincide = MARCADOR_LINEA.exec(linea);
    const aislado =
      (lineas[indice - 1] ?? '').trim() === '' && (lineas[indice + 1] ?? '').trim() === '';
    if (!coincide || !aislado) {
      errores.push(
        `línea ${indice + 1}: el marcador debe ocupar su propia línea, separado por líneas en blanco, con la forma [[recurso:id]]`,
      );
      return;
    }
    ids.push(coincide[1]);
  });
  return { ids, errores };
}

/** Cantidad de marcadores que el renderizado dejó como un párrafo propio. */
export function contarMarcadoresRenderizados(html: string): number {
  return [...html.matchAll(MARCADOR_HTML)].length;
}

/** Parte el HTML renderizado en bloques de texto y puntos de inserción de recursos. */
export function partirCuerpo(html: string): Segmento[] {
  const segmentos: Segmento[] = [];
  let desde = 0;
  for (const coincidencia of html.matchAll(MARCADOR_HTML)) {
    const trozo = html.slice(desde, coincidencia.index);
    if (trozo.trim()) segmentos.push({ tipo: 'html', html: trozo });
    segmentos.push({ tipo: 'recurso', id: coincidencia[1] });
    desde = coincidencia.index + coincidencia[0].length;
  }
  const resto = html.slice(desde);
  if (resto.trim()) segmentos.push({ tipo: 'html', html: resto });
  // Un marcador escrito como ejemplo dentro de código es texto, no un recurso sin resolver.
  const fueraDeCodigo = (trozo: string) => trozo.replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '');
  if (segmentos.some((s) => s.tipo === 'html' && fueraDeCodigo(s.html).includes('[[recurso:'))) {
    throw new Error('Quedó un marcador [[recurso:…]] sin resolver en el HTML de la nota');
  }
  return segmentos;
}

/** Primer párrafo de prosa del Markdown, sin sintaxis, acotado a `maximo` caracteres. */
export function resumenDesdeCuerpo(markdown: string, maximo = 160): string {
  const parrafo = sinCodigo(markdown, 'conservar')
    .split(/\n\s*\n/)
    .map((bloque) => bloque.trim())
    .find(
      (bloque) =>
        bloque &&
        !/^(#|>|[-*+]\s|\d+\.\s|\[\[|!\[)/.test(bloque) &&
        // Encabezado Setext (subrayado con = o -) y línea horizontal.
        !/\n\s{0,3}(=+|-+)\s*$/.test(bloque) &&
        !/^(-{3,}|\*{3,}|_{3,})$/.test(bloque),
    );
  if (!parrafo) return '';
  const limpio = sinSubrayados(parrafo)
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/[*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (limpio.length <= maximo) return limpio;
  const corte = limpio.slice(0, maximo + 1);
  const ultimoEspacio = corte.lastIndexOf(' ');
  return `${corte.slice(0, ultimoEspacio > 0 ? ultimoEspacio : maximo).replace(/[.,;:]$/, '')}…`;
}
