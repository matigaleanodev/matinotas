import { describe, expect, test } from 'vitest';
import {
  asegurarColeccionValida,
  idDeArchivo,
  imagenFueraDeLaNota,
  validarArchivos,
  validarEtiquetas,
  validarNotas,
} from '../../../src/lib/notas/validacion';
import { adhesiva, etiqueta, imagen, nota, publicada } from './fabrica';

const registro = [etiqueta('diseno', 'Diseño'), etiqueta('ia', 'IA')];
const codigos = (...args: Parameters<typeof validarNotas>) =>
  validarNotas(...args).map((problema) => problema.codigo);

describe('relaciones entre notas', () => {
  test('una colección coherente no tiene problemas', () => {
    const lista = [publicada('a', { relacionadas: ['b'] }), publicada('b')];
    expect(validarNotas(lista, registro)).toEqual([]);
  });

  test('detecta referencias a notas inexistentes', () => {
    expect(codigos([publicada('a', { relacionadas: ['fantasma'] })], registro)).toContain(
      'relacion-inexistente',
    );
  });

  test('una nota pública no puede apuntar a un borrador ni a una pendiente', () => {
    const lista = [
      publicada('a', { relacionadas: ['borrador', 'pendiente'] }),
      nota('borrador'),
      nota('pendiente', { estado: 'pendiente' }),
    ];
    expect(codigos(lista, registro)).toEqual(['relacion-no-publica', 'relacion-no-publica']);
  });

  test('un borrador sí puede preparar relaciones hacia otro borrador', () => {
    const lista = [nota('a', { relacionadas: ['b'] }), nota('b')];
    expect(validarNotas(lista, registro)).toEqual([]);
  });

  test('detecta relaciones consigo misma y repetidas', () => {
    const lista = [publicada('a', { relacionadas: ['a', 'b', 'b'] }), publicada('b')];
    expect(codigos(lista, registro)).toEqual(['relacion-consigo-misma', 'relacion-repetida']);
  });
});

describe('etiquetas', () => {
  test('detecta etiquetas inexistentes y repetidas en una nota', () => {
    const lista = [publicada('a', { etiquetas: ['fantasma', 'ia', 'ia'] })];
    expect(codigos(lista, registro)).toEqual(['etiqueta-inexistente', 'etiqueta-repetida']);
  });

  test('previene nombres visibles duplicados aunque cambien tildes o mayúsculas', () => {
    const problemas = validarEtiquetas([
      etiqueta('diseno', 'Diseño'),
      etiqueta('diseno-2', 'DISEÑO'),
    ]);
    expect(problemas.map((p) => p.codigo)).toEqual(['etiqueta-duplicada']);
  });

  test('exige identificadores normalizados', () => {
    const problemas = validarEtiquetas([etiqueta('Diseño Gráfico', 'Diseño gráfico')]);
    expect(problemas.map((p) => p.codigo)).toEqual(['etiqueta-id-invalido']);
  });
});

describe('cuerpo y recursos', () => {
  const conCuerpo = (cuerpo: string, datos = {}) => [publicada('a', datos, cuerpo)];

  test('rechaza el HTML renderizado que no está permitido', () => {
    const conHtml = (html: string) => [publicada('a', {}, 'Texto', html)];
    expect(codigos(conHtml('<p>Texto</p>'), registro)).toEqual([]);
    expect(codigos(conHtml('<p>Hola <b>x</b></p>'), registro)).toEqual(['html-no-permitido']);
    expect(codigos(conHtml('<p><a href="javascript:alert(1)">x</a></p>'), registro)).toEqual([
      'html-no-permitido',
    ]);
  });

  test('un subrayado mal escrito falla en vez de publicar los signos igual', () => {
    const conHtml = (html: string) => [publicada('a', {}, 'Texto', html)];
    expect(codigos(conHtml('<p>Este es ==mi cuaderno==.</p>'), registro)).toEqual([]);
    expect(codigos(conHtml('<pre><code>a == b</code></pre>'), registro)).toEqual([]);
    for (const html of ['<p>== así ==</p>', '<p>==un <em>mixto</em>==</p>', '<p>a==b==c</p>']) {
      expect(codigos(conHtml(html), registro), html).toEqual(['subrayado-mal-formado']);
    }
  });

  test('un marcador que el renderizado no dejó como párrafo propio es un error', () => {
    const datos = { recursos: [imagen('captura')] };
    const lista = [
      publicada(
        'a',
        datos,
        '[[recurso:captura]]',
        '<p>[<a href="https://x.y">recurso:captura</a>]</p>',
      ),
    ];
    expect(codigos(lista, registro)).toContain('marcador-no-renderizado');
    const bien = [publicada('a', datos, '[[recurso:captura]]', '<p>[[recurso:captura]]</p>')];
    expect(validarNotas(bien, registro)).toEqual([]);
  });

  test('las imágenes se declaran como recurso, no en el cuerpo', () => {
    expect(codigos(conCuerpo('![alt](./a.png)'), registro)).toContain('imagen-en-cuerpo');
  });

  test('un marcador debe tener recurso y colocarse una sola vez', () => {
    const datos = { recursos: [imagen('captura')] };
    expect(codigos(conCuerpo('[[recurso:fantasma]]', datos), registro)).toContain(
      'marcador-sin-recurso',
    );
    expect(
      codigos(conCuerpo('[[recurso:captura]]\n\n[[recurso:captura]]', datos), registro),
    ).toContain('marcador-repetido');
  });

  test('un marcador debe ocupar su propia línea', () => {
    const datos = { recursos: [imagen('captura')] };
    expect(codigos(conCuerpo('Texto [[recurso:captura]] más texto', datos), registro)).toContain(
      'marcador-mal-formado',
    );
    expect(codigos(conCuerpo('Texto\n[[recurso:captura]]\nTexto', datos), registro)).toContain(
      'marcador-mal-formado',
    );
  });

  test('una nota publicada no deja recursos declarados sin usar', () => {
    const datos = { recursos: [imagen('captura')] };
    expect(codigos(conCuerpo('Solo texto.', datos), registro)).toEqual(['recurso-sin-usar']);
  });

  test('un borrador puede tener recursos todavía sin colocar', () => {
    const lista = [nota('a', { recursos: [imagen('captura')] }, 'Solo texto.')];
    expect(validarNotas(lista, registro)).toEqual([]);
  });

  test('los elementos de una composición se colocan mediante la composición', () => {
    const datos = {
      recursos: [
        imagen('captura'),
        adhesiva('nota'),
        {
          id: 'par',
          tipo: 'composicion',
          variante: 'captura-con-adhesiva',
          elementos: ['captura', 'nota'],
        },
      ],
    };
    expect(validarNotas(conCuerpo('[[recurso:par]]', datos), registro)).toEqual([]);
    expect(codigos(conCuerpo('[[recurso:par]]\n\n[[recurso:nota]]', datos), registro)).toEqual([
      'recurso-en-composicion',
    ]);
  });
});

describe('asegurarColeccionValida', () => {
  test('no hace nada con contenido válido', () => {
    expect(() => asegurarColeccionValida([publicada('a')], registro)).not.toThrow();
  });

  test('falla informando todos los problemas juntos', () => {
    const lista = [publicada('a', { relacionadas: ['fantasma'], etiquetas: ['inexistente'] }, 'x')];
    expect(() => asegurarColeccionValida(lista, registro)).toThrow(
      /relacion-inexistente[\s\S]*etiqueta-inexistente|etiqueta-inexistente[\s\S]*relacion-inexistente/,
    );
  });
});

describe('imágenes junto a la nota', () => {
  test.each(['../otra/foto.png', './../otra/foto.png', 'a/../../foto.png', '/tmp/foto.png'])(
    'rechaza %s',
    (ruta) => {
      expect(imagenFueraDeLaNota(ruta)).toBe(true);
    },
  );

  test.each(['./foto.png', 'foto.png', './img/foto.png', 'a/../foto.png'])('admite %s', (ruta) => {
    expect(imagenFueraDeLaNota(ruta)).toBe(false);
  });
});

describe('archivos de notas', () => {
  test('deriva el id del archivo o de la carpeta', () => {
    expect(idDeArchivo('notas/mi-nota.md')).toBe('mi-nota');
    expect(idDeArchivo('muestras/mi-nota/index.md')).toBe('mi-nota');
  });

  const codigosArchivos = (...rutas: string[]) => validarArchivos(rutas).map((p) => p.codigo);

  test('acepta ids en kebab-case en archivo o carpeta', () => {
    expect(codigosArchivos('notas/a.md', 'notas/b/index.md', 'notas/b/imagen.png')).toEqual([]);
  });

  test('rechaza ids con mayúsculas, espacios, tildes o subcarpetas', () => {
    expect(codigosArchivos('notas/Mi-Nota.md')).toEqual(['id-invalido']);
    expect(codigosArchivos('notas/mi nota.md')).toEqual(['id-invalido']);
    expect(codigosArchivos('notas/canción.md')).toEqual(['id-invalido']);
    expect(codigosArchivos('notas/carpeta/otra.md')).toEqual(['id-invalido']);
  });

  test('detecta ids duplicados entre archivo y carpeta o entre carpetas', () => {
    expect(codigosArchivos('notas/a.md', 'notas/a/index.md')).toEqual(['id-duplicado']);
    expect(codigosArchivos('notas/a.md', 'muestras/a.md')).toEqual(['id-duplicado']);
  });

  test('avisa de extensiones que Astro ignoraría', () => {
    expect(codigosArchivos('notas/a.mdx', 'notas/b.markdown')).toEqual([
      'extension-no-admitida',
      'extension-no-admitida',
    ]);
  });
});
