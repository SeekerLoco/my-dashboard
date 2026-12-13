// One place mapping Markets results to colors, so status pills, card top bars, and the summary
// headline pill stay consistent.
import type { Accent } from '@/components/Card';

// Statuses a Markets card can display (Capitulation is VIX-specific)
export type DisplayStatus = 'Bullish' | 'Neutral' | 'Bearish' | 'Capitulation';

// Pill classes and top-bar accent for each display status: green / gray / red / purple
export const STATUS_COLORS: Record<
  DisplayStatus,
  { pill: string; bar: Accent }
> = {
  Bullish: {
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    bar: 'green',
  },
  Neutral: {
    pill: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
    bar: 'gray',
  },
  Bearish: {
    pill: 'bg-red-500/15 text-red-300 border-red-400/30',
    bar: 'red',
  },
  Capitulation: {
    pill: 'bg-purple-500/20 text-purple-200 border-purple-400/40',
    bar: 'purple',
  },
};

// Top bar while a live card is loading or in an error state (including dimmed last-good data)
export const INACTIVE_BAR: Accent = 'gray';

// Headline bands by health score (inclusive). Pill colors: red, light red/orange, gray, light green, green.
export const SCORE_BANDS: {
  max: number;
  label: string;
  pill: string;
  bar: Accent;
}[] = [
  {
    max: 20,
    label: 'Bearish',
    pill: 'bg-red-500/15 text-red-300 border-red-400/30',
    bar: 'red',
  },
  {
    max: 40,
    label: 'Cautiously Bearish',
    pill: 'bg-orange-500/15 text-orange-200 border-orange-400/30',
    bar: 'orange',
  },
  {
    max: 60,
    label: 'Mixed',
    pill: 'bg-slate-400/15 text-slate-300 border-slate-400/30',
    bar: 'gray',
  },
  {
    max: 80,
    label: 'Cautiously Bullish',
    pill: 'bg-lime-500/15 text-lime-200 border-lime-400/30',
    bar: 'lime',
  },
  {
    max: 100,
    label: 'Bullish',
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    bar: 'green',
  },
];

export function bandForScore(score: number | null) {
  return score == null
    ? null
    : (SCORE_BANDS.find((b) => score <= b.max) ?? null);
}
