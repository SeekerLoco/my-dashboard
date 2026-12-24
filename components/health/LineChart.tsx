// Simple time-scaled line chart (SVG, no chart library) for the Health page: one or more dated series with a legend.
// A series can use a second y-axis on the right (axis: 'right'), with its own scale and optional unit label.
// dots: false hides point markers, 'last' marks only the final point (e.g. a goal at the end of a target path).
// hollow draws markers as open rings instead of filled dots.
import { parseLocalDate } from '@/lib/dates';
import { shortDate } from '@/lib/health';

export type LineSeries = {
  name: string;
  color: string;
  points: { day: string; value: number }[];
  dots?: boolean | 'last';
  hollow?: boolean;
  dashed?: boolean;
  axis?: 'left' | 'right';
};

const W = 560;
const H = 220;
const PAD_LEFT = 42;
const PAD_RIGHT_SINGLE = 14;
const PAD_RIGHT_DUAL = 42;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;

// Fits a y range to the values (fixed bounds win; otherwise 10% padding)
function fitRange(vals: number[], yMin?: number, yMax?: number) {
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
  return [lo, hi];
}

export default function LineChart({
  series,
  yMin,
  yMax,
  leftLabel,
  rightLabel,
}: {
  series: LineSeries[];
  // Fixed left y-axis bounds (otherwise fitted to the data)
  yMin?: number;
  yMax?: number;
  // Optional unit labels shown above each axis
  leftLabel?: string;
  rightLabel?: string;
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
  const leftVals = series
    .filter((s) => s.axis !== 'right')
    .flatMap((s) => s.points.map((p) => p.value));
  const rightVals = series
    .filter((s) => s.axis === 'right')
    .flatMap((s) => s.points.map((p) => p.value));
  const dual = rightVals.length > 0;
  const [lo, hi] = leftVals.length ? fitRange(leftVals, yMin, yMax) : [0, 1];
  const [rlo, rhi] = dual ? fitRange(rightVals) : [0, 1];
  const PAD = {
    left: PAD_LEFT,
    right: dual ? PAD_RIGHT_DUAL : PAD_RIGHT_SINGLE,
    top: PAD_TOP + (leftLabel || rightLabel ? 10 : 0),
    bottom: PAD_BOTTOM,
  };

  const toX = (day: string) =>
    PAD.left +
    ((parseLocalDate(day).getTime() - t0) / (t1 - t0)) *
      (W - PAD.left - PAD.right);
  const scaleY = (v: number, a: number, b: number) =>
    PAD.top + (1 - (v - a) / (b - a)) * (H - PAD.top - PAD.bottom);
  const toY = (v: number) => scaleY(v, lo, hi);
  const yFor = (s: LineSeries) => (v: number) =>
    s.axis === 'right' ? scaleY(v, rlo, rhi) : toY(v);

  const ticks = [lo, (lo + hi) / 2, hi];
  const rticks = [rlo, (rlo + rhi) / 2, rhi];
  const fmtFor = (a: number, b: number) => (v: number) =>
    b - a < 10 ? v.toFixed(1) : Math.round(v);
  const fmt = fmtFor(lo, hi);
  const rfmt = fmtFor(rlo, rhi);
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
        {dual && (
          <>
            <line
              x1={W - PAD.right}
              y1={PAD.top}
              x2={W - PAD.right}
              y2={H - PAD.bottom}
              stroke="currentColor"
              strokeWidth="0.75"
              opacity="0.4"
            />
            {rticks.map((tick, i) => (
              <text
                key={i}
                x={W - PAD.right + 6}
                y={scaleY(tick, rlo, rhi) + 3}
                fontSize="10"
                fill="currentColor"
                opacity="0.7"
              >
                {rfmt(tick)}
              </text>
            ))}
          </>
        )}
        {leftLabel && (
          <text
            x={PAD.left}
            y={10}
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
            opacity="0.7"
          >
            {leftLabel}
          </text>
        )}
        {dual && rightLabel && (
          <text
            x={W - PAD.right}
            y={10}
            textAnchor="middle"
            fontSize="10"
            fill="currentColor"
            opacity="0.7"
          >
            {rightLabel}
          </text>
        )}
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
                  .map((p) => `${toX(p.day)},${yFor(s)(p.value)}`)
                  .join(' ')}
              />
            )}
            {s.dots !== false &&
              (s.dots === 'last' ? s.points.slice(-1) : s.points).map((p) => (
                <circle
                  key={p.day}
                  cx={toX(p.day)}
                  cy={yFor(s)(p.value)}
                  r={s.hollow ? 4.5 : 3.5}
                  fill={s.hollow ? 'none' : s.color}
                  stroke={s.hollow ? s.color : undefined}
                  strokeWidth={s.hollow ? 2 : undefined}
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
            {s.dashed ? (
              <span
                className="w-3 border-t-2 border-dashed"
                style={{ borderColor: s.color }}
              />
            ) : (
              <span
                className="w-3 h-1 rounded"
                style={{ backgroundColor: s.color }}
              />
            )}
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
