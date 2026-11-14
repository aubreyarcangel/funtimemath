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
 * A length in px: `calc()`, `min()`, `max()`, `clamp()`, `+ - * /`, numbers in px, vh or vw, and `var(--x)` read
 * from `vars` (themselves evaluated). Anything else throws, so a value the test cannot read never passes silently.
 */
export function cssLength(expr: string, vars: Readonly<Record<string, string>>, viewport: { readonly w: number; readonly h: number }, seen: readonly string[] = []): number {
  const plain = expr
    .replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      if (seen.includes(name)) throw new Error(`a custom property that refers to itself: ${name}`);
      const v = vars[name];
      if (v === undefined) throw new Error(`no value for ${name} in ${expr}`);
      return `(${cssLength(v, vars, viewport, [...seen, name])})`;
    })
    .replace(/(\d*\.?\d+)(px|vh|vw)?\b/g, (_, n: string, unit: string | undefined) => {
      const x = Number(n);
      return String(unit === 'vh' ? (x * viewport.h) / 100 : unit === 'vw' ? (x * viewport.w) / 100 : x);
    })
    .replace(/\bcalc\(/g, '(');
  return arithmetic(plain, expr);
}

/** Evaluates numbers, + - * /, brackets, min(), max() and clamp(), as CSS does. Throws on anything else. */
function arithmetic(text: string, source: string): number {
  const tokens = text.match(/\d*\.?\d+(?:e-?\d+)?|min|max|clamp|[-+*/(),]|\S/g) ?? [];
  let i = 0;
  const fail = (): never => {
    throw new Error(`a length the test cannot read: ${source}`);
  };
  const eat = (t: string) => (tokens[i] === t ? (i++, true) : false);
  const expect = (t: string) => (eat(t) ? undefined : fail());
  const sum = (): number => {
    let v = product();
    for (;;) {
      if (eat('+')) v += product();
      else if (eat('-')) v -= product();
      else return v;
    }
  };
  const product = (): number => {
    let v = unary();
    for (;;) {
      if (eat('*')) v *= unary();
      else if (eat('/')) v /= unary();
      else return v;
    }
  };
  const unary = (): number => (eat('-') ? -unary() : eat('+') ? unary() : atom());
  const atom = (): number => {
    const t = tokens[i++];
    if (t === undefined) return fail();
    if (t === '(') {
      const v = sum();
      expect(')');
      return v;
    }
    if (t === 'min' || t === 'max' || t === 'clamp') {
      expect('(');
      const args = [sum()];
      while (eat(',')) args.push(sum());
      expect(')');
      if (t === 'clamp') return args.length === 3 ? Math.max(args[0]!, Math.min(args[1]!, args[2]!)) : fail();
      return t === 'min' ? Math.min(...args) : Math.max(...args);
    }
    return /^\d*\.?\d+(e-?\d+)?$/.test(t) ? Number(t) : fail();
  };
  const v = sum();
  if (i !== tokens.length) fail();
  return v;
}
