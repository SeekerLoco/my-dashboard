// Lets live indicator cards on the Markets page report their status up to the Overall Market Health
// summary. Each live card calls useReportLiveStatus(id, status), passing null while it is loading or
// in an error state (including showing dimmed last-good data). Example cards never report.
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

export type IndicatorStatus = 'Bullish' | 'Neutral' | 'Bearish';

// Health score weights: each counted live card contributes its weight, and the score is the average.
const HEALTH_SCORE_WEIGHTS: Record<IndicatorStatus, number> = {
  Bullish: 100,
  Neutral: 50,
  Bearish: 0,
};

type Report = (id: string, status: IndicatorStatus | null) => void;

const ReportContext = createContext<Report | null>(null);
const StatusesContext = createContext<Record<string, IndicatorStatus | null>>(
  {},
);

export function LiveIndicatorStatusProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [statuses, setStatuses] = useState<
    Record<string, IndicatorStatus | null>
  >({});

  const report = useCallback<Report>((id, status) => {
    setStatuses((prev) =>
      prev[id] === status && id in prev ? prev : { ...prev, [id]: status },
    );
  }, []);

  return (
    <ReportContext.Provider value={report}>
      <StatusesContext.Provider value={statuses}>
        {children}
      </StatusesContext.Provider>
    </ReportContext.Provider>
  );
}

// Call from a live card: reports its current status (or null when loading/error) under a unique id.
export function useReportLiveStatus(
  id: string,
  status: IndicatorStatus | null,
) {
  const report = useContext(ReportContext);
  useEffect(() => {
    report?.(id, status);
  }, [report, id, status]);
  // Stop counting this card if it unmounts
  useEffect(() => {
    return () => report?.(id, null);
  }, [report, id]);
}

export type LiveSummary = {
  bullish: number;
  neutral: number;
  bearish: number;
  counted: number;
  score: number | null; // null when no live cards have reported
};

// Aggregates the statuses reported by live cards; cards reporting null are skipped
export function useLiveSummary(): LiveSummary {
  const statuses = useContext(StatusesContext);
  return useMemo(() => {
    const counted = Object.values(statuses).filter(
      (s): s is IndicatorStatus => s != null,
    );
    const count = (s: IndicatorStatus) => counted.filter((x) => x === s).length;
    const score =
      counted.length === 0
        ? null
        : Math.round(
            counted.reduce((sum, s) => sum + HEALTH_SCORE_WEIGHTS[s], 0) /
              counted.length,
          );
    return {
      bullish: count('Bullish'),
      neutral: count('Neutral'),
      bearish: count('Bearish'),
      counted: counted.length,
      score,
    };
  }, [statuses]);
}
