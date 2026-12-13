// Shared New York trading-week helpers for the Markets indicator API routes.

const NY = 'America/New_York';

// Calendar date (YYYY-MM-DD), weekday, and minutes since midnight in New York
export function nyParts(d: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: NY,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: parts.weekday as string,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

// Monday (YYYY-MM-DD) of the week containing a YYYY-MM-DD date
export function mondayOf(date: string) {
  const dt = new Date(`${date}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
  return dt.toISOString().slice(0, 10);
}

export function addDays(date: string, n: number) {
  const dt = new Date(`${date}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

// Is the current New York trading week still in progress? It finishes after Friday 4:00 PM New York
// time; on Saturday/Sunday the week that just ended counts as completed.
export function currentWeekInProgress(now = nyParts(new Date())) {
  const isWeekend = now.weekday === 'Sat' || now.weekday === 'Sun';
  const fridayClosed = now.weekday === 'Fri' && now.minutes >= 16 * 60;
  return !isWeekend && !fridayClosed;
}
