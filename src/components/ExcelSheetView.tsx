import { useMemo, useState } from 'react';
import { Check, Download, Plus, Search } from 'lucide-react';
import { useDiscipline } from '../context/DisciplineContext';
import {
  calculateHabitStreak,
  getCampaignMonthsList,
  getLocalDateKey,
  getWeekdayLetter,
} from '../utils/dateUtils';
import { HabitIcon } from './HabitIcon';

interface ExcelSheetViewProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onOpenManage: () => void;
}

export function ExcelSheetView({
  selectedDate,
  onSelectDate,
  onOpenManage,
}: ExcelSheetViewProps) {
  const {
    profile,
    activeHabits,
    missingCoreHabits,
    logsByDate,
    toggleHabitForDate,
    syncMissingCoreHabits,
  } = useDiscipline();

  const todayKey = getLocalDateKey();
  const campaignStart = profile?.campaignStartDate ?? todayKey;
  const campaignMonthsCount = profile?.campaignMonths ?? 3;

  const monthBuckets = useMemo(
    () => getCampaignMonthsList(campaignStart, campaignMonthsCount),
    [campaignStart, campaignMonthsCount]
  );

  // 'all' renders every month side-by-side in continuous Excel columns; or filter to a specific YYYY-MM
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncingMissing, setSyncingMissing] = useState(false);

  const visibleBuckets = useMemo(() => {
    if (selectedMonthKey === 'all') return monthBuckets;
    const found = monthBuckets.filter((b) => b.key === selectedMonthKey);
    return found.length > 0 ? found : monthBuckets;
  }, [monthBuckets, selectedMonthKey]);

  const visibleDays = useMemo(
    () => visibleBuckets.flatMap((b) => b.days),
    [visibleBuckets]
  );

  const filteredHabits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeHabits;
    return activeHabits.filter(
      (h) =>
        h.title.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        h.targetLabel.toLowerCase().includes(q)
    );
  }, [activeHabits, searchQuery]);

  const activeIds = useMemo(() => new Set(activeHabits.map((h) => h.id)), [activeHabits]);

  const handleSyncMissing = async () => {
    setSyncingMissing(true);
    try {
      await syncMissingCoreHabits();
    } finally {
      setSyncingMissing(false);
    }
  };

  const handleExportCsv = () => {
    const headerRow = [
      'Row',
      'Task',
      'Category',
      'Target',
      ...visibleDays,
      'Completed Days',
      'Completion %',
    ];

    const rows = filteredHabits.map((habit, idx) => {
      let doneCount = 0;
      let eligibleDays = 0;
      const dayCells = visibleDays.map((dk) => {
        if (dk > todayKey) return '';
        eligibleDays++;
        const log = logsByDate[dk];
        const isDone = log?.completedHabitIds.includes(habit.id) ?? false;
        if (isDone) doneCount++;
        if (habit.trackType === 'numeric') {
          const val = log?.progressMap?.[habit.id] ?? (isDone ? habit.targetValue : 0);
          return val > 0 ? `${val}${habit.unit}` : '0';
        }
        return isDone ? '1' : '0';
      });
      const pct = eligibleDays > 0 ? Math.round((doneCount / eligibleDays) * 100) : 0;
      return [
        String(idx + 1),
        `"${habit.title.replace(/"/g, '""')}"`,
        habit.category,
        `"${habit.targetLabel.replace(/"/g, '""')}"`,
        ...dayCells,
        String(doneCount),
        `${pct}%`,
      ].join(',');
    });

    const csv = [headerRow.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cadence-discipline-${selectedMonthKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Eligible days up to today for accurate row %
  const eligibleDaysCount = useMemo(
    () => visibleDays.filter((dk) => dk <= todayKey).length,
    [visibleDays, todayKey]
  );

  return (
    <div className="space-y-4">
      {missingCoreHabits.length > 0 && (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-emerald-950 dark:text-emerald-100">
              {missingCoreHabits.length} new discipline points available (including Reading Books)
            </p>
            <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80 truncate">
              {missingCoreHabits.map((h) => h.title).join(' · ')}
            </p>
          </div>
          <button
            type="button"
            disabled={syncingMissing}
            onClick={() => void handleSyncMissing()}
            className="min-h-[40px] px-3.5 rounded-lg bg-[#216e39] hover:bg-[#1a592d] text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{syncingMissing ? 'Adding...' : 'Add All to Sheet'}</span>
          </button>
        </div>
      )}

      {/* Excel Workbook Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold">
              Multi-Month Discipline Sheet
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tap any cell to tick off · Green boxes match your GitHub activity grid
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter rows..."
                className="min-h-[40px] w-36 sm:w-44 pl-8 pr-3 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-xs focus:outline-none focus:ring-2 focus:ring-[#216e39]"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Excel Worksheet Month Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          <button
            type="button"
            onClick={() => setSelectedMonthKey('all')}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedMonthKey === 'all'
                ? 'bg-[#216e39] dark:bg-[#26a641] text-white'
                : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            All {monthBuckets.length} Months
          </button>
          {monthBuckets.map((bucket) => (
            <button
              key={bucket.key}
              type="button"
              onClick={() => setSelectedMonthKey(bucket.key)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedMonthKey === bucket.key
                  ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'bg-zinc-100 dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {bucket.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Excel Spreadsheet Matrix */}
      <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {filteredHabits.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No matching discipline rows found.
            </p>
            <button
              type="button"
              onClick={onOpenManage}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-semibold"
            >
              Manage Discipline Tasks
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="border-collapse w-max min-w-full text-xs">
              <thead>
                {/* Row 1: Grouped Month Header Spans */}
                <tr className="bg-zinc-100 dark:bg-[#161b22] border-b border-zinc-200 dark:border-zinc-800">
                  <th
                    scope="col"
                    className="sticky left-0 z-20 bg-zinc-100 dark:bg-[#161b22] border-r border-zinc-200 dark:border-zinc-800 px-2.5 py-2 text-center font-mono-tabular text-[11px] font-semibold text-zinc-500 w-9"
                  >
                    #
                  </th>
                  <th
                    scope="col"
                    className="sticky left-9 z-20 bg-zinc-100 dark:bg-[#161b22] border-r border-zinc-300 dark:border-zinc-700 px-3 py-2 text-left font-display text-xs font-semibold text-zinc-700 dark:text-zinc-200 min-w-[175px] sm:min-w-[230px]"
                  >
                    Discipline Task
                  </th>
                  {visibleBuckets.map((bucket) => (
                    <th
                      key={`span-${bucket.key}`}
                      colSpan={bucket.days.length}
                      className="border-r border-zinc-300 dark:border-zinc-700 px-2 py-2 text-left font-display text-xs font-semibold text-zinc-800 dark:text-zinc-200 bg-zinc-100/90 dark:bg-[#161b22]"
                    >
                      {bucket.label}
                    </th>
                  ))}
                  <th
                    scope="col"
                    colSpan={3}
                    className="px-3 py-2 text-center font-display text-xs font-semibold text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-[#161b22]"
                  >
                    Summary
                  </th>
                </tr>

                {/* Row 2: Excel Day Column Headers */}
                <tr className="bg-zinc-50 dark:bg-[#0f1318] border-b border-zinc-300 dark:border-zinc-700">
                  <th className="sticky left-0 z-20 bg-zinc-50 dark:bg-[#0f1318] border-r border-zinc-200 dark:border-zinc-800 py-1.5 text-center font-mono-tabular text-[10px] text-zinc-400">
                    Row
                  </th>
                  <th className="sticky left-9 z-20 bg-zinc-50 dark:bg-[#0f1318] border-r border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-left text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                    Category · Target
                  </th>
                  {visibleDays.map((dk) => {
                    const isToday = dk === todayKey;
                    const isSelected = dk === selectedDate;
                    const isMonthEnd =
                      new Date(
                        Number(dk.slice(0, 4)),
                        Number(dk.slice(5, 7)),
                        0
                      ).getDate() === Number(dk.slice(8, 10));

                    return (
                      <th
                        key={`col-${dk}`}
                        className={`p-0.5 text-center font-mono-tabular min-w-[34px] border-r ${
                          isMonthEnd
                            ? 'border-zinc-300 dark:border-zinc-700'
                            : 'border-zinc-200 dark:border-zinc-800/80'
                        } ${
                          isToday
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                            : isSelected
                              ? 'bg-zinc-200/70 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                              : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDate(dk)}
                          title={`Select ${dk}`}
                          className="w-full py-1 flex flex-col items-center leading-tight hover:text-zinc-900 dark:hover:text-zinc-100"
                        >
                          <span className="text-[9px] font-normal opacity-75">
                            {getWeekdayLetter(dk)}
                          </span>
                          <span className="text-[11px] font-semibold">
                            {Number(dk.slice(8, 10))}
                          </span>
                        </button>
                      </th>
                    );
                  })}
                  <th className="px-2.5 py-1.5 text-right font-mono-tabular text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 border-r border-zinc-200 dark:border-zinc-800 min-w-[52px]">
                    Done
                  </th>
                  <th className="px-2.5 py-1.5 text-right font-mono-tabular text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 border-r border-zinc-200 dark:border-zinc-800 min-w-[54px]">
                    Streak
                  </th>
                  <th className="px-2.5 py-1.5 text-right font-mono-tabular text-[11px] font-semibold text-zinc-600 dark:text-zinc-300 min-w-[48px]">
                    %
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredHabits.map((habit, rowIdx) => {
                  const streak = calculateHabitStreak(habit.id, logsByDate, todayKey);
                  let doneVisible = 0;
                  for (const dk of visibleDays) {
                    if (dk <= todayKey && logsByDate[dk]?.completedHabitIds.includes(habit.id)) {
                      doneVisible++;
                    }
                  }
                  const rowPct =
                    eligibleDaysCount > 0
                      ? Math.round((doneVisible / eligibleDaysCount) * 100)
                      : 0;

                  return (
                    <tr
                      key={habit.id}
                      className="border-b border-zinc-200 dark:border-zinc-800/90 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40"
                    >
                      {/* Frozen Row # */}
                      <td className="sticky left-0 z-10 bg-zinc-50 dark:bg-[#0f1318] border-r border-zinc-200 dark:border-zinc-800 px-2 py-2 text-center font-mono-tabular text-[11px] text-zinc-400">
                        {rowIdx + 1}
                      </td>

                      {/* Frozen Task Name */}
                      <td className="sticky left-9 z-10 bg-white dark:bg-[#13161C] border-r border-zinc-300 dark:border-zinc-700 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0 max-w-[175px] sm:max-w-[230px]">
                          <HabitIcon
                            iconKey={habit.iconKey}
                            className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {habit.title}
                            </p>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {habit.category} · {habit.targetLabel}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Spreadsheet Day Cells with GitHub Green Boxes */}
                      {visibleDays.map((dk) => {
                        const isFuture = dk > todayKey;
                        const log = logsByDate[dk];
                        const isDone = log?.completedHabitIds.includes(habit.id) ?? false;
                        const numVal =
                          habit.trackType === 'numeric'
                            ? log?.progressMap?.[habit.id] ?? (isDone ? habit.targetValue : 0)
                            : isDone
                              ? 1
                              : 0;
                        const isPartial =
                          !isDone && habit.trackType === 'numeric' && numVal > 0;
                        const isMonthEnd =
                          new Date(
                            Number(dk.slice(0, 4)),
                            Number(dk.slice(5, 7)),
                            0
                          ).getDate() === Number(dk.slice(8, 10));

                        let boxClass =
                          'bg-[#ebedf0] dark:bg-[#161b22] border border-zinc-300/70 dark:border-zinc-700/70 text-transparent hover:border-[#30a14e]';
                        if (isFuture) {
                          boxClass =
                            'bg-transparent border border-dashed border-zinc-200 dark:border-zinc-800/70 text-transparent';
                        } else if (isDone) {
                          boxClass =
                            'bg-[#216e39] dark:bg-[#26a641] border border-[#1a592d] dark:border-[#39d353] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)]';
                        } else if (isPartial) {
                          boxClass =
                            'bg-[#9be9a8] dark:bg-[#0e4429] border border-[#40c463] dark:border-[#006d32] text-[#114222] dark:text-[#9be9a8]';
                        }

                        return (
                          <td
                            key={`${habit.id}-${dk}`}
                            className={`p-1 text-center border-r ${
                              isMonthEnd
                                ? 'border-zinc-300 dark:border-zinc-700'
                                : 'border-zinc-200 dark:border-zinc-800/70'
                            } ${
                              dk === todayKey
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/15'
                                : ''
                            }`}
                          >
                            <button
                              type="button"
                              disabled={isFuture}
                              onClick={() => void toggleHabitForDate(dk, habit)}
                              title={`${habit.title} · ${dk}`}
                              aria-label={`Toggle ${habit.title} on ${dk}`}
                              className={`w-7 h-7 rounded-[4px] mx-auto flex items-center justify-center font-mono-tabular text-[10px] font-bold transition-transform active:scale-90 disabled:cursor-default disabled:active:scale-100 ${boxClass}`}
                            >
                              {isDone ? (
                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                              ) : isPartial ? (
                                <span>{numVal}</span>
                              ) : null}
                            </button>
                          </td>
                        );
                      })}

                      {/* Right Formula Summary Columns */}
                      <td className="px-2.5 py-2 text-right font-mono-tabular font-semibold text-zinc-900 dark:text-zinc-100 border-r border-zinc-200 dark:border-zinc-800">
                        {doneVisible}
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono-tabular text-zinc-600 dark:text-zinc-400 border-r border-zinc-200 dark:border-zinc-800">
                        {streak.current}d
                      </td>
                      <td className="px-2.5 py-2 text-right font-mono-tabular font-semibold text-[#216e39] dark:text-[#39d353]">
                        {rowPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Excel Footer Total Row */}
              <tfoot>
                <tr className="bg-zinc-50 dark:bg-[#0f1318] border-t-2 border-zinc-300 dark:border-zinc-700 font-mono-tabular text-[11px]">
                  <td className="sticky left-0 z-10 bg-zinc-50 dark:bg-[#0f1318] border-r border-zinc-200 dark:border-zinc-800 px-2 py-2 text-center font-semibold text-zinc-500">
                    Σ
                  </td>
                  <td className="sticky left-9 z-10 bg-zinc-50 dark:bg-[#0f1318] border-r border-zinc-300 dark:border-zinc-700 px-3 py-2 font-display font-semibold text-zinc-700 dark:text-zinc-200">
                    Daily Score ({filteredHabits.length} tasks)
                  </td>
                  {visibleDays.map((dk) => {
                    const isFuture = dk > todayKey;
                    const log = logsByDate[dk];
                    const done = log
                      ? log.completedHabitIds.filter((id) => activeIds.has(id)).length
                      : 0;
                    const isAll =
                      !isFuture && activeHabits.length > 0 && done >= activeHabits.length;

                    return (
                      <td
                        key={`sum-${dk}`}
                        className={`px-1 py-2 text-center border-r border-zinc-200 dark:border-zinc-800/70 ${
                          isAll
                            ? 'text-[#216e39] dark:text-[#39d353] font-bold'
                            : 'text-zinc-500 dark:text-zinc-400'
                        }`}
                      >
                        {isFuture ? '·' : done}
                      </td>
                    );
                  })}
                  <td colSpan={3} className="px-3 py-2 text-right text-zinc-500 dark:text-zinc-400">
                    {eligibleDaysCount} days elapsed
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
