import { describe, expect, test } from 'vitest';
import { enlacePermitido, problemasDeHtml } from '../../../src/lib/notas/html';

describe('problemasDeHtml', () => {
  test('acepta el HTML que produce el Markdown de una nota', () => {
    const html = [
      '<h2 id="titulo">Título</h2>',
      '<p>Texto con <em>énfasis</em>, <strong>negrita</strong> y <a href="https://a.b/c?d=1&amp;e=2">enlace</a>.</p>',
      '<ul>\n<li>uno</li>\n</ul>',
      '<blockquote>\n<p>cita</p>\n</blockquote>',
      '<pre class="astro-code" style="color:#fff" tabindex="0"><code><span style="color:red">x &lt;b&gt;</span></code></pre>',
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
    ]) {
      expect(problemasDeHtml(`<p><a href="${href}">x</a></p>`), href).not.toEqual([]);
    }
  });

  test('admite enlaces https, http, mailto, anclas y rutas del sitio', () => {
    for (const href of ['https://a.b', 'http://a.b', 'mailto:a@b.c', '#seccion', '/notas/x/']) {
      expect(enlacePermitido(href), href).toBe(true);
    }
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
