// Compact weather summary for the Journal Today tab (Open-Meteo, Highlands Ranch), same source as the home Weather card.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getWeatherInfo } from '@/lib/weather';
import { PanelBox, SectionTitle } from '@/components/journal/ui';

type Day = { label: string; icon: string; high: number; low: number };

export default function WeatherStrip() {
  const [now, setNow] = useState<{
    temp: number;
    icon: string;
    label: string;
  } | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Reads the Open-Meteo forecast API (api.open-meteo.com)
    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=39.55&longitude=-104.97&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&temperature_unit=fahrenheit&timezone=auto&forecast_days=4',
    )
      .then((r) => r.json())
      .then((d) => {
        const info = getWeatherInfo(d.current.weather_code);
        setNow({
          temp: Math.round(d.current.temperature_2m),
          icon: info.icon,
          label: info.label,
        });
        const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        setDays(
          (d.daily.time as string[]).map((t, i) => {
            const [y, m, dd] = t.split('-').map(Number);
            const di = getWeatherInfo(d.daily.weather_code[i]);
            return {
              label: i === 0 ? 'Today' : names[new Date(y, m - 1, dd).getDay()],
              icon: di.icon,
              high: Math.round(d.daily.temperature_2m_max[i]),
              low: Math.round(d.daily.temperature_2m_min[i]),
            };
          }),
        );
      })
      .catch(() => setFailed(true));
  }, []);

  return (
    <PanelBox accent="teal">
      <SectionTitle
        title="🌤️ Weather"
        subtitle="Highlands Ranch · today + 3-day outlook"
      />
      {failed ? (
        <p className="text-sm text-slate-400">
          Weather unavailable right now — see the Weather card on the{' '}
          <Link href="/" className="text-sky-300 hover:underline">
            Dashboard
          </Link>
          .
        </p>
      ) : !now ? (
        <p className="text-sm text-slate-400">Loading weather…</p>
      ) : (
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-3xl">{now.icon}</span>
            <div>
              <div className="text-2xl font-bold">{now.temp}°</div>
              <div className="text-xs text-slate-400">{now.label}</div>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {days.map((d) => (
              <div
                key={d.label}
                className="shrink-0 rounded-lg bg-white/5 border border-white/10 px-2.5 py-1.5 text-center text-xs"
              >
                <div className="text-slate-400">{d.label}</div>
                <div className="text-base">{d.icon}</div>
                <div>
                  {d.high}° <span className="text-slate-400">{d.low}°</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </PanelBox>
  );
}
