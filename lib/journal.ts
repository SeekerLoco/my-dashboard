// Journal (BuJo + GTD) types, date helpers, preview fallback dataset, and Supabase CRUD helpers.
import { supabase } from '@/lib/supabase';
import { getLocalDateString, parseLocalDate } from '@/lib/dates';

export type ProjectArea = 'personal' | 'work';
export type ProjectStatus =
  | 'active'
  | 'planning'
  | 'steady'
  | 'soon'
  | 'on_hold'
  | 'completed'
  | 'archived';

export type JournalProject = {
  id: string;
  name: string;
  area: ProjectArea;
  status: ProjectStatus;
  desired_outcome: string | null;
  key_info: string | null;
  next_action: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type JournalProjectLog = {
  id: string;
  project_id: string;
  log_date: string;
  entry_type: 'note' | 'ledger';
  note: string | null;
  amount_sent: number | null;
  amount_remaining: number | null;
  created_at: string;
};

export type TaskBucket = 'today' | 'up_next' | 'backlog';
export type TaskScope = 'personal' | 'work';
export type TaskStatus = 'open' | 'done' | 'canceled';

export type JournalTask = {
  id: string;
  title: string;
  bucket: TaskBucket;
  scope: TaskScope;
  context: string | null;
  due_date: string | null;
  status: TaskStatus;
  completed_at: string | null;
  project_id: string | null;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type EntryKind =
  'rapid_note' | 'daily_log' | 'monthly_bullet' | 'future_log' | 'someday';
export type BulletType = 'note' | 'event' | 'task' | 'done';

export type JournalEntry = {
  id: string;
  entry_date: string;
  kind: EntryKind;
  target_month: string | null;
  bullet_type: BulletType;
  content: string;
  promoted_to: string | null;
  archived: boolean;
  created_at: string;
  updated_at: string;
};

export type JournalWaitingFor = {
  id: string;
  item: string;
  who: string | null;
  date_asked: string | null;
  follow_up_on: string | null;
  project_area: string | null;
  notes: string | null;
  status: 'open' | 'closed';
  closed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type JournalWeeklyReview = {
  id: string;
  week_of: string;
  checklist: Record<string, boolean>;
  notes: string | null;
  top_priorities: string[];
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type PageSection = 'reference' | 'areas_goals' | 'structure';

export type JournalPage = {
  id: string;
  section: PageSection;
  slug: string;
  title: string;
  icon: string | null;
  content: string;
  sort_order: number;
  updated_at: string;
};

export type JournalDataset = {
  projects: JournalProject[];
  projectLogs: JournalProjectLog[];
  tasks: JournalTask[];
  entries: JournalEntry[];
  waitingFor: JournalWaitingFor[];
  weeklyReviews: JournalWeeklyReview[];
  pages: JournalPage[];
};

export type JournalTabId =
  | 'today'
  | 'daily_logs'
  | 'monthly_log'
  | 'future_someday'
  | 'work'
  | 'waiting_for'
  | 'projects'
  | 'weekly_review'
  | 'structure'
  | 'reference';

export const JOURNAL_TABS: { id: JournalTabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'daily_logs', label: 'Daily Logs' },
  { id: 'monthly_log', label: 'Monthly Log' },
  { id: 'future_someday', label: 'Future / Someday' },
  { id: 'work', label: 'Work 💼' },
  { id: 'waiting_for', label: 'Waiting For' },
  { id: 'projects', label: 'Projects' },
  { id: 'weekly_review', label: 'Weekly Review' },
  { id: 'structure', label: 'Structure' },
  { id: 'reference', label: 'Reference' },
];

export const TASK_CONTEXTS = [
  '@Home',
  '@Office',
  '@Computer',
  '@Calls',
  '@Errands',
] as const;

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'planning', label: 'Planning' },
  { value: 'steady', label: 'Steady' },
  { value: 'soon', label: 'Soon' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
];

export const MONTHLY_LOG_MONTHS: string[] = [
  '2026-10',
  '2026-11',
  '2026-12',
  '2027-01',
  '2027-02',
  '2027-03',
  '2027-04',
  '2027-05',
  '2027-06',
  '2027-07',
  '2027-08',
  '2027-09',
  '2027-10',
  '2027-11',
  '2027-12',
  '2028-01',
];

export const WEEKLY_REVIEW_PHASES: {
  step: number;
  title: string;
  items: { key: string; label: string }[];
}[] = [
  {
    step: 1,
    title: 'Get Clear',
    items: [
      {
        key: 'clear_inbox',
        label: 'Gather loose ends from email, chat, and desk',
      },
      {
        key: 'clear_rapid',
        label:
          'Process Rapid Logging notes (promote to To-Do, Waiting For, or Someday)',
      },
      {
        key: 'clear_daily',
        label: "Close out the week's Daily Logs",
      },
    ],
  },
  {
    step: 2,
    title: 'Get Current',
    items: [
      {
        key: 'current_projects',
        label: 'Verify every active Project has a clear Next Action',
      },
      {
        key: 'current_waiting',
        label: 'Chase overdue or silent Waiting For items',
      },
      {
        key: 'current_calendar',
        label: 'Scan the next 2 weeks of Calendar & Monthly Log',
      },
      {
        key: 'current_work_defer',
        label:
          'Confirm Friday Work 💼 tasks are deferred to Monday (never weekends)',
      },
    ],
  },
  {
    step: 3,
    title: 'Get Creative',
    items: [
      {
        key: 'creative_future',
        label:
          'Review Future Log & Someday-Maybe for anything ready to activate',
      },
      {
        key: 'creative_parked',
        label: 'Decide on parked or stale tasks (do, defer, or drop)',
      },
      {
        key: 'creative_reflect',
        label:
          "Reflect: what worked well and what didn't deserve effort this week?",
      },
    ],
  },
];

export function isMissingTableError(
  error: { code?: string; message?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = error.message ?? '';
  return /could not find the table|relation .* does not exist|schema cache/i.test(
    msg,
  );
}

// Fri -> Mon auto-defer rule for Work tasks (never schedules work onto Saturday or Sunday).
export function getNextWorkdayDeferDate(fromDateStr?: string): {
  date: string;
  label: string;
  isFriToMon: boolean;
} {
  const base = parseLocalDate(fromDateStr || getLocalDateString());
  const dow = base.getDay(); // 0=Sun, 5=Fri, 6=Sat
  let addDays = 1;
  let isFriToMon = false;
  if (dow === 5) {
    addDays = 3;
    isFriToMon = true;
  } else if (dow === 6) {
    addDays = 2;
    isFriToMon = true;
  } else if (dow === 0) {
    addDays = 1;
    isFriToMon = true;
  }
  const target = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + addDays,
  );
  const date = getLocalDateString(target);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const label = `${dayNames[target.getDay()]} ${monthNames[target.getMonth()]} ${target.getDate()}`;
  return { date, label, isFriToMon };
}

export function getWeekStartMonday(dateStr?: string): string {
  const d = parseLocalDate(dateStr || getLocalDateString());
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return getLocalDateString(d);
}

export function formatShortDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  const d = parseLocalDate(dateStr);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;
}

export function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${months[(m || 1) - 1]} ${y}`;
}

export function createPreviewDataset(): JournalDataset {
  const today = getLocalDateString();
  const nowIso = new Date().toISOString();
  const weekOf = getWeekStartMonday(today);

  const projects: JournalProject[] = [
    {
      id: 'proj-repay-zoe',
      name: '💰 Repay Zoe $3,500 (Family checking)',
      area: 'personal',
      status: 'active',
      desired_outcome:
        'Repay Zoe $3,500 in clean installments from Family checking.',
      key_info:
        'Review Family checking balance after paydays and transfer $500 chunks when surplus allows.',
      next_action: 'Check Family checking Mon Dec 28 ($500?)',
      sort_order: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'proj-vehicle-tracking',
      name: '💼 Vehicle Tracking App',
      area: 'work',
      status: 'active',
      desired_outcome:
        'Weekly report showing open tasks for Volpe, me, and others + last-two-weeks activity view.',
      key_info: 'Coordinate fields with Volpe team before locking schema.',
      next_action: 'Define Vehicle Tracking App weekly report fields (@Office)',
      sort_order: 2,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'proj-grok-bot',
      name: '🤖 Grok Bot',
      area: 'personal',
      status: 'active',
      desired_outcome:
        'Streamline personal assistants, Journal integration in my-dashboard, and inbox automation.',
      key_info:
        'Migrating BuJo-GTD Journal from Google Docs to my-dashboard Supabase tables.',
      next_action: 'Create inbox cleanup routine with Piper (@Home)',
      sort_order: 3,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'proj-pt-knee-hip',
      name: '💪 Physical Therapy: Knee-Hip',
      area: 'personal',
      status: 'steady',
      desired_outcome:
        'Stay consistent on HEP workouts and rebuild running durability.',
      key_info:
        'Logged in /physical-therapy and synced into weekly Health workout counts.',
      next_action: 'Do HEP workout, then log it (@Home)',
      sort_order: 4,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'proj-subscriptions',
      name: '📋 Subscription Tracking',
      area: 'personal',
      status: 'planning',
      desired_outcome:
        'Complete inventory of recurring subscriptions with renewal dates and cancel candidates.',
      key_info: 'Check both joint and personal card/bank statements.',
      next_action:
        'List every current subscription from card/bank statements (@Computer)',
      sort_order: 5,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const projectLogs: JournalProjectLog[] = [
    {
      id: 'plog-1',
      project_id: 'proj-repay-zoe',
      log_date: '2026-12-13',
      entry_type: 'ledger',
      note: 'Opening balance recorded',
      amount_sent: 0,
      amount_remaining: 3500,
      created_at: nowIso,
    },
    {
      id: 'plog-2',
      project_id: 'proj-vehicle-tracking',
      log_date: '2026-12-15',
      entry_type: 'note',
      note: 'Outlined weekly report grouping: Volpe, me, and other stakeholders + rolling 14-day view.',
      amount_sent: null,
      amount_remaining: null,
      created_at: nowIso,
    },
    {
      id: 'plog-3',
      project_id: 'proj-grok-bot',
      log_date: '2026-12-17',
      entry_type: 'note',
      note: 'Approved /journal dashboard mockup; previewing locally before running Supabase SQL.',
      amount_sent: null,
      amount_remaining: null,
      created_at: nowIso,
    },
  ];

  const tasks: JournalTask[] = [
    {
      id: 'task-1',
      title: "🚗 Schedule driver's training for Trey",
      bucket: 'today',
      scope: 'personal',
      context: '@Calls',
      due_date: today,
      status: 'open',
      completed_at: null,
      project_id: null,
      notes: null,
      sort_order: 1,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-2',
      title: 'Define Vehicle Tracking App weekly report fields',
      bucket: 'up_next',
      scope: 'work',
      context: '@Office',
      due_date: null,
      status: 'open',
      completed_at: null,
      project_id: 'proj-vehicle-tracking',
      notes:
        'Include open tasks for Volpe, me, and others + last-two-weeks view.',
      sort_order: 2,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-3',
      title: '💰 Check Family checking: can I send Zoe $500?',
      bucket: 'up_next',
      scope: 'personal',
      context: '@Computer',
      due_date: '2026-12-28',
      status: 'open',
      completed_at: null,
      project_id: 'proj-repay-zoe',
      notes: null,
      sort_order: 3,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-4',
      title: '🤖 Create inbox cleanup routine with Piper',
      bucket: 'up_next',
      scope: 'personal',
      context: '@Home',
      due_date: null,
      status: 'open',
      completed_at: null,
      project_id: 'proj-grok-bot',
      notes: null,
      sort_order: 4,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-5',
      title: '📋 List every current subscription from card/bank statements',
      bucket: 'up_next',
      scope: 'personal',
      context: '@Computer',
      due_date: null,
      status: 'open',
      completed_at: null,
      project_id: 'proj-subscriptions',
      notes: null,
      sort_order: 5,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-6',
      title: '🖨️ Print the bug-out plan maps Rusty created',
      bucket: 'backlog',
      scope: 'personal',
      context: '@Home',
      due_date: '2027-01-06',
      status: 'open',
      completed_at: null,
      project_id: null,
      notes: null,
      sort_order: 6,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'task-7',
      title: '🛂 Renew TSA PreCheck (window opens)',
      bucket: 'backlog',
      scope: 'personal',
      context: '@Computer',
      due_date: '2027-01-17',
      status: 'open',
      completed_at: null,
      project_id: null,
      notes: null,
      sort_order: 7,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const entries: JournalEntry[] = [
    {
      id: 'ent-ev-1',
      entry_date: today,
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'event',
      content: '🏖️ Annual Leave (FRA Calendar, Dec 17–18)',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-ev-2',
      entry_date: today,
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'event',
      content: '12:30 PM — STEM High School Sports Info Session (Zoom, 30 min)',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-rapid-1',
      entry_date: '2026-12-16',
      kind: 'rapid_note',
      target_month: null,
      bullet_type: 'note',
      content:
        'Brainstorm: Integrate Journal into web dashboard via Dashboard Manager (data storage + UI)',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-rapid-2',
      entry_date: '2026-12-16',
      kind: 'rapid_note',
      target_month: null,
      bullet_type: 'note',
      content:
        'Brainstorm: Integrate Time & Attendance Google Sheet into web dashboard',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-daily-dec14',
      entry_date: '2026-12-14',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'note',
      content:
        'Workday: bagel breakfast, deli lunch; reviewed Weekly Review checklist with Piper',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-daily-dec15',
      entry_date: '2026-12-15',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'done',
      content: 'Completed knee-hip HEP workout and logged it',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-daily-nov28',
      entry_date: '2026-11-28',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'note',
      content: 'Reconciled checkbook transactions for November',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-future-event-dec22',
      entry_date: '2026-12-22',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'event',
      content: '📅 Payday (bi-weekly) — sweep extras to savings',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-future-event-jan05',
      entry_date: '2027-01-05',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'event',
      content: '📅 Payday (bi-weekly)',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-daily-prev',
      entry_date: '2026-12-16',
      kind: 'daily_log',
      target_month: null,
      bullet_type: 'done',
      content: 'Reviewed Journal dashboard mockup specs with Piper',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-month-1',
      entry_date: '2026-12-17',
      kind: 'monthly_bullet',
      target_month: '2026-12',
      bullet_type: 'event',
      content: 'Dec 17–18 — Annual Leave (FRA)',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-month-2',
      entry_date: '2026-12-22',
      kind: 'monthly_bullet',
      target_month: '2026-12',
      bullet_type: 'note',
      content: 'Dec 22 — Bi-weekly payday',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-month-3',
      entry_date: '2026-12-27',
      kind: 'monthly_bullet',
      target_month: '2026-12',
      bullet_type: 'event',
      content: 'Dec 27 — Birthday',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-future-1',
      entry_date: today,
      kind: 'future_log',
      target_month: '2027-01',
      bullet_type: 'note',
      content: 'Jan 6 — Print bug-out plan maps from Rusty',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-future-2',
      entry_date: today,
      kind: 'future_log',
      target_month: '2027-01',
      bullet_type: 'note',
      content: 'Jan 17 — TSA PreCheck renewal window opens',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-someday-1',
      entry_date: today,
      kind: 'someday',
      target_month: null,
      bullet_type: 'note',
      content: 'Integrate Time & Attendance Google Sheet into my-dashboard',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'ent-someday-2',
      entry_date: today,
      kind: 'someday',
      target_month: null,
      bullet_type: 'note',
      content: 'Explore workday meal prep ideas with Coach Dex',
      promoted_to: null,
      archived: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const waitingFor: JournalWaitingFor[] = [
    {
      id: 'wf-1',
      item: "Laura's travel approval (non-critical)",
      who: 'Laura',
      date_asked: '2026-12-10',
      follow_up_on: null,
      project_area: '💼 Work (Dusseldorf)',
      notes: 'Non-critical; ping after leave if still pending',
      status: 'open',
      closed_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'wf-2',
      item: "John's official passport returned",
      who: 'B. Barr / Nicole',
      date_asked: '2026-10-30',
      follow_up_on: '2026-11-26',
      project_area: '💼 Work',
      notes: 'Received Nov 26',
      status: 'closed',
      closed_at: '2026-11-26T18:00:00.000Z',
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      id: 'wf-3',
      item: 'Germany Country Clearance',
      who: 'B. Barr',
      date_asked: '2026-11-19',
      follow_up_on: '2026-11-26',
      project_area: '💼 Work',
      notes: 'Received Nov 26',
      status: 'closed',
      closed_at: '2026-11-26T18:00:00.000Z',
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const weeklyReviews: JournalWeeklyReview[] = [
    {
      id: 'wr-current',
      week_of: weekOf,
      checklist: {
        clear_inbox: true,
        clear_rapid: false,
      },
      notes:
        'Friday ~2:00 PM MT Weekly Review. Focus on migrating Journal cleanly into my-dashboard.',
      top_priorities: [
        'Approve Journal Supabase schema & review /journal locally',
        "Schedule Trey's driver's training",
        'Define Vehicle Tracking App weekly report fields',
      ],
      completed_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const pages: JournalPage[] = [
    {
      id: 'pg-ref-finance',
      section: 'reference',
      slug: 'finance-reference',
      title: 'Finance Reference',
      icon: '💳',
      content:
        'Primary accounts: MSUFCU Joint Checking (8086), Long Term Savings (8070), Schwab Living Trust (0523) & IRA (0381), Referee Personal Checking (3185). Bi-weekly Tuesday paydays.',
      sort_order: 1,
      updated_at: nowIso,
    },
    {
      id: 'pg-ref-referee',
      section: 'reference',
      slug: 'referee-lexi',
      title: 'Referee — Lexi & Grassroots',
      icon: '⚽',
      content:
        'Assignr sync notes, seasonal registration reminders, and game-day checklist for refereeing.',
      sort_order: 2,
      updated_at: nowIso,
    },
    {
      id: 'pg-areas-1',
      section: 'areas_goals',
      slug: 'areas-of-focus',
      title: 'Areas of Focus',
      icon: '🎯',
      content: [
        '• Family & Home (Zoe, kids, household logistics)',
        '• Work (FRA/DOT projects, Vehicle Tracking App, travel)',
        '• Health & Fitness (PT knee-hip, workouts, nutrition)',
        '• Finance (Checkbook, SDLT, debt-free momentum)',
        '• Soccer Refereeing & Personal Projects (Grok Bot, my-dashboard)',
      ].join('\n'),
      sort_order: 1,
      updated_at: nowIso,
    },
    {
      id: 'pg-struct-1',
      section: 'structure',
      slug: 'bujo-gtd-structure',
      title: 'BuJo + GTD System Rules',
      icon: '🧭',
      content: [
        '• Persistent To-Do list replaces daily ➡️ carry-over churn.',
        '• Work 💼 tasks auto-defer Fri → Mon (never weekends).',
        '• Rapid Logging captures thoughts fast; promote to To-Do, Waiting For, or Someday.',
        '• Monthly Log stays dated bullets with no status ticks.',
        '• Weekly Review runs Fridays ~2:00 PM MT (Get Clear, Get Current, Get Creative).',
      ].join('\n'),
      sort_order: 1,
      updated_at: nowIso,
    },
  ];

  return {
    projects,
    projectLogs,
    tasks,
    entries,
    waitingFor,
    weeklyReviews,
    pages,
  };
}

export async function loadJournalData(): Promise<{
  data: JournalDataset;
  isPreview: boolean;
  error: string | null;
}> {
  const [
    projectsRes,
    projectLogsRes,
    tasksRes,
    entriesRes,
    waitingRes,
    reviewsRes,
    pagesRes,
  ] = await Promise.all([
    supabase
      .from('journal_projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    supabase
      .from('journal_project_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('journal_tasks')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false }),
    supabase
      .from('journal_entries')
      .select('*')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('journal_waiting_for')
      .select('*')
      .order('status', { ascending: true })
      .order('follow_up_on', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('journal_weekly_reviews')
      .select('*')
      .order('week_of', { ascending: false }),
    supabase
      .from('journal_pages')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('title', { ascending: true }),
  ]);

  const errors = [
    projectsRes.error,
    projectLogsRes.error,
    tasksRes.error,
    entriesRes.error,
    waitingRes.error,
    reviewsRes.error,
    pagesRes.error,
  ].filter(Boolean);

  if (errors.some((e) => isMissingTableError(e))) {
    return {
      data: createPreviewDataset(),
      isPreview: true,
      error: null,
    };
  }

  if (errors.length > 0) {
    return {
      data: createPreviewDataset(),
      isPreview: false,
      error: errors[0]?.message ?? 'Failed to load Journal data',
    };
  }

  return {
    data: {
      projects: (projectsRes.data ?? []) as JournalProject[],
      projectLogs: (projectLogsRes.data ?? []) as JournalProjectLog[],
      tasks: (tasksRes.data ?? []) as JournalTask[],
      entries: (entriesRes.data ?? []) as JournalEntry[],
      waitingFor: (waitingRes.data ?? []) as JournalWaitingFor[],
      weeklyReviews: (reviewsRes.data ?? []).map((r) => ({
        ...(r as JournalWeeklyReview),
        checklist:
          r.checklist && typeof r.checklist === 'object'
            ? (r.checklist as Record<string, boolean>)
            : {},
        top_priorities: Array.isArray(r.top_priorities)
          ? (r.top_priorities as string[])
          : [],
      })),
      pages: (pagesRes.data ?? []) as JournalPage[],
    },
    isPreview: false,
    error: null,
  };
}

export async function loadJournalCardSummary(): Promise<{
  ready: boolean;
  todayOpen: number | null;
  waitingOpen: number | null;
}> {
  const [tasksRes, waitingRes] = await Promise.all([
    supabase
      .from('journal_tasks')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
      .eq('bucket', 'today'),
    supabase
      .from('journal_waiting_for')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open'),
  ]);

  if (
    isMissingTableError(tasksRes.error) ||
    isMissingTableError(waitingRes.error)
  ) {
    return { ready: false, todayOpen: null, waitingOpen: null };
  }

  if (tasksRes.error || waitingRes.error) {
    return { ready: false, todayOpen: null, waitingOpen: null };
  }

  return {
    ready: true,
    todayOpen: tasksRes.count ?? 0,
    waitingOpen: waitingRes.count ?? 0,
  };
}

// ---------- Supabase mutation helpers (used only once the journal_* tables exist) ----------

export type JournalTable =
  | 'journal_projects'
  | 'journal_project_logs'
  | 'journal_tasks'
  | 'journal_entries'
  | 'journal_waiting_for'
  | 'journal_weekly_reviews'
  | 'journal_pages';

export async function insertJournalRow<T>(
  table: JournalTable,
  row: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase
    .from(table)
    .insert(row)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

export async function updateJournalRow<T>(
  table: JournalTable,
  id: string,
  patch: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase
    .from(table)
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as T;
}

export async function upsertWeeklyReviewRow(
  row: Record<string, unknown>,
): Promise<JournalWeeklyReview> {
  const { data, error } = await supabase
    .from('journal_weekly_reviews')
    .upsert(row, { onConflict: 'week_of' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as JournalWeeklyReview;
}
