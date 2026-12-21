import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Where the simulation stops and the outside world starts, asserted on the
 * source rather than on a run.
 *
 * `vitest.config.ts` already says why the engine's tests run in plain node:
 * a jsdom environment would stop them catching the day somebody reaches for
 * `window` or `localStorage` inside the reducer. That guard is real but it
 * is a runtime one, so it only fires on a line some test actually executes.
 * A branch reached by one node in one case, or a helper nothing covers yet,
 * can carry a `fetch` for months and every test still passes.
 *
 * This file reads the package instead. It is the cheapest kind of test and
 * the only one that cannot be dodged by coverage: the simulation core is
 * every `.ts` in `packages/engine/src` except the three named adapters, and
 * none of it may name the network, storage, the DOM, the clock or
 * `Math.random`.
 *
 * ## Why those five and not a longer list
 *
 * Each of them breaks a property this package sells:
 *
 *  - Network and storage make the reducer depend on something that can fail
 *    or be absent, so a save stops being the whole of a run.
 *  - The DOM would tie the engine to one of the two apps. Both of them
 *    import it; neither may be assumed.
 *  - The clock and `Math.random` break replay. `rng.ts` exists so that a
 *    save is `{ seed, rngCursor }` and the same run comes back identically
 *    tomorrow. One `Math.random` anywhere in the reducer and that claim is
 *    false, silently, for every save ever written.
 *
 * ## The adapters
 *
 * Free-text input needs a server, so `engine/input` holds the package's one
 * door to the outside: `claude.ts` posts to it, `respond.ts` is the call it
 * makes, `config.ts` works out the URL and the device id. They are listed
 * here by name and the list is asserted to be exact in both directions, so
 * the test fails when core grows a `fetch` *and* when a fourth file quietly
 * becomes an adapter. The part of free text that is simulation,
 * `phrasingAdjustment` and the whole offline `LocalClassifier`, is pure and
 * is held to the same standard as the reducer.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '..', 'src');

/** The package's only files permitted to touch the outside world. */
const ADAPTERS = [
  'engine/input/claude.ts',
  'engine/input/config.ts',
  'engine/input/respond.ts',
];

/* ------------------------------------------------------- reading */

function sources(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sources(full));
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

/**
 * Comments out, code left.
 *
 * Almost every word on the forbidden list is also an ordinary English word
 * that the doc comments in this package use freely: `techniques.ts` talks
 * about a "recent window", this file's own header names `Math.random` four
 * times. Scanning raw text would flag all of it.
 *
 * Deliberately crude, and safe in the direction that matters: it can only
 * remove too much, never too little, and removing too much would make a
 * real violation invisible, so `strips comments and nothing else` below
 * pins the behaviour on a fixture rather than trusting it.
 */
function stripComments(text: string): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const two = text.slice(i, i + 2);
    if (two === '/*') {
      const end = text.indexOf('*/', i + 2);
      i = end === -1 ? text.length : end + 2;
      out += ' ';
    } else if (two === '//' && text[i - 1] !== ':') {
      const end = text.indexOf('\n', i);
      i = end === -1 ? text.length : end;
      out += ' ';
    } else {
      out += text[i];
      i += 1;
    }
  }
  return out;
}

/* ------------------------------------------------- what is banned */

type Ban = { what: string; why: string; pattern: RegExp };

const BANS: Ban[] = [
  {
    what: 'fetch',
    why: 'the network: a reducer that can fail is not a function of its save',
    pattern: /(?<![.\w])fetch\s*\(/,
  },
  {
    what: 'storage',
    why: 'storage: the save format is the only persistence this package has',
    pattern: /(?<![.\w])(localStorage|sessionStorage|indexedDB)\b/,
  },
  {
    what: 'the DOM',
    why: 'the DOM: two apps import this and neither may be assumed',
    pattern: /(?<![.\w])(window|document|navigator|location)\s*(\.|\[|\?\.)/,
  },
  {
    what: 'the clock',
    why: 'the clock: a run must replay the same tomorrow as today',
    pattern: /(?<![.\w])(Date\s*\.\s*now|new\s+Date|performance\s*\.\s*now)\b/,
  },
  {
    what: 'unseeded randomness',
    why: 'unseeded randomness: rng.ts takes a seed and a cursor so a save replays',
    pattern: /(?<![.\w])(Math\s*\.\s*random|crypto\s*\.)/,
  },
  {
    what: 'the process',
    why: 'the host process: configuration belongs to whoever is calling',
    pattern: /(?<![.\w])(process\s*\.\s*env|globalThis)\b/,
  },
  {
    what: 'timers',
    why: 'timers: a turn resolves when the reducer returns, not later',
    pattern: /(?<![.\w])(setTimeout|setInterval|queueMicrotask)\s*\(/,
  },
  {
    what: 'dynamic loading',
    why: 'dynamic loading: every dependency of a run is a static import',
    pattern: /(?<![.\w])(require\s*\(|import\s*\()/,
  },
];

const FILES = sources(SRC).map((path) => ({
  rel: relative(SRC, path).split(sep).join('/'),
  code: stripComments(readFileSync(path, 'utf8')),
}));

const core = FILES.filter((f) => !ADAPTERS.includes(f.rel));
const offending = (f: { code: string }): Ban[] => BANS.filter((b) => b.pattern.test(f.code));

/* ------------------------------------------------------- the tests */

describe('the engine source', () => {
  it('has files to check at all', () => {
    // Guards the walker itself: a wrong SRC would make every test below
    // pass against an empty list, which is the one way this file could
    // claim the package is clean while never having read it.
    expect(FILES.length).toBeGreaterThan(40);
    expect(FILES.map((f) => f.rel)).toContain('engine/reducer.ts');
    expect(FILES.map((f) => f.rel)).toContain('engine/rng.ts');
  });

  it('strips comments and nothing else', () => {
    const stripped = stripComments(
      ['// Math.random in a line comment', '/* fetch( in a block */', 'const url = "http://x";', 'let n = 1;'].join('\n'),
    );
    expect(stripped).not.toMatch(/Math\s*\.\s*random/);
    expect(stripped).not.toMatch(/fetch/);
    // The `:` guard: a URL is not a comment, and eating the rest of that
    // line would hide anything written after it.
    expect(stripped).toContain('http://x');
    expect(stripped).toContain('let n = 1;');
  });
});

describe('the simulation core', () => {
  for (const f of core) {
    it(`${f.rel} stays pure`, () => {
      const hits = offending(f);
      expect(hits.map((h) => h.why)).toEqual([]);
    });
  }
});

describe('the adapters', () => {
  it('are the only files that reach outside', () => {
    const reaching = FILES.filter((f) => offending(f).length > 0).map((f) => f.rel);
    // Exact, both ways. Core gaining a `fetch` fails this; so does an
    // adapter being cleaned up and left on the list, which would quietly
    // widen the permitted set for whatever is added next.
    expect(reaching.sort()).toEqual([...ADAPTERS].sort());
  });

  it('are all real files', () => {
    const rels = FILES.map((f) => f.rel);
    for (const a of ADAPTERS) expect(rels).toContain(a);
  });

  it('keep the pure half of free text pure', () => {
    // `phrasingAdjustment` and `LocalClassifier` are simulation, not IO:
    // the first is a vitals delta and the second decides a move offline.
    // They sit in the same folder as the adapters and must not drift into
    // them.
    const pure = FILES.filter((f) => f.rel === 'engine/input/types.ts' || f.rel === 'engine/input/local.ts');
    expect(pure).toHaveLength(2);
    for (const f of pure) expect(offending(f).map((h) => h.why)).toEqual([]);
  });
});

describe('the package', () => {
  it('imports nothing from an app or a UI framework', () => {
    const bad: string[] = [];
    for (const f of FILES) {
      for (const m of f.code.matchAll(/from\s+'([^']+)'/g)) {
        const spec = m[1]!;
        if (/^(react|react-native|react-dom)(\/|$)/.test(spec)) bad.push(`${f.rel}: ${spec}`);
        if (spec.includes('apps/')) bad.push(`${f.rel}: ${spec}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('imports nothing from outside packages/engine/src', () => {
    // A relative path that climbs past `src` would make the engine depend
    // on where the repo puts it, which is how a package stops being one.
    const bad: string[] = [];
    for (const f of FILES) {
      const depth = f.rel.split('/').length - 1;
      for (const m of f.code.matchAll(/from\s+'(\.[^']*)'/g)) {
        const up = (m[1]!.match(/\.\.\//g) ?? []).length;
        if (up > depth) bad.push(`${f.rel}: ${m[1]}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('imports only node builtins that a browser and a phone both have', () => {
    const bad: string[] = [];
    for (const f of FILES) {
      for (const m of f.code.matchAll(/from\s+'(node:[^']+)'/g)) bad.push(`${f.rel}: ${m[1]}`);
    }
    expect(bad).toEqual([]);
  });
});
