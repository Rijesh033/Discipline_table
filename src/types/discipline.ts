import type { Timestamp } from 'firebase/firestore';

export type HabitCategory =
  | 'Recovery'
  | 'Hydration'
  | 'Mental'
  | 'Focus'
  | 'Physical'
  | 'Nutrition'
  | 'Routine'
  | 'Growth';

export type HabitIconKey =
  | 'moon'
  | 'droplets'
  | 'shield'
  | 'book'
  | 'dumbbell'
  | 'apple'
  | 'sunrise'
  | 'pen'
  | 'check'
  | 'clock'
  | 'flame'
  | 'heart';

export type TrackType = 'boolean' | 'numeric';
export type ThemeMode = 'light' | 'dark';
export type CampaignDurationMonths = 1 | 2 | 3 | 6 | 12;

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Recovery',
  'Hydration',
  'Mental',
  'Focus',
  'Physical',
  'Nutrition',
  'Routine',
  'Growth',
];

export const HABIT_ICON_KEYS: HabitIconKey[] = [
  'moon',
  'droplets',
  'shield',
  'book',
  'dumbbell',
  'apple',
  'sunrise',
  'pen',
  'check',
  'clock',
  'flame',
  'heart',
];

export const CAMPAIGN_DURATIONS: CampaignDurationMonths[] = [1, 2, 3, 6, 12];

// Synchronized with firebase-blueprint.json and firestore.rules
export const VALIDATION_LIMITS = {
  DISPLAY_NAME_MAX: 100,
  CAMPAIGN_TITLE_MAX: 80,
  HABIT_TITLE_MAX: 80,
  TARGET_LABEL_MAX: 40,
  UNIT_MAX: 16,
  NOTE_MAX: 280,
  MAX_COMPLETED_ARRAY: 50,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  DATE_KEY_REGEX: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  campaignTitle: string;
  campaignStartDate: string;
  campaignMonths: CampaignDurationMonths;
  theme: ThemeMode;
  seededDefaults: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DisciplineHabit {
  id: string;
  userId: string;
  title: string;
  category: HabitCategory;
  targetLabel: string;
  iconKey: HabitIconKey;
  trackType: TrackType;
  targetValue: number;
  stepValue: number;
  unit: string;
  sortOrder: number;
  archived: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DailyLog {
  dateKey: string;
  userId: string;
  completedHabitIds: string[];
  progressMap: Record<string, number>;
  note: string;
  updatedAt?: Timestamp;
}

export interface HabitFormInput {
  title: string;
  category: HabitCategory;
  targetLabel: string;
  iconKey: HabitIconKey;
  trackType: TrackType;
  targetValue: number;
  stepValue: number;
  unit: string;
}
