import React, { useEffect, useState } from 'react';
import { Archive, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useDiscipline } from '../context/DisciplineContext';
import { EXTRA_DISCIPLINE_PRESETS } from '../data/defaultHabits';
import {
  CAMPAIGN_DURATIONS,
  HABIT_CATEGORIES,
  HABIT_ICON_KEYS,
  VALIDATION_LIMITS,
  type CampaignDurationMonths,
  type DisciplineHabit,
  type HabitCategory,
  type HabitFormInput,
  type HabitIconKey,
  type TrackType,
} from '../types/discipline';
import { getLocalDateKey } from '../utils/dateUtils';
import { HabitIcon } from './HabitIcon';

const EMPTY_FORM: HabitFormInput = {
  title: '',
  category: 'Focus',
  targetLabel: '',
  iconKey: 'check',
  trackType: 'boolean',
  targetValue: 1,
  stepValue: 1,
  unit: '',
};

export function ManageProtocol() {
  const {
    profile,
    activeHabits,
    archivedHabits,
    missingCoreHabits,
    addHabit,
    syncMissingCoreHabits,
    updateHabit,
    toggleArchiveHabit,
    deleteHabit,
    updateCampaignSettings,
  } = useDiscipline();

  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<HabitFormInput>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [campaignTitle, setCampaignTitle] = useState(
    profile?.campaignTitle ?? 'Multi-Month Discipline Protocol'
  );
  const [campaignStartDate, setCampaignStartDate] = useState(
    profile?.campaignStartDate ?? getLocalDateKey()
  );
  const [campaignMonths, setCampaignMonths] = useState<CampaignDurationMonths>(
    profile?.campaignMonths ?? 3
  );
  const [campaignSaved, setCampaignSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setCampaignTitle(profile.campaignTitle);
      setCampaignStartDate(profile.campaignStartDate);
      setCampaignMonths(profile.campaignMonths);
    }
  }, [profile]);

  const openCreateForm = () => {
    setEditingHabitId(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEditForm = (habit: DisciplineHabit) => {
    setEditingHabitId(habit.id);
    setForm({
      title: habit.title,
      category: habit.category,
      targetLabel: habit.targetLabel,
      iconKey: habit.iconKey,
      trackType: habit.trackType,
      targetValue: habit.targetValue,
      stepValue: habit.stepValue,
      unit: habit.unit,
    });
    setFormOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setSubmitting(true);
    try {
      if (editingHabitId) {
        await updateHabit(editingHabitId, form);
      } else {
        await addHabit(form);
      }
      setFormOpen(false);
      setEditingHabitId(null);
      setForm(EMPTY_FORM);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAddPreset = async (preset: HabitFormInput) => {
    setSubmitting(true);
    try {
      await addHabit(preset);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await updateCampaignSettings(campaignTitle, campaignStartDate, campaignMonths);
      setCampaignSaved(true);
      setTimeout(() => setCampaignSaved(false), 1800);
    } finally {
      setSubmitting(false);
    }
  };

  const existingTitles = new Set(
    [...activeHabits, ...archivedHabits].map((h) => h.title.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Campaign Settings */}
      <form
        onSubmit={(e) => void handleSaveCampaign(e)}
        className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold">Campaign Horizon</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Set the length of your discipline commitment
            </p>
          </div>
          {campaignSaved && (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
              Saved
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="campaign-title"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
            >
              Campaign Name
            </label>
            <input
              id="campaign-title"
              type="text"
              required
              maxLength={VALIDATION_LIMITS.CAMPAIGN_TITLE_MAX}
              value={campaignTitle}
              onChange={(e) => setCampaignTitle(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div>
            <label
              htmlFor="campaign-start"
              className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5"
            >
              Start Date
            </label>
            <input
              id="campaign-start"
              type="date"
              required
              value={campaignStartDate}
              onChange={(e) => setCampaignStartDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3.5 text-sm font-mono-tabular focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
            Duration (Months)
          </span>
          <div className="grid grid-cols-5 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
            {CAMPAIGN_DURATIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setCampaignMonths(m)}
                className={`min-h-[40px] rounded-lg text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap ${
                  campaignMonths === m
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {m}M
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            Save Horizon
          </button>
        </div>
      </form>

      {/* Active Protocol List + Add Custom Button */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">Active Daily Tasks</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {activeHabits.length} tasks shown in your daily check-off list
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateForm}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#216e39] hover:bg-[#1a592d] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Task</span>
          </button>
        </div>

        {missingCoreHabits.length > 0 && (
          <div className="rounded-xl border border-[#9be9a8] dark:border-[#26a641]/40 bg-[#eaf7ee] dark:bg-[#0e4429]/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#114222] dark:text-[#9be9a8]">
                Add {missingCoreHabits.length} new discipline points (including Reading Books)
              </p>
              <p className="text-[11px] text-[#216e39] dark:text-[#40c463] truncate">
                {missingCoreHabits.map((h) => h.title).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                try {
                  await syncMissingCoreHabits();
                } finally {
                  setSubmitting(false);
                }
              }}
              className="min-h-[40px] px-3.5 rounded-lg bg-[#216e39] hover:bg-[#1a592d] text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              Add Missing Defaults
            </button>
          </div>
        )}

        {formOpen && (
          <form
            onSubmit={(e) => void handleSubmitForm(e)}
            className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900/60 p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {editingHabitId ? 'Edit Discipline Task' : 'New Discipline Task'}
              </h3>
              <button
                type="button"
                aria-label="Close form"
                onClick={() => setFormOpen(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="habit-title"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Task Name
                </label>
                <input
                  id="habit-title"
                  type="text"
                  required
                  maxLength={VALIDATION_LIMITS.HABIT_TITLE_MAX}
                  placeholder="e.g., 4 Hours Deep Study"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label
                  htmlFor="habit-target-label"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Daily Target Label
                </label>
                <input
                  id="habit-target-label"
                  type="text"
                  maxLength={VALIDATION_LIMITS.TARGET_LABEL_MAX}
                  placeholder="e.g., 4.0 h focused"
                  value={form.targetLabel}
                  onChange={(e) => setForm({ ...form, targetLabel: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="habit-category"
                  className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                >
                  Category
                </label>
                <select
                  id="habit-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as HabitCategory })
                  }
                  className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {HABIT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Tracking Mode
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800">
                  {(['boolean', 'numeric'] as TrackType[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setForm({ ...form, trackType: mode })}
                      className={`min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                        form.trackType === mode
                          ? 'bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 shadow-sm'
                          : 'text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {mode === 'boolean' ? 'Check Box' : 'Number + Box'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {form.trackType === 'numeric' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="habit-target-val"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                  >
                    Target
                  </label>
                  <input
                    id="habit-target-val"
                    type="number"
                    min={1}
                    max={1000}
                    step="0.5"
                    value={form.targetValue}
                    onChange={(e) =>
                      setForm({ ...form, targetValue: Number(e.target.value) || 1 })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label
                    htmlFor="habit-step-val"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                  >
                    Step
                  </label>
                  <input
                    id="habit-step-val"
                    type="number"
                    min={0.1}
                    max={100}
                    step="0.1"
                    value={form.stepValue}
                    onChange={(e) =>
                      setForm({ ...form, stepValue: Number(e.target.value) || 0.5 })
                    }
                    className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label
                    htmlFor="habit-unit"
                    className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1"
                  >
                    Unit
                  </label>
                  <input
                    id="habit-unit"
                    type="text"
                    maxLength={VALIDATION_LIMITS.UNIT_MAX}
                    placeholder="L, h, min"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161C] px-3 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Icon
              </span>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_ICON_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`Select ${key} icon`}
                    onClick={() => setForm({ ...form, iconKey: key as HabitIconKey })}
                    className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                      form.iconKey === key
                        ? 'bg-zinc-900 dark:bg-zinc-100 border-zinc-900 dark:border-zinc-100 text-white dark:text-zinc-900'
                        : 'bg-white dark:bg-[#13161C] border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                    }`}
                  >
                    <HabitIcon iconKey={key} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {editingHabitId ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {activeHabits.map((habit) => (
            <div key={habit.id} className="py-3 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
                <HabitIcon iconKey={habit.iconKey} className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{habit.title}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                  {habit.category} · {habit.targetLabel}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Edit ${habit.title}`}
                  onClick={() => openEditForm(habit)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Pause ${habit.title}`}
                  onClick={() => void toggleArchiveHabit(habit)}
                  className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-amber-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <Archive className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick-Add Discipline Presets */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold">Suggested Additions</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            One-tap extra discipline commitments to strengthen your daily routine
          </p>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {EXTRA_DISCIPLINE_PRESETS.map((preset) => {
            const alreadyAdded = existingTitles.has(preset.title.toLowerCase());
            return (
              <div key={preset.title} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
                    <HabitIcon iconKey={preset.iconKey} className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{preset.title}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {preset.category} · {preset.targetLabel}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={alreadyAdded || submitting}
                  onClick={() => void handleQuickAddPreset(preset)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  {alreadyAdded ? 'Added' : 'Add'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Paused / Archived Tasks */}
      {archivedHabits.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold">Paused Tasks</h3>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {archivedHabits.map((habit) => (
              <div key={habit.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
                    {habit.title}
                  </p>
                  <p className="text-xs text-zinc-400 truncate">
                    {habit.category} · {habit.targetLabel}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Restore ${habit.title}`}
                    onClick={() => void toggleArchiveHabit(habit)}
                    className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-emerald-600 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${habit.title}`}
                    onClick={() => void deleteHabit(habit.id)}
                    className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
