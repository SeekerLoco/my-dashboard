'use client';

import { useState } from 'react';
import type { PayrollProvider, TaProfile, WorkSchedule } from '@/lib/timeLeave';

interface ProfileModalProps {
  profile: TaProfile;
  onClose: () => void;
  onSave: (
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
  ) => Promise<void>;
}

export default function ProfileModal({
  profile,
  onClose,
  onSave,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.display_name);
  const [provider, setProvider] = useState<PayrollProvider>(
    profile.payroll_provider,
  );
  const [schedule, setSchedule] = useState<WorkSchedule>(
    profile.default_schedule,
  );
  const [actualServiceDate, setActualServiceDate] = useState(
    profile.actual_service_date,
  );
  const [alServiceDate, setAlServiceDate] = useState(profile.al_service_date);
  const [birthDate, setBirthDate] = useState(profile.birth_date);
  const [cap, setCap] = useState(String(profile.al_carryover_cap));
  const [alTier, setAlTier] = useState(String(profile.al_tier_hours));
  const [slAccrual, setSlAccrual] = useState(String(profile.sl_accrual_hours));
  const [showNetPay, setShowNetPay] = useState(profile.show_net_pay);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave(profile.id, {
        display_name: displayName.trim() || 'Employee',
        payroll_provider: provider,
        default_schedule: schedule,
        actual_service_date: actualServiceDate,
        al_service_date: alServiceDate,
        birth_date: birthDate,
        al_carryover_cap: Number(cap) || 240,
        al_tier_hours: Number(alTier) || 8,
        sl_accrual_hours: Number(slAccrual) || 4,
        show_net_pay: showNetPay,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3">
          <div>
            <h3 className="text-lg font-bold text-white">
              Federal Employee Profile &amp; Rules
            </h3>
            <p className="text-xs text-slate-400">
              Drives accrual tiers, schedule templates, carryover cap, and FERS
              milestones.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="text-slate-300">Display Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">Payroll Provider</span>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as PayrollProvider)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="IBC">IBC (Interior Business Center)</option>
                <option value="NFC">NFC (National Finance Center)</option>
                <option value="DFAS">DFAS (Defense Finance)</option>
                <option value="GSA">GSA Payroll</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">Default Work Schedule</span>
              <select
                value={schedule}
                onChange={(e) => setSchedule(e.target.value as WorkSchedule)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              >
                <option value="aws_5_4_9">5/4/9 AWS</option>
                <option value="aws_4_10">4/10 AWS</option>
                <option value="standard_8">Standard 8-hr</option>
                <option value="maxiflex">Maxiflex</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">AL Carryover Cap (hrs)</span>
              <input
                type="number"
                value={cap}
                onChange={(e) => setCap(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">Actual Service Date (SCD)</span>
              <input
                type="date"
                value={actualServiceDate}
                onChange={(e) => setActualServiceDate(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">AL Service Date</span>
              <input
                type="date"
                value={alServiceDate}
                onChange={(e) => setAlServiceDate(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-slate-300">Birth Date (FERS MRA)</span>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-300">AL / PP</span>
                <input
                  type="number"
                  step="0.5"
                  value={alTier}
                  onChange={(e) => setAlTier(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-2 text-sm text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">SL / PP</span>
                <input
                  type="number"
                  step="0.5"
                  value={slAccrual}
                  onChange={(e) => setSlAccrual(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-slate-900 px-2.5 py-2 text-sm text-white"
                />
              </label>
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-lg border border-white/10 bg-slate-950/50 p-3 text-xs text-slate-200">
            <input
              type="checkbox"
              checked={showNetPay}
              onChange={(e) => setShowNetPay(e.target.checked)}
              className="h-4 w-4 rounded border-white/20 accent-teal-400"
            />
            <span>
              Show Net Pay column by default (can always toggle with eye icon)
            </span>
          </label>

          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-teal-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
