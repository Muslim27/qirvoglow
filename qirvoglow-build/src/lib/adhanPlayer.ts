// Module-level adhan player singleton.
// The Audio element and its state live OUTSIDE any React component, so
// switching pages (Home/Quran/...) or minimizing the app does not reset
// the Stop button while the adhan keeps playing in the background.
// The adhan audio is EMBEDDED in the app (public/audio/adhan.mp3,
// leading silence trimmed) so a tap starts sound instantly, offline,
// with no stream buffering. (The streamed original had ~9s of silence
// at its start, which is why the adhan seemed to start seconds late.)

export type AdhanState = 'idle' | 'loading' | 'playing';

const ADHAN_URL = '/audio/adhan.mp3';

let audio: HTMLAudioElement | null = null;
let state: AdhanState = 'idle';
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => {
    try { fn(); } catch { /* ignore */ }
  });
}

function setState(next: AdhanState) {
  if (state === next) return;
  state = next;
  notify();
}

function ensureAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = 'auto';
    audio.src = ADHAN_URL;
    audio.onended = () => setState('idle');
    audio.onerror = () => {
      if (state === 'loading') setState('idle');
    };
    // Returning from minimize / another app: re-sync any mounted button.
    try {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) notify();
      });
    } catch { /* ignore */ }
  }
  return audio;
}

/** Start buffering the adhan in the background (call on app start). */
export function preloadAdhan() {
  try {
    const a = ensureAudio();
    if (state === 'idle' && a.readyState < 3) a.load();
  } catch { /* ignore */ }
}

export function subscribeAdhan(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

export function getAdhanState(): AdhanState {
  // Truth from the element itself, in case events were missed while
  // the page was unmounted or the app was minimized.
  if (audio && !audio.paused && !audio.ended) return 'playing';
  return state;
}

export function stopAdhan() {
  if (audio) {
    try { audio.pause(); audio.currentTime = 0; } catch { /* ignore */ }
  }
  setState('idle');
}

/**
 * Tap handler: idle -> play (Stop shows instantly, sound starts as soon
 * as the preloaded buffer allows); loading/playing -> stop.
 * onFail runs if playback cannot start (e.g. offline) for chime fallback.
 */
export function toggleAdhan(onFail?: () => void) {
  const a = ensureAudio();
  if (state !== 'idle' || (!a.paused && !a.ended)) {
    stopAdhan();
    return;
  }
  // Optimistic: button flips to Stop the moment it is tapped.
  setState('loading');
  try { a.currentTime = 0; } catch { /* ignore */ }
  const p = a.play();
  if (p && typeof p.then === 'function') {
    p.then(() => {
      if (state === 'loading') setState('playing');
    }).catch(() => {
      // A stop tap during loading also rejects play(); only fall back
      // if we are still waiting to play.
      if (state === 'loading') {
        setState('idle');
        onFail?.();
      }
    });
  } else {
    setState('playing');
  }
}
