import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Plus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useDiscipline } from '../context/DisciplineContext';
import { VALIDATION_LIMITS, type DisciplineHabit } from '../types/discipline';
import {
  calculateHabitStreak,
  calculatePerfectDayStreak,
  formatReadableDate,
  getCampaignTotalDays,
  getDayNumber,
  getDaysBetween,
  getLocalDateKey,
  getStripDates,
  getWeekdayShort,
  shiftDateKey,
} from '../utils/dateUtils';
import { HabitIcon } from './HabitIcon';

interface TodayChecklistProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onOpenManage: () => void;
}

export function TodayChecklist({
  selectedDate,
  onSelectDate,
  onOpenManage,
}: TodayChecklistProps) {
  const {
    profile,
    activeHabits,
    missingCoreHabits,
    logsByDate,
    toggleHabitForDate,
    stepHabitProgress,
    saveDailyNote,
    syncMissingCoreHabits,
  } = useDiscipline();

  const todayKey = getLocalDateKey();
  const isToday = selectedDate === todayKey;
  const currentLog = logsByDate[selectedDate];
  const completedIds = useMemo(
    () => new Set(currentLog?.completedHabitIds ?? []),
    [currentLog]
  );

  const [noteDraft, setNoteDraft] = useState(currentLog?.note ?? '');
  const [noteStatus, setNoteStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [syncingMissing, setSyncingMissing] = useState(false);
  const stripRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNoteDraft(currentLog?.note ?? '');
    setNoteStatus('idle');
  }, [selectedDate, currentLog?.note]);

  const stripDates = useMemo(() => getStripDates(selectedDate, 14), [selectedDate]);

  useEffect(() => {
    const el = stripRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, []);

  const totalCount = activeHabits.length;
  const completedCount = activeHabits.filter((h) => completedIds.has(h.id)).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const perfectStreak = useMemo(
    () => calculatePerfectDayStreak(activeHabits, logsByDate, todayKey),
    [activeHabits, logsByDate, todayKey]
  );

  const campaignStart = profile?.campaignStartDate ?? todayKey;
  const campaignMonths = profile?.campaignMonths ?? 3;
  const campaignTotalDays = getCampaignTotalDays(campaignStart, campaignMonths);
  const currentDayNumber = Math.max(1, getDaysBetween(campaignStart, todayKey) + 1);

  // SVG Ring Math
  const ringRadius = 22;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (completionPct / 100) * ringCircumference;

  const handleSaveNote = async () => {
    setNoteStatus('saving');
    await saveDailyNote(selectedDate, noteDraft);
    setNoteStatus('saved');
    setTimeout(() => setNoteStatus('idle'), 1600);
  };

  const handleSyncMissing = async () => {
    setSyncingMissing(true);
    try {
      await syncMissingCoreHabits();
    } finally {
      setSyncingMissing(false);
    }
  };

  const renderHabitRow = (habit: DisciplineHabit) => {
    const isChecked = completedIds.has(habit.id);
    const currentProgress =
      currentLog?.progressMap?.[habit.id] ?? (isChecked ? habit.targetValue : 0);
    const streak = calculateHabitStreak(habit.id, logsByDate, todayKey);
    const numericRatio =
      habit.trackType === 'numeric'
        ? Math.min(100, Math.round((currentProgress / habit.targetValue) * 100))
        : isChecked
          ? 100
          : 0;

    return (
      <div
        key={habit.id}
        className={`rounded-2xl border transition-colors duration-150 p-3.5 sm:p-4 ${
          isChecked
            ? 'bg-[#eaf7ee] dark:bg-[#0e4429]/30 border-[#9be9a8] dark:border-[#26a641]/50'
            : 'bg-white dark:bg-[#13161C] border-zinc-200 dark:border-zinc-800'
        }`}
      >
        <div className="flex items-center gap-3.5">
          {/* Left Icon */}
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isChecked
                ? 'bg-[#216e39] dark:bg-[#26a641] text-white'
                : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300'
            }`}
          >
            <HabitIcon iconKey={habit.iconKey} className="w-5 h-5" />
          </div>

          {/* Middle Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <p
                className={`text-[15px] font-semibold leading-snug truncate ${
                  isChecked
                    ? 'text-[#114222] dark:text-[#9be9a8]'
                    : 'text-zinc-900 dark:text-zinc-100'
                }`}
              >
                {habit.title}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              <span>{habit.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{habit.targetLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {streak.current > 0 ? `${streak.current}d streak` : 'Start today'}
              </span>
            </div>
          </div>

          {/* Right Tactile GitHub-Green Check-Off Box (min 48x48 touch hitbox) */}
          <button
            type="button"
            role="checkbox"
            aria-checked={isChecked}
            aria-label={`Mark ${habit.title} as ${isChecked ? 'incomplete' : 'complete'}`}
            onClick={() => void toggleHabitForDate(selectedDate, habit)}
            className={`min-h-[48px] min-w-[48px] rounded-xl border-2 flex items-center justify-center shrink-0 transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#216e39] focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#0B0D10] ${
              isChecked
                ? 'bg-[#216e39] dark:bg-[#26a641] border-[#1a592d] dark:border-[#39d353] text-white shadow-sm'
                : 'bg-[#ebedf0] dark:bg-[#161b22] border-zinc-300 dark:border-zinc-700 text-transparent hover:border-[#30a14e]'
            }`}
          >
            <Check className="w-6 h-6 stroke-[2.5]" />
          </button>
        </div>

        {/* Numeric Stepper Bar for quantitative habits like 3L Water, 4h Study, Reading Books */}
        {habit.trackType === 'numeric' && (
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80 flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-mono-tabular font-medium text-zinc-700 dark:text-zinc-300">
                  {currentProgress} / {habit.targetValue} {habit.unit}
                </span>
                <span className="font-mono-tabular text-zinc-500 dark:text-zinc-400">
                  {numericRatio}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    isChecked ? 'bg-[#216e39] dark:bg-[#39d353]' : 'bg-[#40c463] dark:bg-[#006d32]'
                  }`}
                  style={{ width: `${numericRatio}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label={`Decrease ${habit.title}`}
                onClick={() => void stepHabitProgress(selectedDate, habit, -habit.stepValue)}
                disabled={currentProgress <= 0}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={`Add ${habit.stepValue} ${habit.unit} to ${habit.title}`}
                onClick={() => void stepHabitProgress(selectedDate, habit, habit.stepValue)}
                className="min-h-[44px] px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-mono-tabular font-medium flex items-center justify-center gap-1 hover:opacity-90 transition-opacity active:scale-95 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {habit.stepValue}
                  {habit.unit}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Top 2-Column Summary Strip */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 flex items-center gap-3.5">
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                strokeWidth="4.5"
                fill="none"
                className="stroke-zinc-100 dark:stroke-zinc-800"
              />
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                strokeWidth="4.5"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="stroke-emerald-600 transition-all duration-300"
              />
            </svg>
            <span className="absolute font-mono-tabular text-xs font-semibold">
              {completionPct}%
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Daily Boxes</p>
            <p className="font-mono-tabular text-xl font-bold tracking-tight mt-0.5">
              {completedCount}/{totalCount}
            </p>
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium truncate">
              {totalCount > 0 && completedCount === totalCount
                ? 'All done today'
                : `${totalCount - completedCount} left`}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-center">
          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {profile?.campaignTitle ?? 'Discipline Protocol'}
          </p>
          <p className="font-mono-tabular text-xl font-bold tracking-tight mt-0.5">
            Day {currentDayNumber}
            <span className="text-sm font-normal text-zinc-400 dark:text-zinc-500">
              /{campaignTotalDays}
            </span>
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 font-mono-tabular truncate">
            {perfectStreak}d perfect streak
          </p>
        </div>
      </div>

      {/* Horizontal Date Scroller */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-3">
        <div className="flex items-center justify-between px-1 pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-sm font-semibold truncate">
              {isToday ? `Today · ${formatReadableDate(selectedDate)}` : formatReadableDate(selectedDate)}
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {!isToday && (
              <button
                type="button"
                onClick={() => onSelectDate(todayKey)}
                className="min-h-[36px] px-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
              >
                Jump to Today
              </button>
            )}
            <button
              type="button"
              aria-label="Previous day"
              onClick={() => onSelectDate(shiftDateKey(selectedDate, -1))}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next day"
              disabled={selectedDate >= todayKey}
              onClick={() => onSelectDate(shiftDateKey(selectedDate, 1))}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={stripRef}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
        >
          {stripDates.map((dk) => {
            const active = dk === selectedDate;
            const log = logsByDate[dk];
            const doneCount = log
              ? activeHabits.filter((h) => log.completedHabitIds.includes(h.id)).length
              : 0;
            const allDone = totalCount > 0 && doneCount >= totalCount;
            const someDone = doneCount > 0 && !allDone;

            return (
              <button
                key={dk}
                type="button"
                onClick={() => onSelectDate(dk)}
                className={`min-h-[56px] min-w-[48px] flex-1 rounded-xl flex flex-col items-center justify-center gap-1 px-2 py-1.5 transition-colors shrink-0 ${
                  active
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                    : 'bg-zinc-50 dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <span
                  className={`text-[10px] font-medium ${
                    active ? 'text-zinc-300 dark:text-zinc-600' : 'text-zinc-500 dark:text-zinc-400'
                  }`}
                >
                  {getWeekdayShort(dk)}
                </span>
                <span className="font-mono-tabular text-sm font-semibold">{getDayNumber(dk)}</span>
                <span
                  className={`text-[10px] font-mono-tabular leading-none ${
                    allDone
                      ? active
                        ? 'text-emerald-300 dark:text-emerald-700'
                        : 'text-emerald-600 dark:text-emerald-400'
                      : someDone
                        ? active
                          ? 'text-zinc-300 dark:text-zinc-600'
                          : 'text-zinc-500 dark:text-zinc-400'
                        : 'opacity-0'
                  }`}
                >
                  {allDone ? '100%' : `${doneCount}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tactile Daily Check-Off Boxes */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Daily Discipline Boxes
          </h3>
          <button
            type="button"
            onClick={onOpenManage}
            className="min-h-[44px] px-2 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors whitespace-nowrap"
          >
            Edit habits
          </button>
        </div>

        {missingCoreHabits.length > 0 && (
          <div className="rounded-xl border border-[#9be9a8] dark:border-[#26a641]/40 bg-[#eaf7ee] dark:bg-[#0e4429]/25 px-3.5 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#114222] dark:text-[#9be9a8]">
                {missingCoreHabits.length} extra discipline points available
              </p>
              <p className="text-[11px] text-[#216e39] dark:text-[#40c463] truncate">
                {missingCoreHabits.map((h) => h.title).join(' · ')}
              </p>
            </div>
            <button
              type="button"
              disabled={syncingMissing}
              onClick={() => void handleSyncMissing()}
              className="min-h-[40px] px-3 rounded-lg bg-[#216e39] hover:bg-[#1a592d] text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {syncingMissing ? 'Adding...' : 'Add All'}
            </button>
          </div>
        )}

        {activeHabits.length === 0 ? (
          <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-6 text-center space-y-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              No active discipline tasks yet.
            </p>
            <button
              type="button"
              onClick={onOpenManage}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium"
            >
              Add discipline habits
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">{activeHabits.map(renderHabitRow)}</div>
        )}
      </div>

      {/* Daily Discipline Note */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <label
            htmlFor="daily-note"
            className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Daily Reflection
          </label>
          <span className="font-mono-tabular text-xs text-zinc-400 dark:text-zinc-500">
            {noteDraft.length}/{VALIDATION_LIMITS.NOTE_MAX}
          </span>
        </div>
        <textarea
          id="daily-note"
          rows={2}
          maxLength={VALIDATION_LIMITS.NOTE_MAX}
          value={noteDraft}
          onChange={(e) => {
            setNoteDraft(e.target.value);
            if (noteStatus === 'saved') setNoteStatus('idle');
          }}
          placeholder="Log what helped or what tried to break your discipline today..."
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/70 px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {noteStatus === 'saved' ? 'Saved to log' : 'Synced per day'}
          </span>
          <button
            type="button"
            onClick={() => void handleSaveNote()}
            disabled={noteStatus === 'saving'}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
          >
            {noteStatus === 'saving' ? 'Saving...' : 'Save Note'}
          </button>
        </div>
      </div>
    </div>
  );
}
