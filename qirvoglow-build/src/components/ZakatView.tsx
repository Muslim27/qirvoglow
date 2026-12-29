import React from 'react';
import { T } from '../lib/ui';
import type { TranslationStrings } from '../data/i18n';
import { GOLD_NISAB_GRAMS, SILVER_NISAB_GRAMS, ZakatInputs, ZakatResult, bnDigits } from '../lib/islamicMath';
import { ZakatIcon } from './FeatureIcons';

interface Props {
  bn: boolean;
  strings: TranslationStrings;
  zakat: ZakatInputs;
  setZakat: React.Dispatch<React.SetStateAction<ZakatInputs>>;
  result: ZakatResult;
}

export function ZakatView({ bn, strings, zakat, setZakat, result }: Props) {
  const num = (v: number | string) => (bn ? bnDigits(v) : String(v));
  const money = (v: number) => (bn ? `৳${bnDigits(v.toLocaleString('en-IN', { maximumFractionDigits: 2 }))}` : `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`);
  const reach = result.nisabThreshold > 0 ? Math.min(100, (result.netZakatableWealth / result.nisabThreshold) * 100) : 0;

  const field = (key: Exclude<keyof ZakatInputs, 'standard'>, icon: string, label: string) => (
    <label key={key} className="qgz-field">
      <i aria-hidden="true">{icon}</i>
      <span>{label}</span>
      <div dir="ltr">
        <b>{bn ? '৳' : '$'}</b>
        <input type="number" inputMode="decimal" min={0} value={zakat[key] || ''} placeholder="0"
          onChange={(e) => setZakat((z) => ({ ...z, [key]: Number(e.target.value) || 0 }))} />
      </div>
    </label>
  );
  const step = (n: number, title: string) => (
    <h3><b>{num(n)}</b>{title}</h3>
  );
  const line = (label: string, value: string) => (
    <div className="qgz-line"><span>{label}</span><b dir="ltr">{value}</b></div>
  );

  return (
    <div className="qg-enter qgz max-w-3xl mx-auto space-y-4">
      <div className={`qgz-hero${result.isEligible ? ' is-due' : ''}`}>
        <ZakatIcon size={72} />
        <div className="qgz-ayah" lang="ar" dir="rtl">وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ</div>
        <h2>{strings.zakatCalculator}</h2>
        <span className="qgz-label">{strings.zakatDue}</span>
        <strong dir="ltr">{money(result.zakatDue)}</strong>
        <div className="qgz-meter"><em style={{ width: `${reach}%` }} /></div>
        <span className="qgz-status">
          {result.isEligible
            ? bn ? 'নিসাব পূর্ণ হয়েছে, যাকাত ফরজ (২.৫%)।' : T('Your net wealth meets or exceeds Nisab. Zakat is obligatory (2.5%).')
            : bn ? 'নিসাবের নিচে আছে, এখন যাকাত ফরজ নয়।' : T('Below Nisab threshold. Zakat is not currently obligatory.')}
        </span>
      </div>

      <div className="qgz-card">
        {step(1, bn ? 'নিসাব ও আজকের দাম' : T('Nisab and today’s price'))}
        <div className="qgz-std">
          {(['gold', 'silver'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={zakat.standard === s} className={zakat.standard === s ? 'is-sel' : ''} onClick={() => setZakat((z) => ({ ...z, standard: s }))}>
              <b>{s === 'gold' ? '🥇' : '🥈'} {s === 'gold' ? (bn ? 'সোনা' : T('Gold')) : bn ? 'রুপা' : T('Silver')}</b>
              <small dir="ltr">{num(s === 'gold' ? GOLD_NISAB_GRAMS : SILVER_NISAB_GRAMS)} g</small>
            </button>
          ))}
        </div>
        {zakat.standard === 'gold'
          ? field('goldPricePerGram', '⚖️', bn ? 'প্রতি গ্রাম সোনার দাম (৳)' : T('Gold price per gram ($)'))
          : field('silverPricePerGram', '⚖️', bn ? 'প্রতি গ্রাম রুপার দাম (৳)' : T('Silver price per gram ($)'))}
        <div className="qgz-help">{bn ? 'নিসাবের হিসাবের জন্য আজকের বাজারদর বসান।' : T('Enter today’s market price for an accurate Nisab.')}</div>
      </div>

      <div className="qgz-card">
        {step(2, bn ? 'আপনার সম্পদ লিখুন' : T('Enter what you own'))}
        <div className="qgz-help">{bn ? 'যেটা নেই, সেই ঘর খালি রাখুন।' : T('Leave a box empty if you do not have it.')}</div>
        {field('cash', '💵', bn ? 'হাতে নগদ টাকা' : T('Cash on Hand'))}
        {field('bankSavings', '🏦', bn ? 'ব্যাংকে জমানো টাকা' : T('Bank Savings'))}
        {field('goldValue', '🟡', bn ? 'সোনার মূল্য' : T('Gold Value'))}
        {field('silverValue', '⚪', bn ? 'রুপার মূল্য' : T('Silver Value'))}
        {field('investments', '📈', bn ? 'শেয়ার ও বিনিয়োগ' : T('Shares & Investments'))}
        {field('businessInventory', '📦', bn ? 'ব্যবসার মালামাল' : T('Business Inventory'))}
        {field('receivables', '🤝', bn ? 'পাওনা টাকা' : T('Money Owed to You'))}
      </div>

      <div className="qgz-card">
        {step(3, bn ? 'দেনা থাকলে লিখুন' : T('Enter your debts, if any'))}
        {field('debtsDue', '🧾', bn ? 'দেনা (শোধ করতে হবে)' : T('Short-Term Debts Due'))}
      </div>

      <div className="qgz-card">
        {line(bn ? 'মোট সম্পদ' : T('Total Assets'), money(result.totalAssets))}
        {line(bn ? 'দেনা বাদ' : T('Debts Deducted'), `-${money(result.deductibleDebts)}`)}
        {line(bn ? 'নিট সম্পদ' : T('Net Wealth'), money(result.netZakatableWealth))}
        {line(strings.nisabThreshold, money(result.nisabThreshold))}
        {line(strings.zakatDue, money(result.zakatDue))}
      </div>
    </div>
  );
}
