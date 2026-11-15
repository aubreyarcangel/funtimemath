/**
 * Reading a stylesheet in a test, without a browser: its blocks, its rules with the media query each stands in,
 * a rule's declarations, and the value of a length written with calc(), min(), max(), clamp(), px, vh, vw and
 * custom properties. Plain text; it does not model the cascade or selectors.
 */

/** A block of a stylesheet: its head (a selector list or an at-rule's prelude) and what is between its braces. */
export interface CssBlock {
  readonly head: string;
  readonly inner: string;
}

/** A style rule: its selector list, its body, and the `@media` prelude it stands in ('' outside any). */
export interface CssRule {
  readonly selector: string;
  readonly body: string;
  readonly media: string;
}

/** The text without its comments. */
export const uncommented = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, '');

/** The outermost blocks of a stylesheet (comments taken out); a nested block stays inside its parent's `inner`. */
export function cssBlocks(text: string): CssBlock[] {
  const chunk = uncommented(text);
  const out: CssBlock[] = [];
  let i = 0;
  while (i < chunk.length) {
    const open = chunk.indexOf('{', i);
    if (open < 0) {
      if (chunk.slice(i).trim() !== '') throw new Error(`text outside any block: ${chunk.slice(i).trim().slice(0, 60)}`);
      break;
    }
    let depth = 1;
    let j = open + 1;
    while (j < chunk.length && depth > 0) {
      if (chunk[j] === '{') depth++;
      else if (chunk[j] === '}') depth--;
      j++;
    }
    if (depth > 0) throw new Error(`an unclosed block: ${chunk.slice(i, open).trim()}`);
    out.push({ head: chunk.slice(i, open).trim(), inner: chunk.slice(open + 1, j - 1) });
    i = j;
  }
  return out;
}

/** Every style rule, inside `@media` blocks too; `@keyframes` are left out. */
export function cssRules(text: string, media = ''): CssRule[] {
  return cssBlocks(text).flatMap((b) => {
    if (b.head.startsWith('@media')) return cssRules(b.inner, b.head);
    if (b.head.startsWith('@')) return [];
    return [{ selector: b.head, body: b.inner, media }];
  });
}

/** The selectors of a rule's selector list (split at its own commas, not those inside `:has()` or `:not()`). */
export function selectorsOf(selector: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < selector.length; i++) {
    const c = selector[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (c === ',' && depth === 0) {
      out.push(selector.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(selector.slice(start).trim());
  return out;
}

/** A rule body's declarations, later ones winning. */
export function declarationsOf(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const d of body.split(';')) {
    const i = d.indexOf(':');
    if (i > 0) out[d.slice(0, i).trim()] = d.slice(i + 1).trim();
  }
  return out;
}

/**
 * A length in px: `calc()`, `min()`, `max()`, `clamp()`, `+ - * /`, numbers in px, vh or vw, plain numbers, and
 * `var(--x)` read from `vars` (themselves read the same way). It keeps the rules a browser keeps, and throws where
 * a browser would drop the value: `+` and `-` between two terms need a space on each side and terms of one kind
 * (two lengths or two numbers), `*` needs a plain number on one side, `/` a plain number other than 0 on its
 * right, and the whole must be a length (or 0). Anything else throws too, so a value the test cannot read never
 * passes silently.
 */
export function cssLength(expr: string, vars: Readonly<Record<string, string>>, viewport: { readonly w: number; readonly h: number }): number {
  const v = arithmetic(expand(expr, vars, []), expr, viewport);
  if (!v.length && v.value !== 0) throw new Error(`not a length: ${expr}`);
  return v.value;
}

/** The text with every `var(--x)` replaced by its value in brackets, read the same way. */
function expand(expr: string, vars: Readonly<Record<string, string>>, seen: readonly string[]): string {
  return expr.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
    if (seen.includes(name)) throw new Error(`a custom property that refers to itself: ${name}`);
    const v = vars[name];
    if (v === undefined) throw new Error(`no value for ${name} in ${expr}`);
    return `(${expand(v, vars, [...seen, name])})`;
  });
}

/** A value as CSS types it: a length (in px) or a plain number. */
interface Typed {
  readonly value: number;
  readonly length: boolean;
}

/** Evaluates lengths, numbers, + - * /, brackets, calc(), min(), max() and clamp(), as CSS does. Throws on anything else. */
function arithmetic(text: string, source: string, viewport: { readonly w: number; readonly h: number }): Typed {
  // Each token, and whether white space stands just before it.
  const tokens = [...text.matchAll(/(\s*)(\d*\.?\d+(?:e-?\d+)?(?:px|vh|vw)?(?![\w%])|calc|min|max|clamp|[-+*/(),]|\S+)/g)].map((m) => ({ t: m[2]!, space: m[1] !== '' }));
  let i = 0;
  const fail = (): never => {
    throw new Error(`a length the test cannot read: ${source}`);
  };
  const eat = (t: string) => (tokens[i]?.t === t ? (i++, true) : false);
  const expect = (t: string) => (eat(t) ? undefined : fail());
  /** A binary + or -: white space on both sides, as CSS requires (10px-5px is a length and a negative one). */
  const binary = (t: string) => {
    if (tokens[i]?.t !== t) return false;
    if (!tokens[i]!.space || !tokens[i + 1]?.space) return fail();
    i++;
    return true;
  };
  const same = (a: Typed, b: Typed) => (a.length === b.length ? a.length : fail());
  const sum = (): Typed => {
    let v = product();
    for (;;) {
      if (binary('+')) {
        const w = product();
        v = { value: v.value + w.value, length: same(v, w) };
      } else if (binary('-')) {
        const w = product();
        v = { value: v.value - w.value, length: same(v, w) };
      } else return v;
    }
  };
  const product = (): Typed => {
    let v = unary();
    for (;;) {
      if (eat('*')) {
        const w = unary();
        if (v.length && w.length) fail();
        v = { value: v.value * w.value, length: v.length || w.length };
      } else if (eat('/')) {
        const w = unary();
        if (w.length || w.value === 0) fail();
        v = { value: v.value / w.value, length: v.length };
      } else return v;
    }
  };
  const unary = (): Typed => {
    if (eat('-')) {
      const v = unary();
      return { value: -v.value, length: v.length };
    }
    return eat('+') ? unary() : atom();
  };
  const atom = (): Typed => {
    const t = tokens[i++]?.t;
    if (t === undefined) return fail();
    if (t === '(' || t === 'calc') {
      if (t === 'calc') expect('(');
      const v = sum();
      expect(')');
      return v;
    }
    if (t === 'min' || t === 'max' || t === 'clamp') {
      expect('(');
      const args = [sum()];
      while (eat(',')) args.push(sum());
      expect(')');
      for (const a of args) same(a, args[0]!);
      const length = args[0]!.length;
      const xs = args.map((a) => a.value);
      if (t === 'clamp') return xs.length === 3 ? { value: Math.max(xs[0]!, Math.min(xs[1]!, xs[2]!)), length } : fail();
      return { value: t === 'min' ? Math.min(...xs) : Math.max(...xs), length };
    }
    const m = /^(\d*\.?\d+(?:e-?\d+)?)(px|vh|vw)?$/.exec(t);
    if (!m) return fail();
    const x = Number(m[1]);
    const unit = m[2];
    if (unit === undefined) return { value: x, length: false };
    return { value: unit === 'vh' ? (x * viewport.h) / 100 : unit === 'vw' ? (x * viewport.w) / 100 : x, length: true };
  };
  const v = sum();
  if (i !== tokens.length) fail();
  return v;
}
