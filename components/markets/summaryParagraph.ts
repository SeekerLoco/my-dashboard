// Builds the Overall Market Health summary paragraph from the live indicator cards' results.
// Template-based, no AI. This can later be swapped for an AI-generated summary: keep the same input
// (the counted live results) and return a paragraph string.
import type {
  IndicatorStatus,
  LiveResult,
} from '@/components/markets/LiveIndicatorStatus';

const ORDER: IndicatorStatus[] = ['Bearish', 'Neutral', 'Bullish'];

// "1 of 1 live indicator is bearish." / "2 of 3 live indicators are bullish." etc.
function tallySentence(results: LiveResult[]) {
  const n = results.length;
  const noun = n === 1 ? 'live indicator' : 'live indicators';
  const verb = n === 1 ? 'is' : 'are';
  const counts = ORDER.map((s) => ({
    s,
    c: results.filter((r) => r.status === s).length,
  })).filter((x) => x.c > 0);

  if (counts.length === 1) {
    return `${n} of ${n} ${noun} ${verb} ${counts[0].s.toLowerCase()}.`;
  }
  // Mixed: "Of 3 live indicators, 2 are bullish and 1 is bearish."
  const parts = counts.map(
    ({ s, c }) => `${c} ${c === 1 ? 'is' : 'are'} ${s.toLowerCase()}`,
  );
  const list =
    parts.length === 2
      ? parts.join(' and ')
      : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  return `Of ${n} ${noun}, ${list}.`;
}

export function buildSummaryParagraph(results: LiveResult[]): string {
  if (results.length === 0) {
    return 'No live indicators have reported yet.';
  }
  // Details grouped bearish, then neutral, then bullish, so the weaker signals come first
  const details = ORDER.flatMap((s) =>
    results.filter((r) => r.status === s).map((r) => r.detail.trim()),
  ).filter(Boolean);
  return [tallySentence(results), ...details].join(' ');
}
