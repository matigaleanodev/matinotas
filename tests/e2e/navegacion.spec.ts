import { expect, test } from '@playwright/test';

const PAGINAS = [
  '/',
  '/notas/',
  '/notas/un-lugar-para-mis-ideas/',
  '/notas/una-cancion-por-dia/',
  '/notas/disenar-tambien-es-descartar/',
  // Cualquier dirección inexistente muestra la página 404 del sitio.
  '/no-existe/',
];

const REDES = [
  ['Portfolio', 'https://matiasgaleano.dev'],
  ['GitHub', 'https://github.com/matigaleanodev'],
  ['LinkedIn', 'https://www.linkedin.com/in/matigaleanodev/'],
] as const;

for (const ruta of PAGINAS) {
  test(`el pie de ${ruta} enlaza exactamente los tres perfiles`, async ({ page }) => {
    await page.goto(ruta);
    const redes = page.locator('footer [data-red]');
    await expect(redes).toHaveCount(3);
    for (const [nombre, href] of REDES) {
      const enlace = page.locator('footer').getByRole('link', { name: nombre, exact: true });
      await expect(enlace).toHaveAttribute('href', href);
      const caja = await enlace.boundingBox();
      expect(caja?.width).toBeGreaterThanOrEqual(44);
      expect(caja?.height).toBeGreaterThanOrEqual(44);
    }
    // No hay otros enlaces externos escondidos en el pie.
    await expect(page.locator('footer a[href^="http"]')).toHaveCount(3);
  });
}

test('el nombre de cada perfil aparece al llegar con el teclado', async ({ page }) => {
  await page.goto('/notas/');
  const enlace = page.getByRole('link', { name: 'GitHub', exact: true });
  const nombre = enlace.getByText('GitHub');
  await expect(nombre).toHaveCSS('opacity', '0');
  await page.getByRole('link', { name: 'Portfolio', exact: true }).focus();
  await page.keyboard.press('Tab');
  await expect(enlace).toBeFocused();
  await expect(nombre).toHaveCSS('opacity', '1');
});

test('con movimiento reducido el icono no salta', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/notas/');
  const enlace = page.getByRole('link', { name: 'LinkedIn', exact: true });
  await enlace.hover();
  await expect(enlace.locator('.icono')).toHaveCSS('animation-name', 'none');
});

for (const width of [320, 390]) {
  test(`a ${width} px el encabezado entra en un renglón y sin desbordes`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const ruta of PAGINAS) {
      await page.goto(ruta);
      await page.evaluate(() => document.fonts.ready);
      const nav = await page.getByRole('navigation', { name: 'Principal' }).boundingBox();
      const firma = await page.locator('header .firma').boundingBox();
      expect(Math.abs(nav!.y + nav!.height / 2 - (firma!.y + firma!.height / 2))).toBeLessThan(8);
      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(desborde).toBeLessThanOrEqual(0);
    }
  });
}

test('una dirección inexistente responde 404 con una salida en español', async ({ page }) => {
  const respuesta = await page.goto('/no-existe/');
  expect(respuesta?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Esta página no está en el cuaderno',
  );
  await page.getByRole('link', { name: 'Ver todas las notas' }).click();
  await expect(page).toHaveURL(/\/notas\/$/);
});

for (const ruta of PAGINAS) {
  test(`${ruta} tiene idioma, un solo título principal, regiones y textos alternativos`, async ({
    page,
  }) => {
    await page.goto(ruta);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-AR');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
    await expect(page.locator('img:not([alt])')).toHaveCount(0);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused();
  });

  test(`${ruta} no desborda a 320 px con el texto al doble`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(ruta);
    await page.addStyleTag({ content: 'html { font-size: 200%; }' });
    const redes = await page
      .locator('footer [data-red]')
      .evaluateAll((enlaces) =>
        Math.max(...enlaces.map((enlace) => enlace.getBoundingClientRect().right)),
      );
    expect(redes).toBeLessThanOrEqual(320);
  });
}

test('las páginas con movimiento precargan sus módulos', async ({ page }) => {
  await page.goto('/');
  expect(await page.locator('link[rel="modulepreload"]').count()).toBeGreaterThanOrEqual(3);
});
