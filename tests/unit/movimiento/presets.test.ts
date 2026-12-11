import { describe, expect, test } from 'vitest';
import { MOVIMIENTOS } from '../../../src/lib/notas/esquema';
import {
  DESDE_LA_COLA,
  ENTRADA_BASICA,
  SOLAPE_DIBUJO,
  TRAZO_OCULTO,
  disparoDeDibujo,
  DURACION_MAXIMA_DIBUJO,
  planificarDibujo,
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
  '--barrido-tinta',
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
    presetDe('marcar', 'manuscrito'),
    presetDe('marcar', 'rodeado'),
    presetDe('subrayar'),
    { inicio: '', pasos: planificarDibujo(['trazo', 'rotulo', 'relleno']) },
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

describe('destacados manuscrito y rodeado', () => {
  test('la frase manuscrita se escribe y después se trazan las esquinas', () => {
    const pasos = presetDe('marcar', 'manuscrito')!.pasos;
    expect(pasos.map((p) => p.objetivo)).toEqual(['[data-marca]', '[data-trazo]']);
    expect(pasos[0]!.desde.clipPath).toBe('inset(0 100% 0 0)');
    expect(pasos[1]!.posicion).toBeGreaterThan(0);
  });

  test('la frase rodeada se apoya y el círculo la encierra después', () => {
    const pasos = presetDe('marcar', 'rodeado')!.pasos;
    expect(pasos.map((p) => p.objetivo)).toEqual(['[data-marca]', '[data-trazo]']);
    expect(pasos[1]!.desde.strokeDashoffset).toBe(TRAZO_OCULTO);
    expect(pasos[1]!.posicion).toBeGreaterThanOrEqual(pasos[0]!.duracion);
  });
});

describe('subrayado de un fragmento del texto', () => {
  test('el resaltador barre primero y la tinta lo sigue antes de que termine', () => {
    const preset = presetDe('subrayar')!;
    expect(preset.inicio).toBe(UMBRALES.subrayado);
    expect(preset.pasos.map((p) => Object.keys(p.desde))).toEqual([
      ['--barrido'],
      ['--barrido-tinta'],
    ]);
    const [resaltador, tinta] = preset.pasos;
    expect(tinta!.posicion).toBeGreaterThan(0);
    expect(tinta!.posicion).toBeLessThan(resaltador!.duracion);
  });

  test('nunca oculta el texto', () => {
    for (const paso of presetDe('subrayar')!.pasos) {
      expect(paso.objetivo).toBeUndefined();
      expect(paso.desde).not.toHaveProperty('opacity');
    }
  });
});

describe('planificarDibujo', () => {
  test('construye las partes en el orden del documento, encadenadas con solape', () => {
    const plan = planificarDibujo(['trazo', 'trazo', 'rotulo', 'relleno']);
    expect(plan.map((paso) => paso.parte)).toEqual([0, 1, 2, 3]);
    expect(plan[0]!.posicion).toBe(0);
    for (let i = 1; i < plan.length; i++) {
      const anterior = plan[i - 1]!;
      expect(plan[i]!.posicion).toBeCloseTo(anterior.posicion! + anterior.duracion * SOLAPE_DIBUJO);
      expect(plan[i]!.posicion).toBeLessThan(anterior.posicion! + anterior.duracion);
    }
  });

  test('cada parte tiene su estado inicial', () => {
    const [trazo, rotulo, relleno] = planificarDibujo(['trazo', 'rotulo', 'relleno']);
    expect(trazo!.desde).toEqual({ strokeDashoffset: TRAZO_OCULTO });
    expect(rotulo!.desde).toHaveProperty('opacity', 0);
    expect(relleno!.desde).toHaveProperty('scale');
  });

  test('ignora las partes desconocidas sin perder el índice de las demás', () => {
    const plan = planificarDibujo(['trazo', 'sombra', 'rotulo']);
    expect(plan.map((paso) => paso.parte)).toEqual([0, 2]);
  });

  test('un dibujo con muchas partes se comprime para terminar a tiempo, sin cambiar el orden', () => {
    const partes = Array.from({ length: 24 }, (_, i) => (i % 3 === 0 ? 'rotulo' : 'trazo'));
    const plan = planificarDibujo(partes);
    const fin = Math.max(...plan.map((paso) => paso.posicion! + paso.duracion));
    expect(fin).toBeLessThanOrEqual(DURACION_MAXIMA_DIBUJO + 0.01);
    expect(plan.map((paso) => paso.parte)).toEqual(partes.map((_, i) => i));
    for (let i = 1; i < plan.length; i++) {
      expect(plan[i]!.posicion).toBeGreaterThan(plan[i - 1]!.posicion!);
      expect(plan[i]!.posicion).toBeLessThan(plan[i - 1]!.posicion! + plan[i - 1]!.duracion);
    }
  });

  test('un dibujo corto conserva sus tiempos', () => {
    const plan = planificarDibujo(['trazo', 'rotulo']);
    expect(plan[1]!.posicion).toBeCloseTo(plan[0]!.duracion * SOLAPE_DIBUJO);
  });

  test('un dibujo sin partes no tiene pasos', () => {
    expect(planificarDibujo([])).toEqual([]);
  });
});

describe('disparoDeDibujo', () => {
  test('construir se dispara una vez al entrar', () => {
    expect(disparoDeDibujo('construir')).toEqual({ inicio: UMBRALES.elemento });
  });

  test('recorrer acompaña el scroll entre dos puntos', () => {
    const disparo = disparoDeDibujo('recorrer');
    expect(disparo).toHaveProperty('inicio');
    expect(disparo).toHaveProperty('fin');
  });

  test('cubre todos los movimientos de dibujo del esquema y nada más', () => {
    for (const movimiento of MOVIMIENTOS.dibujo) expect(disparoDeDibujo(movimiento)).toBeDefined();
    expect(disparoDeDibujo('girar-suave')).toBeUndefined();
  });
});
