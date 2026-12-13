// Lets live indicator cards on the Markets page report up to their group's summary card (Trend or
// Reversal potential).
// Each live card calls useReportLiveStatus(id, group, status, cardWeight, detail), passing status null while
// it is loading or in an error state (including showing dimmed last-good data). Example cards never report.
'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

// The two indicator groups on the Markets page; each live card belongs to exactly one.
export type IndicatorGroup = 'trend' | 'reversal';

// The three statuses used for scoring and counts.
export type IndicatorStatus = 'Bullish' | 'Neutral' | 'Bearish';

// Status points: how many points (out of 100) a live card's status contributes to the health score.
// Not to be confused with a card's weight, which is how much that card counts (set per card).
const STATUS_POINTS: Record<IndicatorStatus, number> = {
  Bullish: 100,
  Neutral: 50,
  Bearish: 0,
};

// What one live card reports to the summary
export type LiveReport = {
  group: IndicatorGroup; // which summary this card counts toward
  status: IndicatorStatus | null; // scoring status; null = loading or error, skipped
  // Optional card-specific label shown on the card (e.g. "Capitulation") that maps to one of the
  // three scoring statuses above. Purely informational for the summary.
  displayLabel?: string;
  cardWeight: number;
  detail: string; // short plain-English sentence for the summary paragraph
};

type Report = (id: string, report: LiveReport | null) => void;

const ReportContext = createContext<Report | null>(null);
const ReportsContext = createContext<Record<string, LiveReport | null>>({});

function sameReport(a: LiveReport | null | undefined, b: LiveReport | null) {
  if (a == null || b == null) return a === b;
  return (
    a.group === b.group &&
    a.status === b.status &&
    a.displayLabel === b.displayLabel &&
    a.cardWeight === b.cardWeight &&
    a.detail === b.detail
  );
}

export function LiveIndicatorStatusProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [reports, setReports] = useState<Record<string, LiveReport | null>>({});

  const report = useCallback<Report>((id, r) => {
    setReports((prev) =>
      id in prev && sameReport(prev[id], r) ? prev : { ...prev, [id]: r },
    );
  }, []);

  return (
    <ReportContext.Provider value={report}>
      <ReportsContext.Provider value={reports}>
        {children}
      </ReportsContext.Provider>
    </ReportContext.Provider>
  );
}

// Call from a live card: reports its group, its status (or null when loading/error), its card
// weight, and a short detail sentence, under a unique id.
export function useReportLiveStatus(
  id: string,
  group: IndicatorGroup,
  status: IndicatorStatus | null,
  cardWeight: number,
  detail: string,
  displayLabel?: string,
) {
  const report = useContext(ReportContext);
  useEffect(() => {
    report?.(id, { group, status, cardWeight, detail, displayLabel });
  }, [report, id, group, status, cardWeight, detail, displayLabel]);
  // Stop counting this card if it unmounts
  useEffect(() => {
    return () => report?.(id, null);
  }, [report, id]);
}

// A counted live card, as used by the summary
export type LiveResult = {
  id: string;
  status: IndicatorStatus; // scoring status
  displayLabel?: string;
  cardWeight: number;
  detail: string;
};

export type LiveSummary = {
  bullish: number; // plain counts of cards
  neutral: number;
  bearish: number;
  counted: number;
  score: number | null; // weighted health score; null when no live cards have reported
  results: LiveResult[];
};

// Aggregates what one group's live cards reported; cards in the other group, and cards reporting
// null (or unmounted), are skipped
export function useLiveSummary(group: IndicatorGroup): LiveSummary {
  const reports = useContext(ReportsContext);
  return useMemo(() => {
    const results: LiveResult[] = Object.entries(reports)
      .filter((e) => e[1]?.group === group)
      .filter(
        (e): e is [string, LiveReport & { status: IndicatorStatus }] =>
          e[1] != null && e[1].status != null,
      )
      .map(([id, r]) => ({
        id,
        status: r.status,
        displayLabel: r.displayLabel,
        cardWeight: r.cardWeight,
        detail: r.detail,
      }));
    const count = (s: IndicatorStatus) =>
      results.filter((r) => r.status === s).length;
    // Weighted health score = Σ(card weight × status points) / Σ(card weight)
    const totalWeight = results.reduce((sum, r) => sum + r.cardWeight, 0);
    const score =
      results.length === 0 || totalWeight <= 0
        ? null
        : Math.round(
            results.reduce(
              (sum, r) => sum + r.cardWeight * STATUS_POINTS[r.status],
              0,
            ) / totalWeight,
          );
    return {
      bullish: count('Bullish'),
      neutral: count('Neutral'),
      bearish: count('Bearish'),
      counted: results.length,
      score,
      results,
    };
  }, [reports, group]);
}
