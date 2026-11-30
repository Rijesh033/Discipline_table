import { useMemo, useState } from 'react';
import { useDiscipline } from '../context/DisciplineContext';
import {
  formatReadableDate,
  getGitHubContributionWeeks,
  getLocalDateKey,
} from '../utils/dateUtils';

interface GitHubGridProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
}

export function GitHubGrid({ selectedDate, onSelectDate }: GitHubGridProps) {
  const { profile, activeHabits, logsByDate } = useDiscipline();
  const todayKey = getLocalDateKey();

  const campaignStart = profile?.campaignStartDate ?? todayKey;
  const campaignMonths = profile?.campaignMonths ?? 3;

  const weeks = useMemo(
    () => getGitHubContributionWeeks(campaignStart, campaignMonths),
    [campaignStart, campaignMonths]
  );

  const activeIds = useMemo(() => new Set(activeHabits.map((h) => h.id)), [activeHabits]);
  const totalHabits = activeHabits.length;

  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const inspectedDate = hoveredDate ?? selectedDate;

  const inspectedInfo = useMemo(() => {
    const log = logsByDate[inspectedDate];
    const doneCount = log
      ? log.completedHabitIds.filter((id) => activeIds.has(id)).length
      : 0;
    const pct = totalHabits > 0 ? Math.round((doneCount / totalHabits) * 100) : 0;
    return { doneCount, pct };
  }, [inspectedDate, logsByDate, activeIds, totalHabits]);

  const totalCheckoffs = useMemo(() => {
    let sum = 0;
    for (const week of weeks) {
      for (const dk of week.days) {
        if (!dk || dk > todayKey) continue;
        const log = logsByDate[dk];
        if (log) {
          sum += log.completedHabitIds.filter((id) => activeIds.has(id)).length;
        }
      }
    }
    return sum;
  }, [weeks, todayKey, logsByDate, activeIds]);

  const getSquareTone = (dk: string) => {
    const isFuture = dk > todayKey;
    if (isFuture) {
      return 'bg-[#f4f5f7] dark:bg-[#11151b] border border-zinc-200/70 dark:border-zinc-800/70';
    }
    const log = logsByDate[dk];
    const done = log ? log.completedHabitIds.filter((id) => activeIds.has(id)).length : 0;
    const ratio = totalHabits > 0 ? done / totalHabits : 0;

    if (ratio === 0) {
      return 'bg-[#ebedf0] dark:bg-[#161b22] border border-black/[0.04] dark:border-white/[0.04]';
    }
    if (ratio < 0.35) {
      return 'bg-[#9be9a8] dark:bg-[#0e4429] border border-black/[0.05] dark:border-white/[0.05]';
    }
    if (ratio < 0.65) {
      return 'bg-[#40c463] dark:bg-[#006d32] border border-black/[0.05] dark:border-white/[0.05]';
    }
    if (ratio < 0.95) {
      return 'bg-[#30a14e] dark:bg-[#26a641] border border-black/[0.05] dark:border-white/[0.05]';
    }
    return 'bg-[#216e39] dark:bg-[#39d353] border border-black/[0.06] dark:border-white/[0.08]';
  };

  return (
    <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-sm sm:text-base font-semibold">
            Discipline Contribution Graph
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono-tabular font-semibold text-zinc-900 dark:text-zinc-100">
              {totalCheckoffs}
            </span>{' '}
            boxes ticked across {Math.max(3, campaignMonths)} months
          </p>
        </div>
        <div className="text-xs font-mono-tabular text-zinc-600 dark:text-zinc-300">
          {formatReadableDate(inspectedDate)} ·{' '}
          <span className="font-semibold text-[#216e39] dark:text-[#39d353]">
            {inspectedInfo.doneCount}/{totalHabits} ({inspectedInfo.pct}%)
          </span>
        </div>
      </div>

      {/* Scrollable GitHub Green Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col min-w-max">
          {/* Month Headers */}
          <div className="flex items-end pl-8 mb-1.5 gap-[3px]">
            {weeks.map((week) => (
              <div
                key={`hdr-${week.weekStartKey}`}
                className="w-[14px] text-[10px] font-medium text-zinc-500 dark:text-zinc-400 leading-none whitespace-nowrap overflow-visible"
              >
                {week.monthHeader ?? ''}
              </div>
            ))}
          </div>

          <div className="flex gap-1.5">
            {/* Weekday Labels */}
            <div className="grid grid-rows-7 gap-[3px] pr-1 text-[10px] text-zinc-400 dark:text-zinc-500 select-none w-6">
              <span className="h-[14px] leading-[14px]" />
              <span className="h-[14px] leading-[14px]">Mon</span>
              <span className="h-[14px] leading-[14px]" />
              <span className="h-[14px] leading-[14px]">Wed</span>
              <span className="h-[14px] leading-[14px]" />
              <span className="h-[14px] leading-[14px]">Fri</span>
              <span className="h-[14px] leading-[14px]" />
            </div>

            {/* Week Columns */}
            <div className="flex gap-[3px]">
              {weeks.map((week) => (
                <div key={week.weekStartKey} className="grid grid-rows-7 gap-[3px]">
                  {week.days.map((dk, rowIdx) => {
                    if (!dk) {
                      return <div key={`blank-${week.weekStartKey}-${rowIdx}`} className="w-[14px] h-[14px]" />;
                    }
                    const isFuture = dk > todayKey;
                    const isSelected = dk === selectedDate;
                    const log = logsByDate[dk];
                    const done = log
                      ? log.completedHabitIds.filter((id) => activeIds.has(id)).length
                      : 0;

                    return (
                      <button
                        key={dk}
                        type="button"
                        disabled={isFuture}
                        onMouseEnter={() => setHoveredDate(dk)}
                        onMouseLeave={() => setHoveredDate(null)}
                        onFocus={() => setHoveredDate(dk)}
                        onClick={() => onSelectDate(dk)}
                        title={`${dk}: ${done}/${totalHabits} tasks`}
                        aria-label={`${dk}: ${done} of ${totalHabits} tasks completed`}
                        className={`w-[14px] h-[14px] rounded-[3px] transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100 disabled:hover:scale-100 disabled:cursor-default ${getSquareTone(
                          dk
                        )} ${
                          isSelected
                            ? 'ring-2 ring-zinc-900 dark:ring-zinc-100 ring-offset-1 dark:ring-offset-[#13161C]'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* GitHub Classic Legend */}
      <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
        <span>Tap any green box to open that day</span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span>Less</span>
          <span className="w-3 h-3 rounded-[2px] bg-[#ebedf0] dark:bg-[#161b22] border border-black/[0.05]" />
          <span className="w-3 h-3 rounded-[2px] bg-[#9be9a8] dark:bg-[#0e4429]" />
          <span className="w-3 h-3 rounded-[2px] bg-[#40c463] dark:bg-[#006d32]" />
          <span className="w-3 h-3 rounded-[2px] bg-[#30a14e] dark:bg-[#26a641]" />
          <span className="w-3 h-3 rounded-[2px] bg-[#216e39] dark:bg-[#39d353]" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
