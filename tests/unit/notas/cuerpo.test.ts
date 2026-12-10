import { describe, expect, test } from 'vitest';
import {
  leerMarcadores,
  partirCuerpo,
  resumenDesdeCuerpo,
  sinCodigo,
} from '../../../src/lib/notas/cuerpo';

describe('partirCuerpo', () => {
  test('separa el HTML en texto y puntos de inserción, en orden', () => {
    const html = '<p>Uno</p>\n<p>[[recurso:captura]]</p>\n<h2>Dos</h2>\n<p>[[recurso:nota-1]]</p>';
    expect(partirCuerpo(html)).toEqual([
      { tipo: 'html', html: '<p>Uno</p>\n' },
      { tipo: 'recurso', id: 'captura' },
      { tipo: 'html', html: '\n<h2>Dos</h2>\n' },
      { tipo: 'recurso', id: 'nota-1' },
    ]);
  });

  test('un cuerpo sin recursos queda como un único bloque', () => {
    expect(partirCuerpo('<p>Hola</p>')).toEqual([{ tipo: 'html', html: '<p>Hola</p>' }]);
  });

  test('un marcador escrito como ejemplo dentro de código no cuenta como sin resolver', () => {
    expect(partirCuerpo('<p>Escribí <code>[[recurso:id]]</code></p>')).toHaveLength(1);
    expect(partirCuerpo('<pre><code>[[recurso:id]]\n</code></pre>')).toHaveLength(1);
  });

  test('falla si queda un marcador que no se pudo resolver', () => {
    expect(() => partirCuerpo('<p>texto [[recurso:captura]] texto</p>')).toThrow(/sin resolver/);
  });
});

describe('leerMarcadores', () => {
  test('devuelve los ids en orden de aparición', () => {
    const cuerpo = 'Texto\n\n[[recurso:uno]]\n\nMás\n\n[[recurso:dos]]\n';
    expect(leerMarcadores(cuerpo)).toEqual({ ids: ['uno', 'dos'], errores: [] });
  });

  test('ignora marcadores escritos dentro de código', () => {
    const cuerpo = 'Escribí `[[recurso:id]]` así:\n\n```md\n[[recurso:id]]\n```\n';
    expect(leerMarcadores(cuerpo)).toEqual({ ids: [], errores: [] });
  });

  test('señala el número de línea de un marcador mal formado', () => {
    const { errores } = leerMarcadores('Texto\n\n[[recurso:Mayuscula]]\n');
    expect(errores).toHaveLength(1);
    expect(errores[0]).toContain('línea 3');
  });
});

describe('resumenDesdeCuerpo', () => {
  test('quita las marcas de subrayado', () => {
    expect(resumenDesdeCuerpo('Soy yo y ==este es mi cuaderno==.')).toBe(
      'Soy yo y este es mi cuaderno.',
    );
  });

  test('quita enlaces, énfasis y referencias', () => {
    expect(resumenDesdeCuerpo('Mirá [esto][1] y [aquello](https://a.b/c).')).toBe(
      'Mirá esto y aquello.',
    );
  });
});

describe('resumenDesdeCuerpo: casos de Markdown', () => {
  test('conserva el texto del código en línea', () => {
    expect(resumenDesdeCuerpo('Usa `npm run build` para compilar.')).toBe(
      'Usa npm run build para compilar.',
    );
  });

  test('descarta los encabezados Setext y las líneas horizontales', () => {
    expect(resumenDesdeCuerpo('Título\n======\n\nPárrafo real.')).toBe('Párrafo real.');
    expect(resumenDesdeCuerpo('Título\n------\n\nPárrafo real.')).toBe('Párrafo real.');
    expect(resumenDesdeCuerpo('---\n\nPárrafo real.')).toBe('Párrafo real.');
  });
});

describe('sinCodigo', () => {
  test('ignora los marcadores de un bloque de código sangrado', () => {
    expect(leerMarcadores('Texto.\n\n    [[recurso:id]]\n\nFin.')).toEqual({
      ids: [],
      errores: [],
    });
    expect(leerMarcadores('Texto.\n\n\t[[recurso:id]]\n\nFin.').errores).toEqual([]);
  });

  test('una línea sangrada que continúa un párrafo no es código', () => {
    expect(leerMarcadores('Texto\n    [[recurso:id]]\n\nFin.').errores).not.toEqual([]);
  });

  test('un cerco largo no se cierra con uno más corto', () => {
    const cuerpo = '````\n```\n````\n\n[[recurso:real]]';
    expect(leerMarcadores(cuerpo).ids).toEqual(['real']);
    expect(sinCodigo('````\n```\n[[recurso:x]]\n````').includes('recurso')).toBe(false);
  });

  test('conserva la cantidad de líneas', () => {
    const cuerpo = 'a\n```\ncódigo\n```\nb `x` c';
    expect(sinCodigo(cuerpo).split('\n')).toHaveLength(cuerpo.split('\n').length);
    expect(sinCodigo(cuerpo)).not.toContain('código');
  });
});
