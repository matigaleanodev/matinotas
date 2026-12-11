import { describe, expect, it } from 'vitest';
import { entraEnElBuild } from '../../../src/lib/notas/consultas';

const desarrollo = { desarrollo: true, verificacion: false };
const verificacion = { desarrollo: false, verificacion: true };
const produccion = { desarrollo: false, verificacion: false };

describe('entraEnElBuild', () => {
  const prueba = { estado: 'publicada', prueba: true } as const;
  const real = { estado: 'publicada', prueba: false } as const;

  it('muestra las notas de prueba en desarrollo y en verificación', () => {
    expect(entraEnElBuild(prueba, desarrollo)).toBe(true);
    expect(entraEnElBuild(prueba, verificacion)).toBe(true);
  });

  it('nunca lleva una nota de prueba a producción', () => {
    expect(entraEnElBuild(prueba, produccion)).toBe(false);
  });

  it('publica las notas reales publicadas en los tres entornos', () => {
    for (const entorno of [desarrollo, verificacion, produccion]) {
      expect(entraEnElBuild(real, entorno)).toBe(true);
    }
  });

  it.each(['borrador', 'pendiente'] as const)('deja un %s solo en desarrollo', (estado) => {
    const nota = { estado, prueba: false };
    expect(entraEnElBuild(nota, desarrollo)).toBe(true);
    expect(entraEnElBuild(nota, verificacion)).toBe(false);
    expect(entraEnElBuild(nota, produccion)).toBe(false);
  });
});
