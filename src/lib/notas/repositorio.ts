import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { ordenarPorFecha, publicadas } from './consultas';
import { asegurarColeccionValida } from './validacion';

export type Nota = CollectionEntry<'notas'>;
export type Etiqueta = CollectionEntry<'etiquetas'>;

let cargada: Promise<{ notas: Nota[]; etiquetas: Etiqueta[] }> | undefined;

/**
 * Único punto de lectura de las colecciones. Valida la colección completa una vez por
 * build y falla con todos los problemas, de modo que ninguna página lee contenido sin validar.
 */
export function cargarColeccion() {
  // En desarrollo se relee siempre: los archivos cambian con el servidor en marcha.
  if (import.meta.env.DEV) return leerYValidar();
  cargada ??= leerYValidar();
  return cargada;
}

async function leerYValidar() {
  const [notas, etiquetas] = await Promise.all([
    getCollection('notas'),
    getCollection('etiquetas'),
  ]);
  // El cargador ya valida en cada build; en desarrollo se repite para avisar al editar.
  if (import.meta.env.DEV) asegurarColeccionValida(notas, etiquetas);
  return { notas, etiquetas };
}

/** Notas publicadas, más recientes primero. Es el punto de partida de toda página pública. */
export async function notasPublicas(): Promise<Nota[]> {
  const { notas } = await cargarColeccion();
  return ordenarPorFecha(publicadas(notas));
}
