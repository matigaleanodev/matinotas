import type { RecursoNota } from './esquema';

/**
 * Id de la primera imagen de la nota en orden de lectura, incluida la que está dentro de una
 * composición. Esa imagen se carga sin diferir; el resto usa `loading="lazy"`.
 */
export function primeraImagen(
  idsColocados: readonly string[],
  recursos: ReadonlyMap<string, RecursoNota>,
): string | undefined {
  for (const id of idsColocados) {
    const recurso = recursos.get(id);
    if (recurso?.tipo === 'imagen') return recurso.id;
    if (recurso?.tipo === 'composicion') {
      const dentro = recurso.elementos.find(
        (elemento) => recursos.get(elemento)?.tipo === 'imagen',
      );
      if (dentro) return dentro;
    }
  }
  return undefined;
}
