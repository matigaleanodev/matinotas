import { describe, expect, test } from 'vitest';
import { adhesiva, imagen, mensajes, parsear } from './fabrica';
import { DIBUJOS } from '../../../src/lib/notas/esquema';

describe('campos de una nota', () => {
  test('una nota mínima solo necesita título y queda como borrador', () => {
    const resultado = parsear({ titulo: 'Una idea' });
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.estado).toBe('borrador');
      expect(resultado.data.etiquetas).toEqual([]);
      expect(resultado.data.recursos).toEqual([]);
      expect(resultado.data.destacada).toBe(false);
    }
  });

  test('una nota breve publicada solo suma estado y fecha', () => {
    const resultado = parsear({ titulo: 'Reflexión', estado: 'publicada', fecha: '2026-12-10' });
    expect(resultado.success).toBe(true);
  });

  test('exige título', () => {
    expect(parsear({}).success).toBe(false);
    expect(parsear({ titulo: '' }).success).toBe(false);
  });

  test('una nota publicada necesita fecha', () => {
    expect(mensajes(parsear({ titulo: 'X', estado: 'publicada' }))).toContain('necesita fecha');
  });

  test('la actualización no puede ser anterior a la publicación', () => {
    const resultado = parsear({
      titulo: 'X',
      estado: 'publicada',
      fecha: '2026-06-02',
      actualizada: '2026-06-01',
    });
    expect(mensajes(resultado)).toContain('anterior');
  });

  test('solo acepta fechas que existen', () => {
    const con = (fecha: string) => parsear({ titulo: 'X', fecha });
    expect(con('2026-02-28').success).toBe(true);
    expect(con('2026-02-30').success).toBe(false);
    expect(con('10/12/2026').success).toBe(false);
    const resultado = con('2026-12-10');
    expect(resultado.success && resultado.data.fecha?.toISOString()).toBe(
      '2026-12-10T00:00:00.000Z',
    );
  });

  test('rechaza estados y tipos fuera del vocabulario', () => {
    expect(parsear({ titulo: 'X', estado: 'programada' }).success).toBe(false);
    expect(parsear({ titulo: 'X', tipo: 'noticia' }).success).toBe(false);
  });

  test('rechaza campos desconocidos, por ejemplo estilos o scripts', () => {
    expect(parsear({ titulo: 'X', estilo: 'color: red' }).success).toBe(false);
    expect(parsear({ titulo: 'X', script: 'alert(1)' }).success).toBe(false);
  });

  test('solo admite enlaces https', () => {
    const enlace = (url: string) =>
      parsear({ titulo: 'X', enlaces: [{ etiqueta: 'Código', url, tipo: 'codigo' }] });
    expect(enlace('https://github.com/matigaleanodev/matinotas').success).toBe(true);
    expect(enlace('http://ejemplo.com').success).toBe(false);
    expect(enlace('javascript:alert(1)').success).toBe(false);
  });

  test('la portada exige texto alternativo', () => {
    expect(parsear({ titulo: 'X', portada: { imagen: 'a.png' } }).success).toBe(false);
    expect(parsear({ titulo: 'X', portada: { imagen: 'a.png', alt: 'Descripción' } }).success).toBe(
      true,
    );
  });
});

describe('recursos editoriales', () => {
  const con = (...recursos: unknown[]) => parsear({ titulo: 'X', recursos });

  test('aplica valores por defecto controlados a una adhesiva', () => {
    const resultado = con(adhesiva('a'));
    expect(resultado.success).toBe(true);
    if (resultado.success) {
      expect(resultado.data.recursos[0]).toMatchObject({
        color: 'amarillo',
        inclinacion: 'recta',
        tamano: 'medio',
        intencion: 'comentario',
      });
    }
  });

  test('una adhesiva solo usa colores e inclinaciones de la paleta', () => {
    expect(con(adhesiva('a', { color: '#ff00ff' })).success).toBe(false);
    expect(con(adhesiva('a', { inclinacion: '37deg' })).success).toBe(false);
    expect(con(adhesiva('a', { estilo: 'position: fixed' })).success).toBe(false);
  });

  test('rechaza tipos de recurso desconocidos', () => {
    expect(con({ id: 'a', tipo: 'script', codigo: 'alert(1)' }).success).toBe(false);
  });

  test('las imágenes exigen texto alternativo', () => {
    expect(con({ id: 'a', tipo: 'imagen', imagen: 'a.png' }).success).toBe(false);
  });

  test('los ids de recurso son kebab-case y únicos', () => {
    expect(con(adhesiva('Mi Adhesiva')).success).toBe(false);
    expect(mensajes(con(adhesiva('a'), adhesiva('a')))).toContain('repetido');
  });

  test('los textos no pueden ser solo espacios', () => {
    expect(parsear({ titulo: '   ' }).success).toBe(false);
    expect(con({ id: 'a', tipo: 'imagen', imagen: 'a.png', alt: '  ' }).success).toBe(false);
  });

  test('cada recurso solo admite sus movimientos semánticos', () => {
    expect(con(adhesiva('a', { movimiento: 'asentar' })).success).toBe(true);
    expect(con(adhesiva('a', { movimiento: 'dibujar' })).success).toBe(false);
    expect(con(adhesiva('a', { movimiento: 'gsap.to(x)' })).success).toBe(false);
  });
});

describe('anotaciones sobre imágenes', () => {
  const anotada = (anotacion: Record<string, unknown>) =>
    parsear({ titulo: 'X', recursos: [imagen('captura', { anotaciones: [anotacion] })] });

  test('acepta un punto de interés normalizado', () => {
    expect(anotada({ texto: 'Mirá acá', punto: { x: 0.25, y: 0.8 } }).success).toBe(true);
  });

  test('rechaza coordenadas fuera de la imagen', () => {
    expect(anotada({ texto: 'x', punto: { x: 1.2, y: 0.5 } }).success).toBe(false);
    expect(anotada({ texto: 'x', punto: { x: 0.5, y: -0.1 } }).success).toBe(false);
  });

  test('una flecha necesita un punto al cual apuntar', () => {
    expect(mensajes(anotada({ texto: 'x' }))).toContain('punto de interés');
    expect(anotada({ texto: 'x', flecha: 'ninguna' }).success).toBe(true);
  });

  test('define dónde va el comentario en escritorio y en móvil', () => {
    const resultado = anotada({ texto: 'x', punto: { x: 0.1, y: 0.1 }, lado: 'izquierda' });
    expect(resultado.success && resultado.data.recursos[0]).toMatchObject({
      anotaciones: [{ lado: 'izquierda', movil: 'bajo-imagen' }],
    });
    expect(anotada({ texto: 'x', punto: { x: 0.1, y: 0.1 }, lado: 'diagonal' }).success).toBe(
      false,
    );
  });
});

describe('composiciones y anclas', () => {
  const composicion = (elementos: string[], extra: Record<string, unknown> = {}) => ({
    id: 'comp',
    tipo: 'composicion',
    variante: 'captura-con-adhesiva',
    elementos,
    ...extra,
  });
  const con = (...recursos: unknown[]) => parsear({ titulo: 'X', recursos });

  test('agrupa recursos existentes en una variante finita', () => {
    expect(con(imagen('captura'), adhesiva('nota'), composicion(['captura', 'nota'])).success).toBe(
      true,
    );
    expect(
      con(imagen('c'), adhesiva('n'), composicion(['c', 'n'], { variante: 'collage-libre' }))
        .success,
    ).toBe(false);
  });

  test('rechaza elementos inexistentes', () => {
    expect(mensajes(con(imagen('captura'), composicion(['captura', 'fantasma'])))).toContain(
      'no existe',
    );
  });

  test('no admite composiciones anidadas ni elementos compartidos', () => {
    const base = [imagen('a'), adhesiva('b'), imagen('c')];
    expect(
      mensajes(con(...base, composicion(['a', 'b']), { ...composicion(['b', 'c']), id: 'otra' })),
    ).toContain('ya pertenece');
    expect(
      mensajes(
        con(...base, composicion(['a', 'b']), { ...composicion(['comp', 'c']), id: 'otra' }),
      ),
    ).toContain('otra composición');
  });

  test('el ancla de una adhesiva debe ser una imagen de la nota', () => {
    const ancla = (recurso: string) => ({ recurso, posicion: 'abajo-derecha' });
    expect(con(imagen('captura'), adhesiva('nota', { ancla: ancla('captura') })).success).toBe(
      true,
    );
    expect(con(adhesiva('nota', { ancla: ancla('fantasma') })).success).toBe(false);
    expect(con(adhesiva('nota', { ancla: ancla('nota') })).success).toBe(false);
    expect(
      con(adhesiva('a', { ancla: ancla('b') }), adhesiva('b', { ancla: ancla('a') })).success,
    ).toBe(false);
    expect(
      con(
        imagen('captura'),
        adhesiva('nota', { ancla: { recurso: 'captura', posicion: 'centro' } }),
      ).success,
    ).toBe(false);
  });
});

describe('dibujos manuscritos', () => {
  const dibujo = (extra: Record<string, unknown> = {}) => ({
    id: 'la-caminata',
    tipo: 'dibujo',
    dibujo: 'caminata',
    descripcion: 'Una caminata con una pausa',
    ...extra,
  });
  const con = (...recursos: object[]) => parsear({ titulo: 'X', recursos });

  test('elige un dibujo del catálogo y sus rótulos', () => {
    const resultado = con(dibujo({ rotulos: ['18:00', 'una pausa', '19:00'] }));
    expect(resultado.success).toBe(true);
    if (resultado.success)
      expect(resultado.data.recursos[0]).toMatchObject({
        rotulos: ['18:00', 'una pausa', '19:00'],
      });
  });

  test('sin rótulos queda una lista vacía', () => {
    const resultado = con(dibujo());
    expect(resultado.success && resultado.data.recursos[0]).toMatchObject({ rotulos: [] });
  });

  test('rechaza dibujos fuera del catálogo', () => {
    expect(con(dibujo({ dibujo: 'mapa' })).success).toBe(false);
  });

  test('exige una descripción para quien no ve el dibujo', () => {
    expect(mensajes(con(dibujo({ descripcion: '' })))).toContain('descripción');
    expect(con({ id: 'x', tipo: 'dibujo', dibujo: 'disco' }).success).toBe(false);
  });

  test('cada dibujo admite solo la cantidad de rótulos que tiene lugares', () => {
    expect(mensajes(con(dibujo({ rotulos: ['a', 'b', 'c', 'd'] })))).toContain('hasta 3 rótulos');
    expect(con(dibujo({ dibujo: 'disco', rotulos: ['a', 'b', 'c', 'd'] })).success).toBe(true);
  });

  test('los rótulos son breves', () => {
    expect(con(dibujo({ rotulos: ['x'.repeat(41)] })).success).toBe(false);
  });

  test('cada lugar del dibujo tiene su largo máximo', () => {
    expect(con(dibujo({ rotulos: ['18:00', 'x'.repeat(24), '19:00'] })).success).toBe(true);
    expect(mensajes(con(dibujo({ rotulos: ['18:00', 'x'.repeat(25)] })))).toContain(
      'el rótulo 2 admite hasta 24 caracteres',
    );
    expect(con(dibujo({ dibujo: 'disco', rotulos: ['0321'] })).success).toBe(true);
    expect(mensajes(con(dibujo({ dibujo: 'disco', rotulos: ['03210'] })))).toContain(
      'el rótulo 1 admite hasta 4 caracteres',
    );
  });

  test('el catálogo de dibujos declara un largo por lugar', () => {
    for (const { rotulos } of Object.values(DIBUJOS)) {
      expect(rotulos.length).toBeGreaterThan(0);
      for (const largo of rotulos) expect(largo).toBeGreaterThan(0);
    }
  });

  test('solo admite movimientos de dibujo y no recibe estilos', () => {
    expect(con(dibujo({ movimiento: 'recorrer' })).success).toBe(true);
    expect(con(dibujo({ movimiento: 'asentar' })).success).toBe(false);
    expect(con(dibujo({ color: 'red' })).success).toBe(false);
  });
});

describe('destacados manuscrito y rodeado', () => {
  const destacado = (extra: Record<string, unknown> = {}) => ({
    id: 'frase',
    tipo: 'destacado',
    texto: 'La 032.',
    ...extra,
  });
  const con = (...recursos: object[]) => parsear({ titulo: 'X', recursos });

  test('acepta el tratamiento manuscrito', () => {
    expect(con(destacado({ tratamiento: 'manuscrito', movimiento: 'marcar' })).success).toBe(true);
  });

  test('rodeado necesita la parte que se encierra', () => {
    expect(con(destacado({ tratamiento: 'rodeado', rodea: '032' })).success).toBe(true);
    expect(mensajes(con(destacado({ tratamiento: 'rodeado' })))).toContain('necesita `rodea`');
  });

  test('la parte rodeada tiene que estar en el texto', () => {
    expect(mensajes(con(destacado({ tratamiento: 'rodeado', rodea: '001' })))).toContain(
      'no aparece en el texto',
    );
  });

  test('rodea solo se usa con el tratamiento rodeado', () => {
    expect(mensajes(con(destacado({ rodea: '032' })))).toContain('solo se usa');
  });

  test('centrado solo se usa con el tratamiento manuscrito', () => {
    expect(con(destacado({ tratamiento: 'manuscrito', centrado: true })).success).toBe(true);
    expect(mensajes(con(destacado({ tratamiento: 'marcador', centrado: true })))).toContain(
      '`centrado` solo se usa',
    );
  });
});

describe('adhesivas al margen', () => {
  const con = (...recursos: object[]) => parsear({ titulo: 'X', recursos });

  test('por omisión quedan en la columna', () => {
    const resultado = con(adhesiva('nota'));
    expect(resultado.success && resultado.data.recursos[0]).not.toHaveProperty('lugar');
  });

  test('pueden salir a cualquiera de los dos márgenes', () => {
    for (const lugar of ['columna', 'margen-izquierdo', 'margen-derecho']) {
      expect(con(adhesiva('nota', { lugar })).success, lugar).toBe(true);
    }
    expect(con(adhesiva('nota', { lugar: 'arriba' })).success).toBe(false);
  });

  test('una adhesiva anclada a una imagen no sale al margen', () => {
    const resultado = con(
      imagen('captura'),
      adhesiva('nota', {
        lugar: 'margen-derecho',
        ancla: { recurso: 'captura', posicion: 'abajo-derecha' },
      }),
    );
    expect(mensajes(resultado)).toContain('no sale al margen');
  });

  test('una adhesiva que es parte de una composición no sale al margen', () => {
    const resultado = con(imagen('captura'), adhesiva('nota', { lugar: 'margen-izquierdo' }), {
      id: 'comp',
      tipo: 'composicion',
      variante: 'captura-con-adhesiva',
      elementos: ['captura', 'nota'],
    });
    expect(mensajes(resultado)).toContain('es parte de la composición «comp»: no sale al margen');
  });
});
