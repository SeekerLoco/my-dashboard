// Federal Time & Leave domain logic, FERS/26-vs-27 pay period math, and Supabase persistence.
// Kept pure and profile-driven so it works cleanly for Johnny today and any multi-user federal employee later.
import { supabase } from '@/lib/supabase';

export type PayrollProvider = 'IBC' | 'GSA' | 'NFC' | 'DFAS';
export type WorkSchedule = 'aws_5_4_9' | 'aws_4_10' | 'standard_8' | 'maxiflex';

export type DayCode =
  | 'W'
  | 'RDO'
  | 'A'
  | 'S'
  | 'H'
  | 'CE'
  | 'CA'
  | 'CRW'
  | 'CRT'
  | 'L'
  | 'CL'
  | 'F'
  | 'OT'
  | 'NOTE';

export interface DayEntry {
  code: DayCode;
  hours: number;
  raw?: string;
}

export const DAY_KEYS = [
  'sun1',
  'mon1',
  'tue1',
  'wed1',
  'thu1',
  'fri1',
  'sat1',
  'sun2',
  'mon2',
  'tue2',
  'wed2',
  'thu2',
  'fri2',
  'sat2',
] as const;

export type DayKey = (typeof DAY_KEYS)[number];
export type DaysMap = Partial<Record<DayKey, DayEntry>>;

export const DAY_LABELS: Record<DayKey, string> = {
  sun1: 'Sun 1',
  mon1: 'Mon 1',
  tue1: 'Tue 1',
  wed1: 'Wed 1',
  thu1: 'Thu 1',
  fri1: 'Fri 1',
  sat1: 'Sat 1',
  sun2: 'Sun 2',
  mon2: 'Mon 2',
  tue2: 'Tue 2',
  wed2: 'Wed 2',
  thu2: 'Thu 2',
  fri2: 'Fri 2',
  sat2: 'Sat 2',
};

export const DAY_CODE_META: Record<
  DayCode,
  {
    label: string;
    optionLabel: string;
    short: string;
    chipClass: string;
    defaultHours: number;
  }
> = {
  W: {
    label: 'Work (Regular)',
    optionLabel: 'Work',
    short: 'W',
    chipClass: 'bg-slate-700/80 text-slate-200 border-slate-500/40',
    defaultHours: 9,
  },
  RDO: {
    label: 'Regular Day Off (AWS)',
    optionLabel: 'Day Off',
    short: 'RDO',
    chipClass: 'bg-slate-800/90 text-slate-400 border-slate-700/60',
    defaultHours: 0,
  },
  A: {
    label: 'Annual Leave',
    optionLabel: 'Annual',
    short: 'A',
    chipClass: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
    defaultHours: 9,
  },
  S: {
    label: 'Sick Leave',
    optionLabel: 'Sick',
    short: 'S',
    chipClass: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
    defaultHours: 9,
  },
  H: {
    label: 'Holiday',
    optionLabel: 'Holiday',
    short: 'H',
    chipClass: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
    defaultHours: 8,
  },
  CE: {
    label: 'Comp Time Earned',
    optionLabel: 'Comp Earned',
    short: 'CE',
    chipClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    defaultHours: 2,
  },
  CA: {
    label: 'Comp Time Used',
    optionLabel: 'Comp Used',
    short: 'CA',
    chipClass: 'bg-teal-500/20 text-teal-200 border-teal-400/40',
    defaultHours: 8,
  },
  CRW: {
    label: 'Credit Hours Earned',
    optionLabel: 'Credit Earned',
    short: 'CRW',
    chipClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    defaultHours: 2,
  },
  CRT: {
    label: 'Credit Hours Used',
    optionLabel: 'Credit Used',
    short: 'CRT',
    chipClass: 'bg-violet-500/20 text-violet-200 border-violet-400/40',
    defaultHours: 8,
  },
  L: {
    label: 'Leave Without Pay (LWOP)',
    optionLabel: 'LWOP',
    short: 'L',
    chipClass: 'bg-zinc-600/30 text-zinc-300 border-zinc-500/40',
    defaultHours: 8,
  },
  CL: {
    label: 'Court / Admin Leave',
    optionLabel: 'Court/Admin',
    short: 'CL',
    chipClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40',
    defaultHours: 8,
  },
  F: {
    label: 'Furlough',
    optionLabel: 'Furlough',
    short: 'F',
    chipClass: 'bg-red-500/20 text-red-200 border-red-400/40',
    defaultHours: 8,
  },
  OT: {
    label: 'Overtime',
    optionLabel: 'Overtime',
    short: 'OT',
    chipClass: 'bg-lime-500/20 text-lime-200 border-lime-400/40',
    defaultHours: 2,
  },
  NOTE: {
    label: 'Custom / Note',
    optionLabel: 'Note',
    short: '•',
    chipClass: 'bg-fuchsia-500/15 text-fuchsia-200 border-fuchsia-400/30',
    defaultHours: 0,
  },
};

export interface TaProfile {
  id: string;
  user_id: string | null;
  display_name: string;
  payroll_provider: PayrollProvider;
  default_schedule: WorkSchedule;
  actual_service_date: string;
  al_service_date: string;
  birth_date: string;
  al_carryover_cap: number;
  al_tier_hours: number;
  sl_accrual_hours: number;
  show_net_pay: boolean;
  starting_al_balance: number;
  starting_sl_balance: number;
  starting_cr_balance: number;
  starting_ch_balance: number;
}

export interface TaPayPeriodRow {
  id: string;
  profile_id: string;
  begin_date: string;
  end_date: string;
  pay_date: string;
  pay_year: number;
  pp_number: number;
  leave_year: number;
  is_leave_year_end: boolean;
  days: DaysMap;
  al_earned: number;
  al_used: number;
  al_adjustment: number;
  sl_earned: number;
  sl_used: number;
  sl_adjustment: number;
  cr_earned: number;
  cr_used: number;
  ch_earned: number;
  ch_used: number;
  net_pay: number | null;
  notes: string | null;
  is_planned: boolean;
}

export interface ComputedPayPeriod extends TaPayPeriodRow {
  al_balance: number;
  sl_balance: number;
  cr_balance: number;
  ch_balance: number;
  over_cap: boolean;
  use_or_lose_hours: number;
  is_schedule_deadline: boolean;
  schedule_deadline_for_ly: number | null;
}

export interface TaYearOverride {
  id: string;
  profile_id: string;
  year: number;
  pay_period_count: 26 | 27;
  notes: string | null;
}

export interface YearCalendarSummary {
  year: number;
  ibcPayPeriodCount: number;
  effectivePayPeriodCount: number;
  hasOverride: boolean;
  overrideCount: 26 | 27 | null;
  opmLeaveYearCount: number;
  firstPayDate: string | null;
  lastPayDate: string | null;
  leaveYearEndPeriodId: string | null;
  leaveYearEndDate: string | null;
  scheduleByDate: string | null;
}

export interface FederalMilestones {
  yearsOfService: number;
  alServiceYears: number;
  currentAlTier: 4 | 6 | 8;
  twentyYearDate: string;
  mraDate: string;
  thirtyYearDate: string;
  slMonthsCredit: number;
  slYearsCredit: number;
}

export interface TimeLeaveCardSummary {
  ready: boolean;
  currentPp: ComputedPayPeriod | null;
  yearEndPp: ComputedPayPeriod | null;
  carryoverCap: number;
  sparkline: { label: string; al: number; isCurrent: boolean }[];
}

const FERS_HOURS_PER_YEAR = 2087;

export function todayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const WEEKDAY_ABBR = ['Sun.', 'Mon.', 'Tue.', 'Wed.', 'Thu.', 'Fri.', 'Sat.'];
const MONTH_ABBR = [
  'Jan.',
  'Feb.',
  'Mar.',
  'Apr.',
  'May',
  'Jun.',
  'Jul.',
  'Aug.',
  'Sep.',
  'Oct.',
  'Nov.',
  'Dec.',
];

export function formatPayPeriodDayLabel(
  beginDateIso: string,
  dayIndex: number,
): string {
  const [y, m, d] = beginDateIso.split('-').map(Number);
  if (!y || !m || !d) return DAY_LABELS[DAY_KEYS[dayIndex]] ?? '';
  const dt = new Date(y, m - 1, d + dayIndex);
  return `${WEEKDAY_ABBR[dt.getDay()]}, ${MONTH_ABBR[dt.getMonth()]} ${dt.getDate()}`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatFullDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatWeeks(hours: number): string {
  const wks = Math.round((hours / 40) * 10) / 10;
  return Number.isInteger(wks) ? `${wks}` : wks.toFixed(1);
}

export function formatHours(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
}

export function formatCurrency(n: number | null): string {
  if (n === null || Number.isNaN(n)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(n);
}

export function buildScheduleTemplate(schedule: WorkSchedule): DaysMap {
  if (schedule === 'aws_5_4_9') {
    return {
      mon1: { code: 'W', hours: 9 },
      tue1: { code: 'W', hours: 9 },
      wed1: { code: 'W', hours: 9 },
      thu1: { code: 'W', hours: 9 },
      fri1: { code: 'W', hours: 8 },
      mon2: { code: 'W', hours: 9 },
      tue2: { code: 'W', hours: 9 },
      wed2: { code: 'W', hours: 9 },
      thu2: { code: 'W', hours: 9 },
      fri2: { code: 'RDO', hours: 0 },
    };
  }
  if (schedule === 'aws_4_10') {
    return {
      mon1: { code: 'W', hours: 10 },
      tue1: { code: 'W', hours: 10 },
      wed1: { code: 'W', hours: 10 },
      thu1: { code: 'W', hours: 10 },
      fri1: { code: 'RDO', hours: 0 },
      mon2: { code: 'W', hours: 10 },
      tue2: { code: 'W', hours: 10 },
      wed2: { code: 'W', hours: 10 },
      thu2: { code: 'W', hours: 10 },
      fri2: { code: 'RDO', hours: 0 },
    };
  }
  return {
    mon1: { code: 'W', hours: 8 },
    tue1: { code: 'W', hours: 8 },
    wed1: { code: 'W', hours: 8 },
    thu1: { code: 'W', hours: 8 },
    fri1: { code: 'W', hours: 8 },
    mon2: { code: 'W', hours: 8 },
    tue2: { code: 'W', hours: 8 },
    wed2: { code: 'W', hours: 8 },
    thu2: { code: 'W', hours: 8 },
    fri2: { code: 'W', hours: 8 },
  };
}

export function rollupDaysToTotals(days: DaysMap): {
  al_used: number;
  sl_used: number;
  cr_earned: number;
  cr_used: number;
  ch_earned: number;
  ch_used: number;
} {
  let al_used = 0;
  let sl_used = 0;
  let cr_earned = 0;
  let cr_used = 0;
  let ch_earned = 0;
  let ch_used = 0;

  for (const key of DAY_KEYS) {
    const entry = days[key];
    if (!entry) continue;
    const h = Number(entry.hours) || 0;
    if (entry.code === 'A') al_used += h;
    else if (entry.code === 'S') sl_used += h;
    else if (entry.code === 'CE') cr_earned += h;
    else if (entry.code === 'CA') cr_used += h;
    else if (entry.code === 'CRW') ch_earned += h;
    else if (entry.code === 'CRT') ch_used += h;
  }

  return {
    al_used: Math.round(al_used * 100) / 100,
    sl_used: Math.round(sl_used * 100) / 100,
    cr_earned: Math.round(cr_earned * 100) / 100,
    cr_used: Math.round(cr_used * 100) / 100,
    ch_earned: Math.round(ch_earned * 100) / 100,
    ch_used: Math.round(ch_used * 100) / 100,
  };
}

export function computeRunningBalances(
  rows: TaPayPeriodRow[],
  profile: TaProfile,
): ComputedPayPeriod[] {
  const sorted = [...rows].sort((a, b) =>
    a.begin_date.localeCompare(b.begin_date),
  );
  let al = Number(profile.starting_al_balance) || 0;
  let sl = Number(profile.starting_sl_balance) || 0;
  let cr = Number(profile.starting_cr_balance) || 0;
  let ch = Number(profile.starting_ch_balance) || 0;
  const cap = Number(profile.al_carryover_cap) || 240;

  const computed: ComputedPayPeriod[] = sorted.map((row) => {
    al =
      Math.round(
        (al +
          Number(row.al_earned) -
          Number(row.al_used) +
          Number(row.al_adjustment)) *
          100,
      ) / 100;
    sl =
      Math.round(
        (sl +
          Number(row.sl_earned) -
          Number(row.sl_used) +
          Number(row.sl_adjustment)) *
          100,
      ) / 100;
    cr =
      Math.round((cr + Number(row.cr_earned) - Number(row.cr_used)) * 100) /
      100;
    ch =
      Math.round((ch + Number(row.ch_earned) - Number(row.ch_used)) * 100) /
      100;

    return {
      ...row,
      al_balance: al,
      sl_balance: sl,
      cr_balance: cr,
      ch_balance: ch,
      over_cap: al > cap,
      use_or_lose_hours: Math.max(0, Math.round((al - cap) * 10) / 10),
      is_schedule_deadline: false,
      schedule_deadline_for_ly: null,
    };
  });

  // Mark OPM schedule-by deadline (end of 3rd PP prior to each leave-year cutoff)
  for (let i = 0; i < computed.length; i++) {
    if (computed[i].is_leave_year_end && i >= 3) {
      computed[i - 3].is_schedule_deadline = true;
      computed[i - 3].schedule_deadline_for_ly = computed[i].leave_year;
    }
  }

  return computed;
}

export function findCurrentPayPeriod(
  periods: ComputedPayPeriod[],
  today = todayIsoLocal(),
): ComputedPayPeriod | null {
  if (!periods.length) return null;
  const exact = periods.find(
    (p) => p.begin_date <= today && today <= p.end_date,
  );
  if (exact) return exact;
  const next = periods.find((p) => p.begin_date > today);
  return next ?? periods[periods.length - 1];
}

export function computeYearCalendarSummaries(
  periods: ComputedPayPeriod[],
  overrides: TaYearOverride[],
): YearCalendarSummary[] {
  const overrideMap = new Map<number, TaYearOverride>();
  for (const ov of overrides) overrideMap.set(ov.year, ov);

  const byPayYear = new Map<number, ComputedPayPeriod[]>();
  const byLeaveYear = new Map<number, number>();
  const lyEndDateByYear = new Map<number, string>();
  const lyEndIdByYear = new Map<number, string>();
  const schedDateByYear = new Map<number, string>();
  const years = new Set<number>();

  for (const p of periods) {
    years.add(p.pay_year);
    const list = byPayYear.get(p.pay_year) ?? [];
    list.push(p);
    byPayYear.set(p.pay_year, list);
    byLeaveYear.set(p.leave_year, (byLeaveYear.get(p.leave_year) ?? 0) + 1);
    if (p.is_leave_year_end) {
      lyEndDateByYear.set(p.leave_year, p.end_date);
      lyEndIdByYear.set(p.leave_year, p.id);
    }
    if (p.is_schedule_deadline && p.schedule_deadline_for_ly !== null) {
      schedDateByYear.set(p.schedule_deadline_for_ly, p.end_date);
    }
  }

  return Array.from(years)
    .sort((a, b) => a - b)
    .map((year) => {
      const list = byPayYear.get(year) ?? [];
      const ov = overrideMap.get(year) ?? null;
      const ibcCount = list.length;
      return {
        year,
        ibcPayPeriodCount: ibcCount,
        effectivePayPeriodCount: ov ? ov.pay_period_count : ibcCount,
        hasOverride: Boolean(ov),
        overrideCount: ov ? ov.pay_period_count : null,
        opmLeaveYearCount: byLeaveYear.get(year) ?? 0,
        firstPayDate: list[0]?.pay_date ?? null,
        lastPayDate: list[list.length - 1]?.pay_date ?? null,
        leaveYearEndPeriodId: lyEndIdByYear.get(year) ?? null,
        leaveYearEndDate: lyEndDateByYear.get(year) ?? null,
        scheduleByDate: schedDateByYear.get(year) ?? null,
      };
    });
}

function addYearsIso(iso: string, years: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${y + years}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function yearsBetween(startIso: string, endIso: string): number {
  const s = new Date(`${startIso}T00:00:00`).getTime();
  const e = new Date(`${endIso}T00:00:00`).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  return Math.max(0, (e - s) / (365.2425 * 24 * 3600 * 1000));
}

export function computeMilestones(
  profile: TaProfile,
  currentSlHours: number,
  today = todayIsoLocal(),
): FederalMilestones {
  const yearsOfService = yearsBetween(profile.actual_service_date, today);
  const alServiceYears = yearsBetween(profile.al_service_date, today);
  const currentAlTier: 4 | 6 | 8 =
    alServiceYears >= 15 ? 8 : alServiceYears >= 3 ? 6 : 4;
  const slYearsCredit = currentSlHours / FERS_HOURS_PER_YEAR;
  const slMonthsCredit = slYearsCredit * 12;

  return {
    yearsOfService: Math.round(yearsOfService * 10) / 10,
    alServiceYears: Math.round(alServiceYears * 10) / 10,
    currentAlTier,
    twentyYearDate: addYearsIso(profile.actual_service_date, 20),
    mraDate: addYearsIso(profile.birth_date, 57),
    thirtyYearDate: addYearsIso(profile.actual_service_date, 30),
    slMonthsCredit: Math.round(slMonthsCredit * 10) / 10,
    slYearsCredit: Math.round(slYearsCredit * 100) / 100,
  };
}

// Fetch all rows cleanly (Supabase PostgREST default cap is 1000; 2009-2040 is 820 rows, paged safely just in case).
export async function loadTimeLeaveData(): Promise<{
  profile: TaProfile | null;
  periods: ComputedPayPeriod[];
  overrides: TaYearOverride[];
}> {
  const { data: profiles, error: pErr } = await supabase
    .from('ta_profiles')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(1);

  if (pErr || !profiles || profiles.length === 0) {
    return { profile: null, periods: [], overrides: [] };
  }

  const profile = profiles[0] as TaProfile;

  const [{ data: rawPeriods }, { data: rawOverrides }] = await Promise.all([
    supabase
      .from('ta_pay_periods')
      .select('*')
      .eq('profile_id', profile.id)
      .order('begin_date', { ascending: true })
      .range(0, 1499),
    supabase
      .from('ta_year_overrides')
      .select('*')
      .eq('profile_id', profile.id)
      .order('year', { ascending: true }),
  ]);

  const rows = ((rawPeriods ?? []) as TaPayPeriodRow[]).map((r) => ({
    ...r,
    days: (r.days ?? {}) as DaysMap,
    al_earned: Number(r.al_earned) || 0,
    al_used: Number(r.al_used) || 0,
    al_adjustment: Number(r.al_adjustment) || 0,
    sl_earned: Number(r.sl_earned) || 0,
    sl_used: Number(r.sl_used) || 0,
    sl_adjustment: Number(r.sl_adjustment) || 0,
    cr_earned: Number(r.cr_earned) || 0,
    cr_used: Number(r.cr_used) || 0,
    ch_earned: Number(r.ch_earned) || 0,
    ch_used: Number(r.ch_used) || 0,
    net_pay: r.net_pay === null ? null : Number(r.net_pay),
  }));

  const periods = computeRunningBalances(rows, profile);
  const overrides = (rawOverrides ?? []) as TaYearOverride[];

  return { profile, periods, overrides };
}

export async function loadTimeLeaveCardSummary(): Promise<TimeLeaveCardSummary> {
  try {
    const { profile, periods } = await loadTimeLeaveData();
    if (!profile || periods.length === 0) {
      return {
        ready: false,
        currentPp: null,
        yearEndPp: null,
        carryoverCap: 240,
        sparkline: [],
      };
    }

    const currentPp = findCurrentPayPeriod(periods);
    const currentIdx = currentPp
      ? periods.findIndex((p) => p.id === currentPp.id)
      : periods.length - 1;

    const currentLeaveYear = currentPp?.leave_year ?? new Date().getFullYear();
    const yearEndPp =
      periods.find(
        (p) => p.leave_year === currentLeaveYear && p.is_leave_year_end,
      ) ?? null;

    const startIdx = Math.max(0, currentIdx - 3);
    const endIdx = Math.min(periods.length, currentIdx + 10);
    const sparkline = periods.slice(startIdx, endIdx).map((p) => ({
      label: `PP ${p.pp_number} (${formatShortDate(p.begin_date)})`,
      al: p.al_balance,
      isCurrent: currentPp?.id === p.id,
    }));

    return {
      ready: true,
      currentPp,
      yearEndPp,
      carryoverCap: Number(profile.al_carryover_cap) || 240,
      sparkline,
    };
  } catch {
    return {
      ready: false,
      currentPp: null,
      yearEndPp: null,
      carryoverCap: 240,
      sparkline: [],
    };
  }
}

export async function savePayPeriod(
  id: string,
  patch: Partial<
    Pick<
      TaPayPeriodRow,
      | 'days'
      | 'al_earned'
      | 'al_used'
      | 'al_adjustment'
      | 'sl_earned'
      | 'sl_used'
      | 'sl_adjustment'
      | 'cr_earned'
      | 'cr_used'
      | 'ch_earned'
      | 'ch_used'
      | 'net_pay'
      | 'notes'
      | 'is_planned'
      | 'is_leave_year_end'
    >
  >,
  context?: { profileId: string; leaveYear: number },
): Promise<void> {
  if (patch.is_leave_year_end && context) {
    await supabase
      .from('ta_pay_periods')
      .update({ is_leave_year_end: false })
      .eq('profile_id', context.profileId)
      .eq('leave_year', context.leaveYear)
      .neq('id', id);
  }
  const { error } = await supabase
    .from('ta_pay_periods')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function updateProfile(
  id: string,
  patch: Partial<
    Pick<
      TaProfile,
      | 'display_name'
      | 'payroll_provider'
      | 'default_schedule'
      | 'actual_service_date'
      | 'al_service_date'
      | 'birth_date'
      | 'al_carryover_cap'
      | 'al_tier_hours'
      | 'sl_accrual_hours'
      | 'show_net_pay'
    >
  >,
): Promise<void> {
  const { error } = await supabase
    .from('ta_profiles')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw error;
}

export async function setLeaveYearCutoff(
  profileId: string,
  leaveYear: number,
  payPeriodId: string,
): Promise<void> {
  const { error: clearErr } = await supabase
    .from('ta_pay_periods')
    .update({ is_leave_year_end: false })
    .eq('profile_id', profileId)
    .eq('leave_year', leaveYear)
    .neq('id', payPeriodId);
  if (clearErr) throw clearErr;

  const { error: setErr } = await supabase
    .from('ta_pay_periods')
    .update({
      is_leave_year_end: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', payPeriodId);
  if (setErr) throw setErr;
}

export async function upsertYearOverride(
  profileId: string,
  year: number,
  count: 26 | 27 | null,
  notes?: string,
): Promise<void> {
  if (count === null) {
    const { error } = await supabase
      .from('ta_year_overrides')
      .delete()
      .eq('profile_id', profileId)
      .eq('year', year);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from('ta_year_overrides').upsert(
    {
      profile_id: profileId,
      year,
      pay_period_count: count,
      notes: notes ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'profile_id,year' },
  );
  if (error) throw error;
}
