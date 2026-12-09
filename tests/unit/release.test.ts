import { describe, expect, test } from 'vitest';
import { checkRelease, planRelease, releaseNotes } from '../../scripts/release.mjs';

const changelog = `# Registro de cambios

## Sin publicar

- Pendiente.

## 1.2.0

- Cambio real.

## 1.1.0

- Anterior.
`;

const lock = (version: string) => ({ version, packages: { '': { version } } });

const valid = {
  branch: 'release/1.2.0',
  pkg: { version: '1.2.0' },
  lock: lock('1.2.0'),
  changelog,
  tags: ['v1.1.0', 'v1.0.0'],
  mainVersion: '1.1.0',
};

describe('releaseNotes', () => {
  test('toma solo la sección de la versión', () => {
    expect(releaseNotes(changelog, '1.2.0')).toBe('- Cambio real.');
    expect(releaseNotes(changelog, '1.1.0')).toBe('- Anterior.');
    expect(releaseNotes(changelog, '9.0.0')).toBeNull();
    expect(releaseNotes('## 1.0.0\n\n## 0.1.0\n\n- x\n', '1.0.0')).toBeNull();
  });
});

describe('checkRelease', () => {
  test('acepta una release coherente', () => {
    expect(checkRelease(valid)).toEqual([]);
  });

  test.each([
    ['rama sin versión válida', { branch: 'release/1.2' }],
    ['versión con cero inicial', { branch: 'release/01.2.0' }],
    ['prefijo v', { branch: 'release/v1.2.0' }],
    ['package.json distinto', { pkg: { version: '1.1.0' } }],
    ['lockfile distinto', { lock: lock('1.1.0') }],
    [
      'lockfile distinto en el paquete raíz',
      { lock: { version: '1.2.0', packages: { '': { version: '1.1.0' } } } },
    ],
    ['sin notas', { changelog: '# Registro de cambios\n' }],
    ['tag existente', { tags: ['v1.2.0'] }],
    ['versión anterior a la publicada', { tags: ['v1.10.0'] }],
    ['una versión de main sin publicar', { tags: ['v1.0.0'], mainVersion: '1.1.0' }],
  ])('rechaza %s', (_, change) => {
    expect(checkRelease({ ...valid, ...change })).not.toEqual([]);
  });

  test('rechaza la versión inicial 0.0.0', () => {
    const initial = {
      ...valid,
      branch: 'release/0.0.0',
      pkg: { version: '0.0.0' },
      lock: lock('0.0.0'),
      changelog: '## 0.0.0\n\n- x\n',
      tags: [],
      mainVersion: '0.0.0',
    };
    expect(checkRelease(initial)).not.toEqual([]);
  });
});

describe('planRelease', () => {
  const sha = 'a'.repeat(40);
  const other = 'b'.repeat(40);

  test.each([
    ['no publica 0.0.0', { version: '0.0.0' }, 'skip'],
    ['crea tag y release', {}, 'create'],
    ['recupera un tag sin release', { tagSha: sha }, 'create'],
    ['no repite una release publicada', { tagSha: sha, release: 'published' }, 'skip'],
    ['rechaza un tag en otro commit', { tagSha: other }, 'fail'],
    ['rechaza una release de otro commit', { tagSha: other, release: 'published' }, 'fail'],
    ['rechaza una release sin tag', { release: 'published' }, 'fail'],
    ['rechaza un borrador', { tagSha: sha, release: 'draft' }, 'fail'],
    ['rechaza publicar por detrás de otra versión', { tags: ['v1.3.0'] }, 'fail'],
    ['admite versiones anteriores ya publicadas', { tags: ['v1.1.0'] }, 'create'],
  ])('%s', (_, state, action) => {
    expect(planRelease({ version: '1.2.0', sha, tagSha: '', release: '', ...state }).action).toBe(
      action,
    );
  });
});
