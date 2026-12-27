/**
 * Synthesized tactile audio feedback & gentle chimes using Web Audio API.
 * Zero external audio files needed — works instantaneously offline.
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function triggerHaptic(pattern: number | number[] = 14) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported devices
    }
  }
}

/** Beautiful loud bead "tuk" for Dhikr counter — sound only, no vibration.
 *  Routed through a compressor so it can be loud and clear without distortion. */
let tukBus: DynamicsCompressorNode | null = null;
export function playBeadTuk(isTargetComplete = false) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (!tukBus) {
    tukBus = ctx.createDynamicsCompressor();
    tukBus.threshold.value = -18; tukBus.knee.value = 18; tukBus.ratio.value = 8;
    tukBus.attack.value = 0.002; tukBus.release.value = 0.12;
    const master = ctx.createGain(); master.gain.value = 0.95;
    tukBus.connect(master); master.connect(ctx.destination);
  }
  const out = tukBus;

  // Warm wooden bead body — loud
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isTargetComplete ? 620 : 420, now);
  osc.frequency.exponentialRampToValueAtTime(isTargetComplete ? 260 : 150, now + 0.06);
  gain.gain.setValueAtTime(0.85, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.1);
  // Bright golden "ting" + harmonic so each count rings beautifully
  [[isTargetComplete ? 2093 : 1760, 0.42, 0.22], [isTargetComplete ? 3136 : 2637, 0.16, 0.14]].forEach(([freq, vol, dur]) => {
    const ting = ctx.createOscillator(); const tg = ctx.createGain();
    ting.type = 'sine'; ting.frequency.setValueAtTime(freq, now);
    tg.gain.setValueAtTime(vol, now); tg.gain.exponentialRampToValueAtTime(0.001, now + dur);
    ting.connect(tg); tg.connect(out); ting.start(now); ting.stop(now + dur + 0.02);
  });

  if (isTargetComplete) {
    // Gentle golden harmonic chord on target completion
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, now + i * 0.09);
      g.gain.setValueAtTime(0.0001, now + i * 0.09);
      g.gain.linearRampToValueAtTime(0.2, now + i * 0.09 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.9);
      o.connect(g);
      g.connect(out);
      o.start(now + i * 0.09);
      o.stop(now + i * 0.09 + 1.0);
    });
  }
}

/** Serene Adhan-inspired pentatonic chime for prayer alert & Fajr alarm preview */
export function playAdhanChime(variant: 'makkah' | 'madinah' | 'soft-bell' | 'aqsa' = 'soft-bell') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const sequences: Record<string, number[]> = {
    makkah: [293.66, 349.23, 392.0, 440.0, 392.0],
    madinah: [261.63, 329.63, 392.0, 523.25],
    aqsa: [293.66, 329.63, 440.0, 392.0],
    'soft-bell': [392.0, 523.25, 659.25],
  };
  const notes = sequences[variant] || sequences['soft-bell'];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = now + i * 0.34;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 1.25);
  });
}

/** Repeating gentle Fajr wake-up alarm loop controller */
let alarmInterval: number | null = null;
export function startAlarmTone(variant: 'makkah' | 'madinah' | 'soft-bell' | 'aqsa' = 'makkah') {
  stopAlarmTone();
  playAdhanChime(variant);
  alarmInterval = window.setInterval(() => {
    playAdhanChime(variant);
  }, 2600);
}

export function stopAlarmTone() {
  if (alarmInterval !== null) {
    window.clearInterval(alarmInterval);
    alarmInterval = null;
  }
}

/** Speak Arabic text (e.g., 99 Names of Allah pronunciation) using Web Speech API fallback */
export function speakArabic(text: string, rate = 0.85, female = false) {
  const bridge = (window as any)?.QirvoBridge;
  if (bridge?.speakVoice) { bridge.speakVoice(text, female); return; }
  if (bridge?.speak) { bridge.speak(text); return; }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ar-SA';
    utter.rate = rate;
    // Male must sound clearly male even on a female base voice.
    utter.pitch = female ? 1.25 : 0.55;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore if speech synthesis is unavailable
  }
}

/** One soft but clear wood-block tick per countdown second; higher near the end. */
export function playCountTick(urgent: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(urgent ? 1500 : 1050, now);
  o.frequency.exponentialRampToValueAtTime(urgent ? 1100 : 750, now + 0.07);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(urgent ? 0.32 : 0.22, now + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  o.connect(g); g.connect(ctx.destination);
  o.start(now); o.stop(now + 0.12);
}

/** Quiz feedback: proper success chime + celebration sparkle / wrong buzz (WebAudio) */
export function playQuizSound(correct: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  if (correct) {
    // Firework celebration: rocket whistle up, sky bursts, then chime.
    const whistle = ctx.createOscillator(); const wg = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(620, now);
    whistle.frequency.exponentialRampToValueAtTime(1900, now + 0.5);
    wg.gain.setValueAtTime(0.0001, now);
    wg.gain.linearRampToValueAtTime(0.045, now + 0.08);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    whistle.connect(wg); wg.connect(ctx.destination);
    whistle.start(now); whistle.stop(now + 0.6);
    // Three sky-burst pops with crackle, matching the three rockets
    [0.55, 0.93, 1.31].forEach((delay, bi) => {
      const t = now + delay;
      const thump = ctx.createOscillator(); const tg2 = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(160, t);
      thump.frequency.exponentialRampToValueAtTime(48, t + 0.28);
      tg2.gain.setValueAtTime(0.20, t);
      tg2.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      thump.connect(tg2); tg2.connect(ctx.destination);
      thump.start(t); thump.stop(t + 0.35);
      const noiseLen = Math.floor(ctx.sampleRate * 0.5);
      const buffer = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        const decay = Math.pow(1 - i / noiseLen, 2.2);
        const crackle = Math.random() < 0.08 ? 1 : 0.25;
        data[i] = (Math.random() * 2 - 1) * decay * crackle;
      }
      const noise = ctx.createBufferSource(); noise.buffer = buffer;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1800 + bi * 500, t); bp.Q.value = 0.7;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.16, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      noise.connect(bp); bp.connect(ng); ng.connect(ctx.destination);
      noise.start(t);
    });
    // Rising major arpeggio (C5 E5 G5 C6) with bell harmonics — classic "correct!" chime
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = now + 0.5 + i * 0.09;
      [1, 2, 3].forEach((h) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(freq * h, t);
        const vol = h === 1 ? 0.22 : h === 2 ? 0.07 : 0.025;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(vol, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 3 ? 1.1 : 0.6));
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 1.2);
      });
    });
    // Sparkle shimmer on top
    [2093, 2637, 3136].forEach((freq, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(freq, now + 0.86 + i * 0.07);
      g.gain.setValueAtTime(0.0001, now + 0.86 + i * 0.07);
      g.gain.linearRampToValueAtTime(0.06, now + 0.88 + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.4 + i * 0.07);
      o.connect(g); g.connect(ctx.destination);
      o.start(now + 0.86 + i * 0.07); o.stop(now + 1.5 + i * 0.07);
    });
    triggerHaptic([20, 40, 20, 40, 30]);
  } else {
    // Classic wrong-answer buzz: two descending low sawtooth tones through lowpass
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.setValueAtTime(900, now);
    filter.connect(ctx.destination);
    [220, 174.61].forEach((freq, i) => {
      const t = now + i * 0.22;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(freq, t);
      o.frequency.linearRampToValueAtTime(freq * 0.92, t + 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.setValueAtTime(0.14, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g); g.connect(filter);
      o.start(t); o.stop(t + 0.3);
    });
    triggerHaptic(90);
  }
}

/** 99-Names quiz answers. Correct: mallet fanfare, warm chord, applause,
 *  two sky pops. Wrong: a soft, round two-note "oh-oh" (no harsh buzz). */
let quizBus: DynamicsCompressorNode | null = null;
export function playQuizResult(correct: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  if (!quizBus) {
    quizBus = ctx.createDynamicsCompressor();
    quizBus.threshold.value = -16; quizBus.knee.value = 20; quizBus.ratio.value = 6;
    quizBus.attack.value = 0.003; quizBus.release.value = 0.2;
    quizBus.connect(ctx.destination);
  }
  const out = quizBus;
  const tone = (freq: number, at: number, vol: number, dur: number, type: OscillatorType = 'sine', slideTo?: number) => {
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g); g.connect(out);
    o.start(at); o.stop(at + dur + 0.02);
  };
  const mallet = (freq: number, at: number, vol: number, dur: number) => {
    tone(freq, at, vol, dur);
    tone(freq * 3.93, at, vol * 0.22, dur * 0.25); // wooden bar overtone
    tone(freq * 2, at, vol * 0.12, dur * 0.6);
  };
  if (correct) {
    // Soft celesta bells with a gentle echo: no claps, thumps or noise.
    const echo = ctx.createDelay(); echo.delayTime.value = 0.17;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const wet = ctx.createGain(); wet.gain.value = 0.35;
    echo.connect(fb); fb.connect(echo); echo.connect(wet); wet.connect(out);
    const bell = (freq: number, at: number, vol: number, dur: number) => {
      [[1, 1], [2, 0.28], [3, 0.08]].forEach(([mult, amp]) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq * mult;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(vol * amp, at + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur / mult);
        o.connect(g); g.connect(out); g.connect(echo);
        o.start(at); o.stop(at + dur + 0.05);
      });
    };
    bell(783.99, now, 0.3, 0.7);
    bell(987.77, now + 0.11, 0.3, 0.7);
    bell(1174.66, now + 0.22, 0.3, 0.8);
    bell(1567.98, now + 0.36, 0.34, 1.5);
    bell(783.99, now + 0.36, 0.14, 1.5);
    triggerHaptic([18, 50, 28]);
  } else {
    mallet(329.63, now, 0.34, 0.3);
    mallet(246.94, now + 0.2, 0.36, 0.6);
    tone(130, now + 0.2, 0.22, 0.5, 'sine', 90);
    triggerHaptic([60, 60, 60]);
  }
}
