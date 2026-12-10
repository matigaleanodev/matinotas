import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

const css = readFileSync(new URL('../../src/styles/global.css', import.meta.url), 'utf8');

function token(nombre: string): [number, number, number] {
  const coincidencia = new RegExp(`--matinotas-${nombre}:\\s*#([0-9a-f]{6})`, 'i').exec(css);
  if (!coincidencia) throw new Error(`Falta el token ${nombre}`);
  const hex = coincidencia[1]!;
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function luminancia([r, g, b]: [number, number, number]) {
  const canal = (valor: number) => {
    const c = valor / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(a: string, b: string) {
  const [claro, oscuro] = [luminancia(token(a)), luminancia(token(b))].sort((x, y) => y - x);
  return (claro! + 0.05) / (oscuro! + 0.05);
}

describe('contraste de los pares de color de los recursos gráficos (WCAG AA, 4.5:1)', () => {
  test.each([
    ['ink', 'paper'],
    ['muted', 'paper'],
    ['wine', 'paper'],
    ['paper', 'wine'],
    ['ink', 'highlight'],
    ['ink', 'sticky-rose'],
    ['ink', 'sticky-sage'],
    ['ink', 'paper-light'],
    ['wine', 'paper-light'],
  ])('%s sobre %s', (texto, fondo) => {
    expect(contraste(texto!, fondo!)).toBeGreaterThanOrEqual(4.5);
  });
});
