import React, { useEffect, useRef, useState } from 'react';
import { T } from '../lib/ui';
import { Check, Copy, Download, X } from 'lucide-react';
import type { TranslationStrings } from '../data/i18n';
import { bnDigits } from '../lib/islamicMath';

interface ShareAyahModalProps {
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabicText: string;
  translation: string;
  strings: TranslationStrings;
  language?: string;
  onClose: () => void;
}

type CardTheme = 'emerald' | 'obsidian' | 'parchment';

const CARD_PALETTES: Record<
  CardTheme,
  { bg1: string; bg2: string; text: string; trans: string; accent: string; glow: string; label: string }
> = {
  emerald: {
    bg1: '#0b3527',
    bg2: '#03120e',
    text: '#f5f4ec',
    trans: '#b7cfc3',
    accent: '#d8b268',
    glow: 'rgba(94, 242, 165, 0.25)',
    label: 'Emerald',
  },
  obsidian: {
    bg1: '#0d1914',
    bg2: '#000000',
    text: '#f6f7f2',
    trans: '#a9b8b0',
    accent: '#ebd091',
    glow: 'rgba(216, 178, 104, 0.22)',
    label: 'Obsidian',
  },
  parchment: {
    bg1: '#f8f2e4',
    bg2: '#ece2cb',
    text: '#13251e',
    trans: '#3d554a',
    accent: '#9a742b',
    glow: 'rgba(15, 90, 65, 0.14)',
    label: 'Parchment',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export const ShareAyahModal: React.FC<ShareAyahModalProps> = ({
  surahName,
  surahNumber,
  ayahNumber,
  arabicText,
  translation,
  strings,
  language,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cardTheme, setCardTheme] = useState<CardTheme>('emerald');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 1080;
    const pal = CARD_PALETTES[cardTheme];

    // Background gradient
    const bg = ctx.createRadialGradient(size / 2, size * 0.35, 80, size / 2, size / 2, size * 0.78);
    bg.addColorStop(0, pal.bg1);
    bg.addColorStop(1, pal.bg2);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);

    // Ambient center glow
    const glow = ctx.createRadialGradient(size / 2, size * 0.44, 10, size / 2, size * 0.44, 420);
    glow.addColorStop(0, pal.glow);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);

    // Ornate double gold frame
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 3;
    ctx.strokeRect(52, 52, size - 104, size - 104);
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(68, 68, size - 136, size - 136);
    ctx.globalAlpha = 1;

    // Corner diamonds
    const corners = [
      [52, 52],
      [size - 52, 52],
      [52, size - 52],
      [size - 52, size - 52],
    ];
    ctx.fillStyle = pal.accent;
    corners.forEach(([x, y]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    });

    // Top emblem text
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(language === 'bn' ? `সূরা ${surahName}  ·  ${bnDigits(surahNumber)}:${bnDigits(ayahNumber)}` : T("SURAH {0}  ·  {1}:{2}", surahName.toUpperCase(), surahNumber, ayahNumber), size / 2, 165);

    // Arabic verse
    ctx.direction = 'rtl';
    ctx.fillStyle = pal.text;
    const arFontSize = arabicText.length > 140 ? 44 : arabicText.length > 80 ? 52 : 62;
    ctx.font = `400 ${arFontSize}px "Scheherazade New", "Amiri Quran", serif`;
    const arLines = wrapCanvasText(ctx, arabicText, size - 210);
    const arLineHeight = arFontSize * 1.95;
    const blockStart = size * 0.41 - (arLines.length * arLineHeight) / 2;
    arLines.slice(0, 6).forEach((ln, idx) => {
      ctx.fillText(ln, size / 2, blockStart + idx * arLineHeight);
    });

    // Divider line
    const divY = Math.max(580, blockStart + Math.min(6, arLines.length) * arLineHeight + 18);
    ctx.direction = 'ltr';
    ctx.strokeStyle = pal.accent;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size / 2 - 90, divY);
    ctx.lineTo(size / 2 + 90, divY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Translation
    if (translation) {
      ctx.fillStyle = pal.trans;
      ctx.font = '400 32px "Plus Jakarta Sans", "Noto Sans Bengali", sans-serif';
      const trLines = wrapCanvasText(ctx, `“${translation}”`, size - 220);
      trLines.slice(0, 4).forEach((ln, idx) => {
        ctx.fillText(ln, size / 2, divY + 72 + idx * 48);
      });
    }

    // Watermark branding
    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = 0.8;
    ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(language === 'bn' ? 'QirvoGlow — আলোয় কুরআন পড়ুন' : T("QirvoGlow — Read the Quran in light"), size / 2, size - 108);
    ctx.globalAlpha = 1;
  }, [cardTheme, surahName, surahNumber, ayahNumber, arabicText, translation, language]);

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `QirvoGlow-${surahNumber}-${ayahNumber}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${arabicText}\n\n"${translation}"\n— ${surahName} (${surahNumber}:${ayahNumber})`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-label={strings.shareCard}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl p-5 sm:p-6 border space-y-4"
        style={{ backgroundColor: 'var(--qg-bg-elevated)', borderColor: 'var(--qg-border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--qg-text)' }}>
              {strings.shareCard}
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--qg-text-muted)' }}>
              {surahName} · {language === 'bn' ? `${bnDigits(surahNumber)}:${bnDigits(ayahNumber)}` : `${surahNumber}:${ayahNumber}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'bn' ? 'বন্ধ করুন' : T("Close share dialog")}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-white/5 cursor-pointer"
            style={{ color: 'var(--qg-text-muted)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl overflow-hidden border" style={{ borderColor: 'var(--qg-border)' }}>
          <canvas ref={canvasRef} width={1080} height={1080} className="w-full h-auto block" />
        </div>

        <div className="flex items-center gap-2">
          {(Object.keys(CARD_PALETTES) as CardTheme[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCardTheme(key)}
              className="flex-1 py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: cardTheme === key ? 'var(--qg-gold-soft)' : 'transparent',
                borderColor: cardTheme === key ? 'var(--qg-gold)' : 'var(--qg-border)',
                color: cardTheme === key ? 'var(--qg-gold)' : 'var(--qg-text-muted)',
              }}
            >
              {language === 'bn' ? ({ emerald: 'পান্না', obsidian: 'কালো', parchment: 'ক্রিম' } as Record<string,string>)[key] : CARD_PALETTES[key].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[44px] rounded-xl border text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            style={{ borderColor: 'var(--qg-border-strong)', color: 'var(--qg-text)' }}
          >
            {copied ? <Check className="w-4 h-4" style={{ color: 'var(--qg-glow)' }} /> : <Copy className="w-4 h-4" />}
            {copied ? strings.copied : strings.copyText}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[44px] rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer"
            style={{ backgroundColor: 'var(--qg-gold)', color: '#041410' }}
          >
            <Download className="w-4 h-4" />
            {strings.downloadCard}
          </button>
        </div>
      </div>
    </div>
  );
};
