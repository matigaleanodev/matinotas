import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Build de verificación: incluye la vista técnica y las muestras, con las reglas de producción.
test.use({ baseURL: 'http://127.0.0.1:4322' });

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  return errores;
}

async function imagenesCargadas(page: Page) {
  const imagenes = page.locator('main img');
  const total = await imagenes.count();
  for (let indice = 0; indice < total; indice++) {
    await imagenes.nth(indice).scrollIntoViewIfNeeded();
    await expect
      .poll(() => imagenes.nth(indice).evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }
  return total;
}

test.describe('colección', () => {
  test('el índice lista solo las notas publicadas', async ({ page }) => {
    const errores = vigilarErrores(page);
    const respuesta = await page.goto('/verificacion/');
    expect(respuesta?.ok()).toBe(true);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    // Las tres muestras publicadas están; el resto de las filas pueden ser notas reales
    // publicadas, pero ninguna puede ser un borrador ni una pendiente.
    const filas = page.locator('tbody tr');
    const ids = await page.locator('[data-nota]').allTextContents();
    for (const id of ['muestra-reflexion-breve', 'muestra-daywave', 'muestra-ideas-a-medias']) {
      expect(
        ids.some((texto) => texto.includes(id)),
        id,
      ).toBe(true);
    }
    expect(ids.some((texto) => /muestra-borrador|muestra-pendiente/.test(texto))).toBe(false);
    for (const fila of await filas.all()) {
      await expect(fila.locator('td').nth(2)).toHaveText('sí');
    }
    expect(errores).toEqual([]);
  });

  test('los borradores y las pendientes no tienen ruta ni aparecen en ninguna página', async ({
    page,
  }) => {
    for (const id of ['muestra-borrador', 'muestra-pendiente']) {
      const respuesta = await page.goto(`/verificacion/${id}/`);
      expect(respuesta?.status()).toBe(404);
    }
    for (const ruta of ['/verificacion/', '/verificacion/muestra-daywave/']) {
      await page.goto(ruta);
      await expect(page.locator('body')).not.toContainText(/centinela/i);
    }
  });
});

test.describe('muestras', () => {
  test('A: una nota breve se lee sin recursos gráficos', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/verificacion/muestra-reflexion-breve/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Lo que no entra en una captura' }),
    ).toBeVisible();
    await expect(page.locator('.cuerpo-nota p')).toHaveCount(3);
    await expect(page.locator('[data-recurso]')).toHaveCount(0);
    await expect(page.locator('[data-resumen]')).toContainText('Una captura de pantalla guarda');
    expect(errores).toEqual([]);
  });

  test('B: una nota extensa combina texto, capturas, adhesiva, anotación y relación', async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto('/verificacion/muestra-daywave/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Daywave, una canción al día');
    await expect(page.locator('.cuerpo-nota h2')).toHaveText([
      'Una canción por día',
      'El historial',
    ]);
    expect(await imagenesCargadas(page)).toBe(2);
    await expect(page.locator('figcaption')).toHaveCount(2);

    const composicion = page.locator('[data-recurso="composicion"]');
    await expect(composicion).toHaveAttribute('data-variante', 'captura-con-adhesiva');
    // El orden del DOM es el orden de lectura: captura, su anotación y después la adhesiva.
    const orden = await composicion
      .locator('[data-recurso]')
      .evaluateAll((nodos) => nodos.map((nodo) => nodo.getAttribute('data-recurso')));
    expect(orden).toEqual(['imagen', 'adhesiva']);
    await expect(composicion.locator('.anotaciones li')).toHaveText('el mensaje central');
    await expect(composicion.locator('.adhesiva')).toHaveAttribute('data-color', 'amarillo');
    await expect(composicion.locator('.adhesiva')).toHaveAttribute(
      'data-posicion',
      'abajo-derecha',
    );
    await expect(page.locator('[data-recurso="destacado"]')).toHaveText(
      'Una sola canción deja espacio para escuchar.',
    );

    await expect(page.locator('[data-etiquetas] li')).toHaveText([
      'Música',
      'Proceso creativo',
      'Contenido de prueba',
    ]);
    await page.getByRole('link', { name: 'Lo que no entra en una captura' }).click();
    await expect(page).toHaveURL(/muestra-reflexion-breve\/$/);
    expect(errores).toEqual([]);
  });

  test('C: una idea expresiva usa los mismos recursos con variantes distintas', async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto('/verificacion/muestra-ideas-a-medias/');
    expect(await imagenesCargadas(page)).toBe(1);
    await expect(page.locator('[data-recurso="imagen"]')).toHaveAttribute('data-formato', 'boceto');
    await expect(page.locator('.adhesiva')).toHaveAttribute('data-color', 'rosa');
    await expect(page.locator('.adhesiva')).toHaveAttribute('data-inclinacion', 'derecha');
    await expect(page.locator('[data-recurso="destacado"]')).toHaveAttribute(
      'data-tratamiento',
      'recorte',
    );
    await expect(page.locator('[data-relacionadas] a')).toHaveText('Daywave, una canción al día');
    expect(errores).toEqual([]);
  });
});

test.describe('comportamiento responsive de las anotaciones', () => {
  test('en escritorio ancho el comentario sale al margen de la captura', async ({ page }) => {
    for (const ancho of [1280, 1440]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto('/verificacion/muestra-daywave/');
      const imagen = page.locator('.lienzo img').first();
      const comentario = page.locator('.anotaciones li').first();
      await imagen.scrollIntoViewIfNeeded();
      const cajaImagen = await imagen.boundingBox();
      const cajaComentario = await comentario.boundingBox();
      expect(cajaComentario!.x, `${ancho}px`).toBeGreaterThanOrEqual(
        cajaImagen!.x + cajaImagen!.width,
      );
    }
  });

  test('ningún ancho de pantalla desborda horizontalmente', async ({ page }) => {
    for (const ancho of [320, 375, 768, 1023, 1024, 1100, 1215, 1216, 1280, 1440]) {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto('/verificacion/muestra-daywave/');
      const desborda = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(desborda, `${ancho}px`).toBe(false);
    }
  });

  test('en móvil el comentario pasa bajo la captura sin desbordar la pantalla', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/verificacion/muestra-daywave/');
    const imagen = page.locator('.lienzo img').first();
    const comentario = page.locator('.anotaciones li').first();
    await imagen.scrollIntoViewIfNeeded();
    const cajaImagen = await imagen.boundingBox();
    const cajaComentario = await comentario.boundingBox();
    expect(cajaComentario!.y).toBeGreaterThanOrEqual(cajaImagen!.y + cajaImagen!.height);
    const desborda = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(desborda).toBe(false);
  });
});

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('el contenido y los recursos se leen completos', async ({ page }) => {
    await page.goto('/verificacion/muestra-daywave/');
    await expect(page.locator('.anotaciones li')).toBeVisible();
    await expect(page.locator('.adhesiva')).toBeVisible();
    await expect(page.locator('figure img').first()).toBeVisible();
  });
});
