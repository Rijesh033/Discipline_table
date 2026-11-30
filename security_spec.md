# Security Specification & Payload-First TDD

## 1. Data Invariants
1. A user profile at `/users/{userId}` can only be read, created, or updated by an authenticated, email-verified user whose `request.auth.uid == userId`.
2. Every `/users/{userId}/habits/{habitId}` document requires the parent `/users/{userId}` document to exist and belong to `request.auth.uid` (Master Gate).
3. Every `/users/{userId}/dailyLogs/{dateKey}` document requires a valid `YYYY-MM-DD` `dateKey` matching the document ID and a valid existing parent `/users/{userId}` document belonging to `request.auth.uid`.
4. All string fields enforce explicit `size()` upper bounds, all arrays enforce `size() <= 50`, and all timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
5. No PII (`email`, `phone`, `address`) is stored in Firestore documents; only Firebase Auth UID and display name are persisted.
6. Immutable fields (`uid`, `userId`, `id`, `dateKey`, `createdAt`) cannot be altered after creation.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Profile Hijack**: Authenticated User A attempts to create `/users/userB` with `{ uid: "userB", ... }`. -> Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to write `/users/{uid}`. -> Expected: `PERMISSION_DENIED`.
3. **Ghost Shadow Field on Profile**: Owner sends `{ ...validProfile, isAdmin: true }`. -> Expected: `PERMISSION_DENIED` (`hasOnly` rejects).
4. **Orphaned Habit Creation**: Owner attempts to create `/users/{uid}/habits/h1` before `/users/{uid}` exists. -> Expected: `PERMISSION_DENIED` (Master Gate `get()` fails).
5. **Identity Spoofing in Habit**: Owner creates `/users/{uid}/habits/h1` with `userId: "otherUser"`. -> Expected: `PERMISSION_DENIED`.
6. **ID Poisoning in Habit**: Owner attempts to create `/users/{uid}/habits/invalid$id*12345`. -> Expected: `PERMISSION_DENIED` (`isValidId` rejects).
7. **Timestamp Forgery**: Owner creates habit with `createdAt: "2020-01-01T00:00:00Z"` instead of server timestamp `request.time`. -> Expected: `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: Owner updates habit changing `userId` or `createdAt`. -> Expected: `PERMISSION_DENIED`.
9. **Resource Exhaustion / 1MB Title**: Owner writes habit with `title` of 5000 characters. -> Expected: `PERMISSION_DENIED` (`size() <= 80` rejects).
10. **Invalid Date Key in DailyLog**: Owner attempts to write `/users/{uid}/dailyLogs/not-a-date`. -> Expected: `PERMISSION_DENIED` (`isValidDateKey` rejects).
11. **Unbounded Array Injection**: Owner writes `dailyLogs/{dateKey}` with `completedHabitIds` containing 51 items. -> Expected: `PERMISSION_DENIED` (`size() <= 50` rejects).
12. **Unauthorized List Scraping**: User A attempts to `list` `/users/userB/habits` or `/users/userB/dailyLogs`. -> Expected: `PERMISSION_DENIED`.
