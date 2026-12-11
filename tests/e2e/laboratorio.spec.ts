import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// El laboratorio solo existe en el build de verificación.
test.use({ baseURL: 'http://127.0.0.1:4322' });
const RUTA = '/verificacion/laboratorio/';
const SECCIONES = [
  'tokens',
  'adhesivas',
  'recortes',
  'subrayados',
  'flechas',
  'comentarios',
  'sitio',
  'imagenes',
  'anotadas',
  'anclajes',
  'parejas',
  'dibujos',
  'margenes',
  'presets',
  'scroll',
  'demo-a',
  'demo-b',
  'demo-c',
  'demo-d',
];
const ANCHOS = [320, 390, 768, 1024, 1440];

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

test.describe('laboratorio de componentes gráficos', () => {
  test('renderiza las diecinueve secciones sin errores de consola', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(RUTA);
    for (const id of SECCIONES) {
      await expect(page.locator(`[data-seccion="${id}"]`), id).toHaveCount(1);
    }
    expect(errores).toEqual([]);
  });

  test('no está indexable', async ({ page }) => {
    await page.goto(RUTA);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  for (const ancho of ANCHOS) {
    test(`no desborda horizontalmente a ${ancho} px`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(RUTA);
      expect(await desborda(page)).toBe(false);
    });
  }

  test('con movimiento reducido todo el contenido queda visible', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    await page.waitForFunction(
      () => !document.documentElement.classList.contains('espera-movimiento'),
    );
    const ocultos = await page
      .locator('[data-recurso]')
      .evaluateAll(
        (elementos) =>
          elementos.filter((elemento) => getComputedStyle(elemento).opacity === '0').length,
      );
    expect(ocultos).toBe(0);
  });

  test('sin JavaScript el contenido se lee completo', async ({ browser }) => {
    const contexto = await browser.newContext({ javaScriptEnabled: false });
    const page = await contexto.newPage();
    await page.goto(`http://127.0.0.1:4322${RUTA}`);
    expect(await page.locator('[data-recurso]').count()).toBeGreaterThan(20);
    const ocultos = await page
      .locator('[data-recurso]')
      .evaluateAll(
        (elementos) =>
          elementos.filter((elemento) => getComputedStyle(elemento).opacity === '0').length,
      );
    expect(ocultos).toBe(0);
    expect(await page.locator('[data-repetir]').count()).toBe(0);
    await contexto.close();
  });

  test('«Repetir movimiento» reinicia solo su sección y no duplica inicios', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(RUTA);
    const boton = page.locator('[data-repetir="adhesivas"]');
    await expect(boton).toHaveCount(1);
    const seccion = page.locator('[data-seccion="adhesivas"]');
    await expect(seccion).toHaveAttribute('data-repeticiones', '0');
    await boton.click();
    await expect(seccion).toHaveAttribute('data-repeticiones', '1');
    await boton.click();
    await expect(seccion).toHaveAttribute('data-repeticiones', '2');
    await expect(page.locator('[data-seccion="flechas"]')).toHaveAttribute(
      'data-repeticiones',
      '0',
    );
    expect(errores).toEqual([]);
  });

  test('las adhesivas ancladas cubren las seis posiciones', async ({ page }) => {
    await page.goto(RUTA);
    expect(await page.locator('[data-anclaje]').count()).toBe(6);
  });

  test('el punto de una anotación conserva su posición relativa al redimensionar', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(RUTA);
    const figura = page.locator('[data-seccion="anotadas"] figure').first();
    const medir = async () =>
      figura.evaluate((nodo) => {
        const imagen = nodo.querySelector('img')!.getBoundingClientRect();
        const punto = nodo.querySelector('[data-anotacion]');
        if (!punto) return null;
        const caja = punto.getBoundingClientRect();
        return {
          x: (caja.left + caja.width / 2 - imagen.left) / imagen.width,
          y: (caja.top + caja.height / 2 - imagen.top) / imagen.height,
        };
      });
    await page.setViewportSize({ width: 1440, height: 900 });
    const ancha = await medir();
    await page.setViewportSize({ width: 390, height: 800 });
    const angosta = await medir();
    if (ancha && angosta) {
      expect(Math.abs(ancha.x - angosta.x)).toBeLessThan(0.03);
      expect(Math.abs(ancha.y - angosta.y)).toBeLessThan(0.03);
    }
  });

  test('el trazo ligado al scroll avanza al bajar', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await page.goto(RUTA);
    const contenedor = page.locator('[data-scrub="trazo"]');
    const trazo = contenedor.locator('[data-trazo]').first();
    const arriba = await contenedor.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    const irA = async (desplazamiento: number) => {
      await page.evaluate((y) => window.scrollTo(0, y), arriba + desplazamiento);
      await page.waitForTimeout(400);
      return trazo.evaluate((el) => Number.parseFloat(getComputedStyle(el).strokeDashoffset));
    };
    const antes = await irA(-600);
    const despues = await irA(0);
    expect(antes).toBeGreaterThan(despues);
    expect(despues).toBe(0);
  });

  test('el laboratorio existe en dist-verificacion y nunca en dist', () => {
    expect(existsSync('dist-verificacion/verificacion/laboratorio/index.html')).toBe(true);
    const recorrer = (carpeta: string): string[] =>
      readdirSync(carpeta, { withFileTypes: true }).flatMap((entrada) =>
        entrada.isDirectory()
          ? recorrer(join(carpeta, entrada.name))
          : [join(carpeta, entrada.name)],
      );
    const archivos = recorrer('dist');
    expect(archivos.filter((ruta) => /laboratorio/i.test(ruta))).toEqual([]);
    const textos = archivos.filter((ruta) => /\.(html|js|css|xml|txt)$/.test(ruta));
    expect(
      textos.filter((ruta) =>
        /Repetir movimiento|data-seccion=|laboratorio/i.test(readFileSync(ruta, 'utf8')),
      ),
    ).toEqual([]);
  });
});
