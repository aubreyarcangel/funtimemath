// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { layoutSplit, renderSplit } from '../../pictures';

const css = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../../app/styles.css'), 'utf8');

/** The body of the first rule whose selector is exactly `selector`, inside `text`. */
function rule(text: string, selector: string): string {
  const at = text.indexOf(`${selector} {`);
  if (at < 0) throw new Error(`no rule for ${selector}`);
  return text.slice(at, text.indexOf('}', at) + 1);
}

describe('the stylesheet and the split picture move the part together', () => {
  it('the slide starts from the distance the renderer gives, not a number of its own', () => {
    const at = css.indexOf('@keyframes split-out');
    expect(at).toBeGreaterThanOrEqual(0);
    const keyframes = css.slice(at, css.indexOf('\n', at));
    expect(keyframes).toMatch(/from \{ transform: translateX\(var\(--split-from\)\); \}/);
    expect(keyframes).not.toMatch(/\d+px/);
    const moving = renderSplit(document, layoutSplit('ten-frame', 7, 2), { kind: 'covered', moveMs: 600 }).querySelector('.moving')!;
    expect(moving.getAttribute('style')).toMatch(/--split-from: \d+px/);
  });

  it('with reduced motion there is no slide: the part is simply in its place', () => {
    const at = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(at).toBeGreaterThanOrEqual(0);
    expect(rule(css.slice(at), '.split .moving')).toMatch(/animation: none/);
  });

  it('Bond builder’s celebration sits in the stage’s flow, above the picture, not over it', () => {
    expect(rule(css, '.bb-stage .celebrate')).toMatch(/position: static/);
    expect(rule(css, '.bb-stage .celebrate')).toMatch(/order: -1/);
  });

  it('the stage fills from the bottom, so the celebration grows upward and the picture does not move', () => {
    expect(rule(css, '.bb-stage')).toMatch(/justify-content: flex-end/);
  });

  it('the part rests in its place: only the animation moves it', () => {
    expect(rule(css, '.split .moving')).toMatch(/animation-name: split-out/);
    expect(rule(css, '.split .moving')).not.toMatch(/transform/);
  });
});
