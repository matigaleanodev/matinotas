import { resumenDesdeCuerpo } from './cuerpo';
import type { DatosEtiqueta, DatosNota, RecursoNota } from './esquema';

/** Forma mínima de una entrada de las colecciones `notas` y `etiquetas`. */
export interface NotaCargada {
  id: string;
  body?: string;
  /** HTML renderizado del cuerpo, cuando está disponible. */
  html?: string;
  data: DatosNota;
}

export interface EtiquetaCargada {
  id: string;
  data: DatosEtiqueta;
}

/** Única regla de visibilidad: solo `publicada` llega al sitio público. */
export function esPublica(nota: NotaCargada): boolean {
  return nota.data.estado === 'publicada';
}

export function publicadas<T extends NotaCargada>(notas: readonly T[]): T[] {
  return notas.filter(esPublica);
}

/** Más recientes primero; el id desempata para que el orden sea determinista. */
export function ordenarPorFecha<T extends NotaCargada>(notas: readonly T[]): T[] {
  return [...notas].sort((a, b) => {
    const diferencia = (b.data.fecha?.getTime() ?? 0) - (a.data.fecha?.getTime() ?? 0);
    return diferencia || a.id.localeCompare(b.id);
  });
}

export function destacadas<T extends NotaCargada>(notas: readonly T[]): T[] {
  return ordenarPorFecha(publicadas(notas).filter((nota) => nota.data.destacada));
}

/** Busca solo entre las notas públicas: un borrador no se encuentra por su id. */
export function buscarPublica<T extends NotaCargada>(
  notas: readonly T[],
  id: string,
): T | undefined {
  return notas.find((nota) => nota.id === id);
}

export function resolverEtiquetas(
  nota: NotaCargada,
  etiquetas: readonly EtiquetaCargada[],
): { id: string; nombre: string }[] {
  return nota.data.etiquetas.map(({ id }) => {
    const etiqueta = etiquetas.find((candidata) => candidata.id === id);
    if (!etiqueta) throw new Error(`La nota «${nota.id}» usa la etiqueta inexistente «${id}»`);
    return { id, nombre: etiqueta.data.nombre };
  });
}

/** Relaciones explícitas del autor, en su orden, limitadas a destinos públicos. */
export function resolverRelacionadas<T extends NotaCargada>(
  nota: NotaCargada,
  notas: readonly T[],
): T[] {
  const vistas = new Set<string>();
  const resueltas: T[] = [];
  for (const { id } of nota.data.relacionadas) {
    const destino = buscarPublica(notas, id);
    if (!destino || destino.id === nota.id || vistas.has(id)) continue;
    vistas.add(id);
    resueltas.push(destino);
  }
  return resueltas;
}

export function resumenDe(nota: NotaCargada): string {
  return nota.data.resumen ?? resumenDesdeCuerpo(nota.body ?? '');
}

export function recursosPorId(nota: NotaCargada): Map<string, RecursoNota> {
  return new Map(nota.data.recursos.map((recurso) => [recurso.id, recurso]));
}

/** Notas de una página del listado; `pagina` empieza en 1. */
export function paginar<T>(notas: readonly T[], pagina: number, porPagina: number): T[] {
  return notas.slice(pagina * porPagina, (pagina + 1) * porPagina);
}
