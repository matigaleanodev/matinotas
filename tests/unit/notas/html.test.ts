import { describe, expect, test } from 'vitest';
import { enlacePermitido, problemasDeHtml } from '../../../src/lib/notas/html';

describe('problemasDeHtml', () => {
  test('acepta el HTML que produce el Markdown de una nota', () => {
    const html = [
      '<h2 id="titulo">Título</h2>',
      '<p>Texto con <em>énfasis</em>, <strong>negrita</strong> y <a href="https://a.b/c?d=1&amp;e=2">enlace</a>.</p>',
      '<ul>\n<li>uno</li>\n</ul>',
      '<blockquote>\n<p>cita</p>\n</blockquote>',
      '<pre class="astro-code" style="color:#fff" tabindex="0"><code><span style="color:#ff0000">x &lt;b&gt;</span></code></pre>',
    ].join('\n');
    expect(problemasDeHtml(html)).toEqual([]);
  });

  test.each([
    ['<script>alert(1)</script>', 'etiqueta <script>'],
    ['<img src="x" onerror="alert(1)">', 'etiqueta <img>'],
    ['<p onclick="x()">a</p>', 'atributo «onclick»'],
    ['<iframe src="https://x"></iframe>', 'etiqueta <iframe>'],
    ['<p>a</p><!-- secreto -->', 'comentario HTML'],
    ['<p>a <b>b</b></p>', 'etiqueta <b>'],
    ['<p>a <3 b</p><x', 'mal formado'],
  ])('rechaza %s', (html, motivo) => {
    expect(problemasDeHtml(html).join(' ')).toContain(motivo);
  });

  test('rechaza enlaces con esquemas no permitidos, incluso disfrazados', () => {
    for (const href of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      '&#106;avascript:alert(1)',
      'java&#x73;cript:alert(1)',
      ' javascript:alert(1)',
      'data:text/html,<b>',
      'vbscript:x',
      'file:///etc/passwd',
      '//otro.sitio',
      '/&sol;evil.com',
      '/&bsol;evil.com',
      '/\\evil.com',
      '/&Tab;/evil.com',
      '/&NewLine;/evil.com',
      '/&#9;/evil.com',
      '/&#x2F;evil.com',
      '&amp;#106;avascript:alert(1)',
      '&#0;https://a.b',
      '&#99999999999;https://a.b',
    ]) {
      expect(problemasDeHtml(`<p><a href="${href}">x</a></p>`), href).not.toEqual([]);
    }
  });

  test('rechaza enlaces sin cifrar', () => {
    expect(enlacePermitido('http://a.b')).toBe(false);
  });

  test('rechaza un segundo título principal dentro del cuerpo', () => {
    expect(problemasDeHtml('<h1 id="x">x</h1>')).not.toEqual([]);
  });

  test('admite enlaces https, mailto, anclas y rutas del sitio', () => {
    for (const href of ['https://a.b', 'mailto:a@b.c', '#seccion', '/notas/x/']) {
      expect(enlacePermitido(href), href).toBe(true);
    }
  });
});

describe('problemasDeHtml: HTML de autor', () => {
  test('rechaza un span escrito a mano fuera de un bloque de código', () => {
    const html = '<p><span style="color:#ff0000">texto</span></p>';
    expect(problemasDeHtml(html).join(' ')).toContain('<span> fuera de un bloque de código');
    expect(problemasDeHtml('<p><span>x</span></p>')).not.toEqual([]);
  });

  test('admite los span del resaltado dentro de pre y vuelve a rechazarlos después', () => {
    const codigo = '<pre class="astro-code"><code><span style="color:#fff">x</span></code></pre>';
    expect(problemasDeHtml(codigo)).toEqual([]);
    expect(problemasDeHtml(`${codigo}<p><span>y</span></p>`)).not.toEqual([]);
  });
});

describe('problemasDeHtml: robustez y estilos', () => {
  test('las entidades numéricas fuera de rango no lanzan excepciones', () => {
    for (const href of ['&#99999999999;', '&#x110000;', `&#${'9'.repeat(400)};`, '&#xD800;x']) {
      expect(() => problemasDeHtml(`<a href="${href}">x</a>`), href).not.toThrow();
      expect(problemasDeHtml(`<a href="${href}">x</a>`), href).not.toEqual([]);
    }
  });

  test('las etiquetas heredadas del prototipo no se aceptan ni lanzan excepciones', () => {
    for (const html of ['<constructor>x</constructor>', '<constructor a=b>', '<toString x=1>']) {
      expect(() => problemasDeHtml(html), html).not.toThrow();
      expect(problemasDeHtml(html), html).not.toEqual([]);
    }
  });

  test.each([
    '<span style="position:fixed;inset:0;z-index:9999">x</span>',
    '<span style="background:url(https://evil.test/x)">x</span>',
    '<span style="color:url(https://evil.test/x)">x</span>',
    '<span style="@import url(x)">x</span>',
    '<span style="color:red">x</span>',
    '<pre style="expression(alert(1))">x</pre>',
    '<span style="color:&#117;rl(x)">x</span>',
    '<span class="fixed inset-0">x</span>',
    '<pre class="astro-code fixed">x</pre>',
  ])('rechaza el estilo o la clase %s', (html) => {
    expect(problemasDeHtml(html)).not.toEqual([]);
  });

  test('admite los estilos y clases que emite el resaltado de sintaxis', () => {
    const html =
      '<pre class="astro-code github-dark" style="background-color:#24292e;color:#e1e4e8; overflow-x: auto;" tabindex="0" data-language="ts"><code><span class="line"><span style="color:#F97583">const</span><span style="--shiki-light:#D73A49;--shiki-dark:#F97583;font-style:italic"> x</span></span></code></pre>';
    expect(problemasDeHtml(html)).toEqual([]);
  });
});

describe('problemasDeHtml con entradas hostiles', () => {
  test('resuelve en tiempo lineal entradas que hacen retroceder a una regex', () => {
    const hostil = `<a ${'" !='.repeat(20000)}`;
    const inicio = performance.now();
    expect(problemasDeHtml(hostil)).toContain('marcado HTML mal formado');
    expect(performance.now() - inicio).toBeLessThan(500);
  });
});
