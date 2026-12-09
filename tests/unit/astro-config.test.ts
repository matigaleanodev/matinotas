import { expect, test } from 'vitest';
import config from '../../astro.config.mjs';

test('Astro generates static output', () => {
  expect(config.output).toBe('static');
});
