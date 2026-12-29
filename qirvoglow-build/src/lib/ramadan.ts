import { gregorianToHijri } from './islamicMath';

export interface RamadanInfo {
  year: number; // Hijri year
  days: Date[]; // every day of the current or next Ramadan
  todayIndex: number; // 0-based day of Ramadan, -1 when it is not Ramadan
  daysUntil: number; // 0 during Ramadan
}

/** The Ramadan that is running now, or the next one. */
export function getRamadan(now: Date, adjustment = 0): RamadanInfo {
  const at = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, 12);
  const month = (offset: number) => gregorianToHijri(at(offset), adjustment).month;
  let start = 0;
  if (month(0) === 9) {
    while (month(start - 1) === 9 && start > -31) start--;
  } else {
    while (month(start) !== 9 && start < 400) start++;
  }
  const days: Date[] = [];
  for (let i = start; month(i) === 9 && days.length < 30; i++) days.push(at(i));
  return {
    year: gregorianToHijri(at(start), adjustment).year,
    days,
    todayIndex: start <= 0 ? -start : -1,
    daysUntil: Math.max(0, start),
  };
}
