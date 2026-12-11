import { mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { impedirMuestrasEnProduccion, reponerImagenesEnDesarrollo } from '../../astro.config.mjs';

let raiz: string;
let mapa: string;

beforeEach(() => {
  raiz = mkdtempSync(join(tmpdir(), 'matinotas-'));
  mkdirSync(join(raiz, '.astro'));
  mapa = join(raiz, '.astro', 'content-assets.mjs');
});
afterEach(() => rmSync(raiz, { recursive: true, force: true }));

function iniciar() {
  let avisar: (ruta: string) => Promise<void> = async () => {};
  const refreshContent = vi.fn(async () => {});
  reponerImagenesEnDesarrollo.hooks['astro:server:setup']({
    server: {
      config: { root: raiz },
      watcher: {
        on: (_evento: string, funcion: typeof avisar) => {
          avisar = funcion;
        },
      },
    },
    refreshContent,
    logger: { info: () => {} },
  });
  return { avisar: (ruta: string) => avisar(ruta), refreshContent };
}

test('si un build deja fuera las imágenes de las muestras, el servidor las repone', async () => {
  const { avisar, refreshContent } = iniciar();
  writeFileSync(mapa, 'import a from "./a.png?importer=src%2Fcontent%2Fnotas%2Funa%2Findex.md";');
  await avisar(mapa);
  expect(refreshContent).toHaveBeenCalledOnce();
  // Se borra para obligar a Astro a escribirlo de nuevo.
  expect(existsSync(mapa)).toBe(false);
});

test('no hace nada si las muestras siguen o si cambió otro archivo', async () => {
  const { avisar, refreshContent } = iniciar();
  writeFileSync(mapa, 'import a from "./a.png?importer=src%2Fcontent%2Fmuestras%2Fm%2Findex.md";');
  await avisar(mapa);
  await avisar(join(raiz, 'otro.md'));
  expect(refreshContent).not.toHaveBeenCalled();
  expect(existsSync(mapa)).toBe(true);
});

test('espera mientras quede algún build vivo, aunque otro se haya interrumpido', async () => {
  const { avisar, refreshContent } = iniciar();
  const marcas = join(raiz, '.astro', 'builds-en-curso');
  mkdirSync(marcas);
  const vivo = join(marcas, String(process.pid));
  // Un PID que no existe: el build que murió sin borrar su marca.
  writeFileSync(join(marcas, '999999999'), '');
  writeFileSync(vivo, '');
  writeFileSync(mapa, 'export default new Map();');
  const aviso = avisar(mapa);
  await new Promise((resolver) => setTimeout(resolver, 400));
  expect(refreshContent).not.toHaveBeenCalled();
  expect(existsSync(mapa)).toBe(true);
  rmSync(vivo);
  await aviso;
  expect(refreshContent).toHaveBeenCalledOnce();
});

test('el build de producción falla si contiene una imagen de las muestras', async () => {
  const revisar = impedirMuestrasEnProduccion.hooks['astro:build:done'];
  const dir = pathToFileURL(`${raiz}/`);
  writeFileSync(join(raiz, 'daywave.abc.webp'), '');
  await expect(revisar({ dir })).resolves.toBeUndefined();
  writeFileSync(join(raiz, 'captura-hoy.abc.png'), '');
  await expect(revisar({ dir })).rejects.toThrow('captura-hoy.abc.png');
});
