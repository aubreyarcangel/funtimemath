/**
 * No browser zoom: a child's pinch or double tap must never leave the app enlarged and part of a question off the screen.
 * iPad and iPhone browsers ignore the page's `user-scalable=no`, so the stylesheets' `touch-action` is the first guard
 * (`pan-x pan-y` on the page: fingers may scroll, never zoom) and these listeners are the second. They also stop a
 * trackpad's pinch, which touch-action does not cover (Safari sends it as a gesture, other browsers as a wheel with Ctrl).
 * The keyboard's zoom is left alone, for a grown-up who needs it.
 */
export function preventZoom(doc: Document): void {
  const stop = (e: Event) => e.preventDefault();
  for (const type of ['dblclick', 'gesturestart', 'gesturechange']) doc.addEventListener(type, stop, { passive: false });
  doc.addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
}
