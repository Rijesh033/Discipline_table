import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDiscipline } from '../context/DisciplineContext';
import {
  calculateHabitStreak,
  formatMonthYear,
  getCampaignMonthsList,
  getCampaignTotalDays,
  getDaysBetween,
  getLocalDateKey,
  getMonthCalendarCells,
} from '../utils/dateUtils';
import { GitHubGrid } from './GitHubGrid';
import { HabitIcon } from './HabitIcon';

interface MonthsHorizonProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MonthsHorizon({ selectedDate, onSelectDate }: MonthsHorizonProps) {
  const { profile, activeHabits, logsByDate } = useDiscipline();
  const todayKey = getLocalDateKey();
  const todayDate = new Date();

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());

  const cells = useMemo(
    () => getMonthCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const activeIds = useMemo(() => new Set(activeHabits.map((h) => h.id)), [activeHabits]);

  const campaignStart = profile?.campaignStartDate ?? todayKey;
  const campaignMonths = profile?.campaignMonths ?? 3;

  const allCampaignMonths = useMemo(
    () => getCampaignMonthsList(campaignStart, campaignMonths),
    [campaignStart, campaignMonths]
  );

  const monthStats = useMemo(() => {
    let loggedDays = 0;
    let perfectDays = 0;
    let totalRatioSum = 0;

    for (const dk of cells) {
      if (!dk || dk > todayKey) continue;
      const log = logsByDate[dk];
      if (!log || activeHabits.length === 0) continue;
      const done = log.completedHabitIds.filter((id) => activeIds.has(id)).length;
      if (done > 0) {
        loggedDays++;
        totalRatioSum += done / activeHabits.length;
      }
      if (done >= activeHabits.length) {
        perfectDays++;
      }
    }

    const avgPct = loggedDays > 0 ? Math.round((totalRatioSum / loggedDays) * 100) : 0;
    return { loggedDays, perfectDays, avgPct };
  }, [cells, todayKey, logsByDate, activeHabits.length, activeIds]);

  const campaignStats = useMemo(() => {
    const totalDays = getCampaignTotalDays(campaignStart, campaignMonths);
    const elapsed = Math.max(1, Math.min(totalDays, getDaysBetween(campaignStart, todayKey) + 1));

    let perfectTotal = 0;
    Object.values(logsByDate).forEach((log) => {
      if (log.dateKey >= campaignStart && log.dateKey <= todayKey && activeHabits.length > 0) {
        const done = log.completedHabitIds.filter((id) => activeIds.has(id)).length;
        if (done >= activeHabits.length) perfectTotal++;
      }
    });

    return {
      months: campaignMonths,
      totalDays,
      elapsed,
      perfectTotal,
      progressPct: Math.min(100, Math.round((elapsed / totalDays) * 100)),
    };
  }, [campaignStart, campaignMonths, todayKey, logsByDate, activeHabits.length, activeIds]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  return (
    <div className="space-y-5">
      {/* Multi-Month Campaign Progress */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Multi-Month Horizon</p>
            <h2 className="font-display text-base font-semibold truncate mt-0.5">
              {profile?.campaignTitle ?? 'Discipline Protocol'}
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-semibold text-[#216e39] dark:text-[#39d353] shrink-0">
            {campaignStats.months} {campaignStats.months === 1 ? 'month' : 'months'}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-[#216e39] dark:bg-[#26a641] transition-all duration-300"
            style={{ width: `${campaignStats.progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 text-center sm:text-left">
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Day</p>
            <p className="font-mono-tabular text-sm font-semibold">
              {campaignStats.elapsed}/{campaignStats.totalDays}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Perfect Days</p>
            <p className="font-mono-tabular text-sm font-semibold">{campaignStats.perfectTotal}</p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Month Avg</p>
            <p className="font-mono-tabular text-sm font-semibold">{monthStats.avgPct}%</p>
          </div>
        </div>
      </div>

      {/* GitHub Green Box Contribution Graph */}
      <GitHubGrid selectedDate={selectedDate} onSelectDate={onSelectDate} />

      {/* All Months Selector + Single Month Detailed Calendar */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {allCampaignMonths.map((bucket) => {
            const active = bucket.year === viewYear && bucket.monthIndex === viewMonth;
            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => {
                  setViewYear(bucket.year);
                  setViewMonth(bucket.monthIndex);
                }}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#216e39] dark:bg-[#26a641] text-white'
                    : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {bucket.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-semibold">
              {formatMonthYear(viewYear, viewMonth)}
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {monthStats.perfectDays} perfect · {monthStats.loggedDays} active days
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="grid grid-cols-7 gap-1.5 mb-1.5">
            {WEEKDAY_LABELS.map((w) => (
              <div
                key={w}
                className="text-center text-[11px] font-medium text-zinc-400 dark:text-zinc-500 py-1"
              >
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((dk, idx) => {
              if (!dk) {
                return <div key={`empty-${idx}`} className="aspect-square" />;
              }

              const isFuture = dk > todayKey;
              const isSelected = dk === selectedDate;
              const log = logsByDate[dk];
              const doneCount = log
                ? log.completedHabitIds.filter((id) => activeIds.has(id)).length
                : 0;
              const total = activeHabits.length;
              const ratio = total > 0 ? doneCount / total : 0;

              let toneClass =
                'bg-[#ebedf0] dark:bg-[#161b22] text-zinc-700 dark:text-zinc-300';
              if (isFuture) {
                toneClass =
                  'bg-transparent border border-dashed border-zinc-200 dark:border-zinc-800 text-zinc-400 dark:text-zinc-600';
              } else if (ratio >= 0.95) {
                toneClass = 'bg-[#216e39] dark:bg-[#39d353] text-white dark:text-zinc-950 font-semibold';
              } else if (ratio >= 0.65) {
                toneClass = 'bg-[#30a14e] dark:bg-[#26a641] text-white font-semibold';
              } else if (ratio >= 0.35) {
                toneClass = 'bg-[#40c463] dark:bg-[#006d32] text-white font-medium';
              } else if (ratio > 0) {
                toneClass =
                  'bg-[#9be9a8] dark:bg-[#0e4429] text-[#114222] dark:text-[#9be9a8]';
              }

              return (
                <button
                  key={dk}
                  type="button"
                  disabled={isFuture}
                  onClick={() => onSelectDate(dk)}
                  aria-label={`${dk}: ${doneCount} of ${total} tasks completed`}
                  className={`aspect-square min-h-[40px] rounded-md font-mono-tabular text-xs flex flex-col items-center justify-center transition-transform active:scale-95 disabled:cursor-default ${toneClass} ${
                    isSelected
                      ? 'ring-2 ring-zinc-900 dark:ring-zinc-100 ring-offset-2 dark:ring-offset-[#13161C]'
                      : ''
                  }`}
                >
                  <span>{Number(dk.slice(8, 10))}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Per-Habit Consistency Ledger */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-100 dark:border-zinc-800/80">
          <h3 className="font-display text-sm font-semibold">30-Day Consistency</h3>
          <span className="text-xs text-zinc-500 dark:text-zinc-400">Current · Best · 30d</span>
        </div>

        {activeHabits.length === 0 ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400 py-4">
            Add active discipline tasks to see consistency metrics.
          </p>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {activeHabits.map((habit) => {
              const stats = calculateHabitStreak(habit.id, logsByDate, todayKey);
              return (
                <div key={habit.id} className="py-3 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0">
                    <HabitIcon iconKey={habit.iconKey} className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{habit.title}</p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {habit.category} · {habit.targetLabel}
                    </p>
                  </div>
                  <div className="font-mono-tabular text-xs text-right shrink-0">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {stats.current}d
                    </span>
                    <span className="text-zinc-400 mx-1">/</span>
                    <span className="text-zinc-500 dark:text-zinc-400">{stats.best}d</span>
                    <span className="text-zinc-400 mx-1">·</span>
                    <span className="text-[#216e39] dark:text-[#39d353] font-semibold">
                      {stats.completion30d}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
