import type { DailyLog, DisciplineHabit } from '../types/discipline';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return getLocalDateKey(date);
}

export function getWeekdayShort(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

export function getWeekdayLetter(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', { weekday: 'narrow' });
}

export function getDayNumber(dateKey: string): string {
  return dateKey.slice(8, 10);
}

export function formatReadableDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndexZero: number): string {
  const date = new Date(year, monthIndexZero, 1);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function formatShortMonthYear(year: number, monthIndexZero: number): string {
  const date = new Date(year, monthIndexZero, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

export interface CampaignMonthBucket {
  key: string; // YYYY-MM
  year: number;
  monthIndex: number;
  label: string;
  shortLabel: string;
  monthOnlyLabel: string;
  days: string[];
}

export function getCampaignMonthsList(
  startKey: string,
  monthsCount: number
): CampaignMonthBucket[] {
  const start = parseDateKey(startKey);
  const count = Math.max(1, Math.min(12, monthsCount));
  const buckets: CampaignMonthBucket[] = [];

  for (let i = 0; i < count; i++) {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const year = d.getFullYear();
    const monthIndex = d.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const days: string[] = [];
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(getLocalDateKey(new Date(year, monthIndex, day)));
    }
    const key = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
    buckets.push({
      key,
      year,
      monthIndex,
      label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      shortLabel: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      monthOnlyLabel: d.toLocaleDateString('en-US', { month: 'short' }),
      days,
    });
  }

  return buckets;
}

export interface GitHubWeekColumn {
  weekStartKey: string;
  monthHeader?: string;
  days: Array<string | null>; // length 7 (Sun=0 .. Sat=6)
}

export function getGitHubContributionWeeks(
  startKey: string,
  monthsCount: number
): GitHubWeekColumn[] {
  const start = parseDateKey(startKey);
  const firstMonthStart = new Date(start.getFullYear(), start.getMonth(), 1);
  const endMonthEnd = new Date(start.getFullYear(), start.getMonth() + Math.max(3, monthsCount), 0);

  // Align grid start to Sunday of the first week
  const gridStart = new Date(firstMonthStart);
  gridStart.setDate(gridStart.getDate() - gridStart.getDay());

  // Align grid end to Saturday of the final week
  const gridEnd = new Date(endMonthEnd);
  gridEnd.setDate(gridEnd.getDate() + (6 - gridEnd.getDay()));

  const weeks: GitHubWeekColumn[] = [];
  const cursor = new Date(gridStart);
  let lastLabeledMonth = '';

  while (cursor <= gridEnd) {
    const weekDays: Array<string | null> = [];
    let monthHeader: string | undefined;
    const weekStartKey = getLocalDateKey(cursor);

    for (let dow = 0; dow < 7; dow++) {
      const dk = getLocalDateKey(cursor);
      const inRange = cursor >= firstMonthStart && cursor <= endMonthEnd;
      weekDays.push(inRange ? dk : null);

      if (inRange && cursor.getDate() <= 7) {
        const mKey = `${cursor.getFullYear()}-${cursor.getMonth()}`;
        if (mKey !== lastLabeledMonth) {
          monthHeader = cursor.toLocaleDateString('en-US', { month: 'short' });
          lastLabeledMonth = mKey;
        }
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    weeks.push({
      weekStartKey,
      monthHeader,
      days: weekDays,
    });
  }

  return weeks;
}

export function getMonthCalendarCells(year: number, monthIndexZero: number): Array<string | null> {
  const firstDay = new Date(year, monthIndexZero, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, monthIndexZero + 1, 0).getDate();

  const cells: Array<string | null> = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(getLocalDateKey(new Date(year, monthIndexZero, d)));
  }
  return cells;
}

export function getStripDates(centerDateKey: string, totalDays: number = 14): string[] {
  const todayKey = getLocalDateKey();
  const endKey = centerDateKey > todayKey ? centerDateKey : todayKey;
  const dates: string[] = [];
  for (let i = totalDays - 1; i >= 0; i--) {
    dates.push(shiftDateKey(endKey, -i));
  }
  return dates;
}

export function getDaysBetween(startKey: string, endKey: string): number {
  const start = parseDateKey(startKey);
  const end = parseDateKey(endKey);
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function getCampaignTotalDays(startKey: string, months: number): number {
  const start = parseDateKey(startKey);
  const end = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  const diffMs = end.getTime() - start.getTime();
  return Math.max(28, Math.round(diffMs / (1000 * 60 * 60 * 24)));
}

export function calculateHabitStreak(
  habitId: string,
  logsByDate: Record<string, DailyLog>,
  referenceDateKey: string
): { current: number; best: number; completion30d: number } {
  let current = 0;
  let cursor = referenceDateKey;
  const todayCompleted = logsByDate[referenceDateKey]?.completedHabitIds.includes(habitId);
  if (!todayCompleted) {
    cursor = shiftDateKey(referenceDateKey, -1);
  }
  while (logsByDate[cursor]?.completedHabitIds.includes(habitId)) {
    current++;
    cursor = shiftDateKey(cursor, -1);
  }

  const sortedDates = Object.keys(logsByDate)
    .filter((k) => logsByDate[k]?.completedHabitIds.includes(habitId))
    .sort();

  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const dateKey of sortedDates) {
    if (prev && shiftDateKey(prev, 1) === dateKey) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = dateKey;
  }

  let done30 = 0;
  for (let i = 0; i < 30; i++) {
    const dk = shiftDateKey(referenceDateKey, -i);
    if (logsByDate[dk]?.completedHabitIds.includes(habitId)) {
      done30++;
    }
  }

  return {
    current,
    best,
    completion30d: Math.round((done30 / 30) * 100),
  };
}

export function calculatePerfectDayStreak(
  activeHabits: DisciplineHabit[],
  logsByDate: Record<string, DailyLog>,
  referenceDateKey: string
): number {
  if (activeHabits.length === 0) return 0;
  const activeIds = new Set(activeHabits.map((h) => h.id));
  const isPerfect = (dk: string) => {
    const log = logsByDate[dk];
    if (!log) return false;
    let count = 0;
    for (const id of log.completedHabitIds) {
      if (activeIds.has(id)) count++;
    }
    return count >= activeHabits.length;
  };

  let streak = 0;
  let cursor = referenceDateKey;
  if (!isPerfect(cursor)) {
    cursor = shiftDateKey(referenceDateKey, -1);
  }
  while (isPerfect(cursor)) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}
