// Simple bar chart (SVG, no chart library) with an optional dashed goal line; used for weekly workouts and daily nutrition.

export type GoalBar = { key: string; label: string; value: number };

const W = 560;
const H = 190;
const PAD = { left: 42, right: 14, top: 14, bottom: 26 };

export default function GoalBarChart({
  data,
  goal,
  goalLabel,
  color = '#f472b6',
}: {
  data: GoalBar[];
  goal?: number;
  goalLabel?: string;
  color?: string;
}) {
  if (!data.length) return null;

  const max = Math.max(...data.map((d) => d.value), goal ?? 0, 1) * 1.1;
  const slot = (W - PAD.left - PAD.right) / data.length;
  const barW = Math.min(36, slot * 0.7);
  const toY = (v: number) =>
    PAD.top + (1 - v / max) * (H - PAD.top - PAD.bottom);
  const ticks = [0, max / 2, max];
  const showValues = data.length <= 10;

  return (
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
        <text
          key={i}
          x={PAD.left - 6}
          y={toY(tick) + 3}
          textAnchor="end"
          fontSize="10"
          fill="currentColor"
          opacity="0.7"
        >
          {Math.round(tick).toLocaleString()}
        </text>
      ))}
      {data.map((d, i) => {
        const x = PAD.left + i * slot + (slot - barW) / 2;
        return (
          <g key={d.key}>
            <rect
              x={x}
              y={toY(d.value)}
              width={barW}
              height={H - PAD.bottom - toY(d.value)}
              rx="2"
              fill={color}
            >
              <title>
                {d.label}: {Math.round(d.value).toLocaleString()}
              </title>
            </rect>
            {showValues && d.value > 0 && (
              <text
                x={x + barW / 2}
                y={toY(d.value) - 4}
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
              >
                {Math.round(d.value).toLocaleString()}
              </text>
            )}
            <text
              x={x + barW / 2}
              y={H - 8}
              textAnchor="middle"
              fontSize="9"
              fill="currentColor"
              opacity="0.7"
            >
              {d.label}
            </text>
          </g>
        );
      })}
      {goal !== undefined && (
        <g>
          <line
            x1={PAD.left}
            y1={toY(goal)}
            x2={W - PAD.right}
            y2={toY(goal)}
            stroke="#fbbf24"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          {goalLabel && (
            <text
              x={W - PAD.right}
              y={toY(goal) - 4}
              textAnchor="end"
              fontSize="10"
              fill="#fbbf24"
            >
              {goalLabel}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
