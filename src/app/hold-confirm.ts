/**
 * A button that must be pressed and held to confirm (the grown-up's grade change).
 *
 * Only a press held for the whole `ms` confirms. A click with no press behind
 * it, a tap, or a press released, cancelled or taken away early does nothing,
 * and the bar empties. Pointer events, so a finger, a pencil or a mouse all
 * work, with no hover; the pointer is captured, so a finger drifting a little
 * while held does not cancel. Enter or Space held works the same way.
 */
export type HoldState = 'idle' | 'holding' | 'done';

export interface HoldOptions {
  readonly ms: number;
  /** 0 to 1, as the hold goes on; 0 again when it is cancelled. */
  readonly onProgress: (p: number) => void;
  readonly onState?: (s: HoldState) => void;
  readonly onDone: () => void;
}

export interface HoldControl {
  /** Stop a hold in progress (for example when the page is hidden). */
  cancel(): void;
}

const TICK_MS = 50;

export function holdToConfirm(el: HTMLElement, opts: HoldOptions): HoldControl {
  let state: HoldState = 'idle';
  let by: string | null = null; // the pointer or key holding it
  let start = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let ticker: ReturnType<typeof setInterval> | null = null;

  const clear = () => {
    if (timer !== null) clearTimeout(timer);
    if (ticker !== null) clearInterval(ticker);
    timer = ticker = null;
  };
  const set = (s: HoldState) => {
    state = s;
    opts.onState?.(s);
  };
  const begin = (who: string) => {
    if (state !== 'idle') return;
    by = who;
    start = Date.now();
    set('holding');
    opts.onProgress(0);
    ticker = setInterval(() => opts.onProgress(Math.min(1, (Date.now() - start) / opts.ms)), TICK_MS);
    timer = setTimeout(() => {
      clear();
      by = null;
      opts.onProgress(1);
      set('done');
      opts.onDone();
      // Ready again: if the confirmation was ignored (or the button is still on screen), it must not stay "done".
      if (state === 'done') {
        opts.onProgress(0);
        set('idle');
      }
    }, opts.ms);
  };
  const cancel = () => {
    if (state !== 'holding') return;
    clear();
    by = null;
    opts.onProgress(0);
    set('idle');
  };
  const end = (who: string) => {
    if (who === by) cancel();
  };

  el.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button > 0) return;
    if (state !== 'idle') return;
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Not every browser can capture; pointerleave then ends the hold.
    }
    begin(`pointer:${e.pointerId}`);
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
    el.addEventListener(type, (e) => end(`pointer:${(e as PointerEvent).pointerId}`));
  }
  const isKey = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ';
  el.addEventListener('keydown', (e) => {
    if (!isKey(e)) return;
    e.preventDefault(); // no click from the key
    if (!e.repeat) begin(`key:${e.key}`);
  });
  el.addEventListener('keyup', (e) => {
    if (isKey(e)) {
      e.preventDefault();
      end(`key:${e.key}`);
    }
  });
  el.addEventListener('blur', cancel);
  // A click is never a confirmation on its own.
  el.addEventListener('click', (e) => e.preventDefault());
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  return { cancel };
}
