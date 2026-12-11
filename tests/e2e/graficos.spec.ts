import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Build de verificación: la muestra de catálogo solo existe ahí.
test.use({ baseURL: 'http://127.0.0.1:4322' });
const RUTA = '/verificacion/muestra-catalogo/';

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  return errores;
}

async function desborda(page: Page) {
  return page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
}

test.describe('catálogo de recursos gráficos', () => {
  test('muestra todos los tipos de recurso con su movimiento declarado', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    for (const tipo of ['imagen', 'adhesiva', 'destacado', 'composicion', 'dibujo']) {
      expect(await page.locator(`[data-recurso="${tipo}"]`).count(), tipo).toBeGreaterThan(0);
    }
    expect(await page.locator('[data-movimiento="girar-suave"]').count()).toBeGreaterThan(0);
    expect(await page.locator('[data-movimiento="asentar"]').count()).toBeGreaterThan(0);
    expect(await page.locator('[data-movimiento="marcar"]').count()).toBeGreaterThan(0);
    expect(await page.locator('[data-movimiento="secuencia"]').count()).toBeGreaterThan(0);
    expect(errores).toEqual([]);
  });

  test('las notas adhesivas y los destacados son notas, no complementos', async ({ page }) => {
    await page.goto(RUTA);
    const roles = await page
      .locator('[data-recurso="adhesiva"], [data-recurso="destacado"]')
      .evaluateAll((elementos) => elementos.map((elemento) => elemento.getAttribute('role')));
    expect(roles.length).toBeGreaterThan(0);
    expect(roles.every((rol) => rol === 'note')).toBe(true);
    expect(await page.locator('main aside').count()).toBe(0);
  });

  test('cada imagen con anotaciones se describe con su lista de comentarios', async ({ page }) => {
    await page.goto(RUTA);
    const imagenes = page.locator('img[aria-describedby]');
    expect(await imagenes.count()).toBeGreaterThan(0);
    for (const imagen of await imagenes.all()) {
      const id = await imagen.getAttribute('aria-describedby');
      const lista = page.locator(`[id="${id}"]`);
      await expect(lista).toHaveCount(1);
      expect(await lista.locator('li').count()).toBeGreaterThan(0);
    }
  });

  test('solo la primera imagen se carga sin diferir', async ({ page }) => {
    await page.goto(RUTA);
    const cargas = await page
      .locator('main img')
      .evaluateAll((imgs) => imgs.map((img) => img.getAttribute('loading')));
    expect(cargas[0]).toBe('eager');
    expect(cargas.slice(1).every((carga) => carga === 'lazy')).toBe(true);
  });

  test('los comentarios al margen no se superponen y quedan dentro de la ventana', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    const figura = page.locator('figure[data-recurso="imagen"]', {
      has: page.locator('li[data-lado="derecha"]'),
    });
    const lista = figura.first().locator('li[data-lado="derecha"]');
    const cajas = [];
    for (const comentario of await lista.all()) {
      await comentario.scrollIntoViewIfNeeded();
      cajas.push(await comentario.boundingBox());
    }
    expect(cajas.length).toBeGreaterThan(1);
    const ordenadas = cajas.filter(Boolean).sort((a, b) => a!.y - b!.y);
    for (let i = 1; i < ordenadas.length; i++) {
      expect(ordenadas[i]!.y).toBeGreaterThanOrEqual(
        ordenadas[i - 1]!.y + ordenadas[i - 1]!.height,
      );
    }
    for (const caja of ordenadas) expect(caja!.x + caja!.width).toBeLessThanOrEqual(1440);
    expect(await desborda(page)).toBe(false);
  });

  test('la flecha de un comentario apilado baja del punto a su comentario', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    const flechas = page.locator('.caja-flecha.ancha[data-apilada]');
    expect(await flechas.count()).toBeGreaterThan(0);
    for (const flecha of await flechas.all()) {
      await flecha.scrollIntoViewIfNeeded();
      const indice = await flecha.getAttribute('data-anotacion');
      const figura = flecha.locator('xpath=ancestor::figure[1]');
      const marca = (await figura.locator(`.marca[data-anotacion="${indice}"]`).boundingBox())!;
      const texto = (await figura.locator(`li[data-anotacion="${indice}"]`).boundingBox())!;
      const caja = (await flecha.boundingBox())!;
      // La punta nace en el punto y la cola llega a la altura de la primera línea del texto.
      expect(Math.abs(caja.y - (marca.y + marca.height / 2))).toBeLessThanOrEqual(2);
      expect(caja.y + caja.height).toBeGreaterThanOrEqual(texto.y);
      expect(caja.y + caja.height).toBeLessThanOrEqual(texto.y + texto.height);
      // La cola termina antes del texto y no pisa su numeración.
      expect(caja.x + caja.width).toBeLessThanOrEqual(texto.x);
    }
  });

  test('con una tipografía de reemplazo más ancha los comentarios laterales no se superponen', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route(/\.(ttf|woff2?)(\?|$)/, (ruta) => ruta.abort());
    await page.goto(RUTA);
    await page.addStyleTag({
      content: '.anotaciones li { font-family: "DejaVu Sans", sans-serif !important; }',
    });
    for (const lado of ['derecha', 'izquierda']) {
      const cajas = await page
        .locator(`figure[data-recurso="imagen"]:not([data-compacta]) li[data-lado="${lado}"]`)
        .evaluateAll((lis) =>
          lis.map((li) => li.getBoundingClientRect()).map((r) => [r.top, r.bottom]),
        );
      cajas.sort((a, b) => a[0]! - b[0]!);
      for (let i = 1; i < cajas.length; i++) {
        expect(cajas[i]![0]).toBeGreaterThanOrEqual(cajas[i - 1]![1]! - 1);
      }
    }
  });

  for (const ancho of [320, 390, 768, 1024, 1440]) {
    test(`no desborda horizontalmente a ${ancho}px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(RUTA);
      expect(await desborda(page)).toBe(false);
    });
  }

  test('en pantallas angostas los comentarios múltiples se numeran y siguen el flujo', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(RUTA);
    const numeros = page.locator('li[data-numero]');
    expect(await numeros.count()).toBeGreaterThan(1);
    const posicion = await numeros.first().evaluate((li) => getComputedStyle(li).position);
    expect(['static', 'relative']).toContain(posicion);
  });

  test('sin JavaScript se lee todo el contenido', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexto.newPage();
    await page.goto(`http://127.0.0.1:4322${RUTA}`);
    for (const selector of [
      'figure[data-recurso="imagen"]',
      '[data-recurso="composicion"]',
      '.anotaciones li',
      '[data-recurso="adhesiva"]',
      '[data-recurso="destacado"]',
    ]) {
      for (const elemento of await page.locator(selector).all()) {
        await expect(elemento).toBeVisible();
        expect(await elemento.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      }
    }
    await contexto.close();
  });
});

test.describe('movimiento', () => {
  test('con movimiento reducido no anima ni deja estilos en línea', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'reducido');
    await page.mouse.wheel(0, 4000);
    expect(await page.locator('[data-movimiento-estado]').count()).toBe(0);
    const enLinea = await page
      .locator('[data-recurso][data-movimiento]')
      .evaluateAll((elementos) =>
        elementos.filter((el) =>
          /opacity|transform|clip-path/.test(el.getAttribute('style') ?? ''),
        ),
      );
    expect(enLinea).toHaveLength(0);
  });

  test('con movimiento activo los elementos llegan a su posición final sin mover el diseño', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(RUTA);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');

    const alturaAntes = await page.evaluate(() => document.documentElement.scrollHeight);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 500) {
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(120);
    }
    await expect
      .poll(() => page.locator('[data-movimiento-estado="pendiente"]').count(), { timeout: 8000 })
      .toBe(0);
    expect(await page.locator('[data-movimiento-estado="completo"]').count()).toBeGreaterThan(0);
    const alturaDespues = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(alturaDespues).toBe(alturaAntes);
    expect(await desborda(page)).toBe(false);

    const residuos = await page
      .locator('[data-recurso][data-movimiento]')
      .evaluateAll((elementos) =>
        elementos.filter((el) =>
          /opacity|transform|clip-path/.test(el.getAttribute('style') ?? ''),
        ),
      );
    expect(residuos).toHaveLength(0);
  });

  test('al desmontar la página se revierten estados y estilos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(RUTA);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    await page.evaluate(() => document.dispatchEvent(new Event('astro:before-swap')));
    await expect(page.locator('html')).not.toHaveAttribute('data-movimiento', /.+/);
    expect(await page.locator('[data-movimiento-estado]').count()).toBe(0);
    expect(await page.locator('[style*="clip-path"]').count()).toBe(0);
    expect(await page.locator('[data-recurso][style*="opacity"]').count()).toBe(0);
    expect(await page.locator('[data-recurso][style*="transform"]').count()).toBe(0);
  });

  test('si el script de movimiento no carga, el contenido se lee igual', async ({ page }) => {
    await page.route(/gsap|scrolltrigger/i, (ruta) => ruta.abort());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(RUTA);
    for (const selector of ['figure[data-recurso="imagen"]', '[data-recurso="adhesiva"]']) {
      for (const elemento of await page.locator(selector).all()) {
        await elemento.scrollIntoViewIfNeeded();
        expect(await elemento.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      }
    }
  });

  test('mientras GSAP carga los recursos animados no se ven enteros y después sí', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.route(/_astro\/.*\.js/, async (ruta) => {
      await new Promise((resolver) => setTimeout(resolver, 1200));
      await ruta.continue();
    });
    await page.goto(RUTA, { waitUntil: 'commit' });
    const adhesiva = page.locator('[data-recurso="adhesiva"][data-movimiento]').first();
    await adhesiva.waitFor({ state: 'attached' });
    await expect(page.locator('html')).toHaveClass(/espera-movimiento/);
    expect(await adhesiva.evaluate((el) => getComputedStyle(el).opacity)).toBe('0');
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    await expect(page.locator('html')).not.toHaveClass(/espera-movimiento/);
    await adhesiva.scrollIntoViewIfNeeded();
    await expect.poll(() => adhesiva.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
  });

  test('con movimiento reducido no se oculta nada mientras carga la página', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    await expect(page.locator('html')).not.toHaveClass(/espera-movimiento/);
  });

  test('con 4 anotaciones laterales ningún comentario pisa el pie ni el texto siguiente', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    for (const figura of await page
      .locator('figure[data-recurso="imagen"]:not([data-compacta])')
      .all()) {
      const comentarios = figura.locator('li');
      const pie = figura.locator('figcaption');
      if ((await comentarios.count()) === 0 || (await pie.count()) === 0) continue;
      const cajaPie = await pie.boundingBox();
      for (const li of await comentarios.all()) {
        if ((await li.evaluate((el) => getComputedStyle(el).position)) !== 'absolute') continue;
        const caja = await li.boundingBox();
        const lado = await li.getAttribute('data-lado');
        if (lado === 'derecha' || lado === 'izquierda') {
          expect(caja!.y + caja!.height).toBeLessThanOrEqual(cajaPie!.y + 1);
        }
      }
    }
  });

  test('el desplazamiento nativo y el teclado siguen funcionando', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(RUTA);
    await page.keyboard.press('PageDown');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    const trampas = await page.evaluate(
      () => document.querySelectorAll('[tabindex]:not([tabindex="-1"])').length,
    );
    expect(trampas).toBe(0);
  });

  test('los recursos con GSAP no cargan el script en páginas sin recursos animados', async ({
    page,
  }) => {
    const peticiones: string[] = [];
    page.on('request', (peticion) => peticiones.push(peticion.url()));
    await page.goto('/verificacion/');
    expect(peticiones.filter((url) => /gsap/i.test(url))).toHaveLength(0);
  });
});

test.describe('dibujos, subrayados y márgenes', () => {
  test('cada dibujo es una imagen con su descripción y sus rótulos visibles', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    const dibujos = page.locator('[data-recurso="dibujo"]');
    expect(await dibujos.count()).toBe(4);
    for (const dibujo of await dibujos.all()) {
      const lamina = dibujo.getByRole('img');
      await expect(lamina).toHaveAccessibleName(/Dibujo de muestra/);
      await expect(dibujo.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    }
    await expect(page.getByRole('img', { name: /disco con el número 001/ })).toBeVisible();
    await expect(page.locator('[data-dibujo="disco"] text').first()).toHaveText('001');
  });

  test('con movimiento reducido los dibujos y subrayados se ven completos', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    await page.mouse.wheel(0, 6000);
    const ocultos = await page.locator('[data-paso], [data-trazo]').evaluateAll((trazos) =>
      trazos.filter((el) => {
        const estilo = getComputedStyle(el);
        return Number(estilo.opacity) < 1 || Number.parseFloat(estilo.strokeDashoffset) > 0;
      }),
    );
    expect(ocultos).toHaveLength(0);
    const marcas = page.locator('mark[data-subrayado]');
    expect(await marcas.count()).toBe(2);
    for (const marca of await marcas.all()) {
      expect(await marca.evaluate((el) => getComputedStyle(el).getPropertyValue('--barrido'))).toBe(
        '100%',
      );
    }
  });

  test('sin JavaScript los dibujos, subrayados y destacados nuevos se ven', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexto.newPage();
    await page.goto(`http://127.0.0.1:4322${RUTA}`);
    for (const selector of [
      '[data-recurso="dibujo"]',
      'mark[data-subrayado]',
      '[data-tratamiento="manuscrito"]',
      '[data-tratamiento="rodeado"]',
      '.adhesiva[data-lugar]',
    ]) {
      for (const elemento of await page.locator(selector).all()) {
        await expect(elemento, selector).toBeVisible();
      }
    }
    await expect(page.locator('[data-tratamiento="rodeado"] .rodeado')).toHaveText('001');
    await contexto.close();
  });

  test('con movimiento un dibujo «recorrer» llega al final sin errores y vuelve atrás', async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(RUTA);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    const caminata = page.locator('[data-dibujo="caminata"]');
    const ultimoTrazo = caminata.locator('[data-paso="trazo"]').last();
    const desplazamiento = () =>
      ultimoTrazo.evaluate((el) => Number(getComputedStyle(el).strokeDashoffset.replace('px', '')));
    await caminata.scrollIntoViewIfNeeded();
    // Pasar de largo el dibujo completa la línea de tiempo: ahí GSAP termina sus tweens.
    await page.evaluate(() =>
      window.scrollTo(
        0,
        document.querySelector('[data-dibujo="caminata"]')!.getBoundingClientRect().bottom +
          window.scrollY,
      ),
    );
    await expect.poll(desplazamiento, { timeout: 5000 }).toBeLessThan(0.001);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(desplazamiento, { timeout: 5000 }).toBeGreaterThan(0.5);
    expect(errores).toEqual([]);
  });

  test('con movimiento un dibujo «construir» termina completo', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto(RUTA);
    await expect(page.locator('html')).toHaveAttribute('data-movimiento', 'activo');
    const disco = page.locator('[data-dibujo="disco"]');
    await disco.scrollIntoViewIfNeeded();
    await expect(disco).toHaveAttribute('data-movimiento-estado', 'completo', { timeout: 8000 });
    // GSAP puede dejar `transform-origin` en un SVG: se mira cómo quedó cada parte, no su estilo.
    const pendientes = await disco.locator('[data-paso]').evaluateAll(
      (partes) =>
        partes.filter((el) => {
          const estilo = getComputedStyle(el);
          const oculto = Number(estilo.strokeDashoffset.replace('px', '')) > 0.001;
          return (
            estilo.opacity !== '1' ||
            oculto ||
            (estilo.transform !== 'none' && estilo.transform !== 'matrix(1, 0, 0, 1, 0, 0)')
          );
        }).length,
    );
    expect(pendientes).toBe(0);
  });

  test('las adhesivas al margen salen de la columna solo en escritorio ancho', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const derecha = page.locator('.adhesiva[data-lugar="margen-derecho"]');
    const parrafo = page.locator('.cuerpo-nota > p', { hasText: 'sale al margen derecho' });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(RUTA);
    const columna = (await parrafo.boundingBox())!;
    expect((await derecha.boundingBox())!.x).toBeGreaterThan(columna.x + columna.width);
    expect(await desborda(page)).toBe(false);

    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto(RUTA);
    const angosta = (await parrafo.boundingBox())!;
    const caja = (await derecha.boundingBox())!;
    expect(caja.x + caja.width).toBeLessThanOrEqual(angosta.x + angosta.width + 1);
  });
});
