import { describe, expect, test } from 'vitest';
import { MOVIMIENTOS } from '../../../src/lib/notas/esquema';
import {
  DESDE_LA_COLA,
  ENTRADA_BASICA,
  planificarSecuencia,
  presetAnotacion,
  CATEGORIAS,
  UMBRALES,
  desplazamientoDeCapa,
  presetDe,
  presetScrub,
  recorteDesdeCola,
} from '../../../src/lib/movimiento/presets';

const PROPIEDADES_PERMITIDAS = new Set([
  'opacity',
  'x',
  'y',
  'scale',
  'rotation',
  'clipPath',
  '--barrido',
  'strokeDashoffset',
]);

describe('cobertura del esquema', () => {
  test.each(['girar-suave', 'asentar', 'marcar'])('el movimiento %s tiene preset', (movimiento) => {
    expect(presetDe(movimiento)).toBeDefined();
  });

  test('todas las variantes de recurso con animación propia están cubiertas', () => {
    for (const movimiento of [
      ...MOVIMIENTOS.imagen,
      ...MOVIMIENTOS.adhesiva,
      ...MOVIMIENTOS.destacado,
    ]) {
      expect(presetDe(movimiento)).toBeDefined();
    }
  });

  test.each(MOVIMIENTOS.anotacion)('la anotación %s tiene preset', (movimiento) => {
    expect(presetAnotacion(movimiento, 0)).toBeDefined();
  });

  test('un movimiento desconocido no tiene preset', () => {
    expect(presetDe('girar-fuerte')).toBeUndefined();
    expect(presetAnotacion('girar-fuerte', 0)).toBeUndefined();
  });
});

describe('seguridad del movimiento', () => {
  const presets = [
    presetDe('girar-suave'),
    presetDe('asentar'),
    presetDe('marcar'),
    presetDe('marcar', 'recorte'),
    presetAnotacion('dibujar', 2),
    presetAnotacion('despues', 2),
    ENTRADA_BASICA,
  ];

  test('solo anima propiedades que no cambian el diseño', () => {
    for (const preset of presets) {
      for (const paso of preset!.pasos) {
        for (const propiedad of Object.keys(paso.desde)) {
          expect(PROPIEDADES_PERMITIDAS.has(propiedad), propiedad).toBe(true);
        }
      }
    }
  });

  test('las duraciones son breves y finitas', () => {
    for (const preset of presets) {
      for (const paso of preset!.pasos) {
        expect(paso.duracion).toBeGreaterThan(0);
        expect(paso.duracion).toBeLessThanOrEqual(1.2);
      }
    }
  });

  test('las posiciones son números, no cadenas relativas', () => {
    for (const preset of presets) {
      for (const paso of preset!.pasos) {
        expect(typeof (paso.posicion ?? 0)).toBe('number');
      }
    }
  });
});

describe('marcar', () => {
  test('el marcador barre la frase y luego dibuja el subrayado', () => {
    const pasos = presetDe('marcar')!.pasos;
    expect(pasos.map((p) => p.objetivo)).toEqual([
      '[data-marca]',
      '[data-trazo="resaltador"]',
      '[data-trazo="tinta"]',
    ]);
    expect(pasos[1]!.posicion).toBeGreaterThan(0);
  });

  test('el recorte se revela completo desde la izquierda', () => {
    const pasos = presetDe('marcar', 'recorte')!.pasos;
    expect(pasos).toHaveLength(1);
    expect(pasos[0]!.objetivo).toBeUndefined();
    expect(pasos[0]!.desde.clipPath).toBe('inset(0 100% 0 0)');
  });
});

describe('anotaciones', () => {
  test('dibujar: marca, luego flecha desde la cola, luego texto', () => {
    const pasos = presetAnotacion('dibujar', 1)!.pasos;
    expect(pasos.map((p) => p.objetivo)).toEqual([
      '[data-anotacion="1"][data-parte="marca"]',
      '[data-anotacion="1"][data-parte="flecha"]',
      '[data-anotacion="1"][data-parte="texto"]',
    ]);
    expect(pasos[1]!.desde.clipPath).toBe(DESDE_LA_COLA);
    const posiciones = pasos.map((p) => p.posicion!);
    expect([...posiciones].sort((a, b) => a - b)).toEqual(posiciones);
  });

  test('despues: toda la anotación aparece más tarde', () => {
    const [paso] = presetAnotacion('despues', 0)!.pasos;
    expect(paso!.objetivo).toBe('[data-anotacion="0"]');
    expect(paso!.posicion).toBeGreaterThan(0);
  });
});

describe('recorteDesdeCola', () => {
  test.each([
    ['derecha', 'inset(0 0 0 100%)'],
    ['izquierda', 'inset(0 100% 0 0)'],
    ['abajo', 'inset(100% 0 0 0)'],
    ['arriba', 'inset(0 0 100% 0)'],
  ] as const)('desde la cola a la %s', (lado, esperado) => {
    expect(recorteDesdeCola(lado)).toBe(esperado);
  });
});

describe('planificarSecuencia', () => {
  test('escalona los elementos en orden de lectura', () => {
    const pasos = planificarSecuencia([
      { movimiento: 'girar-suave' },
      { movimiento: 'asentar' },
      {},
    ]);
    expect(pasos.map((p) => p.elemento)).toEqual([0, 1, 2]);
    const posiciones = pasos.map((p) => p.posicion!);
    expect(posiciones).toEqual([0, 0.25, 0.5]);
  });

  test('usa la entrada básica cuando el elemento no declara movimiento', () => {
    const [paso] = planificarSecuencia([{}]);
    expect(paso!.desde).toEqual(ENTRADA_BASICA.pasos[0]!.desde);
  });

  test('conserva varios pasos de un mismo elemento con su desplazamiento', () => {
    const pasos = planificarSecuencia([{}, { movimiento: 'marcar' }]);
    const delMarcador = pasos.filter((p) => p.elemento === 1);
    expect(delMarcador).toHaveLength(3);
    expect(delMarcador[0]!.posicion).toBe(0.25);
    expect(delMarcador[1]!.posicion).toBeGreaterThan(0.25);
  });
});

describe('movimientos de componente suelto', () => {
  test.each(['trazar', 'escribir'])('%s tiene preset con pasos válidos', (movimiento) => {
    const preset = presetDe(movimiento);
    expect(preset).toBeDefined();
    for (const paso of preset!.pasos) {
      for (const propiedad of Object.keys(paso.desde)) {
        expect(PROPIEDADES_PERMITIDAS.has(propiedad)).toBe(true);
      }
    }
  });

  test('trazar dibuja los dos trazos del subrayado', () => {
    const objetivos = presetDe('trazar')!.pasos.map((p) => p.objetivo);
    expect(objetivos).toEqual(['[data-trazo="resaltador"]', '[data-trazo="tinta"]']);
  });
});

describe('movimiento ligado al scroll', () => {
  test('el trazo se dibuja entre dos umbrales del viewport', () => {
    const { inicio, fin } = presetScrub('trazo')!;
    expect(inicio).toMatch(/^top \d+%$/);
    expect(fin).toMatch(/^top \d+%$/);
  });

  test('las capas recorren toda la altura del viewport', () => {
    expect(presetScrub('capas')).toEqual({ inicio: 'top bottom', fin: 'bottom top' });
  });

  test('el desplazamiento de capa es proporcional y se acota', () => {
    expect(desplazamientoDeCapa(0)).toBe(0);
    expect(desplazamientoDeCapa(2)).toBe(-desplazamientoDeCapa(-2));
    expect(desplazamientoDeCapa(99)).toBe(desplazamientoDeCapa(3));
    expect(desplazamientoDeCapa(-99)).toBe(desplazamientoDeCapa(-3));
  });

  test('un valor inválido no desplaza', () => {
    expect(desplazamientoDeCapa(Number.NaN)).toBe(0);
  });
});

describe('tokens por categoría', () => {
  test('cada categoría con duración la declara positiva', () => {
    for (const categoria of Object.values(CATEGORIAS)) {
      if ('duracion' in categoria) expect(categoria.duracion).toBeGreaterThan(0);
    }
  });

  test('los umbrales de entrada son posiciones de ScrollTrigger', () => {
    for (const umbral of Object.values(UMBRALES)) expect(umbral).toMatch(/^top \d+%$/);
  });
});
