// Entry point: mounts the app. Progress stays on this device; nothing is sent anywhere.
import './app/styles.css';
import './app/grown-up.css';
import './app/acts.css';
// The phone layouts, after the app's own stylesheets so they win a tie; they match no iPad size (phone.test.ts).
import './app/phone.css';
import { createApp } from './app/app';
import { createDeviceSpeaker } from './voice';

const root = document.querySelector<HTMLDivElement>('#app');
if (root) {
  createApp({
    doc: document,
    root,
    storage: () => window.localStorage,
    speaker: createDeviceSpeaker(),
    now: () => Date.now(),
    rng: Math.random,
    // No reducedMotion: the app reads prefers-reduced-motion itself at each presentation, guarded where
    // matchMedia is missing (app.ts; app.motion.test.ts).
  });
}

// No double-tap or pinch zoom on the iPad.
document.addEventListener('dblclick', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
