import { describe, expect, test } from 'vitest';
import { disponerAnotaciones, estimarAlto } from '../../../src/lib/notas/anotaciones';

const nota = (texto: string, lado: 'izquierda' | 'derecha' | 'arriba' | 'abajo', y = 0.5) => ({
  texto,
  lado,
  punto: { x: 0.5, y },
  movil: 'bajo-imagen' as const,
  flecha: 'curva' as const,
  variante: 'manuscrita' as const,
});

describe('estimarAlto', () => {
  test('un texto corto ocupa una línea', () => {
    expect(estimarAlto('hola', 12)).toBeCloseTo(1 * 1.7 + 0.5);
  });

  test('un texto largo suma líneas y cortes por palabra', () => {
    expect(
      estimarAlto('esto es una anotación bastante más larga que una línea', 12),
    ).toBeGreaterThan(estimarAlto('hola', 12));
  });

  test('una palabra más ancha que la columna sigue contando líneas finitas', () => {
    const alto = estimarAlto('x'.repeat(80), 12);
    expect(Number.isFinite(alto)).toBe(true);
    expect(alto).toBeGreaterThan(estimarAlto('x', 12));
  });

  test('el texto vacío no rompe', () => {
    expect(estimarAlto('', 12)).toBeGreaterThan(0);
  });
});

describe('disponerAnotaciones', () => {
  test('una sola anotación no se numera ni reserva espacio', () => {
    const resultado = disponerAnotaciones([nota('uno', 'derecha', 0.3)]);
    expect(resultado.numerar).toBe(false);
    expect(resultado.reservaArriba).toBe(0);
    expect(resultado.reservaAbajo).toBe(0);
    expect(resultado.anotaciones[0]).toMatchObject({ indice: 0, numero: 1 });
    expect(resultado.anotaciones[0]?.estilo).toContain('--x:0.5');
    expect(resultado.anotaciones[0]?.estilo).toContain('--y:0.3');
  });

  test('varias anotaciones se numeran en el orden declarado', () => {
    const resultado = disponerAnotaciones([nota('a', 'derecha', 0.8), nota('b', 'izquierda', 0.2)]);
    expect(resultado.numerar).toBe(true);
    expect(resultado.anotaciones.map((a) => a.numero)).toEqual([1, 2]);
  });

  test('los comentarios del mismo lado se apilan por altura del punto', () => {
    const { anotaciones } = disponerAnotaciones([
      nota('segundo', 'derecha', 0.34),
      nota('primero', 'derecha', 0.3),
    ]);
    const primero = anotaciones[1]!.estilo;
    const segundo = anotaciones[0]!.estilo;
    expect(primero).toMatch(/--top:max\(30% - 0\.5rem, 0rem\)/);
    expect(segundo).toMatch(/--top:max\(34% - 0\.5rem, calc\(max\(30% - 0\.5rem, 0rem\) \+ /);
  });

  test('los lados opuestos no se apilan entre sí', () => {
    const { anotaciones } = disponerAnotaciones([
      nota('der', 'derecha', 0.3),
      nota('izq', 'izquierda', 0.3),
    ]);
    expect(anotaciones[0]!.estilo).toMatch(/--top:max\(30% - 0\.5rem, 0rem\)/);
    expect(anotaciones[1]!.estilo).toMatch(/--top:max\(30% - 0\.5rem, 0rem\)/);
  });

  test('arriba y abajo suben de nivel y reservan espacio', () => {
    const resultado = disponerAnotaciones([
      nota('uno', 'arriba'),
      nota('dos', 'arriba'),
      nota('tres', 'abajo'),
    ]);
    expect(resultado.anotaciones[0]!.estilo).toContain('--nivel:0rem');
    expect(resultado.anotaciones[1]!.estilo).not.toContain('--nivel:0rem');
    expect(resultado.reservaArriba).toBeGreaterThan(resultado.reservaAbajo);
    expect(resultado.reservaAbajo).toBeGreaterThan(0);
  });

  test('sin punto usa el centro de la imagen', () => {
    const resultado = disponerAnotaciones([
      { ...nota('sin punto', 'derecha'), punto: undefined, flecha: 'ninguna' as const },
    ]);
    expect(resultado.anotaciones[0]!.estilo).toContain('--x:0.5');
    expect(resultado.anotaciones[0]!.estilo).toContain('--y:0.5');
  });

  test('una pila lateral que se pasa de la imagen reserva espacio inferior', () => {
    const largo = 'un comentario bastante largo que ocupa varias líneas en la columna angosta';
    const anotaciones = [0.8, 0.85, 0.9, 0.95].map((y) => nota(largo, 'derecha', y));
    const sinAlto = disponerAnotaciones(anotaciones);
    const conAlto = disponerAnotaciones(anotaciones, 12);
    expect(sinAlto.reservaAbajo).toBe(0);
    expect(conAlto.reservaAbajo).toBeGreaterThan(10);
  });

  test('una pila que cabe en la imagen no reserva nada', () => {
    const resultado = disponerAnotaciones([nota('corto', 'derecha', 0.1)], 30);
    expect(resultado.reservaAbajo).toBe(0);
  });

  test('solo marca como apiladas las anotaciones con otra antes en su lado', () => {
    const resultado = disponerAnotaciones([
      nota('uno', 'derecha', 0.2),
      nota('dos', 'derecha', 0.3),
      nota('tres', 'izquierda', 0.3),
      nota('cuatro', 'arriba'),
    ]);
    expect(resultado.anotaciones.map((a) => a.apilada)).toEqual([false, true, false, false]);
  });

  test('la estimación de alto es conservadora ante una letra manuscrita más ancha', () => {
    // 12 rem de columna: con Caveat caben unos 28 caracteres por línea, con una tipografía
    // de reemplazo más ancha menos; la estimación parte de la hipótesis más ancha.
    const texto = 'abcdefghi '.repeat(6).trim();
    expect(estimarAlto(texto, 12)).toBeGreaterThanOrEqual(estimarAlto('abcdefghi', 12) * 2);
  });
});
