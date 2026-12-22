/**
 * A small stand-in for the page, for the walk only (tools/walk/walker.ts): just enough of the DOM for the games'
 * views to draw on, and the same markup out of it as happy-dom gives. The walk draws about 150,000 states and reads
 * nothing of each but its markup, and happy-dom spent nearly all of the walk's time on what is not read.
 *
 * It never guesses: a view that uses anything not here throws NotHere (reading, setting or calling), and the walker
 * draws that walk with happy-dom instead. `npm run walk -- --check-page` draws every walk both ways and compares.
 */

/** A view asked this page for something it does not have: the walk is drawn with happy-dom. */
export class NotHere extends Error {}

const SVG = 'http://www.w3.org/2000/svg';
/** The elements that hold any markup as a <div> does. */
const PLAIN = new Set(['div', 'span', 'button', 'section']);
/** Elements whose text is written otherwise. */
const RAW = new Set(['style', 'script', 'textarea', 'title', 'template', 'noscript', 'iframe', 'xmp', 'plaintext']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const missing = (key: PropertyKey): never => {
  throw new NotHere(`the walk's page has no ${String(key)} (tools/walk/page.ts)`);
};
/** Under every class here: reached only by a name the class does not have. */
const nothing = new Proxy(Object.create(null) as object, {
  // A symbol or `then` or `toJSON` is JavaScript asking, not a view.
  get: (_, key) => (typeof key === 'symbol' || key === 'then' || key === 'toJSON' ? undefined : missing(key)),
  set: (_, key) => missing(key),
  has: (_, key) => (typeof key === 'symbol' ? false : missing(key)),
});
const Strict = function () {} as unknown as new () => object;
Strict.prototype = nothing;

const escapeText = (s: string) => (/[&<>\u00a0]/.test(s) ? s.replace(/&/g, '&amp;').replace(/\u00a0/g, '&nbsp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') : s);
const escapeAttribute = (s: string) => (/[&"]/.test(s) ? s.replace(/&/g, '&amp;').replace(/"/g, '&quot;') : s);

class PageText extends Strict {
  readonly nodeType = 3;
  parentNode: PageElement | null = null;
  private text: string;
  constructor(text: string) {
    super();
    this.text = text;
  }
  get textContent(): string {
    return this.text;
  }
  set textContent(text: unknown) {
    this.text = typeof text === 'string' ? text : missing('textContent that is not a string');
  }
  get markup() {
    return escapeText(this.text);
  }
}

/** Markup set with innerHTML, kept as happy-dom writes it. */
class PageMarkup extends Strict {
  parentNode: PageElement | null = null;
  readonly markup: string;
  constructor(markup: string) {
    super();
    this.markup = markup;
  }
}

type Child = PageElement | PageText | PageMarkup;

class PageStyle extends Strict {
  private readonly of: PageElement;
  constructor(of: PageElement) {
    super();
    this.of = of;
  }
  /** Adds a property to the element's style; one that is there already is not here. */
  setProperty(name: string, value: string) {
    const was = this.of.getAttribute('style');
    if (was !== null || !name.startsWith('--') || typeof value !== 'string' || !/^[\w.%#-]+$/.test(value)) missing(`style.setProperty over a style, or of ${name}: ${value}`);
    this.of.setAttribute('style', `${name}: ${value};`);
  }
}

/** One step of a selector: a tag or *, classes, and attributes with or without a value. */
interface Simple {
  readonly tag: string | null;
  readonly classes: readonly string[];
  readonly attributes: readonly (readonly [string, string | null])[];
}
const selectors = new Map<string, readonly Simple[]>();
/** Steps parted by spaces (each inside the one before); anything else a selector can say is not here. */
function parse(selector: string): readonly Simple[] {
  const known = selectors.get(selector);
  if (known) return known;
  const steps = selector.trim().split(/\s+/).map((one): Simple => {
    if (!/^(\*|[a-z][a-z0-9]*)?(\.[\w-]+|\[[a-z-]+(="[^"\]\s]*")?\])*$/.test(one) || one === '') return missing(`selector ${selector}`);
    return {
      tag: /^[a-z][a-z0-9]*/i.exec(one)?.[0] ?? null,
      classes: [...one.replace(/\[[^\]]*\]/g, '').matchAll(/\.([\w-]+)/g)].map((m) => m[1]!),
      attributes: [...one.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)].map((m) => [m[1]!, m[2] ?? null] as const),
    };
  });
  selectors.set(selector, steps);
  return steps;
}

class PageElement extends Strict {
  readonly nodeType = 1;
  parentNode: PageElement | null = null;
  readonly childNodes: Child[] = [];
  private readonly attributes_ = new Map<string, string>();
  private readonly page: Page;
  private readonly tag: string;
  private readonly svg: boolean;
  constructor(page: Page, tag: string, svg: boolean) {
    super();
    this.page = page;
    this.tag = tag;
    this.svg = svg;
  }

  private key(name: string) {
    return this.svg ? name : name.toLowerCase();
  }
  setAttribute(name: string, value: unknown) {
    this.attributes_.set(this.key(name), String(value));
  }
  getAttribute(name: string): string | null {
    return this.attributes_.get(this.key(name)) ?? null;
  }
  removeAttribute(name: string) {
    this.attributes_.delete(this.key(name));
  }
  toggleAttribute(name: string, force: boolean) {
    if (typeof force !== 'boolean') missing('toggleAttribute without a second argument');
    if (!force) this.attributes_.delete(this.key(name));
    else if (this.getAttribute(name) === null) this.setAttribute(name, '');
    return force;
  }
  get dataset(): Readonly<Record<string, string | undefined>> {
    return new Proxy({}, {
      get: (_, key) => (typeof key === 'string' ? (this.getAttribute(`data-${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`) ?? undefined) : undefined),
      set: (_, key) => missing(`dataset.${String(key)} =`),
    });
  }
  get style() {
    return new PageStyle(this);
  }

  private adopt(child: unknown): Child {
    const node = typeof child === 'string' ? new PageText(child) : child;
    if (!(node instanceof PageElement || node instanceof PageText || node instanceof PageMarkup)) return missing('child of another page');
    if (node.parentNode) node.parentNode.childNodes.splice(node.parentNode.childNodes.indexOf(node), 1);
    node.parentNode = this;
    return node;
  }
  appendChild<T>(child: T): T {
    if (typeof child === 'string') missing('appendChild of a text');
    this.childNodes.push(this.adopt(child));
    return child;
  }
  append(...children: unknown[]) {
    for (const c of children) this.childNodes.push(this.adopt(c));
  }
  insertBefore<T>(child: T, before: unknown): T {
    const node = this.adopt(child);
    const at = before === null ? this.childNodes.length : this.childNodes.indexOf(before as Child);
    if (at < 0) missing('insertBefore a node that is not a child');
    this.childNodes.splice(at, 0, node);
    return child;
  }
  replaceWith(other: unknown) {
    const parent = this.parentNode ?? missing('replaceWith for an element with no parent');
    parent.insertBefore(other, this);
    parent.childNodes.splice(parent.childNodes.indexOf(this), 1);
    this.parentNode = null;
  }
  /** Nothing drawn in a walk is put on the page. */
  readonly isConnected = false;
  get lastElementChild(): PageElement | null {
    for (let i = this.childNodes.length - 1; i >= 0; i--) {
      const c = this.childNodes[i];
      if (c instanceof PageMarkup) missing('lastElementChild over innerHTML');
      if (c instanceof PageElement) return c;
    }
    return null;
  }
  get previousElementSibling(): PageElement | null {
    const all = this.parentNode?.childNodes ?? [];
    for (let i = all.indexOf(this) - 1; i >= 0; i--) {
      const c = all[i];
      if (c instanceof PageMarkup) missing('previousElementSibling over innerHTML');
      if (c instanceof PageElement) return c;
    }
    return null;
  }
  /** A button's. */
  get disabled() {
    return this.getAttribute('disabled') !== null;
  }
  set disabled(on: boolean) {
    if (this.tag !== 'button') missing(`disabled on ${this.tag}`);
    this.toggleAttribute('disabled', Boolean(on));
  }
  get firstChild(): Child | null {
    return this.childNodes[0] ?? null;
  }
  get textContent(): string {
    return this.childNodes.map((c) => (c instanceof PageMarkup ? missing('textContent over innerHTML') : c.textContent)).join('');
  }
  set textContent(text: unknown) {
    if (typeof text !== 'string') missing('textContent that is not a string');
    this.clear();
    if (text !== '') this.append(text);
  }
  set innerHTML(markup: string) {
    // Read as if in a <div>, which is right in these alone.
    if (this.svg || !PLAIN.has(this.tag) || markup === '') missing(`innerHTML of ${this.tag}${markup === '' ? ' set empty' : ''}`);
    this.clear();
    this.childNodes.push(this.adopt(new PageMarkup(this.page.written(markup))));
  }
  private clear() {
    for (const c of this.childNodes) c.parentNode = null;
    this.childNodes.length = 0;
  }
  /** Listeners are never called: the walk sends the runner its answers itself. */
  addEventListener() {}

  private is(s: Simple): boolean {
    if (s.tag !== null && s.tag !== this.tag) return false;
    if (s.classes.length > 0) {
      const own = (this.getAttribute('class') ?? '').split(/\s+/);
      if (!s.classes.every((c) => own.includes(c))) return false;
    }
    return s.attributes.every(([name, value]) => {
      const own = this.getAttribute(name);
      return own !== null && (value === null || own === value);
    });
  }
  private matchesAll(steps: readonly Simple[]): boolean {
    if (!this.is(steps.at(-1)!)) return false;
    let i = steps.length - 2;
    // Every step is "inside", so taking the nearest that fits each never misses a match.
    for (let up = this.parentNode; up && i >= 0; up = up.parentNode) if (up.is(steps[i]!)) i--;
    return i < 0;
  }
  querySelectorAll(selector: string): PageElement[] {
    const steps = parse(selector);
    const out: PageElement[] = [];
    const visit = (e: PageElement) => {
      for (const c of e.childNodes) {
        if (c instanceof PageMarkup) missing('querySelector over innerHTML');
        if (!(c instanceof PageElement)) continue;
        if (c.matchesAll(steps)) out.push(c);
        visit(c);
      }
    };
    visit(this);
    return out;
  }
  querySelector(selector: string): PageElement | null {
    return this.querySelectorAll(selector)[0] ?? null;
  }

  get markup(): string {
    let out = `<${this.tag}`;
    for (const [k, v] of this.attributes_) out += ` ${k}="${escapeAttribute(v)}"`;
    out += '>';
    if (!this.svg && VOID.has(this.tag)) return out;
    for (const c of this.childNodes) out += c.markup;
    return `${out}</${this.tag}>`;
  }
  get outerHTML() {
    return this.markup;
  }
}

/** The document the views draw on. `view` and `written` are happy-dom's: its window, and its writing of a markup set whole. */
export class Page extends Strict {
  readonly defaultView: unknown;
  private readonly rewrite: (markup: string) => string;
  private readonly rewritten = new Map<string, string>();
  constructor(view: unknown, rewrite: (markup: string) => string) {
    super();
    this.defaultView = view;
    this.rewrite = rewrite;
  }
  createElement(tag: string) {
    if (RAW.has(tag.toLowerCase())) missing(`createElement ${tag}`);
    return new PageElement(this, tag.toLowerCase(), false);
  }
  createElementNS(ns: string, tag: string) {
    if (ns !== SVG) missing(`createElementNS ${ns}`);
    if (RAW.has(tag)) missing(`createElementNS ${tag}`);
    return new PageElement(this, tag, true);
  }
  createTextNode(text: string) {
    return new PageText(String(text));
  }
  /** Nothing drawn in a walk is put on the page, so nothing is found on it. */
  querySelector() {
    return null;
  }
  written(markup: string): string {
    let out = this.rewritten.get(markup);
    if (out === undefined) this.rewritten.set(markup, (out = this.rewrite(markup)));
    return out;
  }
}
