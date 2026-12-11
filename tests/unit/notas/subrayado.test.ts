import { describe, expect, test } from 'vitest';
import { dobleIgualSuelto, sinSubrayados, subrayarHtml } from '../../../src/lib/notas/subrayado';

describe('subrayarHtml', () => {
  test('convierte un fragmento entre dobles iguales en una marca de subrayado', () => {
    expect(subrayarHtml('<p>Este es ==mi cuaderno==.</p>')).toBe(
      '<p>Este es <mark data-subrayado>mi cuaderno</mark>.</p>',
    );
  });

  test('admite varios fragmentos en un mismo párrafo', () => {
    expect(subrayarHtml('<p>==uno== y ==dos==</p>')).toBe(
      '<p><mark data-subrayado>uno</mark> y <mark data-subrayado>dos</mark></p>',
    );
  });

  test('admite un fragmento de un solo carácter', () => {
    expect(subrayarHtml('<p>==a==</p>')).toBe('<p><mark data-subrayado>a</mark></p>');
  });

  test('deja como están los fragmentos con espacios en los bordes o vacíos', () => {
    for (const html of ['<p>== así ==</p>', '<p>==así ==</p>', '<p>====</p>', '<p>a == b</p>']) {
      expect(subrayarHtml(html), html).toBe(html);
    }
  });

  test('no cruza etiquetas: un fragmento con cursiva queda como está', () => {
    const html = '<p>==un <em>fragmento</em> mixto==</p>';
    expect(subrayarHtml(html)).toBe(html);
  });

  test('no cruza renglones', () => {
    const html = '<p>==uno\ndos==</p>';
    expect(subrayarHtml(html)).toBe(html);
  });

  test('nunca toca atributos ni bloques de código', () => {
    const atributo = '<p><a href="https://x.dev/?a==b==">enlace</a></p>';
    expect(subrayarHtml(atributo)).toBe(atributo);
    const codigo = '<pre><code>a ==b== c</code></pre><p><code>==x==</code> y ==y==</p>';
    expect(subrayarHtml(codigo)).toBe(
      '<pre><code>a ==b== c</code></pre><p><code>==x==</code> y <mark data-subrayado>y</mark></p>',
    );
  });

  test('no toca un atributo aunque tenga «>» entre comillas', () => {
    const html = '<p><abbr title="a>b ==c== d">x</abbr> y ==z==</p>';
    expect(subrayarHtml(html)).toBe(
      '<p><abbr title="a>b ==c== d">x</abbr> y <mark data-subrayado>z</mark></p>',
    );
  });

  test('no subraya en medio de una palabra ni junto a otro signo igual', () => {
    for (const html of ['<p>a==b y c==d</p>', '<p>===triple===</p>', '<p>canción==x==</p>']) {
      expect(subrayarHtml(html), html).toBe(html);
    }
    expect(subrayarHtml('<p>«==así==»</p>')).toBe('<p>«<mark data-subrayado>así</mark>»</p>');
  });

  test('un HTML sin fragmentos no cambia', () => {
    expect(subrayarHtml('<p>Hola</p>')).toBe('<p>Hola</p>');
    expect(subrayarHtml('')).toBe('');
  });
});

describe('sinSubrayados', () => {
  test('quita las marcas y conserva el texto', () => {
    expect(sinSubrayados('Este es ==mi cuaderno== y ==otro==.')).toBe(
      'Este es mi cuaderno y otro.',
    );
  });
});

describe('dobleIgualSuelto', () => {
  test('encuentra los signos que quedarían a la vista, fuera del código', () => {
    expect(dobleIgualSuelto('<p>==bien== y == mal ==</p>')).toEqual(['y == mal ==']);
    expect(dobleIgualSuelto('<p>==bien==</p><pre><code>a == b</code></pre>')).toEqual([]);
  });
});
