import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DEFAULT_DEV_PORT, resolveApiBase } from '../src/api-base';

/**
 * What a build is allowed to believe about its own server.
 *
 * This file exists because of a bug that no test could have caught and no
 * player would have reported: a release build with `extra.apiBase` unset
 * resolved to the empty string, fell back to the offline classifier on every
 * turn, and looked perfectly healthy doing it. The fix was four lines. The
 * protection is this file, and the two halves below are both load-bearing,
 * because the bug lived in neither half alone but in the join: the function
 * was reasonable, the config was reasonable, and together they shipped an app
 * with no server.
 */

const config = JSON.parse(
  readFileSync(fileURLToPath(new URL('../app.json', import.meta.url)), 'utf8'),
) as {
  expo: {
    version: string;
    ios: { buildNumber?: string; bundleIdentifier: string };
    extra: { apiBase?: unknown; devApiPort?: unknown };
  };
};

const pkg = JSON.parse(
  readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf8'),
) as { version: string };

describe('resolveApiBase', () => {
  it('uses the packager host in development, not the configured server', () => {
    // The whole point of the dev branch: a developer running a local worker
    // must not have their turns silently answered by production.
    expect(
      resolveApiBase({
        dev: true,
        hostUri: '192.168.1.42:8081',
        apiBase: 'https://example.invalid',
        devApiPort: 5173,
      }),
    ).toBe('http://192.168.1.42:5173');
  });

  it('falls back to the default port when app.json names none', () => {
    expect(resolveApiBase({ dev: true, hostUri: '10.0.0.7:8081' })).toBe(
      `http://10.0.0.7:${DEFAULT_DEV_PORT}`,
    );
  });

  it('falls through to the configured server when a dev build has no packager', () => {
    // A simulator opened cold against a production bundle. Better the real
    // server than none.
    expect(resolveApiBase({ dev: false, apiBase: 'https://api.example.com' })).toBe(
      'https://api.example.com',
    );
    expect(resolveApiBase({ dev: true, hostUri: null, apiBase: 'https://api.example.com' })).toBe(
      'https://api.example.com',
    );
  });

  it('strips nothing and trusts nothing it was not given', () => {
    expect(resolveApiBase({ dev: false })).toBe('');
    expect(resolveApiBase({ dev: false, apiBase: '' })).toBe('');
    expect(resolveApiBase({ dev: false, apiBase: 42 })).toBe('');
    expect(resolveApiBase({ dev: false, apiBase: null })).toBe('');
  });

  it('refuses a plaintext server in a release build', () => {
    // Not a style rule. The body of this request is half of a therapy
    // conversation, and a shipped `http://` would put it on every network the
    // phone joins. '' costs the build its API, loudly; http would cost a
    // person their privacy, silently.
    expect(resolveApiBase({ dev: false, apiBase: 'http://api.example.com' })).toBe('');
    expect(resolveApiBase({ dev: false, apiBase: 'http://localhost:5173' })).toBe('');
  });
});

describe('app.json, as it would reach the App Store', () => {
  it('names a server, over https, that a release build will accept', () => {
    // This is the assertion that would have caught the original bug. It
    // deliberately goes through the real function rather than matching the
    // string itself: what matters is not what `app.json` says, it is what a
    // release build does with what `app.json` says.
    const resolved = resolveApiBase({ dev: false, apiBase: config.expo.extra.apiBase });
    expect(resolved).not.toBe('');
    expect(resolved).toMatch(/^https:\/\//);
  });

  it('carries a build number, because every upload needs a higher one', () => {
    const build = config.expo.ios.buildNumber;
    expect(build).toBeDefined();
    expect(build).toMatch(/^\d+$/);
  });

  it('agrees with package.json about what version this is', () => {
    // These drifted once already (0.1.0 against 0.2.0) and nothing noticed,
    // because nothing had ever had to read both.
    expect(config.expo.version).toBe(pkg.version);
  });
});
