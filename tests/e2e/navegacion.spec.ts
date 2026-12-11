import { expect, test } from '@playwright/test';

const PAGINAS = [
  '/',
  '/notas/',
  '/notas/un-lugar-para-mis-ideas/',
  '/notas/una-cancion-por-dia/',
  '/notas/disenar-tambien-es-descartar/',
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
