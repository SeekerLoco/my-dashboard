'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  computeYearCalendarSummaries,
  findCurrentPayPeriod,
  formatShortDate,
  loadTimeLeaveData,
  savePayPeriod,
  setLeaveYearCutoff,
  updateProfile,
  upsertYearOverride,
  type ComputedPayPeriod,
  type TaProfile,
  type TaYearOverride,
} from '@/lib/timeLeave';
import OverviewCharts from '@/components/time-leave/OverviewCharts';
import LedgerTable from '@/components/time-leave/LedgerTable';
import Calendar27Panel from '@/components/time-leave/Calendar27Panel';
import PayPeriodEditor from '@/components/time-leave/PayPeriodEditor';
import ProfileModal from '@/components/time-leave/ProfileModal';

type TabKey = 'overview' | 'ledger' | 'calendar';

export default function TimeLeaveShell() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<TaProfile | null>(null);
  const [periods, setPeriods] = useState<ComputedPayPeriod[]>([]);
  const [overrides, setOverrides] = useState<TaYearOverride[]>([]);
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [showNetPay, setShowNetPay] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<ComputedPayPeriod | null>(
    null,
  );
  const [showProfileModal, setShowProfileModal] = useState(false);

  const refresh = useCallback(async () => {
    const data = await loadTimeLeaveData();
    setProfile(data.profile);
    setPeriods(data.periods);
    setOverrides(data.overrides);
    if (data.profile) {
      setShowNetPay((prev) => prev || data.profile!.show_net_pay);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    loadTimeLeaveData()
      .then((data) => {
        if (!active) return;
        setProfile(data.profile);
        setPeriods(data.periods);
        setOverrides(data.overrides);
        if (data.profile) {
          setShowNetPay((prev) => prev || data.profile!.show_net_pay);
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentPp = useMemo(() => findCurrentPayPeriod(periods), [periods]);
  const yearSummaries = useMemo(
    () => computeYearCalendarSummaries(periods, overrides),
    [periods, overrides],
  );

  async function handleSavePayPeriod(
    id: string,
    patch: Parameters<typeof savePayPeriod>[1],
  ) {
    const target = periods.find((p) => p.id === id);
    await savePayPeriod(
      id,
      patch,
      profile && target
        ? { profileId: profile.id, leaveYear: target.leave_year }
        : undefined,
    );
    await refresh();
  }

  async function handleSaveProfile(
    id: string,
    patch: Parameters<typeof updateProfile>[1],
  ) {
    await updateProfile(id, patch);
    if (patch.show_net_pay !== undefined) {
      setShowNetPay(patch.show_net_pay);
    }
    await refresh();
  }

  async function handleSetYearOverride(year: number, count: 26 | 27 | null) {
    if (!profile) return;
    await upsertYearOverride(profile.id, year, count);
    await refresh();
  }

  async function handleSetLeaveYearCutoff(
    leaveYear: number,
    payPeriodId: string,
  ) {
    if (!profile) return;
    await setLeaveYearCutoff(profile.id, leaveYear, payPeriodId);
    await refresh();
  }

  return (
    <main className="min-h-screen p-4 text-white sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        {/* Header */}
        <header className="panel fade-in flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              ← Hub
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">🗓️</span>
                <h1 className="text-xl font-bold text-white">
                  Federal Time &amp; Leave
                </h1>
                {profile && (
                  <span className="rounded-full border border-teal-400/30 bg-teal-500/15 px-2.5 py-0.5 text-[11px] font-medium text-teal-200">
                    {profile.display_name} · {profile.payroll_provider}
                  </span>
                )}
              </div>
              {currentPp && (
                <p className="text-xs text-slate-400">
                  Current: {currentPp.pay_year} PP #{currentPp.pp_number} (
                  {formatShortDate(currentPp.begin_date)} –{' '}
                  {formatShortDate(currentPp.end_date)}) · Pay Date{' '}
                  {formatShortDate(currentPp.pay_date)}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Privacy eye toggle for Net Pay */}
            <button
              type="button"
              onClick={() => setShowNetPay((v) => !v)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                showNetPay
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
              title="Toggle Net Pay visibility"
            >
              {showNetPay ? '👁️ Net Pay Shown' : '🙈 Net Pay Hidden'}
            </button>

            {currentPp && (
              <button
                type="button"
                onClick={() => setEditingPeriod(currentPp)}
                className="rounded-lg border border-teal-400/40 bg-teal-500/20 px-3 py-1.5 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/30"
              >
                Edit Current PP
              </button>
            )}

            {profile && (
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
              >
                ⚙️ Profile &amp; Rules
              </button>
            )}
          </div>
        </header>

        {/* Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-2">
          {(
            [
              ['overview', 'Overview & Charts'],
              ['ledger', 'Pay Period Ledger (2009–2040)'],
              ['calendar', '26 / 27 PP Calendar'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`rounded-xl border px-4 py-2 text-sm font-medium transition ${
                activeTab === key
                  ? 'border-teal-400/50 bg-teal-500/20 text-teal-100 shadow-sm'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* Body */}
        {loading ? (
          <div className="panel p-8 text-center text-sm text-slate-400">
            Loading Time &amp; Leave history…
          </div>
        ) : !profile ? (
          <div className="panel p-8 text-center text-sm text-rose-200">
            No Time &amp; Leave profile found in Supabase.
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewCharts
                profile={profile}
                periods={periods}
                currentPp={currentPp}
                onSelectPeriod={setEditingPeriod}
              />
            )}

            {activeTab === 'ledger' && (
              <LedgerTable
                periods={periods}
                yearSummaries={yearSummaries}
                currentPpId={currentPp?.id ?? null}
                showNetPay={showNetPay}
                carryoverCap={Number(profile.al_carryover_cap) || 240}
                onEditPeriod={setEditingPeriod}
              />
            )}

            {activeTab === 'calendar' && (
              <Calendar27Panel
                profile={profile}
                periods={periods}
                summaries={yearSummaries}
                onSetOverride={handleSetYearOverride}
                onSetLeaveYearCutoff={handleSetLeaveYearCutoff}
              />
            )}
          </>
        )}
      </div>

      {/* Modals */}
      {editingPeriod && profile && (
        <PayPeriodEditor
          period={editingPeriod}
          profile={profile}
          showNetPay={showNetPay}
          onClose={() => setEditingPeriod(null)}
          onSave={handleSavePayPeriod}
        />
      )}

      {showProfileModal && profile && (
        <ProfileModal
          profile={profile}
          onClose={() => setShowProfileModal(false)}
          onSave={handleSaveProfile}
        />
      )}
    </main>
  );
}
