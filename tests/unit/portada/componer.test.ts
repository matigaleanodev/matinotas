import { describe, expect, test } from 'vitest';
import {
  LIMITES_PORTADA,
  adhesivaDePortada,
  componerPortada,
  fechaLegible,
} from '../../../src/lib/portada/componer';
import { adhesiva, nota, publicada } from '../notas/fabrica';

const ids = (notas: { id: string }[]) => notas.map((n) => n.id);

describe('componerPortada', () => {
  test('con la colección vacía no inventa publicaciones', () => {
    expect(componerPortada([])).toEqual({ principales: [], recientes: [], total: 0 });
  });

  test('excluye borradores y pendientes, aunque estén marcados como destacados', () => {
    const portada = componerPortada([
      nota('borrador', { destacada: true }),
      nota('pendiente', { estado: 'pendiente', destacada: true }),
      publicada('visible'),
    ]);
    expect(ids(portada.principales)).toEqual(['visible']);
    expect(portada.recientes).toEqual([]);
    expect(portada.total).toBe(1);
  });

  test('las destacadas ocupan las posiciones principales, de la más nueva a la más vieja', () => {
    const portada = componerPortada([
      publicada('vieja', { destacada: true, fecha: '2026-01-01' }),
      publicada('comun', { fecha: '2026-05-01' }),
      publicada('nueva', { destacada: true, fecha: '2026-03-01' }),
    ]);
    expect(ids(portada.principales)).toEqual(['nueva', 'vieja']);
    expect(ids(portada.recientes)).toEqual(['comun']);
  });

  test('sin ninguna destacada, la más reciente encabeza la página', () => {
    const portada = componerPortada([
      publicada('antes', { fecha: '2026-01-01' }),
      publicada('despues', { fecha: '2026-02-01' }),
    ]);
    expect(ids(portada.principales)).toEqual(['despues']);
    expect(ids(portada.recientes)).toEqual(['antes']);
  });

  test('limita ambas secciones y nunca repite una nota', () => {
    const muchas = Array.from({ length: 12 }, (_, i) =>
      publicada(`n${String(i).padStart(2, '0')}`, {
        destacada: i < 5,
        fecha: `2026-01-${String(28 - i).padStart(2, '0')}`,
      }),
    );
    const portada = componerPortada(muchas);
    expect(ids(portada.principales)).toEqual(['n00', 'n01', 'n02']);
    // Las destacadas que no entran arriba siguen su turno entre las recientes.
    expect(ids(portada.recientes)).toEqual(['n03', 'n04', 'n05', 'n06']);
    expect(portada.recientes).toHaveLength(LIMITES_PORTADA.recientes);
    expect(portada.total).toBe(12);
  });
});

describe('fechaLegible', () => {
  test('escribe la fecha editorial en UTC, sin correrla de día', () => {
    expect(fechaLegible(new Date('2026-03-01T00:00:00Z'))).toBe('1 de marzo de 2026');
  });
});

describe('adhesivaDePortada', () => {
  test('en la portada la adhesiva se queda con su nota, sin ancla ni lugar al margen', () => {
    const conMargen = publicada('c', {
      recursos: [{ ...adhesiva('al-margen'), lugar: 'margen-izquierdo' }],
    });
    expect(adhesivaDePortada(conMargen)).toMatchObject({ lugar: undefined, ancla: undefined });
  });

  test('toma la primera adhesiva de la nota y la despega de su ancla', () => {
    const conAdhesiva = publicada('a', {
      recursos: [
        { id: 'foto', tipo: 'imagen', imagen: 'x.png', alt: 'x' },
        adhesiva('primera', { ancla: { recurso: 'foto', posicion: 'derecha' } }),
        adhesiva('segunda'),
      ],
    });
    const elegida = adhesivaDePortada(conAdhesiva);
    expect(elegida).toMatchObject({ id: 'primera', tamano: 'chico', movimiento: 'asentar' });
    expect(elegida?.ancla).toBeUndefined();
  });

  test('una nota sin adhesivas no recibe ninguna', () => {
    expect(adhesivaDePortada(publicada('b'))).toBeUndefined();
  });
});
