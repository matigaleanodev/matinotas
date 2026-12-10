import type { ImageMetadata } from 'astro';
import { z } from 'astro/zod';
import type { EtiquetaCargada, NotaCargada } from '../../../src/lib/notas/consultas';
import { esquemaNota } from '../../../src/lib/notas/esquema';

/** El esquema real, con `image()` y `reference()` sustituidos por equivalentes mínimos. */
export const esquema = esquemaNota({
  // Los fixtures usan una ruta como sustituto del metadato que produce Astro.
  image: () => z.custom<ImageMetadata>((valor) => typeof valor === 'string'),
  reference: (coleccion) => z.string().transform((id) => ({ collection: coleccion, id })),
});

type Entrada = Record<string, unknown>;

export function parsear(entrada: Entrada) {
  return esquema.safeParse(entrada);
}

/** Crea una nota válida pasando por el esquema, de modo que lleve los valores por defecto. */
export function nota(id: string, datos: Entrada = {}, body = '', html?: string): NotaCargada {
  const resultado = esquema.safeParse({ titulo: `Nota ${id}`, ...datos });
  if (!resultado.success) {
    throw new Error(`Fixture inválido «${id}»: ${resultado.error.message}`);
  }
  return { id, data: resultado.data, body, html };
}

export function publicada(id: string, datos: Entrada = {}, body = '', html?: string): NotaCargada {
  return nota(id, { estado: 'publicada', fecha: '2026-06-01', ...datos }, body, html);
}

export function etiqueta(id: string, nombre: string): EtiquetaCargada {
  return { id, data: { nombre } };
}

export const imagen = (id: string, extra: Entrada = {}) => ({
  id,
  tipo: 'imagen',
  imagen: 'ruta.png',
  alt: 'Texto alternativo',
  ...extra,
});

export const adhesiva = (id: string, extra: Entrada = {}) => ({
  id,
  tipo: 'adhesiva',
  texto: 'Un comentario',
  ...extra,
});

export function mensajes(resultado: ReturnType<typeof parsear>): string {
  return resultado.success ? '' : resultado.error.issues.map((i) => i.message).join(' | ');
}
