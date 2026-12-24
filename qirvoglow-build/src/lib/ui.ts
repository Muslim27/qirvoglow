import { UI_ORDER, UI_TABLE } from '../data/uiTable';

// Current interface language; App sets it at the start of every render.
let uiLang = 'en';
export function setUiLang(lang: string) {
  uiLang = lang;
}

/** Translate an English UI string into the current language (Bangla is handled inline by the callers). */
export function T(en: string, ...values: unknown[]): string {
  const i = UI_ORDER.indexOf(uiLang);
  const text = (i >= 0 && UI_TABLE[en]?.[i]) || en;
  return text.replace(/\{(\d)\}/g, (_m, n) => String(values[Number(n)] ?? ''));
}
