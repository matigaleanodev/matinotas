import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { NOTAS_REALES } from './notas-reales';

// `dist/` (4321) es el sitio público, con las notas reales. `dist-verificacion/` (4322) les suma
// las muestras y las vistas previas con contenido provisional.
const VERIFICACION = 'http://127.0.0.1:4322';
const PREVIA = `${VERIFICACION}/verificacion/portada`;
const ANCHOS = [320, 390, 640, 768, 900, 1024, 1440];
const ESCENARIOS = ['completa', 'sin-notas', 'una-nota', 'sin-destacadas', 'extremos'];

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  return errores;
}

const idsDe = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((nodos) => nodos.map((n) => n.getAttribute('data-nota')));

/** Recorre la página para disparar lo que entra al desplazarse. */
async function recorrer(page: Page) {
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y <= alto; y += 300) {
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(40);
  }
}

/** Elementos animables que quedaron ocultos o a medio camino. */
const ocultos = (page: Page) =>
  page
    .locator('[data-recurso]')
    .evaluateAll((nodos) => nodos.filter((n) => getComputedStyle(n).opacity !== '1').length);

const trazoDelTitulo = (page: Page) =>
  page
    .locator('h1 [data-trazo="tinta"]')
    .evaluate((trazo) => Number.parseFloat(getComputedStyle(trazo).strokeDashoffset));

test.describe('portada pública', () => {
  test('presenta el cuaderno con las notas reales, sin muestras ni avisos', async ({ page }) => {
    const errores = vigilarErrores(page);
    const respuesta = await page.goto('/');
    expect(respuesta?.ok()).toBe(true);
    await expect(page).toHaveTitle(/Matinotas/);
    await expect(page.getByRole('heading', { level: 1, name: 'Matinotas' })).toBeVisible();
    await expect(page.getByText('Cuaderno creativo', { exact: true })).toBeVisible();
    // Las destacadas (hasta tres) o, sin ninguna, la más nueva; después, hasta cuatro recientes.
    const marcadas = NOTAS_REALES.filter((nota) => nota.destacada).slice(0, 3);
    const principales = marcadas.length > 0 ? marcadas : NOTAS_REALES.slice(0, 1);
    const recientes = NOTAS_REALES.filter((nota) => !principales.includes(nota)).slice(0, 4);
    expect(await idsDe(page, 'article[data-nota]')).toEqual(principales.map(({ id }) => id));
    expect(await idsDe(page, '[data-recientes] li')).toEqual(recientes.map(({ id }) => id));
    await expect(page.getByRole('link', { name: 'Ver todas las notas' })).toHaveAttribute(
      'href',
      '/notas/',
    );
    await expect(page.getByRole('link', { name: 'Recorrer las notas' })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'La primera nota se está escribiendo' }),
    ).toHaveCount(0);
    await expect(page.locator('[data-aviso-provisional]')).toHaveCount(0);
    await expect(page.locator('[data-nota^="muestra-"], [data-nota^="prueba-"]')).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test('sin notas publicadas dice que la primera está en camino', async ({ page }) => {
    await page.goto(`${PREVIA}/sin-notas/`);
    await expect(
      page.getByRole('heading', { name: 'La primera nota se está escribiendo' }),
    ).toBeVisible();
    await expect(page.locator('article, [data-recientes]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Ver todas las notas' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Recorrer las notas' })).toHaveCount(0);
  });

  test('la navegación tiene dos destinos válidos y marca el actual', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Principal' });
    await expect(nav.getByRole('link')).toHaveText(['Portada', 'Notas']);
    await expect(nav.getByRole('link', { name: 'Portada' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await nav.getByRole('link', { name: 'Notas' }).click();
    await expect(page).toHaveURL(/\/notas\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Notas' })).toBeVisible();
    await expect(nav.getByRole('link', { name: 'Notas' })).toHaveAttribute('aria-current', 'page');
    await page.getByRole('link', { name: 'Matías Galeano' }).click();
    await expect(page).toHaveURL(/:4321\/$/);
    expect(errores).toEqual([]);
  });

  test('todos los enlaces internos responden', async ({ page, request }) => {
    for (const ruta of ['/', '/notas/']) {
      await page.goto(ruta);
      const destinos = await page
        .locator('a[href]:not([href^="https:"])')
        .evaluateAll((enlaces) => enlaces.map((a) => a.getAttribute('href') ?? ''));
      for (const destino of destinos) {
        if (destino.startsWith('#')) await expect(page.locator(destino)).toHaveCount(1);
        else expect((await request.get(destino)).ok(), destino).toBe(true);
      }
    }
  });

  test('se recorre con teclado y el foco se ve', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const saltar = page.getByRole('link', { name: 'Saltar al contenido' });
    await expect(saltar).toBeFocused();
    await expect(saltar).toBeInViewport();
    await page.keyboard.press('Tab');
    const primero = page.getByRole('link', { name: 'Portada' }).first();
    await expect(primero).toBeFocused();
    await expect(primero).toHaveCSS('outline-style', 'solid');
  });
});

test.describe('portada con publicaciones (vista previa)', () => {
  test('está identificada como provisional y no se indexa', async ({ page }) => {
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('[data-aviso-provisional]')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('las tres destacadas ocupan posiciones con tratamientos distintos', async ({ page }) => {
    await page.goto(`${PREVIA}/completa/`);
    expect(await idsDe(page, 'article[data-nota]')).toEqual([
      'prueba-captura',
      'prueba-app',
      'prueba-musica',
    ]);
    await expect(page.locator('article[data-nota]').nth(0)).toHaveAttribute(
      'data-tratamiento',
      'recorte',
    );
    await expect(page.locator('article[data-nota]').nth(1)).toHaveAttribute(
      'data-tratamiento',
      'liviana',
    );
    await expect(page.locator('article[data-nota]').nth(2)).toHaveAttribute(
      'data-tratamiento',
      'estampa',
    );
  });

  test('las recientes van de la más nueva a la más vieja, sin repetir y con tope', async ({
    page,
  }) => {
    await page.goto(`${PREVIA}/completa/`);
    expect(await idsDe(page, '[data-recientes] li')).toEqual([
      'prueba-ia',
      'prueba-largo',
      'prueba-corto',
      'prueba-historial',
    ]);
    await expect(page.getByRole('link', { name: 'Ver todas las notas' })).toHaveAttribute(
      'href',
      '/notas/',
    );
  });

  test('las notas provisionales no tienen página: sus títulos no son enlaces', async ({ page }) => {
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('h3 a')).toHaveCount(0);
  });

  test('sin destacadas encabeza la más reciente', async ({ page }) => {
    await page.goto(`${PREVIA}/sin-destacadas/`);
    expect(await idsDe(page, 'article[data-nota]')).toEqual(['prueba-ia']);
  });

  test('una nota sin imagen, resumen ni etiquetas se muestra igual', async ({ page }) => {
    await page.goto(`${PREVIA}/extremos/`);
    const minima = page.locator('article[data-nota="prueba-extremo-minima"]');
    await expect(minima.getByRole('heading', { name: 'Sí' })).toBeVisible();
    await expect(minima.locator('img, .resumen, .temas, .adhesiva')).toHaveCount(0);
  });

  test('la portada real lee la colección y deja afuera los borradores', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(`${VERIFICACION}/`);
    // Las destacadas más nuevas primero: la nota real (10/12) y después la muestra (9/12).
    await expect(page.locator('article[data-nota="un-lugar-para-mis-ideas"]')).toHaveAttribute(
      'data-tratamiento',
      'recorte',
    );
    await expect(page.locator('article[data-nota="muestra-daywave"]')).toHaveAttribute(
      'data-tratamiento',
      'liviana',
    );
    await expect(page.locator('[data-nota*="borrador"], [data-nota*="pendiente"]')).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test('los encabezados siguen un orden sin saltos y las imágenes tienen alternativa', async ({
    page,
  }) => {
    await page.goto(`${PREVIA}/completa/`);
    const niveles = await page
      .locator('h1, h2, h3, h4')
      .evaluateAll((titulos) => titulos.map((t) => Number(t.tagName[1])));
    expect(niveles.filter((n) => n === 1)).toHaveLength(1);
    niveles.reduce((anterior, nivel) => {
      expect(nivel - anterior).toBeLessThanOrEqual(1);
      return nivel;
    }, 0);
    await expect(page.locator('img:not([alt])')).toHaveCount(0);
    await expect(page.getByRole('main')).toHaveCount(1);
  });
});

test.describe('responsive', () => {
  for (const escenario of ESCENARIOS) {
    test(`«${escenario}» no desborda en ningún ancho`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const ancho of ANCHOS) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${PREVIA}/${escenario}/`);
        const sobra = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(sobra, `${ancho} px`).toBe(0);
        await expect(page.getByRole('navigation', { name: 'Principal' })).toBeInViewport();
      }
    });
  }

  test('ninguna adhesiva tapa la descripción, con ni sin notas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const escenario of ESCENARIOS) {
      for (const ancho of [...ANCHOS, 660, 680, 1280]) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${PREVIA}/${escenario}/`);
        const intro = await page.locator('.intro').boundingBox();
        const boceto = await page.locator('.zona-boceto .adhesiva').boundingBox();
        const separadas =
          boceto!.y >= intro!.y + intro!.height - 2 || boceto!.x >= intro!.x + intro!.width - 2;
        expect(separadas, `${escenario} a ${ancho} px`).toBe(true);
      }
    }
  });

  test('con la letra del navegador agrandada el título no se corta', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const ancho of [320, 390]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(`${PREVIA}/completa/`);
      await page.addStyleTag({ content: 'html { font-size: 32px }' });
      const titulo = await page.getByRole('heading', { level: 1 }).boundingBox();
      expect(titulo!.x + titulo!.width, `${ancho} px`).toBeLessThanOrEqual(ancho);
    }
  });

  test('«Recorrer las notas» deja a la vista las dos primeras', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${PREVIA}/completa/`);
    await page.getByRole('link', { name: 'Recorrer las notas' }).click();
    for (const posicion of [0, 1]) {
      await expect(page.locator('article h3').nth(posicion)).toBeInViewport({ ratio: 0.99 });
    }
  });

  test('las adhesivas no tapan el texto de las notas', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const ancho of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(`${PREVIA}/extremos/`);
      const choques = await page.locator('article[data-nota]').evaluateAll((notas) =>
        notas.flatMap((nota) => {
          const adhesiva = nota.querySelector('.adhesiva')?.getBoundingClientRect();
          if (!adhesiva) return [];
          return [...nota.querySelectorAll('h3, .resumen, .datos')]
            .filter((texto) => {
              const caja = texto.getBoundingClientRect();
              // 4 px de tolerancia: las cajas de piezas torcidas son algo mayores que ellas.
              return (
                adhesiva.top < caja.bottom - 4 &&
                adhesiva.bottom > caja.top + 4 &&
                adhesiva.left < caja.right - 4 &&
                adhesiva.right > caja.left + 4
              );
            })
            .map(() => nota.getAttribute('data-nota'));
        }),
      );
      expect(choques, `${ancho} px`).toEqual([]);
    }
  });
});

test.describe('movimiento', () => {
  test('la entrada dibuja el subrayado y termina con todo visible', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    // El título no espera a ninguna animación.
    await expect(page.getByRole('heading', { level: 1 })).toHaveCSS('opacity', '1');
    await expect(page.locator('h1 .subrayado')).toHaveAttribute(
      'data-movimiento-estado',
      'completo',
    );
    expect(await trazoDelTitulo(page)).toBe(0);
    await recorrer(page);
    await expect.poll(() => ocultos(page)).toBe(0);
    expect(errores).toEqual([]);
  });

  /** Elementos animables ocultos entre los que ya están dentro de la ventana o por encima. */
  const ocultosYaVistos = (page: Page) =>
    page
      .locator('[data-recurso]')
      .evaluateAll(
        (nodos) =>
          nodos.filter(
            (n) =>
              n.getBoundingClientRect().top < window.innerHeight * 0.7 &&
              getComputedStyle(n).opacity !== '1',
          ).length,
      );

  test('al recargar o volver a mitad de página no queda oculto lo ya visto', async ({ page }) => {
    await page.goto(`${PREVIA}/completa/`);
    await page.mouse.wheel(0, 900);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    await expect.poll(() => ocultosYaVistos(page)).toBe(0);
    await page.goto(`${VERIFICACION}/notas/`);
    await page.goBack();
    await expect.poll(() => ocultosYaVistos(page)).toBe(0);
  });

  test('la entrada ordena los gestos: subrayado, anotación y adhesiva', async ({ page }) => {
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    const retrasos = await page
      .locator('.composicion-portada > :is(.zona-apertura, .zona-boceto) [data-recurso]')
      .evaluateAll((nodos) =>
        nodos.map((n) => [
          n.getAttribute('data-recurso'),
          Number(n.closest('[data-retraso]')?.getAttribute('data-retraso')),
        ]),
      );
    expect(retrasos).toEqual([
      ['comentario', 0.7],
      ['subrayado', 0.15],
      ['adhesiva', 1],
    ]);
    // A mitad de la secuencia el subrayado ya terminó y la adhesiva todavía no.
    const boceto = page.locator('.zona-boceto .adhesiva');
    await expect(page.locator('h1 .subrayado')).toHaveAttribute(
      'data-movimiento-estado',
      'completo',
    );
    await expect(boceto).toHaveAttribute('data-movimiento-estado', 'pendiente');
    await expect(boceto).toHaveAttribute('data-movimiento-estado', 'completo');
  });

  test('al imprimir todo está visible aunque no se haya recorrido', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    await page.emulateMedia({ media: 'print' });
    expect(await ocultos(page)).toBe(0);
  });

  test('la adhesiva con dibujo está en el laboratorio', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${VERIFICACION}/verificacion/laboratorio/`);
    const adhesiva = page.locator('[data-rejilla="dibujo"] .adhesiva');
    await expect(adhesiva.locator('.dibujo img')).toBeVisible();
    await expect(adhesiva).toContainText('un boceto y una frase');
  });

  test('la línea de margen avanza con el desplazamiento', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    const margen = () =>
      page
        .locator('[data-trazo="margen"]')
        .evaluate((t) => Number.parseFloat(getComputedStyle(t).strokeDashoffset));
    expect(await margen()).toBeGreaterThan(0.9);
    await page.locator('footer').scrollIntoViewIfNeeded();
    await expect.poll(margen).toBeLessThan(0.05);
  });

  test('con movimiento reducido todo aparece en su estado final', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`${PREVIA}/completa/`);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'reducido');
    expect(await ocultos(page)).toBe(0);
    expect(await trazoDelTitulo(page)).toBe(0);
  });

  test.describe('sin JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('la portada se lee completa y se puede navegar', async ({ page }) => {
      await page.goto(`${PREVIA}/completa/`);
      expect(await ocultos(page)).toBe(0);
      expect(await trazoDelTitulo(page)).toBe(0);
      await expect(page.locator('article[data-nota]')).toHaveCount(3);
      await expect(page.locator('[data-recientes] li')).toHaveCount(4);
      await page.getByRole('link', { name: 'Ver todas las notas' }).click();
      await expect(page).toHaveURL(/\/notas\/$/);
    });
  });
});
