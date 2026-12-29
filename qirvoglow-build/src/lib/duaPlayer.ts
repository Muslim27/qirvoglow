import { useEffect, useState } from 'react';
import { playBeadTuk, speakArabic } from './sound';
import type { DuaItem } from '../types';

/** One dua player that lives outside the page, so the Stop button and the word
 *  highlight are still there after the user visits another page and returns. */
const RECORDED = ['m1', 'm2', 'm3', 'm4', 'm5', 'e1', 'e2', 'e3'];
let audio: HTMLAudioElement | null = null;
let timer: number | null = null;
let gen = 0;
let state: { id: string | null; word: number } = { id: null, word: -1 };
const subs = new Set<() => void>();
const set = (id: string | null, word: number) => {
  if (state.id === id && state.word === word) return;
  state = { id, word };
  subs.forEach((f) => f());
};

export function stopDua() {
  gen++;
  if (audio) { audio.ontimeupdate = null; audio.onended = null; audio.onerror = null; audio.pause(); audio = null; }
  if (timer) { window.clearInterval(timer); timer = null; }
  (window as any).QirvoBridge?.stopSpeak?.();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  set(null, -1);
}

/** Read the dua `repeats` times; `onRead` runs after each full reading. */
export function playDua(dua: DuaItem, repeats: number, female: boolean, onRead: () => void) {
  stopDua();
  const run = gen;
  const words = dua.arabic.split(/\s+/).length;
  let played = 0;
  const playOnce = () => {
    if (gen !== run) return;
    set(dua.id, 0);
    const finishOne = () => {
      if (gen !== run) return;
      played++;
      onRead();
      playBeadTuk(played >= repeats);
      if (played < repeats) window.setTimeout(playOnce, 700);
      else stopDua();
    };
    if (RECORDED.includes(dua.id)) {
      const a = new Audio(`/audio/${dua.id}.mp3`);
      audio = a;
      a.ontimeupdate = () => {
        if (gen === run && a.duration > 0) set(dua.id, Math.min(words - 1, Math.floor((a.currentTime / a.duration) * words)));
      };
      a.onended = finishOne;
      a.onerror = () => { if (gen === run) stopDua(); };
      a.play().catch(() => { if (gen === run) { speakArabic(dua.arabic, 0.8, female); window.setTimeout(finishOne, words * 650); } });
    } else {
      speakArabic(dua.arabic, 0.8, female);
      let i = 0;
      if (timer) window.clearInterval(timer);
      timer = window.setInterval(() => {
        if (gen !== run) return;
        i++;
        if (i >= words) { if (timer) window.clearInterval(timer); timer = null; finishOne(); }
        else set(dua.id, i);
      }, 650);
    }
  };
  playOnce();
}

export const playingDuaId = () => state.id;

export function useDuaPlayer() {
  const [s, setS] = useState(state);
  useEffect(() => {
    const f = () => setS(state);
    subs.add(f);
    f();
    return () => { subs.delete(f); };
  }, []);
  return s;
}
