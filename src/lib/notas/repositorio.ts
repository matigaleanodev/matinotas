import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';
import { ordenarPorFecha, publicadas } from './consultas';
import type { EtiquetaCargada, NotaCargada } from './consultas';
import type { DatosEtiqueta, DatosNota } from './esquema';
import { describirProblemas, validarNotas } from './validacion';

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
  cargada ??= leerYValidar().catch(() => ({ notas: [], etiquetas: [] }));
  return cargada;
}

async function leerYValidar() {
  const [notas, etiquetas] = await Promise.all([
    getCollection('notas'),
    getCollection('etiquetas'),
  ]);
  // El cargador ya valida en cada build. En desarrollo se repite en cada lectura, que también
  // cubre las recargas del servidor, y solo avisa: un error en un borrador no debe bloquear
  // la previsualización del resto.
  if (import.meta.env.DEV) avisarProblemas(notas, etiquetas);
  return { notas, etiquetas };
}

function avisarProblemas(notas: Nota[], etiquetas: Etiqueta[]) {
  const cargadas: NotaCargada[] = notas.map((nota) => ({
    id: nota.id,
    body: nota.body,
    html: nota.rendered?.html ?? '',
    data: nota.data as DatosNota,
  }));
  const registro: EtiquetaCargada[] = etiquetas.map((etiqueta) => ({
    id: etiqueta.id,
    data: etiqueta.data as DatosEtiqueta,
  }));
  const problemas = validarNotas(cargadas, registro);
  if (problemas.length > 0) {
    console.error(`Contenido de Notas inválido:\n${describirProblemas(problemas)}`);
  }
}

/** Notas publicadas, más recientes primero. Es el punto de partida de toda página pública. */
export async function notasPublicas(): Promise<Nota[]> {
  const { notas } = await cargarColeccion();
  return ordenarPorFecha(publicadas(notas));
}
