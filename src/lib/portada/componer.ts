import { destacadas, ordenarPorFecha, publicadas } from '../notas/consultas';
import type { NotaCargada } from '../notas/consultas';
import type { RecursoNota } from '../notas/esquema';

/**
 * Qué muestra la portada. Es lógica pura sobre las consultas editoriales: la página no filtra
 * ni nombra notas, así que cambiar el contenido (o marcar `destacada`) cambia la portada.
 */

/** Cuántas notas caben en cada zona. La composición tiene un tratamiento por posición. */
export const LIMITES_PORTADA = { principales: 3, recientes: 4 } as const;

export interface ComposicionPortada<T> {
  /** Las destacadas más nuevas; sin ninguna marcada, la publicación más reciente. */
  principales: T[];
  /** Las siguientes publicaciones por fecha, sin repetir las principales. */
  recientes: T[];
  /** Cantidad de notas publicadas, se muestren o no. */
  total: number;
}

export function componerPortada<T extends NotaCargada>(notas: readonly T[]): ComposicionPortada<T> {
  const publicas = ordenarPorFecha(publicadas(notas));
  const marcadas = destacadas(notas).slice(0, LIMITES_PORTADA.principales);
  const principales = marcadas.length > 0 ? marcadas : publicas.slice(0, 1);
  const recientes = publicas
    .filter((nota) => !principales.includes(nota))
    .slice(0, LIMITES_PORTADA.recientes);
  return { principales, recientes, total: publicas.length };
}

const formato = new Intl.DateTimeFormat('es-AR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  // Las fechas editoriales son días en UTC (ver `fechaEditorial`): otra zona las correría.
  timeZone: 'UTC',
});

export function fechaLegible(fecha: Date): string {
  return formato.format(fecha);
}

type Adhesiva = Extract<RecursoNota, { tipo: 'adhesiva' }>;

/**
 * El comentario que acompaña a una nota en la portada es su primera adhesiva, si el autor
 * escribió alguna. Fuera de la nota no tiene imagen a la que anclarse.
 */
export function adhesivaDePortada(nota: NotaCargada): Adhesiva | undefined {
  const recurso = nota.data.recursos.find((r): r is Adhesiva => r.tipo === 'adhesiva');
  return (
    recurso && {
      ...recurso,
      ancla: undefined,
      // El margen es de la página de lectura: en la portada la sacaría de su nota.
      lugar: undefined,
      tamano: 'chico',
      movimiento: 'asentar',
    }
  );
}
