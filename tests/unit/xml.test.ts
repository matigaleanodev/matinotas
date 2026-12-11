import { expect, test } from 'vitest';
import { escaparXml } from '../../src/lib/sitio/xml';

test('escapa los caracteres reservados de XML', () => {
  expect(escaparXml(`a & b < c > "d" 'e'`)).toBe(
    'a &amp; b &lt; c &gt; &quot;d&quot; &apos;e&apos;',
  );
});
