import { describe, expect, test } from 'vitest';
import { adhesiva, imagen, mensajes, parsear } from './fabrica';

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
