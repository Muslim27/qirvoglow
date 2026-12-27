import React, { useEffect, useState } from 'react';
import type { AlarmItem, AppSettings } from '../types';
import { bnDigits } from '../lib/islamicMath';
import { T } from '../lib/ui';
import { ALL_DAYS, alarmName, getAlarms, nextRing } from '../lib/alarms';
import { QgTimePicker } from './QgTimePicker';
import { GoldRule, PrayerArt } from './QgxArt';

type Props = { settings: AppSettings; onUpdateSettings: (s: Partial<AppSettings>) => void; streak: number; gems: number };

const OFFSETS = [-30, -15, -10, -5, 0, 5, 10, 15, 30];

export function AlarmPage({ settings, onUpdateSettings, streak, gems }: Props) {
  const bn = settings.language === 'bn';
  const [open, setOpen] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [perms, setPerms] = useState('');
  const bridge = (window as any).QirvoBridge;

  useEffect(() => {
    const tick = () => { setNow(new Date()); setPerms(bridge?.getAlarmPermissions?.() || ''); };
    tick();
    const id = window.setInterval(tick, 5000);
    return () => window.clearInterval(id);
  }, []);

  const alarms = getAlarms(settings);
  const save = (list: AlarmItem[]) => onUpdateSettings({ alarms: list });
  const patch = (id: string, p: Partial<AlarmItem>) => save(alarms.map((a) => (a.id === id ? { ...a, ...p } : a)));
  const n = (v: number | string) => (bn ? bnDigits(v) : String(v));
  const locale = bn ? 'bn-BD' : settings.language;
  const clock = (d: Date) => d.toLocaleTimeString(locale, { hour: 'numeric', minute: '2-digit', hour12: !settings.use24Hour });
  const dayName = (d: number) => new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(new Date(2023, 0, 1 + d));
  const offsetText = (o: number) => o === 0
    ? (bn ? 'ওয়াক্তের সময়ে' : T('At prayer time'))
    : o < 0 ? (bn ? `${n(-o)} মিনিট আগে` : T('{0} min before', -o)) : (bn ? `${n(o)} মিনিট পরে` : T('{0} min after', o));

  const soonest = alarms
    .filter((a) => a.enabled)
    .map((a) => ({ a, at: nextRing(a, settings, now) }))
    .filter((x): x is { a: AlarmItem; at: Date } => !!x.at)
    .sort((x, y) => x.at.getTime() - y.at.getTime())[0];
  const left = soonest ? Math.max(0, Math.ceil((soonest.at.getTime() - now.getTime()) / 60000)) : 0;

  const addCustom = () => {
    const id = `custom-${Date.now()}`;
    save([...alarms, { id, type: 'custom', offset: 0, time: '05:00', days: ALL_DAYS, label: '', challenge: 'math', enabled: true }]);
    setOpen(id);
  };

  const missing = perms.split(',').map((p) => p.split('=')).filter(([, v]) => v === '0').map(([k]) => k);
  const permName: Record<string, string> = {
    notif: bn ? 'নোটিফিকেশন' : T('Notifications'),
    exact: bn ? 'সঠিক সময়ের অ্যালার্ম' : T('Exact alarms'),
    full: bn ? 'ফুল-স্ক্রিন অ্যালার্ম' : T('Full-screen alarm'),
  };

  const card = (a: AlarmItem) => {
    const expanded = open === a.id;
    const at = nextRing(a, settings, now);
    const big = a.type === 'prayer' ? alarmName(a, bn) : clock(new Date(2023, 0, 1, ...(a.time.split(':').map(Number) as [number, number])));
    const small = a.type === 'prayer'
      ? `${at ? clock(at) : '—'} · ${offsetText(a.offset)}`
      : `${alarmName(a, bn)} · ${a.days.length === 7 ? (bn ? 'প্রতিদিন' : T('Every day')) : a.days.map(dayName).join(' ')}`;
    return (
      <div key={a.id} className={`qg-al-card ${a.enabled ? 'is-on' : ''}`}>
        <div className="qg-al-row">
          <span className="qga-medal" aria-hidden="true">{a.prayer ? <PrayerArt n={a.prayer} /> : '⏰'}</span>
          <button type="button" className="qg-al-main" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : a.id)}>
            <b>{big}</b>
            <span>{small} <i className="qga-caret">{expanded ? '▴' : '▾'}</i></span>
          </button>
          <span className="qg-al-switch">
            <input type="checkbox" className="qg-premium-switch" aria-label={alarmName(a, bn)} checked={a.enabled} onChange={(e) => patch(a.id, { enabled: e.target.checked })} />
            <span className="qg-al-state" aria-hidden="true">{a.enabled ? `✓ ${bn ? 'চালু' : T(' · ON').replace(' · ', '')}` : (bn ? 'বন্ধ' : T(' · OFF').replace(' · ', ''))}</span>
          </span>
        </div>
        {expanded && (
          <div className="qg-al-edit">
            {a.type === 'prayer' ? (
              <>
                <small>{bn ? 'কখন বাজবে' : T('Ring time')}</small>
                <div className="qg-al-chips qga-offsets">
                  {OFFSETS.map((o) => (
                    <button key={o} type="button" className={a.offset === o ? 'is-sel' : ''} onClick={() => patch(a.id, { offset: o })}>{o > 0 ? `+${n(o)}` : n(o)}</button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <small>{bn ? 'সময়' : T('Ring time')}</small>
                <QgTimePicker value={a.time} onChange={(time) => patch(a.id, { time, enabled: true })} bn={bn} label={bn ? 'অ্যালার্মের সময়' : T('Alarm')} />
                <small>{bn ? 'নাম' : T('Name')}</small>
                <input className="qg-al-input" value={a.label} maxLength={40} onChange={(e) => patch(a.id, { label: e.target.value })} placeholder={bn ? 'অ্যালার্ম' : T('Alarm')} />
              </>
            )}
            <small>{bn ? 'কোন দিন' : T('Repeat')}</small>
            <div className="qg-al-chips qg-al-days">
              {ALL_DAYS.map((d) => {
                const sel = a.days.includes(d);
                return (
                  <button key={d} type="button" className={sel ? 'is-sel' : ''} onClick={() => { const days = sel ? a.days.filter((x) => x !== d) : [...a.days, d].sort(); if (days.length) patch(a.id, { days }); }}>{dayName(d)}</button>
                );
              })}
            </div>
            <small>{bn ? 'বন্ধ করতে কী করতে হবে' : T('To turn it off')}</small>
            <div className="qg-al-chips qga-ways">
              {([['none', 'কিছু না', 'None', '✋'], ['math', 'গণিত', 'math', '➗'], ['phrase', 'বাক্য', 'phrase', '✍️'], ['shake', 'ঝাঁকানো', 'shake', '📳']] as const).map(([key, b, en, ico]) => (
                <button key={key} type="button" className={a.challenge === key ? 'is-sel' : ''} onClick={() => patch(a.id, { challenge: key })}><em aria-hidden="true">{ico}</em>{bn ? b : T(en)}</button>
              ))}
            </div>
            {a.type === 'custom' && (
              <button type="button" className="qg-al-delete" onClick={() => save(alarms.filter((x) => x.id !== a.id))}>{bn ? 'অ্যালার্ম মুছুন' : T('Delete alarm')}</button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="qg-al">
      <div className="qg-al-hero">
        <svg className="qga-clock" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="#06281c" stroke="#e6c67c" strokeWidth="4" />
          <circle cx="60" cy="60" r="49" fill="none" stroke="rgba(246,221,159,.45)" strokeDasharray="1.500 8.760" strokeWidth="5" />
          <path d="M70 30a12 12 0 1 0 8 20 10 10 0 0 1-8-20z" fill="#f2d89d" />
          <line x1="60" y1="60" x2="60" y2="34" stroke="#fff6dc" strokeWidth="5" strokeLinecap="round" transform={`rotate(${((soonest ? soonest.at : now).getHours() % 12) * 30 + (soonest ? soonest.at : now).getMinutes() / 2} 60 60)`} />
          <line x1="60" y1="60" x2="60" y2="22" stroke="#5ef2a5" strokeWidth="3.500" strokeLinecap="round" transform={`rotate(${(soonest ? soonest.at : now).getMinutes() * 6} 60 60)`} />
          <circle cx="60" cy="60" r="5" fill="#e6c67c" />
        </svg>
        <small>{soonest ? alarmName(soonest.a, bn) : (bn ? 'অ্যালার্ম' : T('Alarms'))}</small>
        <strong>{soonest ? clock(soonest.at) : '—:—'}</strong>
        <span>
          {soonest
            ? (bn ? `পরের অ্যালার্ম ${n(Math.floor(left / 60))} ঘণ্টা ${n(left % 60)} মিনিট পর` : T('Next alarm in {0}h {1}m', Math.floor(left / 60), left % 60))
            : (bn ? 'কোনো অ্যালার্ম চালু নেই' : T('No alarm is on'))}
        </span>
        <div className="qg-al-stats">
          <span>🔥 {n(streak)}</span>
          <span>💎 {n(gems)}</span>
        </div>
      </div>

      {missing.length > 0 && (
        <div className="qg-al-warn">
          <p>⚠️ {bn ? 'সময়মতো অ্যালার্ম বাজতে এগুলো অনুমতি দিন:' : T('Allow these so alarms ring on time:')}</p>
          {missing.map((k) => (
            <button key={k} type="button" onClick={() => bridge?.openAlarmPermission?.(k)}>
              <span>{permName[k]}</span><b>{bn ? 'অনুমতি দিন' : T('Allow')}</b>
            </button>
          ))}
        </div>
      )}

      <GoldRule />
      <h3>{bn ? 'নামাজের অ্যালার্ম' : T('Prayer alarms')}</h3>
      {alarms.filter((a) => a.type === 'prayer').map(card)}

      <GoldRule />
      <h3>{bn ? 'আমার অ্যালার্ম' : T('My alarms')}</h3>
      {alarms.filter((a) => a.type === 'custom').map(card)}
      {!alarms.some((a) => a.type === 'custom') && <p className="qg-al-note">{bn ? 'এখনো নিজের কোনো অ্যালার্ম নেই' : T('No custom alarm yet')}</p>}
      <button type="button" className="qg-3d-btn qg-3d-gold w-full py-3.5 font-bold cursor-pointer" onClick={addCustom}>＋ {bn ? 'নতুন অ্যালার্ম' : T('Add alarm')}</button>

      <button type="button" className="qg-al-test" onClick={() => bridge?.testAlarm?.()}>🔔 {bn ? 'পরীক্ষা করুন (৫ সেকেন্ড পরে বাজবে)' : T('Test ring (5 seconds)')}</button>
      <p className="qg-al-note">{bn ? 'অ্যাপ বন্ধ থাকলেও অ্যালার্ম বাজবে।' : T('Alarms ring even when the app is closed.')}</p>
    </div>
  );
}
