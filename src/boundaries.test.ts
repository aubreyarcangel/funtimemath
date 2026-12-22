/**
 * Lint-style checks over the source tree:
 * - the UI reaches the engine only through its barrel (src/engine/index.ts);
 * - only src/app (and src/theme itself) imports a concrete theme; the engine,
 *   pictures and session runner import no theme at all;
 * - product code and text never use the earlier project's words, and never
 *   name the source the design credits (docs/adr/0005).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as engine from './engine';
import { GAMES } from './engine';
// The planner's step rule itself, to look for it in the barrel by identity.
import { step as plannerStep } from './engine/plan';

/** Every game has a folder of its own under src/games. */
const GAME_FOLDERS: readonly string[] = GAMES;

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(SRC, '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|css)$/.test(name) ? [p] : [];
  });
}

const ALL = files(SRC);
const rel = (p: string) => relative(SRC, p).split('\\').join('/');
const area = (p: string) => rel(p).split('/')[0]!;
/** Test support: the test kit (src/test-support/) and a folder's own `…test-support.ts`. Not used by the app. */
const isTestSupport = (p: string) => /(^|[/-])test-support(\.ts$|\/)/.test(rel(p));

/** Every module specifier in a source text: `from '…'`, side-effect `import '…'`, and `import('…')`. */
export function importSpecifiers(text: string): string[] {
  const pattern = /\bfrom\s+['"]([^'"]+)['"]|\bimport\s+['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  return [...text.matchAll(pattern)].map((m) => m[1] ?? m[2] ?? m[3]!);
}

/** Every relative import resolved to a path relative to src/. */
function imports(file: string): string[] {
  return importSpecifiers(readFileSync(file, 'utf8'))
    .filter((s) => s.startsWith('.'))
    .map((s) => rel(resolve(dirname(file), s)));
}

describe('import scanning', () => {
  it('finds named, side-effect and dynamic imports', () => {
    const text = [
      "import { a } from './a';",
      "import type { B } from '../b';",
      "import './side-effect';",
      "import \"../theme/themes\";",
      "const c = await import('./c');",
      "export { d } from './d';",
    ].join('\n');
    expect(importSpecifiers(text)).toEqual(['./a', '../b', './side-effect', '../theme/themes', './c', './d']);
  });
});

describe('module boundaries', () => {
  it('scans every game folder', () => {
    const scanned = ALL.map(rel);
    for (const game of [...GAME_FOLDERS, 'shared']) {
      expect(scanned.filter((f) => f.startsWith(`games/${game}/`)).length, game).toBeGreaterThan(0);
    }
  });

  it('outside src/engine, the engine is imported only through its barrel (the test kit alone also takes the planner’s step rule and the engine’s test helpers)', () => {
    const KIT: Record<string, readonly string[]> = { 'test-support/steps.ts': ['engine/plan'], 'test-support/index.ts': ['engine/test-helpers'], 'boundaries.test.ts': ['engine/plan'] };
    const bad = ALL.filter((f) => area(f) !== 'engine').flatMap((f) =>
      imports(f)
        .filter((i) => i.startsWith('engine/') && i !== 'engine/index' && !KIT[rel(f)]?.includes(i))
        .map((i) => `${rel(f)} -> ${i}`),
    );
    expect(bad).toEqual([]);
  });

  it('the planner’s step rule is not in the engine’s barrel, under any name, so product code cannot build a plan step', () => {
    // By identity: no value the barrel exports is the planner's step function, whatever it is called.
    expect(Object.entries(engine).filter(([, v]) => (v as unknown) === plannerStep).map(([k]) => k)).toEqual([]);
    expect(engine.planSession).toBeTypeOf('function');
  });

  it('outside src/engine/plan.ts, only tests and test support name the planner’s step: no import of `step`, no namespace import, no `export *`', () => {
    // The class of ways to pass `step` on: import it (under any name) to wrap or re-export it, or take the whole
    // module (`import * as`, `export *`, `import()`). Any of these in product code is refused, so nothing it
    // exports, at any depth, can be the planner's step.
    const takesStep = (text: string, from: string) => {
      const toPlan = (spec: string) => spec.startsWith('.') && rel(resolve(dirname(from), spec)) === 'engine/plan';
      const statements = [...text.matchAll(/\b(?:import|export)\s+(?:type\s+)?([^;'"]*?)\s*from\s*['"]([^'"]+)['"]/g)];
      const dynamic = [...text.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)].some((m) => toPlan(m[1]!));
      return dynamic || statements.some(([, clause, spec]) => {
        if (!toPlan(spec!)) return false;
        if (/\*/.test(clause!)) return true;
        const named = clause!.match(/\{([^}]*)\}/)?.[1] ?? '';
        return named.split(',').some((n) => n.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0] === 'step');
      });
    };
    const at = join(SRC, 'engine/x.ts');
    for (const bad of ["import { step } from './plan';", "import { planSession, step as make } from './plan';", "export { step } from './plan';", "import * as planNs from './plan';", "export * from './plan';", "export * as p from './plan';", "const p = await import('./plan');"]) {
      expect(takesStep(bad, at), bad).toBe(true);
    }
    for (const fine of ["import { planSession, type PlanStep } from './plan';", "import { step } from '../session';", "export { stepOf } from './plan';"]) {
      expect(takesStep(fine, at), fine).toBe(false);
    }
    const product = ALL.filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !isTestSupport(f) && rel(f) !== 'engine/plan.ts');
    expect(product.map(rel)).toEqual(expect.arrayContaining(['engine/index.ts', 'engine/grade-change.ts']));
    expect(product.filter((f) => takesStep(readFileSync(f, 'utf8'), f)).map(rel)).toEqual([]);
  });

  it('product code imports no test support: not the test kit, a folder’s test support, the engine’s test helpers, nor the planner’s step rule', () => {
    // Product code is every file that is neither a test nor test support. The barrel is the only way into the engine.
    const product = ALL.filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts') && !isTestSupport(f));
    const forbidden = (i: string, from: string) =>
      /(^|[/-])test-support(\/|$)/.test(i) || i === 'engine/test-helpers' || (i === 'engine/plan' && area(from) !== 'engine');
    const bad = product.flatMap((f) => imports(f).filter((i) => forbidden(i, f)).map((i) => `${rel(f)} -> ${i}`));
    expect(bad).toEqual([]);
  });

  it('nothing the app loads is test support or a test: every file reached by imports from src/main.ts', () => {
    // A product file named like test support would escape the scans above; reached from main.ts, it fails here.
    const seen = new Set<string>();
    const resolveFile = (p: string) => [`${p}.ts`, `${p}/index.ts`, p].find((c) => ALL.some((f) => rel(f) === c));
    const visit = (r: string) => {
      if (seen.has(r)) return;
      seen.add(r);
      for (const i of imports(join(SRC, r))) {
        const next = resolveFile(i);
        if (next?.endsWith('.ts')) visit(next);
      }
    };
    visit('main.ts');
    expect([...seen]).toEqual(expect.arrayContaining(['app/app.ts', 'engine/plan.ts', 'games/make-ten-mover/present.ts']));
    expect([...seen].filter((r) => r.endsWith('.test.ts') || isTestSupport(join(SRC, r)) || r === 'engine/test-helpers.ts')).toEqual([]);
  });

  it('a page never reads meta: outside src/engine, only the session runner reads a step’s meta', () => {
    // docs/engine.md, "Plan steps: what the UI may read". The runner reads it to send `kind` back, to choose
    // reveal-and-fix and to skip an unscored answer; games and the app read only the question.
    const product = ALL.filter((f) => area(f) !== 'engine' && f.endsWith('.ts') && !f.endsWith('.test.ts') && !isTestSupport(f));
    expect(product.map(rel)).toEqual(expect.arrayContaining(['session/runner.ts', 'app/app.ts', 'games/make-ten-mover/present.ts']));
    // Code only: comments may say "never the plan step's meta". Catches `x.meta`, `x?.meta`, `x['meta']` and `{ meta }`;
    // not a step handed to code that reads it under another name.
    const code = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    const reads = (t: string) => /(?<!\bimport)\??\.meta\b|\[\s*['"]meta['"]\s*\]|[{,]\s*meta\s*[,}:]/.test(code(t));
    expect(['st.meta.kind', 's?.meta', "s['meta']", 'const { question, meta } = st'].every(reads)).toBe(true);
    expect(['// never the plan step\'s meta', '/** the meta */', 'import.meta.url'].some(reads)).toBe(false);
    const bad = product.filter((f) => rel(f) !== 'session/runner.ts' && reads(readFileSync(f, 'utf8'))).map(rel);
    expect(bad).toEqual([]);
  });

  it('only src/app imports a concrete theme', () => {
    const concrete = new Set(['theme/themes', 'theme/dinosaurs', 'theme/unicorns', 'theme/dinosaurs-art', 'theme/unicorns-art', 'theme/dinosaurs-places', 'theme/unicorns-places', 'theme/dinosaurs-drawn', 'theme/unicorns-drawn', 'theme/crew', 'theme/crew-shapes']);
    const bad = ALL.filter((f) => area(f) !== 'app' && area(f) !== 'theme').flatMap((f) =>
      imports(f)
        .filter((i) => concrete.has(i))
        .map((i) => `${rel(f)} -> ${i}`),
    );
    expect(bad).toEqual([]);
  });

  it('the engine, pictures, session runner and rewards import no theme at all', () => {
    const pure = new Set(['engine', 'pictures', 'session', 'rewards']);
    const bad = ALL.filter((f) => pure.has(area(f)) && !f.endsWith('.test.ts')).flatMap((f) =>
      imports(f)
        .filter((i) => i.startsWith('theme/') || i === 'theme')
        .map((i) => `${rel(f)} -> ${i}`),
    );
    expect(bad).toEqual([]);
  });

  it('only src/flight imports Three.js; it imports nothing else of the app; the rest reaches it only through its api, which takes the drawing in by import()', () => {
    const three = (f: string) => importSpecifiers(readFileSync(f, 'utf8')).some((s) => s === 'three' || s.startsWith('three/'));
    expect(ALL.filter((f) => f.endsWith('.ts') && area(f) !== 'flight' && three(f)).map(rel)).toEqual([]);
    expect(ALL.filter((f) => area(f) === 'flight' && three(f)).length).toBeGreaterThan(0);
    const outside = ALL.filter((f) => area(f) === 'flight').flatMap((f) => imports(f).filter((i) => !i.startsWith('flight/')).map((i) => `${rel(f)} -> ${i}`));
    expect(outside).toEqual([]);
    const intoFlight = ALL.filter((f) => area(f) !== 'flight').flatMap((f) => imports(f).filter((i) => i.startsWith('flight/') && i !== 'flight/api').map((i) => `${rel(f)} -> ${i}`));
    expect(intoFlight).toEqual([]);
    // The api's own imports: types only, the sky's rule (plain logic, no imports of its own) and the drawing by
    // import(), so loading the api loads no 3D code.
    const api = readFileSync(join(SRC, 'flight/api.ts'), 'utf8');
    const staticImports = [...api.matchAll(/^(?:import|export)\s+(type\s+)?[^;]*?from\s+['"]([^'"]+)['"]/gm)];
    expect(staticImports.filter((m) => !m[1]).map((m) => m[2])).toEqual(['./sky-rule']);
    expect(importSpecifiers(readFileSync(join(SRC, 'flight/sky-rule.ts'), 'utf8'))).toEqual([]);
    expect(api).toMatch(/import\('\.\/flight'\)/);
  });

  it('the engine imports nothing outside itself', () => {
    const bad = ALL.filter((f) => area(f) === 'engine').flatMap((f) =>
      imports(f)
        .filter((i) => !i.startsWith('engine/'))
        .map((i) => `${rel(f)} -> ${i}`),
    );
    expect(bad).toEqual([]);
  });
});

describe('the skill records are the engine’s (issue #75)', () => {
  // Outside src/engine, product code asks the engine (adultSummary, gradeChangeSummary,
  // masteryAwardedSkills, …) rather than reading a child's skill records: their placement,
  // stages and mastery fields can change without breaking a screen.
  // This catches the record map read by its name: `x.skills[id]`, `x.skills?.[id]`, `x['skills']`
  // and `Object.keys/values/entries(… x.skills)`, including inside one level of call there
  // (`Object.entries(clone(state).skills)`). The adult summary's own `skills` list is the engine's
  // answer, so a receiver named `summary` or `…Summary` (`summary.skills[0]`) is allowed: the
  // check goes by that name, not by type.
  // It cannot catch the map reached another way: a destructured or renamed copy
  // (`const { skills } = child`, `const recs = child.skills`), a record handed over by some
  // function, a computed key, or `Object.*` over calls nested two levels deep. It flags a call's
  // result read directly (`adultSummary(c, now).skills[0]`) even though that is the summary: name it first.
  const indexed = /([\w$]*)\s*\.skills\s*(?:\?\.)?\[/g;
  const listed = /Object\.(?:keys|values|entries)\((?:[^()]|\([^()]*\))*?([\w$]*)\s*\.skills\b/g;
  const isSummary = (receiver: string) => /(^s|S)ummary$/.test(receiver);
  const reads = (text: string) =>
    /\[\s*['"]skills['"]\s*\]/.test(text) || [...text.matchAll(indexed), ...text.matchAll(listed)].some((m) => !isSummary(m[1]!));
  const product = ALL.filter((f) => area(f) !== 'engine' && f.endsWith('.ts') && !f.endsWith('.test.ts') && !isTestSupport(f));

  it('scans the grade panel’s words and the app, and tells a record read from the summary’s list', () => {
    expect(product.map(rel)).toEqual(expect.arrayContaining(['app/grown-up.ts', 'app/app.ts']));
    for (const read of ['state.skills[id]?.placement', 'after.skills?.[id]', "child['skills']", 'Object.entries(cur.child.skills)', 'Object.values(clone(state).skills)', 'Object.keys(a, b(c).skills)']) {
      expect(reads(read), read).toBe(true);
    }
    for (const fine of ['summary.skills.filter((s) => s.placement)', 'summary.skills[0]', 'adultSummary.skills[0]', 'Object.values(summary.skills)', 'f.gradeOneSkills', 'const skills = tryOutChoices(games)']) {
      expect(reads(fine), fine).toBe(false);
    }
    // What it cannot catch, as the comment says.
    expect(reads('const { skills } = child; skills[id]')).toBe(false);
    expect(reads('Object.values(a(b(c)).skills)')).toBe(false);
  });

  it('outside src/engine, no product code reads a child’s skill records by name', () => {
    const bad = product.filter((f) => reads(readFileSync(f, 'utf8'))).map(rel);
    expect(bad).toEqual([]);
  });
});

describe('product words', () => {
  // Built from parts so this file does not trip its own check.
  const avoided = new RegExp(`\\b(${['lev' + 'el', 'ru' + 'ng', 'lad' + 'der', 'stre' + 'ak'].join('|')})s?\\b`, 'i');
  const credited = new RegExp(`\\b${'Ta' + 'ng'}\\b`, 'i');
  const product = [
    ...ALL.filter((f) => area(f) !== 'engine' && !f.endsWith('boundaries.test.ts')),
    join(ROOT, 'index.html'),
  ];

  it('never uses the earlier project’s words', () => {
    const bad = product.filter((f) => avoided.test(readFileSync(f, 'utf8'))).map((f) => relative(ROOT, f));
    expect(bad).toEqual([]);
  });

  it('never uses the name of the earlier game’s dragon (ids stay as they were stored)', () => {
    // Built from parts so this file does not trip its own check. The stored id m-prism is lower case and stays.
    const dragon = new RegExp(`\\b${'Pri' + 'sm'}\\b`);
    const bad = product.filter((f) => dragon.test(readFileSync(f, 'utf8'))).map((f) => relative(ROOT, f));
    expect(bad).toEqual([]);
  });

  it('never names the credited source', () => {
    const bad = [...product, ...ALL].filter((f) => !f.endsWith('boundaries.test.ts') && credited.test(readFileSync(f, 'utf8')));
    expect(bad.map((f) => relative(ROOT, f))).toEqual([]);
  });
});

describe('"break apart" is only ever a verb in a spoken sentence (docs/originality/make-ten-mover.md, Breakapart)', () => {
  it('appears in product code only as the spoken line\'s own name and its one sentence piece, "Break apart the", a verb with its object', () => {
    const product = ALL.filter((p) => !/\.test\.ts$/.test(p) && !isTestSupport(p));
    const stripComments = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    const ALLOWED = ['LINES.breakApart(', 'breakApart: (', "w('break-apart-the', 'Break apart the')"];
    const uses: { file: string; text: string }[] = [];
    for (const p of product) {
      const text = stripComments(readFileSync(p, 'utf8'));
      for (const m of text.matchAll(/break[\s_-]*apart/gi)) {
        const at = m.index!;
        const allowed = ALLOWED.find((a) => {
          for (let j = text.indexOf(a); j !== -1; j = text.indexOf(a, j + 1)) if (j <= at && at < j + a.length) return true;
          return false;
        });
        uses.push({ file: rel(p), text: allowed ?? text.slice(Math.max(0, at - 20), at + 30) });
      }
    }
    expect(uses.some((u) => u.text.startsWith('w('))).toBe(true);
    for (const u of uses) expect(ALLOWED, `${u.file}: ${u.text}`).toContain(u.text);
    // The piece is defined once, in the catalogue.
    expect([...new Set(uses.filter((u) => u.text.startsWith('w(')).map((u) => u.file))]).toEqual(['voice/catalogue.ts']);
    expect(readFileSync(join(SRC, 'voice/catalogue.ts'), 'utf8').split(ALLOWED[2]!).length - 1).toBe(1);
  });
});
