// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { NO_PICK, type TensOnesPick } from './tens-ones-pad';
import { attachTensOnesPad, paintTensOnesPad, renderTensOnesPad, tensOnesKeyOf } from './tens-ones-pad-view';

const key = (pad: HTMLElement, row: string, value: number) => pad.querySelector<HTMLButtonElement>(`[data-row="${row}"][data-key="${value}"]`)!;
const pressed = (pad: HTMLElement) => [...pad.querySelectorAll('[aria-pressed="true"]')].map((b) => `${b.getAttribute('data-row')}:${b.getAttribute('data-key')}`);
const slot = (pad: HTMLElement, name: string) => pad.querySelector(`.tens-ones-readout [data-slot="${name}"]`)!;
const readout = (pad: HTMLElement) => pad.querySelector('.tens-ones-readout')!;

function mounted() {
  const pad = renderTensOnesPad(document, NO_PICK);
  document.body.replaceChildren(pad);
  const onAnswer = vi.fn<(total: number) => void>();
  const control = attachTensOnesPad(pad, onAnswer);
  return { pad, onAnswer, control };
}

describe('the tens and ones pad: view', () => {
  it('draws a complete tens row and a complete ones row, whatever is picked', () => {
    for (const pick of [NO_PICK, { tens: 90, ones: null, answered: false }, { tens: 90, ones: 4, answered: true }] as TensOnesPick[]) {
      const pad = renderTensOnesPad(document, pick);
      const rows = pad.querySelectorAll('.pad-row');
      expect(rows).toHaveLength(2);
      expect([...rows[0]!.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['10', '20', '30', '40', '50', '60', '70', '80', '90']);
      expect([...rows[1]!.querySelectorAll('button')].map((b) => b.textContent)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
      expect(pad.classList.contains('pad')).toBe(true);
      expect(pad.classList.contains('tens-ones-pad')).toBe(true);
    }
  });

  it('its keys look and press as the number pad’s keys, but never carry a value the 0 to 20 pad would submit', () => {
    const pad = renderTensOnesPad(document, NO_PICK);
    const keys = pad.querySelectorAll('button');
    expect(keys).toHaveLength(19);
    for (const b of keys) {
      expect(b.classList.contains('num-btn')).toBe(true);
      expect(b.getAttribute('type')).toBe('button');
      expect(b.hasAttribute('data-value')).toBe(false);
    }
  });

  it('a picked key stays visibly picked, one in each row', () => {
    const pad = renderTensOnesPad(document, { tens: 90, ones: 4, answered: true });
    expect(pressed(pad)).toEqual(['tens:90', 'ones:4']);
    expect(pressed(renderTensOnesPad(document, NO_PICK))).toEqual([]);
    expect(renderTensOnesPad(document, NO_PICK).querySelectorAll('[aria-pressed="false"]')).toHaveLength(19);
  });

  it('the readout says tens and ones: empty, then "90 and 4", then 94', () => {
    const empty = renderTensOnesPad(document, NO_PICK);
    expect(slot(empty, 'tens').textContent).toBe('');
    expect(slot(empty, 'ones').textContent).toBe('');
    expect(slot(empty, 'total').textContent).toBe('');
    expect(readout(empty).hasAttribute('data-answered')).toBe(false);

    const half = renderTensOnesPad(document, { tens: 90, ones: null, answered: false });
    expect(slot(half, 'tens').textContent).toBe('90');
    expect(slot(half, 'ones').textContent).toBe('');

    const other = renderTensOnesPad(document, { tens: null, ones: 4, answered: false });
    expect(slot(other, 'tens').textContent).toBe('');
    expect(slot(other, 'ones').textContent).toBe('4');

    const done = renderTensOnesPad(document, { tens: 90, ones: 4, answered: true });
    expect([slot(done, 'tens'), slot(done, 'ones'), slot(done, 'total')].map((s) => s.textContent)).toEqual(['90', '4', '94']);
    expect(readout(done).hasAttribute('data-answered')).toBe(true);
    expect(readout(done).textContent).toBe('90and4make94');
  });

  it('the readout before a pick is the same for every question: it cannot hint', () => {
    expect(readout(renderTensOnesPad(document, NO_PICK)).outerHTML).toBe(readout(renderTensOnesPad(document, NO_PICK)).outerHTML);
    expect(readout(renderTensOnesPad(document, NO_PICK)).textContent).toBe('andmake');
  });

  it('the readout sits at the end of the tens row, after its nine keys', () => {
    const tensRow = renderTensOnesPad(document, NO_PICK).querySelector('.tens-row')!;
    expect(tensRow.lastElementChild!.classList.contains('tens-ones-readout')).toBe(true);
  });

  it('the hidden pad is an empty place with the pad’s own classes, so it is exactly as tall', () => {
    const off = renderTensOnesPad(document, null);
    expect([...off.classList]).toEqual(['pad', 'tens-ones-pad', 'off']);
    expect(off.getAttribute('aria-hidden')).toBe('true');
    expect(off.children).toHaveLength(0);
  });

  it('finds the key under a tap, and nothing elsewhere', () => {
    const pad = renderTensOnesPad(document, NO_PICK);
    expect(tensOnesKeyOf(key(pad, 'tens', 70))).toEqual({ row: 'tens', value: 70 });
    expect(tensOnesKeyOf(key(pad, 'ones', 0))).toEqual({ row: 'ones', value: 0 });
    expect(tensOnesKeyOf(readout(pad))).toBeNull();
    expect(tensOnesKeyOf(pad)).toBeNull();
    expect(tensOnesKeyOf(null)).toBeNull();
  });
});

describe('the tens and ones pad: taps', () => {
  it('answers 94 once, on the tap that completes the pair, in either order', () => {
    const a = mounted();
    key(a.pad, 'tens', 90).click();
    expect(a.onAnswer).not.toHaveBeenCalled();
    key(a.pad, 'ones', 4).click();
    expect(a.onAnswer).toHaveBeenCalledTimes(1);
    expect(a.onAnswer).toHaveBeenCalledWith(94);

    const b = mounted();
    key(b.pad, 'ones', 4).click();
    key(b.pad, 'tens', 90).click();
    expect(b.onAnswer.mock.calls).toEqual([[94]]);
  });

  it('changing a pick before the pair is complete: the new key is picked and the old one is not', () => {
    const { pad, onAnswer, control } = mounted();
    key(pad, 'tens', 80).click();
    key(pad, 'tens', 90).click();
    expect(pressed(pad)).toEqual(['tens:90']);
    expect(slot(pad, 'tens').textContent).toBe('90');
    expect(control.pick).toEqual({ tens: 90, ones: null, answered: false });
    expect(onAnswer).not.toHaveBeenCalled();
    key(pad, 'ones', 4).click();
    expect(onAnswer.mock.calls).toEqual([[94]]);
  });

  it('after the answer, taps change nothing and answer nothing', () => {
    const { pad, onAnswer } = mounted();
    key(pad, 'tens', 90).click();
    key(pad, 'ones', 4).click();
    key(pad, 'ones', 5).click();
    key(pad, 'tens', 10).click();
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(pressed(pad)).toEqual(['tens:90', 'ones:4']);
    expect(slot(pad, 'total').textContent).toBe('94');
  });

  it('reset clears the picks and the readout for the next question, and the pad answers again', () => {
    const { pad, onAnswer, control } = mounted();
    key(pad, 'tens', 90).click();
    key(pad, 'ones', 4).click();
    control.reset();
    expect(pressed(pad)).toEqual([]);
    expect(readout(pad).outerHTML).toBe(readout(renderTensOnesPad(document, NO_PICK)).outerHTML);
    expect(control.pick).toBe(NO_PICK);
    key(pad, 'ones', 1).click();
    key(pad, 'tens', 20).click();
    expect(onAnswer.mock.calls).toEqual([[94], [21]]);
  });

  it('a tap on the readout or between keys does nothing', () => {
    const { pad, onAnswer, control } = mounted();
    (readout(pad) as HTMLElement).click();
    (pad.querySelector('.pad-row') as HTMLElement).click();
    pad.click();
    expect(control.pick).toBe(NO_PICK);
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('picking repaints in place: the same keys stay where they are, nothing is redrawn', () => {
    const { pad } = mounted();
    const before = [...pad.querySelectorAll('button')];
    key(pad, 'tens', 60).click();
    key(pad, 'ones', 5).click();
    expect([...pad.querySelectorAll('button')]).toEqual(before);
  });

  it('paint matches a fresh render of the same pick', () => {
    const pad = renderTensOnesPad(document, NO_PICK);
    for (const pick of [{ tens: 30, ones: null, answered: false }, { tens: null, ones: 7, answered: false }, { tens: 30, ones: 7, answered: true }, NO_PICK] as TensOnesPick[]) {
      paintTensOnesPad(pad, pick);
      expect(pad.outerHTML).toBe(renderTensOnesPad(document, pick).outerHTML);
    }
  });

  it('detach stops listening', () => {
    const { pad, onAnswer, control } = mounted();
    control.detach();
    key(pad, 'tens', 90).click();
    key(pad, 'ones', 4).click();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('can start from a pick already made, so a redraw of the same question keeps a half-made pick', () => {
    const pad = renderTensOnesPad(document, NO_PICK);
    document.body.replaceChildren(pad);
    const onAnswer = vi.fn<(total: number) => void>();
    const control = attachTensOnesPad(pad, onAnswer, { tens: 90, ones: null, answered: false });
    expect(pressed(pad)).toEqual(['tens:90']);
    expect(slot(pad, 'tens').textContent).toBe('90');
    key(pad, 'ones', 4).click();
    expect(onAnswer).toHaveBeenCalledWith(94);
    expect(control.pick).toEqual({ tens: 90, ones: 4, answered: true });
  });
});
