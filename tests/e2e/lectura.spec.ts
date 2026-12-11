import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { NOTAS_REALES } from './notas-reales';

// El build de verificación (4322) suma las muestras a las notas reales, con las mismas rutas.
const VERIFICACION = 'http://127.0.0.1:4322';
/** Las notas reales del sitio público, en el orden del listado. */
const REALES = NOTAS_REALES.map(({ id }) => id);
const MUESTRAS = [
  'muestra-catalogo',
  'muestra-reflexion-breve',
  'muestra-daywave',
  'muestra-ideas-a-medias',
];
/** Las muestras tienen fechas de enero de 2026: quedan debajo de las reales. */
const PUBLICADAS = [...REALES, ...MUESTRAS];
const ANCHOS = [320, 390, 768, 1024, 1215, 1216, 1440];

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on('pageerror', (error) => errores.push(error.message));
  page.on('console', (mensaje) => {
    if (mensaje.type() === 'error' || mensaje.type() === 'warning') errores.push(mensaje.text());
  });
  return errores;
}

const sobrante = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

async function sinSaltosDeEncabezado(page: Page) {
  const niveles = await page
    .locator('h1, h2, h3, h4')
    .evaluateAll((titulos) => titulos.map((t) => Number(t.tagName[1])));
  expect(niveles.filter((n) => n === 1)).toHaveLength(1);
  niveles.reduce((anterior, nivel) => {
    expect(nivel - anterior).toBeLessThanOrEqual(1);
    return nivel;
  }, 0);
}

/** Rutas de lectura a las que lleva una página, sin repetir. */
const destinosDeLectura = (page: Page) =>
  page
    .locator('main a[href^="/notas/"]:not([href="/notas/"])')
    .evaluateAll((enlaces) => [...new Set(enlaces.map((a) => a.getAttribute('href') ?? ''))]);

test.describe('listado', () => {
  test('muestra todas las publicadas, la más nueva primero, con enlace de lectura', async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    await page.goto(`${VERIFICACION}/notas/`);
    await expect(page.getByRole('heading', { level: 1, name: 'Notas' })).toBeVisible();
    expect(await destinosDeLectura(page)).toEqual(PUBLICADAS.map((id) => `/notas/${id}/`));
    await sinSaltosDeEncabezado(page);
    expect(errores).toEqual([]);
  });

  test('el sitio público lista solo las notas reales, sin muestras', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto('/notas/');
    expect(await destinosDeLectura(page)).toEqual(REALES.map((id) => `/notas/${id}/`));
    await expect(
      page.getByRole('heading', { name: 'La primera nota se está escribiendo' }),
    ).toHaveCount(0);
    await sinSaltosDeEncabezado(page);
    expect(errores).toEqual([]);
  });

  test('desde la portada se llega a las notas reales', async ({ page }) => {
    await page.goto('/');
    const destinos = await destinosDeLectura(page);
    // La portada muestra hasta tres principales y cuatro recientes.
    expect(destinos.length).toBeGreaterThanOrEqual(Math.min(REALES.length, 5));
    expect(REALES.map((id) => `/notas/${id}/`)).toEqual(expect.arrayContaining(destinos));
    expect(destinos).toContain(`/notas/${REALES[0]}/`);
    await page.getByRole('link', { name: 'Una canción por día' }).click();
    await expect(page).toHaveURL(/\/notas\/una-cancion-por-dia\/$/);
  });

  test('un clic en el título abre la nota y se puede volver al listado', async ({ page }) => {
    await page.goto(`${VERIFICACION}/notas/`);
    await page.getByRole('link', { name: 'Lo que no entra en una captura' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Lo que no entra en una captura' }),
    ).toBeVisible();
    await page.getByRole('link', { name: 'Todas las notas' }).click();
    await expect(page).toHaveURL(/\/notas\/$/);
  });
});

test.describe('lectura', () => {
  test('presenta título, resumen, fechas, temas y cuerpo', async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.goto(`${VERIFICACION}/notas/muestra-daywave/`);
    await expect(page).toHaveTitle('Daywave, una canción al día · Matinotas');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /Una canción compartida cada día/,
    );
    const cabecera = page.locator('.cabecera');
    await expect(cabecera).toContainText('Una canción compartida cada día');
    await expect(cabecera.locator('time')).toHaveText(['2 de enero de 2026', '3 de enero de 2026']);
    await expect(cabecera).toContainText('Música');
    await expect(page.locator('.cuerpo-nota h2')).toHaveCount(2);
    await expect(
      page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Notas' }),
    ).toHaveAttribute('aria-current', 'true');
    expect(errores).toEqual([]);
  });

  test('un resumen derivado del cuerpo no se repite arriba del texto', async ({ page }) => {
    await page.goto(`${VERIFICACION}/notas/muestra-reflexion-breve/`);
    await expect(page.locator('.cabecera .resumen')).toHaveCount(0);
  });

  test('los párrafos del cuerpo se separan entre sí', async ({ page }) => {
    await page.goto(`${VERIFICACION}/notas/muestra-reflexion-breve/`);
    const cajas = await page
      .locator('.cuerpo-nota > p')
      .evaluateAll((ps) => ps.map((p) => p.getBoundingClientRect().toJSON() as DOMRect));
    expect(cajas[1].top - cajas[0].bottom).toBeGreaterThan(12);
  });

  test('ofrece las relacionadas y llevan a su página de lectura', async ({ page }) => {
    await page.goto(`${VERIFICACION}/notas/muestra-daywave/`);
    const seguir = page.getByRole('region', { name: 'Para seguir leyendo' });
    await seguir.getByRole('link', { name: 'Lo que no entra en una captura' }).click();
    await expect(page).toHaveURL(/\/notas\/muestra-reflexion-breve\/$/);
    await expect(page.getByRole('region', { name: 'Para seguir leyendo' })).toHaveCount(0);
  });

  for (const id of [...REALES, ...MUESTRAS]) {
    test(`«${id}» se lee en cualquier ancho sin desbordar`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      for (const ancho of ANCHOS) {
        await page.setViewportSize({ width: ancho, height: 900 });
        await page.goto(`${VERIFICACION}/notas/${id}/`);
        expect(await sobrante(page), `${ancho} px`).toBe(0);
      }
      await sinSaltosDeEncabezado(page);
      await expect(page.locator('img:not([alt])')).toHaveCount(0);
    });
  }

  test('las notas reales muestran sus recursos gráficos y sus imágenes cargan', async ({
    page,
  }) => {
    const errores = vigilarErrores(page);
    const recursos: Record<string, string[]> = {
      'un-lugar-para-mis-ideas': ['dibujo', 'adhesiva', 'destacado'],
      'una-cancion-por-dia': ['adhesiva', 'imagen', 'dibujo', 'imagen', 'imagen', 'destacado'],
      'disenar-tambien-es-descartar': ['dibujo', 'dibujo', 'imagen', 'imagen', 'destacado'],
    };
    for (const id of REALES) {
      const respuesta = await page.goto(`/notas/${id}/`);
      expect(respuesta?.ok(), id).toBe(true);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('.cuerpo-nota')).not.toContainText('[[recurso');
      // El orden exacto se fija para las notas ya aprobadas; las nuevas no lo necesitan.
      if (recursos[id]) {
        expect(
          await page
            .locator('.cuerpo-nota [data-recurso]')
            .evaluateAll((nodos) => nodos.map((n) => n.getAttribute('data-recurso'))),
          id,
        ).toEqual(recursos[id]);
      }
      const imagenes = page.locator('.cuerpo-nota img');
      for (let indice = 0; indice < (await imagenes.count()); indice++) {
        const imagen = imagenes.nth(indice);
        await imagen.scrollIntoViewIfNeeded();
        await expect(imagen).not.toHaveAttribute('alt', '');
        await expect
          .poll(() => imagen.evaluate((img: HTMLImageElement) => img.naturalWidth), id)
          .toBeGreaterThan(0);
      }
    }
    expect(errores).toEqual([]);
  });

  test('un borrador no tiene página de lectura', async ({ request }) => {
    for (const id of ['muestra-borrador', 'muestra-pendiente']) {
      expect((await request.get(`${VERIFICACION}/notas/${id}/`)).status()).toBe(404);
    }
  });

  test.describe('sin JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('la nota se lee completa y se puede navegar', async ({ page }) => {
      await page.goto(`${VERIFICACION}/notas/muestra-daywave/`);
      await expect(page.locator('.adhesiva')).toBeVisible();
      await expect(page.locator('.anotaciones li')).toBeVisible();
      await page.getByRole('link', { name: 'Todas las notas' }).click();
      await expect(page).toHaveURL(/\/notas\/$/);
    });
  });
});
