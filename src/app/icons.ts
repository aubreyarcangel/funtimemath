/** Drawn icons for the buttons around the games (original, inline SVG; nothing fetched). */
const icon = (body: string) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export const ICONS = {
  back: icon('<path d="M28 10L14 24l14 14"/><path d="M15 24h22"/>'),
  home: icon('<path d="M8 23L24 9l16 14"/><path d="M13 20v18h22V20" fill="#ffe9a8"/><path d="M21 38v-10h6v10" fill="#ff9e7a"/>'),
  speaker: icon('<path d="M8 19h8l10-8v26l-10-8H8Z" fill="#cfe4ff"/><path d="M32 17q5 7 0 14M37 12q9 12 0 24"/>'),
  /** My sky's way in: a crescent moon with a small star. */
  moon: icon('<path d="M30 6A19 19 0 1 0 43 35A15 15 0 0 1 30 6Z" fill="#ffe08a" stroke-width="3.5"/><path d="M11 8l1.8 3.7 3.7 1.8-3.7 1.8L11 19l-1.8-3.7-3.7-1.8 3.7-1.8Z" fill="#ffe08a" stroke-width="2"/>'),
  /** My sky: fly on to the next place, or back to the one before. */
  flyLeft: icon('<path d="M30 9L15 24l15 15"/>'),
  flyRight: icon('<path d="M18 9l15 15-15 15"/>'),
  play: icon('<path d="M17 11l20 13-20 13Z" fill="currentColor"/>'),
} as const;
