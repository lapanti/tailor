import { toBuildInfo } from '../buildInfo';

const native = {
  nativeVersion: '1.2.0',
  nativeBuild: '301',
  configVersion: '1.1.0',
  commit: '0123456789abcdef',
};

test('prefers the installed binary over the bundled config and shortens the commit', () => {
  expect(toBuildInfo(native)).toEqual({ version: '1.2.0', build: '301', commit: '0123456' });
});

test('falls back to the config where there is no native binary', () => {
  expect(toBuildInfo({ ...native, nativeVersion: null, nativeBuild: null })).toEqual({
    version: '1.1.0',
    build: '-',
    commit: '0123456',
  });
});

test.each([undefined, '', 42])('says the commit is unknown for %p', (commit) => {
  expect(toBuildInfo({ ...native, commit }).commit).toBe('unknown');
});
