import { describe, expect, test } from 'vitest';
import { primeraImagen } from '../../../src/lib/notas/imagenes';
import type { RecursoNota } from '../../../src/lib/notas/esquema';

const recursos = (lista: Record<string, unknown>[]) =>
  new Map(lista.map((recurso) => [recurso.id as string, recurso as unknown as RecursoNota]));

describe('primeraImagen', () => {
  test('devuelve la primera imagen en orden de lectura', () => {
    const mapa = recursos([
      { id: 'nota', tipo: 'adhesiva' },
      { id: 'a', tipo: 'imagen' },
      { id: 'b', tipo: 'imagen' },
    ]);
    expect(primeraImagen(['nota', 'a', 'b'], mapa)).toBe('a');
  });

  test('encuentra la imagen dentro de una composición', () => {
    const mapa = recursos([
      { id: 'comp', tipo: 'composicion', elementos: ['pegada', 'dentro'] },
      { id: 'pegada', tipo: 'adhesiva' },
      { id: 'dentro', tipo: 'imagen' },
      { id: 'despues', tipo: 'imagen' },
    ]);
    expect(primeraImagen(['comp', 'despues'], mapa)).toBe('dentro');
  });

  test('sin imágenes devuelve undefined', () => {
    expect(primeraImagen(['x'], recursos([{ id: 'x', tipo: 'adhesiva' }]))).toBeUndefined();
    expect(primeraImagen([], recursos([]))).toBeUndefined();
  });
});
