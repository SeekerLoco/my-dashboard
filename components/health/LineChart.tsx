// Simple time-scaled line chart (SVG, no chart library) for the Health page: one or more dated series with a legend.
// A series can use a second y-axis on the right (axis: 'right'), with its own scale and optional unit label.
// dots: false hides point markers, 'last' marks only the final point (e.g. a goal at the end of a target path).
// hollow draws markers as open rings instead of filled dots.
'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { parseLocalDate } from '@/lib/dates';
import { addDays, shortDate } from '@/lib/health';

export type LineSeries = {
  name: string;
  color: string;
  points: { day: string; value: number }[];
  dots?: boolean | 'last';
  hollow?: boolean;
  dashed?: boolean;
  axis?: 'left' | 'right';
  // Optional hover readout details. Interpolated series (e.g. target paths) report the line's value on every day.
  tooltipLabel?: string;
  unit?: string;
  interpolated?: boolean;
  showMissing?: boolean;
};

function valueOnDay(s: LineSeries, day: string): number | null {
  const exact = s.points.find((p) => p.day === day);
  if (exact) return exact.value;
  if (!s.interpolated) return null;
  const t = parseLocalDate(day).getTime();
  for (let i = 1; i < s.points.length; i++) {
    const a = s.points[i - 1];
    const b = s.points[i];
    const ta = parseLocalDate(a.day).getTime();
    const tb = parseLocalDate(b.day).getTime();
    if (t > ta && t < tb) {
      const value = a.value + ((b.value - a.value) * (t - ta)) / (tb - ta);
      return Math.round(value * 10) / 10;
    }
  }
  return null;
}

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
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Keep the popup beside the guide and within the chart's width.
  useLayoutEffect(() => {
    const container = containerRef.current;
    const tip = tooltipRef.current;
    if (!container || !tip) return;
    const place = () => {
      const guide = container.querySelector('[data-hover-guide]');
      if (!guide) return;
      const width = container.clientWidth;
      const tipWidth = tip.offsetWidth;
      const x = (Number(guide.getAttribute('x1')) / W) * width;
      const right = x + 8;
      const left = x - 8 - tipWidth;
      let preferred: number;
      if (x < width / 2) {
        preferred = right + tipWidth <= width || left < 0 ? right : left;
      } else {
        preferred = left >= 0 || right + tipWidth > width ? left : right;
      }
      tip.style.left =
        Math.max(0, Math.min(preferred, Math.max(0, width - tipWidth))) + 'px';
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(container);
    observer.observe(tip);
    return () => observer.disconnect();
  }, [activeDay, series]);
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

  // Every recorded day is selectable, as is each day along an interpolated target path.
  const daySet = new Set(all.map((p) => p.day));
  for (const s of series) {
    if (!s.interpolated || s.points.length < 2) continue;
    const start = s.points[0].day;
    const end = s.points[s.points.length - 1].day;
    for (let d = addDays(start, 1); d < end; d = addDays(d, 1)) daySet.add(d);
  }
  const hoverDays = Array.from(daySet).sort();
  const active = activeDay !== null && daySet.has(activeDay) ? activeDay : null;
  const activeX = active ? toX(active) : 0;
  const readout = active
    ? series.flatMap((s) => {
        const value = valueOnDay(s, active);
        return value !== null || s.showMissing ? [{ s, value }] : [];
      })
    : [];
  const noMeasurements =
    readout.some(({ s }) => s.showMissing) &&
    readout.every(({ s, value }) => !s.showMissing || value === null);
  const visibleReadout = noMeasurements
    ? readout.filter(({ s }) => !s.showMissing)
    : readout;
  const activeDate = active
    ? parseLocalDate(active).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';
  const pickDay = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const x = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = hoverDays[0];
    let distance = Infinity;
    for (const day of hoverDays) {
      const d = Math.abs(toX(day) - x);
      if (d < distance) {
        nearest = day;
        distance = d;
      }
    }
    setActiveDay(nearest);
  };

  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'Escape') {
      setActiveDay(null);
      return;
    }
    const index = active ? hoverDays.indexOf(active) : -1;
    let next: number;
    if (e.key === 'ArrowRight') next = index < 0 ? 0 : index + 1;
    else if (e.key === 'ArrowLeft')
      next = index < 0 ? hoverDays.length - 1 : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = hoverDays.length - 1;
    else return;
    e.preventDefault();
    setActiveDay(hoverDays[Math.max(0, Math.min(hoverDays.length - 1, next))]);
  };

  return (
    <div ref={containerRef} className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto touch-none select-none cursor-crosshair"
        role="img"
        aria-label={`${series.map((s) => s.name).join(', ')} over time. Use the left and right arrow keys to inspect daily values.`}
        tabIndex={0}
        onPointerMove={pickDay}
        onPointerDown={pickDay}
        onKeyDown={onKeyDown}
        onBlur={() => setActiveDay(null)}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') setActiveDay(null);
        }}
      >
        {/* Plot background hit area */}
        <rect
          x={PAD.left}
          y={PAD.top}
          width={W - PAD.left - PAD.right}
          height={H - PAD.top - PAD.bottom}
          fill="transparent"
        />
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
          <g key={s.name} pointerEvents="none">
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

        {/* Active crosshair + points */}
        {active && (
          <g pointerEvents="none">
            <line
              data-hover-guide="true"
              x1={activeX}
              y1={PAD.top}
              x2={activeX}
              y2={H - PAD.bottom}
              stroke="#94a3b8"
              strokeWidth="1"
              strokeDasharray="3 3"
              opacity="0.7"
            />
            {readout.map(
              ({ s, value }) =>
                value !== null && (
                  <circle
                    key={s.name}
                    cx={activeX}
                    cy={yFor(s)(value)}
                    r={s.hollow ? 3.5 : 5}
                    fill={s.hollow ? '#0b0e24' : s.color}
                    stroke={s.hollow ? s.color : '#0b0e24'}
                    strokeWidth="2"
                  />
                ),
            )}
          </g>
        )}
      </svg>

      {active && (
        <div
          ref={tooltipRef}
          role="tooltip"
          className="pointer-events-none absolute top-0 z-10 rounded-md px-2.5 py-1.5 text-xs leading-4 text-slate-200 shadow-lg"
          style={{
            backgroundColor: 'rgba(22, 28, 64, 0.95)',
            border: '1px solid rgba(148, 163, 255, 0.35)',
            width: 'max-content',
            maxWidth: '100%',
            left: 0,
          }}
        >
          <div className="mb-1 font-semibold text-white whitespace-nowrap">
            {activeDate}
          </div>
          <div className="space-y-0.5">
            {noMeasurements && (
              <div className="text-slate-400">No measurements logged</div>
            )}
            {visibleReadout.map(({ s, value }) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-3"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {s.dashed ? (
                    <span
                      className="w-2.5 shrink-0 border-t-2 border-dashed"
                      style={{ borderColor: s.color }}
                    />
                  ) : (
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                  )}
                  <span className="truncate">{s.tooltipLabel ?? s.name}</span>
                </span>
                <span
                  className={
                    value === null
                      ? 'shrink-0 text-slate-400'
                      : 'shrink-0 font-semibold tabular-nums'
                  }
                >
                  {value === null
                    ? 'Not logged'
                    : `${value}${s.unit ? ` ${s.unit}` : ''}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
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
