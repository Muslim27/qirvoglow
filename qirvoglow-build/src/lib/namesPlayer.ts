import { useEffect, useState } from 'react';

/** One player for the 99 names that survives page changes, so the Stop
 *  button and the highlight are still there when the user comes back. */
let audio: HTMLAudioElement | null = null;
let state: { num: number | null; all: boolean } = { num: null, all: false };
const subs = new Set<() => void>();
const set = (num: number | null, all: boolean) => { state = { num, all }; subs.forEach((f) => f()); };

export function stopNames() {
  if (audio) { audio.ontimeupdate = null; audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
  set(null, false);
}

/** Play one name; tapping the playing name again stops it. */
export function playName(num: number, onFail?: () => void) {
  const same = !state.all && state.num === num;
  stopNames();
  if (same) return;
  const a = new Audio(`/audio/names/name-${String(num).padStart(2, '0')}.mp3`);
  audio = a;
  set(num, false);
  a.onended = () => { if (audio === a) stopNames(); };
  a.play().catch(() => { if (audio === a) { stopNames(); onFail?.(); } });
}

export function toggleAllNames(starts: number[]) {
  if (state.all) { stopNames(); return; }
  stopNames();
  // One continuous file, so playback never stutters between names.
  const a = new Audio('/audio/names99.mp3');
  a.preload = 'auto';
  audio = a;
  set(1, true);
  a.ontimeupdate = () => {
    if (audio !== a) return;
    let i = 0;
    while (i < starts.length - 1 && starts[i + 1] <= a.currentTime) i++;
    if (state.num !== i + 1) set(i + 1, true);
  };
  a.onended = () => { if (audio === a) stopNames(); };
  a.onerror = () => { if (audio === a) stopNames(); };
  a.play().catch(() => { if (audio === a) stopNames(); });
}

export function useNamesPlayer() {
  const [s, setS] = useState(state);
  useEffect(() => {
    const f = () => setS(state);
    subs.add(f);
    f();
    return () => { subs.delete(f); };
  }, []);
  return s;
}
