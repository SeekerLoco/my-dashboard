// Simple time-scaled line chart (SVG, no chart library) for the Health page: one or more dated series with a legend.
import { parseLocalDate } from '@/lib/dates';
import { shortDate } from '@/lib/health';

export type LineSeries = {
  name: string;
  color: string;
  points: { day: string; value: number }[];
  dots?: boolean;
  dashed?: boolean;
};

const W = 560;
const H = 220;
const PAD = { left: 42, right: 14, top: 12, bottom: 28 };

export default function LineChart({
  series,
  yMin,
  yMax,
}: {
  series: LineSeries[];
  // Fixed y-axis bounds (otherwise fitted to the data)
  yMin?: number;
  yMax?: number;
}) {
  const all = series.flatMap((s) => s.points);
  if (!all.length) return null;

  const times = all.map((p) => parseLocalDate(p.day).getTime());
  let t0 = Math.min(...times);
  let t1 = Math.max(...times);
  if (t0 === t1) {
    t0 -= 3 * 86400000;
    t1 += 3 * 86400000;
  }
  const vals = all.map((p) => p.value);
  let lo = yMin ?? Math.min(...vals);
  let hi = yMax ?? Math.max(...vals);
  if (lo === hi) {
    lo -= 1;
    hi += 1;
  } else if (yMin === undefined && yMax === undefined) {
    const pad = (hi - lo) * 0.1;
    lo -= pad;
    hi += pad;
  }

  const toX = (day: string) =>
    PAD.left +
    ((parseLocalDate(day).getTime() - t0) / (t1 - t0)) *
      (W - PAD.left - PAD.right);
  const toY = (v: number) =>
    PAD.top + (1 - (v - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);

  const ticks = [lo, (lo + hi) / 2, hi];
  const fmt = (v: number) => (hi - lo < 10 ? v.toFixed(1) : Math.round(v));
  const dayAt = (t: number) => {
    const d = new Date(t);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
        <line
          x1={PAD.left}
          y1={PAD.top}
          x2={PAD.left}
          y2={H - PAD.bottom}
          stroke="currentColor"
          strokeWidth="0.75"
          opacity="0.4"
        />
        {ticks.map((tick, i) => (
          <g key={i}>
            <line
              x1={PAD.left}
              y1={toY(tick)}
              x2={W - PAD.right}
              y2={toY(tick)}
              stroke="currentColor"
              strokeWidth="0.5"
              opacity="0.12"
            />
            <text
              x={PAD.left - 6}
              y={toY(tick) + 3}
              textAnchor="end"
              fontSize="10"
              fill="currentColor"
              opacity="0.7"
            >
              {fmt(tick)}
            </text>
          </g>
        ))}
        <text
          x={PAD.left}
          y={H - 8}
          fontSize="10"
          fill="currentColor"
          opacity="0.7"
        >
          {dayAt(t0)}
        </text>
        <text
          x={W - PAD.right}
          y={H - 8}
          textAnchor="end"
          fontSize="10"
          fill="currentColor"
          opacity="0.7"
        >
          {dayAt(t1)}
        </text>
        {series.map((s) => (
          <g key={s.name}>
            {s.points.length > 1 && (
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeDasharray={s.dashed ? '5 4' : undefined}
                strokeLinejoin="round"
                points={s.points
                  .map((p) => `${toX(p.day)},${toY(p.value)}`)
                  .join(' ')}
              />
            )}
            {(s.dots ?? true) &&
              s.points.map((p) => (
                <circle
                  key={p.day}
                  cx={toX(p.day)}
                  cy={toY(p.value)}
                  r="3.5"
                  fill={s.color}
                >
                  <title>
                    {s.name}: {p.value} on {shortDate(p.day)}
                  </title>
                </circle>
              ))}
          </g>
        ))}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300 mt-1">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1.5">
            <span
              className="w-3 h-1 rounded"
              style={{ backgroundColor: s.color }}
            />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
