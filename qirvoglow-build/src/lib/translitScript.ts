import type { LanguageCode } from '../types';

// Pronunciation (transliteration) in the selected language's own script.
// Latin-script languages (en/es/id/tr/fr/ms) keep the Latin transliteration;
// bn -> Bengali, ru -> Cyrillic, hi -> Devanagari, ur/ar -> Urdu/Arabic script.

type Unit = { kind: 'c' | 'v'; key: string };

const DIGRAPH_C = ['kh', 'gh', 'sh', 'dh', 'th', 'ch', 'zh'];
const DIGRAPH_V = ['aa', 'ee', 'oo', 'ii', 'uu', 'ai', 'au', 'ay', 'aw', 'ei', 'ou'];

function normalize(s: string): string {
  return s
    .replace(/[āĀ]/g, 'aa').replace(/[īĪ]/g, 'ee').replace(/[ūŪ]/g, 'oo')
    .replace(/[ḥḤ]/g, 'h').replace(/[ṣṢ]/g, 's').replace(/[ḍḌ]/g, 'd')
    .replace(/[ṭṬ]/g, 't').replace(/[ẓẒ]/g, 'z').replace(/[‘’'`ʿʾ]/g, '');
}

function units(word: string): Unit[] {
  const w = word.toLowerCase();
  const out: Unit[] = [];
  let i = 0;
  while (i < w.length) {
    const two = w.slice(i, i + 2);
    if (DIGRAPH_C.includes(two)) { out.push({ kind: 'c', key: two }); i += 2; continue; }
    if (DIGRAPH_V.includes(two)) { out.push({ kind: 'v', key: two }); i += 2; continue; }
    const ch = w[i];
    if ('aeiou'.includes(ch)) out.push({ kind: 'v', key: ch });
    else if (/[a-z]/.test(ch)) out.push({ kind: 'c', key: ch });
    else out.push({ kind: 'c', key: ch });
    i += 1;
  }
  return out;
}

interface ScriptMap {
  cons: Record<string, string>;
  vowelSign: Record<string, string>; // after a consonant
  vowelInit: Record<string, string>; // word start / after a vowel
  virama: string;
  clusterVirama: boolean; // virama between different consonants too
  initialY?: string;
  shaddaDouble?: boolean;
}

const BN: ScriptMap = {
  cons: { b: 'ব', c: 'ক', d: 'দ', f: 'ফ', g: 'গ', h: 'হ', j: 'জ', k: 'ক', l: 'ল', m: 'ম', n: 'ন', p: 'প', q: 'ক', r: 'র', s: 'স', t: 'ত', v: 'ভ', w: 'ওয়', x: 'ক্স', y: 'য়', z: 'জ', kh: 'খ', gh: 'গ', sh: 'শ', dh: 'জ', th: 'স', ch: 'চ', zh: 'জ' },
  vowelSign: { a: 'া', aa: 'া', i: 'ি', ee: 'ী', u: 'ু', oo: 'ূ', ii: 'ী', uu: 'ূ', e: 'ে', o: 'ো', ai: 'াই', au: 'াউ', ay: 'াই', aw: 'াউ', ei: 'েই', ou: 'োউ' },
  vowelInit: { a: 'আ', aa: 'আ', i: 'ই', ee: 'ঈ', u: 'উ', oo: 'ঊ', ii: 'ঈ', uu: 'ঊ', e: 'এ', o: 'ও', ai: 'আই', au: 'আউ', ay: 'আই', aw: 'আউ', ei: 'এই', ou: 'ওউ' },
  virama: '্', clusterVirama: false, initialY: 'ইয়',
};

const HI: ScriptMap = {
  cons: { b: 'ब', c: 'क', d: 'द', f: 'फ़', g: 'ग', h: 'ह', j: 'ज', k: 'क', l: 'ल', m: 'म', n: 'न', p: 'प', q: 'क़', r: 'र', s: 'स', t: 'त', v: 'व', w: 'व', x: 'क्स', y: 'य', z: 'ज़', kh: 'ख', gh: 'ग़', sh: 'श', dh: 'ज़', th: 'स', ch: 'च', zh: 'ज़' },
  vowelSign: { a: 'ा', aa: 'ा', i: 'ि', ee: 'ी', u: 'ु', oo: 'ू', ii: 'ी', uu: 'ू', e: 'े', o: 'ो', ai: 'ाइ', au: 'ाउ', ay: 'ाइ', aw: 'ाउ', ei: 'ेइ', ou: 'ोउ' },
  vowelInit: { a: 'अ', aa: 'आ', i: 'इ', ee: 'ई', u: 'उ', oo: 'ऊ', ii: 'ई', uu: 'ऊ', e: 'ए', o: 'ओ', ai: 'आइ', au: 'आउ', ay: 'आइ', aw: 'आउ', ei: 'एइ', ou: 'ओउ' },
  virama: '्', clusterVirama: true,
};

const UR: ScriptMap = {
  cons: { b: 'ب', c: 'ک', d: 'د', f: 'ف', g: 'گ', h: 'ہ', j: 'ج', k: 'ک', l: 'ل', m: 'م', n: 'ن', p: 'پ', q: 'ق', r: 'ر', s: 'س', t: 'ت', v: 'و', w: 'و', x: 'کس', y: 'ی', z: 'ز', kh: 'خ', gh: 'غ', sh: 'ش', dh: 'ذ', th: 'ث', ch: 'چ', zh: 'ژ' },
  vowelSign: { a: 'َ', aa: 'ا', i: 'ِ', ee: 'ی', u: 'ُ', oo: 'و', ii: 'ی', uu: 'و', e: 'ے', o: 'و', ai: 'َی', au: 'َو', ay: 'َی', aw: 'َو', ei: 'ے', ou: 'و' },
  vowelInit: { a: 'اَ', aa: 'آ', i: 'اِ', ee: 'ای', u: 'اُ', oo: 'او', ii: 'ای', uu: 'او', e: 'اے', o: 'او', ai: 'اَی', au: 'اَو', ay: 'اَی', aw: 'اَو', ei: 'اے', ou: 'او' },
  virama: '', clusterVirama: false, shaddaDouble: true,
};

const UR_WORDS: Record<string, string> = { la: 'لا', illa: 'إلا', ana: 'أنا', ma: 'ما', wa: 'وَ', ya: 'يا', ala: 'على', ila: 'إلى', allah: 'الله', allahu: 'اللهُ', allahi: 'اللهِ', allahumma: 'اللَّهُمَّ', bismillah: 'بسم الله' };

function renderIndic(word: string, map: ScriptMap): string {
  if (map === UR && UR_WORDS[word.toLowerCase()]) return UR_WORDS[word.toLowerCase()];
  const us = units(word);
  let out = '';
  for (let i = 0; i < us.length; i++) {
    const u = us[i];
    const prev = us[i - 1];
    const next = us[i + 1];
    if (u.kind === 'v') {
      if (map === UR && u.key === 'i' && i === us.length - 1 && prev && prev.kind === 'c') out += 'ی';
      else out += prev && prev.kind === 'c' ? (map.vowelSign[u.key] ?? '') : (map.vowelInit[u.key] ?? '');
    } else {
      let c = map.cons[u.key] ?? u.key;
      if (i === 0 && u.key === 'y' && map.initialY) c = map.initialY;
      out += c;
      if (map.shaddaDouble && prev && prev.kind === 'c' && prev.key === u.key) out += 'ّ';
      if (next && next.kind === 'c' && map.virama) {
        const doubled = next.key === u.key;
        const cluster = map.clusterVirama && u.key !== 'h' && next.key !== 'h';
        if (doubled || cluster) out += map.virama;
      }
    }
  }
  return out;
}

const RU_C: Record<string, string> = { b: 'б', c: 'к', d: 'д', f: 'ф', g: 'г', h: 'х', j: 'дж', k: 'к', l: 'л', m: 'м', n: 'н', p: 'п', q: 'к', r: 'р', s: 'с', t: 'т', v: 'в', w: 'в', x: 'кс', y: 'й', z: 'з', kh: 'х', gh: 'г', sh: 'ш', dh: 'з', th: 'с', ch: 'ч', zh: 'ж' };
const RU_V: Record<string, string> = { a: 'а', aa: 'а', i: 'и', ee: 'и', u: 'у', oo: 'у', ii: 'и', uu: 'у', e: 'е', o: 'о', ai: 'ай', au: 'ау', ay: 'ай', aw: 'ау', ei: 'ей', ou: 'оу' };

function renderRu(word: string): string {
  const cap = /^[A-Z]/.test(word);
  let out = '';
  for (const u of units(word)) out += u.kind === 'v' ? (RU_V[u.key] ?? '') : (RU_C[u.key] ?? u.key);
  return cap && out ? out[0].toUpperCase() + out.slice(1) : out;
}

export function translitInScript(text: string, language: LanguageCode): string {
  if (!text) return text;
  const map = language === 'bn' ? BN : language === 'hi' ? HI : language === 'ur' || language === 'ar' ? UR : null;
  if (!map && language !== 'ru') {
    // Latin: clean Fatihah-style, no diacritic marks (Sheikh 2026-12-23)
    const clean = normalize(text).replace(/aa/g,'a').replace(/ee/g,'i').replace(/oo/g,'u');
    return clean ? clean[0].toUpperCase() + clean.slice(1) : clean;
  }
  return normalize(text).replace(/[A-Za-z]+/g, (w) => (language === 'ru' ? renderRu(w) : renderIndic(w, map!)));
}
