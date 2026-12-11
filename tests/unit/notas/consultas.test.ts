import { describe, expect, test } from 'vitest';
import {
  buscarPublica,
  destacadas,
  ordenarPorFecha,
  publicadas,
  rutaDeNota,
  recursosPorId,
  resolverEtiquetas,
  resolverRelacionadas,
  resumenDe,
} from '../../../src/lib/notas/consultas';
import { adhesiva, etiqueta, nota, publicada } from './fabrica';

describe('visibilidad', () => {
  const notas = [
    publicada('visible'),
    nota('borrador', { estado: 'borrador' }),
    nota('pendiente', { estado: 'pendiente' }),
    nota('sin-estado'),
  ];

  test('solo las notas publicadas son públicas', () => {
    expect(publicadas(notas).map((n) => n.id)).toEqual(['visible']);
  });

  test('un borrador no se encuentra por su id', () => {
    expect(buscarPublica(notas, 'visible')?.id).toBe('visible');
    expect(buscarPublica(notas, 'borrador')).toBeUndefined();
    expect(buscarPublica(notas, 'pendiente')).toBeUndefined();
  });

  test('un borrador marcado como destacado no entra en destacadas', () => {
    const lista = [
      nota('borrador-destacado', { destacada: true }),
      publicada('publicada-destacada', { destacada: true }),
      publicada('publicada-normal'),
    ];
    expect(destacadas(lista).map((n) => n.id)).toEqual(['publicada-destacada']);
  });
});

describe('orden', () => {
  test('ordena de la más reciente a la más antigua', () => {
    const lista = [
      publicada('vieja', { fecha: '2026-01-01' }),
      publicada('nueva', { fecha: '2026-09-01' }),
      publicada('media', { fecha: '2026-05-01' }),
    ];
    expect(ordenarPorFecha(lista).map((n) => n.id)).toEqual(['nueva', 'media', 'vieja']);
  });

  test('desempata por id y no modifica la lista original', () => {
    const lista = [
      publicada('b', { fecha: '2026-05-01' }),
      publicada('a', { fecha: '2026-05-01' }),
    ];
    expect(ordenarPorFecha(lista).map((n) => n.id)).toEqual(['a', 'b']);
    expect(lista.map((n) => n.id)).toEqual(['b', 'a']);
  });
});

describe('etiquetas', () => {
  const registro = [etiqueta('diseno', 'Diseño'), etiqueta('ia', 'Inteligencia artificial')];

  test('resuelve los nombres visibles en el orden de la nota', () => {
    const n = publicada('x', { etiquetas: ['ia', 'diseno'] });
    expect(resolverEtiquetas(n, registro)).toEqual([
      { id: 'ia', nombre: 'Inteligencia artificial' },
      { id: 'diseno', nombre: 'Diseño' },
    ]);
  });

  test('falla con una etiqueta inexistente en lugar de omitirla', () => {
    expect(() => resolverEtiquetas(publicada('x', { etiquetas: ['fantasma'] }), registro)).toThrow(
      /fantasma/,
    );
  });
});

describe('relaciones explícitas', () => {
  const todas = [
    publicada('origen', { relacionadas: ['b', 'borrador', 'a', 'b', 'origen', 'inexistente'] }),
    publicada('a'),
    publicada('b'),
    nota('borrador'),
  ];

  test('respeta el orden del autor y descarta borradores, repetidas y la propia nota', () => {
    expect(resolverRelacionadas(todas[0], todas).map((n) => n.id)).toEqual(['b', 'a']);
  });

  test('una nota sin relaciones devuelve una lista vacía', () => {
    expect(resolverRelacionadas(todas[1], todas)).toEqual([]);
  });
});

describe('resumen', () => {
  test('el resumen explícito tiene prioridad', () => {
    const n = publicada('x', { resumen: 'Resumen del autor' }, 'Texto del cuerpo.');
    expect(resumenDe(n)).toBe('Resumen del autor');
  });

  test('sin resumen se deriva del primer párrafo de prosa', () => {
    const n = publicada(
      'x',
      {},
      '## Título\n\n[[recurso:a]]\n\nPrimer **párrafo** con [enlace](https://a.b).\n\nOtro.',
    );
    expect(resumenDe(n)).toBe('Primer párrafo con enlace.');
  });

  test('acota los resúmenes largos sin cortar palabras', () => {
    const resumen = resumenDe(publicada('x', {}, 'palabra '.repeat(60)));
    expect(resumen.length).toBeLessThanOrEqual(161);
    expect(resumen.endsWith('…')).toBe(true);
    expect(resumen).not.toMatch(/palabr…$/);
  });

  test('una nota sin texto devuelve un resumen vacío', () => {
    expect(resumenDe(publicada('x'))).toBe('');
  });
});

describe('recursos', () => {
  test('indexa los recursos por id', () => {
    const n = publicada('x', { recursos: [adhesiva('uno'), adhesiva('dos')] });
    expect([...recursosPorId(n).keys()]).toEqual(['uno', 'dos']);
  });
});

describe('rutaDeNota', () => {
  test('usa el id como slug bajo /notas/', () => {
    expect(rutaDeNota({ id: 'una-cancion-por-dia' })).toBe('/notas/una-cancion-por-dia/');
  });
});
