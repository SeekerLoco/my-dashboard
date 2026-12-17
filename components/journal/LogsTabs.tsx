// Daily Logs archive, Monthly Log (Oct 2026–Jan 2028, dated bullets, no status ticks), and Future / Someday tabs.
'use client';

import { useState } from 'react';
import { getLocalDateString, parseLocalDate } from '@/lib/dates';
import {
  MONTHLY_LOG_MONTHS,
  type BulletType,
  type JournalEntry,
  formatMonthLabel,
  formatShortDate,
} from '@/lib/journal';
import type { JournalState } from '@/components/journal/useJournal';
import { BULLET_ICON } from '@/components/journal/RapidLog';
import {
  BTN_PRIMARY,
  BTN_SUBTLE,
  FilterPill,
  INPUT,
  PanelBox,
  SELECT,
  SectionTitle,
} from '@/components/journal/ui';

// Daily Logs archive with year/month pills, day navigation, mini month day strip, day/month views, and keyword search.
function addDaysStr(dateStr: string, n: number) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + n);
  return getLocalDateString(d);
}

function daysInMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function DayEntries({
  day,
  entries,
  today,
  onSelect,
}: {
  day: string;
  entries: JournalEntry[];
  today: string;
  onSelect?: (d: string) => void;
}) {
  return (
    <PanelBox accent="none">
      <h3 className="text-sm font-semibold text-sky-300 mb-2">
        {onSelect ? (
          <button
            type="button"
            className="hover:underline cursor-pointer"
            onClick={() => onSelect(day)}
          >
            {formatShortDate(day)}
          </button>
        ) : (
          formatShortDate(day)
        )}{' '}
        <span className="text-xs text-slate-500 font-normal">({day})</span>
        {day === today && (
          <span className="ml-2 rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
            Today
          </span>
        )}
        {day > today && (
          <span className="ml-2 rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] text-violet-200">
            Upcoming
          </span>
        )}
      </h3>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-400">Nothing logged for this day.</p>
      ) : (
        <ul className="grid gap-1.5 text-sm">
          {entries.map((e) => (
            <li key={e.id} className="flex gap-2">
              <span className="w-3 shrink-0 text-slate-400">
                {BULLET_ICON[e.bullet_type]}
              </span>
              <span
                className={e.bullet_type === 'done' ? 'text-slate-300' : ''}
              >
                {e.content}
              </span>
              {e.kind === 'rapid_note' && (
                <span className="shrink-0 text-[10px] text-violet-300/80">
                  rapid
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </PanelBox>
  );
}

export function DailyLogsTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const today = getLocalDateString();
  const [selected, setSelected] = useState(today);
  const [view, setView] = useState<'day' | 'month'>('day');
  const [search, setSearch] = useState('');
  const [text, setText] = useState('');
  const [type, setType] = useState<BulletType>('note');

  const logs = data.entries.filter(
    (e) => e.kind === 'daily_log' || e.kind === 'rapid_note',
  );
  const entryDays = new Set(logs.map((e) => e.entry_date));
  const entryMonths = new Set(logs.map((e) => e.entry_date.slice(0, 7)));

  // Month pills span the standard Oct 2026 – Jan 2028 range, extended if entries fall outside it
  const months = Array.from(
    new Set([...MONTHLY_LOG_MONTHS, ...entryMonths, today.slice(0, 7)]),
  ).sort();
  const years = Array.from(new Set(months.map((m) => m.slice(0, 4))));

  const month = selected.slice(0, 7);
  const byDay = (d: string) =>
    logs
      .filter((e) => e.entry_date === d)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));

  function pickMonth(ym: string) {
    const day = Math.min(Number(selected.slice(8, 10)), daysInMonth(ym));
    setSelected(`${ym}-${String(day).padStart(2, '0')}`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await actions.addEntry({
      kind: 'daily_log',
      entry_date: selected,
      bullet_type: type,
      content: text.trim(),
    });
    setText('');
  }

  const q = search.trim().toLowerCase();
  const searchResults = q
    ? logs
        .filter((e) => e.content.toLowerCase().includes(q))
        .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
    : [];
  const monthDaysWithEntries = Array.from(entryDays)
    .filter((d) => d.startsWith(month))
    .sort();

  return (
    <div className="grid gap-4">
      <PanelBox accent="blue">
        <SectionTitle
          title="🗓️ Daily Logs Archive"
          subtitle="Step day to day, jump to any past or future date, or search old notes"
          right={
            <div className="flex gap-1.5">
              <FilterPill
                active={view === 'day'}
                onClick={() => setView('day')}
              >
                Selected Day
              </FilterPill>
              <FilterPill
                active={view === 'month'}
                onClick={() => setView('month')}
              >
                All in Month
              </FilterPill>
              <a
                href={`/journal/month/${month}`}
                target="_blank"
                rel="noopener noreferrer"
                className={BTN_SUBTLE}
                title={`Open ${formatMonthLabel(month)} daily logs in a new tab`}
              >
                Open full month ↗
              </a>
            </div>
          }
        />

        {/* Year + month pills */}
        <div className="flex gap-3 overflow-x-auto pb-2 mb-3">
          {years.map((y) => (
            <div key={y} className="flex shrink-0 items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-400">{y}</span>
              {months
                .filter((m) => m.startsWith(y))
                .map((m) => (
                  <FilterPill
                    key={m}
                    active={month === m}
                    onClick={() => pickMonth(m)}
                  >
                    {formatMonthLabel(m).split(' ')[0]}
                    {entryMonths.has(m) && (
                      <span
                        className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-sky-400 align-middle"
                        title="Has entries"
                      />
                    )}
                  </FilterPill>
                ))}
            </div>
          ))}
        </div>

        {/* Day navigation + date picker + search */}
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <button
            type="button"
            className={BTN_SUBTLE}
            onClick={() => setSelected(addDaysStr(selected, -1))}
          >
            ← Prev Day
          </button>
          <button
            type="button"
            className={BTN_SUBTLE}
            onClick={() => setSelected(today)}
          >
            Today
          </button>
          <button
            type="button"
            className={BTN_SUBTLE}
            onClick={() => setSelected(addDaysStr(selected, 1))}
          >
            Next Day →
          </button>
          <input
            type="date"
            className={SELECT}
            value={selected}
            onChange={(e) => e.target.value && setSelected(e.target.value)}
            aria-label="Jump to date"
          />
          <input
            type="search"
            className={`${INPUT} sm:w-56 sm:flex-1`}
            placeholder="🔎 Search all log entries…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Mini month day strip */}
        <div className="flex flex-wrap gap-1 mb-4">
          {Array.from({ length: daysInMonth(month) }, (_, i) => i + 1).map(
            (n) => {
              const d = `${month}-${String(n).padStart(2, '0')}`;
              const isSel = d === selected;
              const has = entryDays.has(d);
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelected(d);
                    setView('day');
                  }}
                  className={`relative h-8 w-8 rounded-md text-xs border transition cursor-pointer ${
                    isSel
                      ? 'bg-sky-500/30 border-sky-400/60 text-sky-100'
                      : d === today
                        ? 'bg-white/5 border-sky-400/30 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/10'
                  }`}
                  title={formatShortDate(d) + (has ? ' · has entries' : '')}
                >
                  {n}
                  {has && (
                    <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-sky-400" />
                  )}
                </button>
              );
            },
          )}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="date"
            className={SELECT}
            value={selected}
            onChange={(e) => e.target.value && setSelected(e.target.value)}
            aria-label="Entry date"
          />
          <select
            className={SELECT}
            value={type}
            onChange={(e) => setType(e.target.value as BulletType)}
            aria-label="Bullet type"
          >
            <option value="note">– Note</option>
            <option value="event">○ Event</option>
            <option value="task">• Task</option>
            <option value="done">✕ Done</option>
          </select>
          <input
            className={INPUT}
            placeholder={`Add a daily log entry for ${formatShortDate(selected)}…`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className={BTN_PRIMARY}>
            + Add
          </button>
        </form>
      </PanelBox>

      {q ? (
        <PanelBox accent="none">
          <h3 className="text-sm font-semibold text-sky-300 mb-2">
            Search results for “{search.trim()}” ({searchResults.length})
          </h3>
          {searchResults.length === 0 ? (
            <p className="text-sm text-slate-400">No matching entries.</p>
          ) : (
            <ul className="grid gap-1.5 text-sm">
              {searchResults.map((e) => (
                <li key={e.id} className="flex items-baseline gap-2">
                  <button
                    type="button"
                    className="shrink-0 text-xs text-sky-300 hover:underline cursor-pointer w-24 text-left"
                    onClick={() => {
                      setSelected(e.entry_date);
                      setView('day');
                      setSearch('');
                    }}
                  >
                    {formatShortDate(e.entry_date)}
                  </button>
                  <span className="w-3 shrink-0 text-slate-400">
                    {BULLET_ICON[e.bullet_type]}
                  </span>
                  <span>{e.content}</span>
                </li>
              ))}
            </ul>
          )}
        </PanelBox>
      ) : view === 'day' ? (
        <DayEntries day={selected} entries={byDay(selected)} today={today} />
      ) : monthDaysWithEntries.length === 0 ? (
        <PanelBox accent="none">
          <p className="text-sm text-slate-400">
            No entries in {formatMonthLabel(month)}.
          </p>
        </PanelBox>
      ) : (
        monthDaysWithEntries.map((d) => (
          <DayEntries
            key={d}
            day={d}
            entries={byDay(d)}
            today={today}
            onSelect={(x) => {
              setSelected(x);
              setView('day');
            }}
          />
        ))
      )}
    </div>
  );
}

export function MonthlyLogTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const currentYm = getLocalDateString().slice(0, 7);
  const [month, setMonth] = useState(
    MONTHLY_LOG_MONTHS.includes(currentYm) ? currentYm : MONTHLY_LOG_MONTHS[0],
  );
  const [date, setDate] = useState(`${month}-01`);
  const [text, setText] = useState('');

  const bullets = data.entries
    .filter(
      (e) =>
        e.kind === 'monthly_bullet' &&
        (e.target_month ?? e.entry_date.slice(0, 7)) === month,
    )
    .sort((a, b) => a.entry_date.localeCompare(b.entry_date));

  function pickMonth(ym: string) {
    setMonth(ym);
    setDate(`${ym}-01`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    await actions.addEntry({
      kind: 'monthly_bullet',
      target_month: month,
      entry_date: date || `${month}-01`,
      bullet_type: 'note',
      content: text.trim(),
    });
    setText('');
  }

  return (
    <PanelBox accent="blue">
      <SectionTitle
        title={`📆 Monthly Log — ${formatMonthLabel(month)}`}
        subtitle="Dated bullets only (no status ticks)"
      />
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
        {MONTHLY_LOG_MONTHS.map((ym) => (
          <FilterPill
            key={ym}
            active={month === ym}
            onClick={() => pickMonth(ym)}
          >
            {formatMonthLabel(ym)}
          </FilterPill>
        ))}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row mb-4">
        <input
          type="date"
          className={SELECT}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Bullet date"
        />
        <input
          className={INPUT}
          placeholder="Add a dated monthly bullet…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className={BTN_PRIMARY}>
          + Add bullet
        </button>
      </form>
      {bullets.length === 0 ? (
        <p className="text-sm text-slate-400">
          No bullets for {formatMonthLabel(month)} yet.
        </p>
      ) : (
        <ul className="grid gap-2 text-sm">
          {bullets.map((b) => (
            <li
              key={b.id}
              className="flex items-baseline gap-3 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2"
            >
              <span className="shrink-0 text-xs font-medium text-sky-300 w-24">
                {formatShortDate(b.entry_date)}
              </span>
              <span>{b.content}</span>
            </li>
          ))}
        </ul>
      )}
    </PanelBox>
  );
}

export function FutureSomedayTab({ state }: { state: JournalState }) {
  const { data, actions } = state;
  const [futureMonth, setFutureMonth] = useState('2027-01');
  const [futureText, setFutureText] = useState('');
  const [somedayText, setSomedayText] = useState('');

  const future = data.entries.filter(
    (e) => e.kind === 'future_log' && !e.archived,
  );
  const byMonth = new Map<string, JournalEntry[]>();
  future.forEach((e) => {
    const key = e.target_month || 'Unscheduled';
    const arr = byMonth.get(key) ?? [];
    arr.push(e);
    byMonth.set(key, arr);
  });
  const futureMonths = Array.from(byMonth.keys()).sort();

  const someday = data.entries.filter(
    (e) => e.kind === 'someday' && !e.archived,
  );

  async function addFuture(e: React.FormEvent) {
    e.preventDefault();
    if (!futureText.trim()) return;
    await actions.addEntry({
      kind: 'future_log',
      target_month: futureMonth,
      content: futureText.trim(),
    });
    setFutureText('');
  }

  async function addSomeday(e: React.FormEvent) {
    e.preventDefault();
    if (!somedayText.trim()) return;
    await actions.addEntry({
      kind: 'someday',
      content: somedayText.trim(),
    });
    setSomedayText('');
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <PanelBox accent="teal">
        <SectionTitle
          title="🔭 Future Log"
          subtitle="Upcoming items grouped by target month"
        />
        <form
          onSubmit={addFuture}
          className="flex flex-col gap-2 sm:flex-row mb-4"
        >
          <select
            className={SELECT}
            value={futureMonth}
            onChange={(e) => setFutureMonth(e.target.value)}
          >
            {MONTHLY_LOG_MONTHS.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>
          <input
            className={INPUT}
            placeholder="Add future log item…"
            value={futureText}
            onChange={(e) => setFutureText(e.target.value)}
          />
          <button type="submit" className={BTN_PRIMARY}>
            + Add
          </button>
        </form>
        {futureMonths.length === 0 ? (
          <p className="text-sm text-slate-400">No future log entries.</p>
        ) : (
          <div className="grid gap-3">
            {futureMonths.map((ym) => (
              <div key={ym}>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-teal-300 mb-1.5">
                  {ym === 'Unscheduled' ? ym : formatMonthLabel(ym)}
                </h3>
                <ul className="grid gap-1.5 text-sm">
                  {(byMonth.get(ym) ?? []).map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2"
                    >
                      <span>{item.content}</span>
                      <button
                        type="button"
                        className={BTN_SUBTLE}
                        onClick={() => actions.promoteEntry(item, 'todo')}
                      >
                        Promote → To-Do
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </PanelBox>

      <PanelBox accent="violet">
        <SectionTitle
          title="💭 Someday / Maybe"
          subtitle="Ideas parked for Weekly Review"
        />
        <form
          onSubmit={addSomeday}
          className="flex flex-col gap-2 sm:flex-row mb-4"
        >
          <input
            className={INPUT}
            placeholder="Park an idea for someday…"
            value={somedayText}
            onChange={(e) => setSomedayText(e.target.value)}
          />
          <button type="submit" className={BTN_PRIMARY}>
            + Add
          </button>
        </form>
        {someday.length === 0 ? (
          <p className="text-sm text-slate-400">No Someday/Maybe items.</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {someday.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/5 px-3 py-2"
              >
                <span>{item.content}</span>
                <button
                  type="button"
                  className={BTN_SUBTLE}
                  onClick={() => actions.promoteEntry(item, 'todo')}
                >
                  Promote → To-Do
                </button>
              </li>
            ))}
          </ul>
        )}
      </PanelBox>
    </div>
  );
}
