// Payload-First Security TDD specification for Firestore rules verification.
// Maps each of the Dirty Dozen attack payloads to expected PERMISSION_DENIED outcomes.

export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-User Profile Hijack',
    path: '/users/userB',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userB', displayName: 'Attacker' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Write',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: false,
    payload: { uid: 'userA', displayName: 'Unverified' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Ghost Shadow Field on Profile',
    path: '/users/userA',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { uid: 'userA', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Orphaned Habit Creation without Parent Profile',
    path: '/users/userA/habits/habit_1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'habit_1', userId: 'userA', title: '8 Hours Sleep' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Identity Spoofing in Habit',
    path: '/users/userA/habits/habit_1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'habit_1', userId: 'userB', title: 'Spoofed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'ID Poisoning in Habit Path',
    path: '/users/userA/habits/bad$id',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'bad$id', userId: 'userA', title: 'Bad ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Timestamp Forgery',
    path: '/users/userA/habits/habit_1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'habit_1', userId: 'userA', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Immutable Field Mutation',
    path: '/users/userA/habits/habit_1',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    payload: { userId: 'userB' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Resource Exhaustion Oversized Title',
    path: '/users/userA/habits/habit_1',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'habit_1', userId: 'userA', title: 'x'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Invalid Date Key in DailyLog',
    path: '/users/userA/dailyLogs/invalid-date',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: { dateKey: 'invalid-date', userId: 'userA' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Unbounded Array Injection in DailyLog',
    path: '/users/userA/dailyLogs/2026-11-30',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      dateKey: '2026-11-30',
      userId: 'userA',
      completedHabitIds: Array.from({ length: 51 }, (_, i) => `h_${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Unauthorized Cross-User List Scraping',
    path: '/users/userB/habits',
    operation: 'list',
    authUid: 'userA',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
];
