import type { RecursoNota } from './esquema';

type Imagen = Extract<RecursoNota, { tipo: 'imagen' }>;
type Anotacion = Imagen['anotaciones'][number];

/**
 * Disposición de los comentarios al margen de una imagen. El CSS no conoce el alto de cada
 * comentario, así que se estima en rem a partir del texto y se encadenan expresiones `max()`
 * para que los comentarios del mismo lado se apilen sin superponerse.
 */

const REM_POR_CARACTER = 0.7;
const ALTO_LINEA = 1.7;
const RELLENO = 0.5;
const SEPARACION = 0.75;
/** Cuánto sale la flecha de la imagen hacia el comentario. */
const SALIDA = 1.25;

export const ANCHO_LATERAL = 12;
export const ANCHO_VERTICAL = 16;

/** Alto aproximado (rem) de un comentario manuscrito con corte de línea por palabras. */
export function estimarAlto(texto: string, anchoRem: number): number {
  const capacidad = Math.max(1, Math.floor(anchoRem / REM_POR_CARACTER));
  let lineas = 1;
  let actual = 0;
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    if (actual === 0) actual = palabra.length;
    else if (actual + 1 + palabra.length <= capacidad) actual += 1 + palabra.length;
    else {
      lineas += 1;
      actual = palabra.length;
    }
    while (actual > capacidad) {
      lineas += 1;
      actual -= capacidad;
    }
  }
  return lineas * ALTO_LINEA + RELLENO;
}

export interface AnotacionDispuesta extends Anotacion {
  /** Posición en la lista original, base 0. */
  indice: number;
  /** Número visible (base 1) cuando hay más de una anotación. */
  numero: number;
  /** Hay otro comentario antes en su lado: puede quedar desplazado de su punto. */
  apilada: boolean;
  /** Variables CSS (`--x`, `--y`, `--top`, `--nivel`) que usa el componente. */
  estilo: string;
}

export interface Disposicion {
  anotaciones: AnotacionDispuesta[];
  numerar: boolean;
  /** Espacio (rem) que reservan los comentarios de arriba y abajo en escritorio. */
  reservaArriba: number;
  reservaAbajo: number;
}

const porcentaje = (valor: number) => `${Number((valor * 100).toFixed(2))}%`;
const rem = (valor: number) => `${Number(valor.toFixed(2))}rem`;

/**
 * `altoImagenRem` es el alto estimado de la imagen en escritorio. Con él se calcula cuánto
 * se pasa de la imagen la pila de comentarios laterales, y ese exceso se suma a la reserva
 * inferior para que no pise el pie ni el texto siguiente.
 */
export function disponerAnotaciones(
  anotaciones: readonly Anotacion[],
  altoImagenRem?: number,
): Disposicion {
  const estilos = new Map<number, Record<string, string>>();
  const apiladas = new Set<number>();
  let finLateral = 0;

  for (const lado of ['izquierda', 'derecha'] as const) {
    const delLado = anotaciones
      .map((anotacion, indice) => ({ anotacion, indice }))
      .filter(({ anotacion }) => anotacion.lado === lado)
      .sort(
        (a, b) => (a.anotacion.punto?.y ?? 0) - (b.anotacion.punto?.y ?? 0) || a.indice - b.indice,
      );
    let anterior: { top: string; alto: number; topRem: number } | undefined;
    for (const { anotacion, indice } of delLado) {
      const base = `${porcentaje(anotacion.punto?.y ?? 0)} - 0.5rem`;
      const top = anterior
        ? `max(${base}, calc(${anterior.top} + ${rem(anterior.alto + SEPARACION)}))`
        : `max(${base}, 0rem)`;
      estilos.set(indice, { '--top': top });
      if (anterior) apiladas.add(indice);
      const alto = estimarAlto(anotacion.texto, ANCHO_LATERAL);
      const topRem = Math.max(
        (anotacion.punto?.y ?? 0) * (altoImagenRem ?? 0) - 0.5,
        anterior ? anterior.topRem + anterior.alto + SEPARACION : 0,
      );
      finLateral = Math.max(finLateral, topRem + alto);
      anterior = { top, alto, topRem };
    }
  }

  const reservas = { arriba: 0, abajo: 0 };
  for (const lado of ['arriba', 'abajo'] as const) {
    let nivel = 0;
    anotaciones.forEach((anotacion, indice) => {
      if (anotacion.lado !== lado) return;
      estilos.set(indice, { '--nivel': rem(nivel) });
      nivel += estimarAlto(anotacion.texto, ANCHO_VERTICAL) + SEPARACION;
    });
    reservas[lado] = nivel > 0 ? nivel - SEPARACION + SALIDA + SEPARACION : 0;
  }

  return {
    numerar: anotaciones.length > 1,
    reservaArriba: reservas.arriba,
    reservaAbajo: Math.max(
      reservas.abajo,
      altoImagenRem ? Math.max(0, finLateral - altoImagenRem) : 0,
    ),
    anotaciones: anotaciones.map((anotacion, indice) => {
      const variables: Record<string, string> = {
        '--x': String(anotacion.punto?.x ?? 0.5),
        '--y': String(anotacion.punto?.y ?? 0.5),
        ...estilos.get(indice),
      };
      return {
        ...anotacion,
        indice,
        numero: indice + 1,
        apilada: apiladas.has(indice),
        estilo: Object.entries(variables)
          .map(([nombre, valor]) => `${nombre}:${valor}`)
          .join(';'),
      };
    }),
  };
}
