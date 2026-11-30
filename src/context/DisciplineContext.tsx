import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { CORE_DEFAULT_HABITS, type PresetHabitTemplate } from '../data/defaultHabits';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CAMPAIGN_DURATIONS,
  VALIDATION_LIMITS,
  type CampaignDurationMonths,
  type DailyLog,
  type DisciplineHabit,
  type HabitFormInput,
  type ThemeMode,
  type UserProfile,
} from '../types/discipline';
import { getLocalDateKey } from '../utils/dateUtils';

interface DisciplineContextValue {
  user: User | null;
  authReady: boolean;
  dataLoading: boolean;
  authError: string | null;
  profile: UserProfile | null;
  habits: DisciplineHabit[];
  activeHabits: DisciplineHabit[];
  archivedHabits: DisciplineHabit[];
  missingCoreHabits: PresetHabitTemplate[];
  logsByDate: Record<string, DailyLog>;
  theme: ThemeMode;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  toggleTheme: () => Promise<void>;
  toggleHabitForDate: (dateKey: string, habit: DisciplineHabit) => Promise<void>;
  stepHabitProgress: (dateKey: string, habit: DisciplineHabit, delta: number) => Promise<void>;
  saveDailyNote: (dateKey: string, note: string) => Promise<void>;
  addHabit: (input: HabitFormInput) => Promise<void>;
  syncMissingCoreHabits: () => Promise<void>;
  updateHabit: (habitId: string, input: HabitFormInput) => Promise<void>;
  toggleArchiveHabit: (habit: DisciplineHabit) => Promise<void>;
  deleteHabit: (habitId: string) => Promise<void>;
  updateCampaignSettings: (
    campaignTitle: string,
    campaignStartDate: string,
    campaignMonths: CampaignDurationMonths
  ) => Promise<void>;
}

const DisciplineContext = createContext<DisciplineContextValue | null>(null);

export function DisciplineProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [habits, setHabits] = useState<DisciplineHabit[]>([]);
  const [logsByDate, setLogsByDate] = useState<Record<string, DailyLog>>({});
  const [localTheme, setLocalTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('cadence_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    }
    return 'light';
  });

  const seedingRef = useRef<string | null>(null);
  const asyncErrorTrigger = useState<Error | null>(null)[1];

  const surfaceAsyncError = useCallback(
    (err: unknown) => {
      const errorObj = err instanceof Error ? err : new Error(String(err));
      asyncErrorTrigger(() => {
        throw errorObj;
      });
    },
    [asyncErrorTrigger]
  );

  const effectiveTheme: ThemeMode = profile?.theme ?? localTheme;

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('cadence_theme', effectiveTheme);
  }, [effectiveTheme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setHabits([]);
        setLogsByDate({});
        seedingRef.current = null;
        setDataLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const seedInitialAccount = useCallback(
    async (firebaseUser: User, currentTheme: ThemeMode) => {
      if (seedingRef.current === firebaseUser.uid) return;
      seedingRef.current = firebaseUser.uid;

      const userPath = `users/${firebaseUser.uid}`;
      const todayKey = getLocalDateKey();
      const rawName = (firebaseUser.displayName || 'Discipline Builder').trim();
      const safeName = rawName.slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX) || 'Discipline Builder';

      try {
        // Step 1: Create parent /users/{uid} first so Master Gate passes for subcollection writes
        await setDoc(doc(db, 'users', firebaseUser.uid), {
          uid: firebaseUser.uid,
          displayName: safeName,
          campaignTitle: 'Multi-Month Discipline Protocol',
          campaignStartDate: todayKey,
          campaignMonths: 3,
          theme: currentTheme,
          seededDefaults: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Step 2: Seed core habits in a single atomic batch
        const batch = writeBatch(db);
        CORE_DEFAULT_HABITS.forEach((tpl, idx) => {
          const habitRef = doc(db, 'users', firebaseUser.uid, 'habits', tpl.id);
          batch.set(habitRef, {
            id: tpl.id,
            userId: firebaseUser.uid,
            title: tpl.title.slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX),
            category: tpl.category,
            targetLabel: tpl.targetLabel.slice(0, VALIDATION_LIMITS.TARGET_LABEL_MAX),
            iconKey: tpl.iconKey,
            trackType: tpl.trackType,
            targetValue: tpl.targetValue,
            stepValue: tpl.stepValue,
            unit: tpl.unit.slice(0, VALIDATION_LIMITS.UNIT_MAX),
            sortOrder: idx,
            archived: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      } catch (err) {
        seedingRef.current = null;
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }
    },
    []
  );

  useEffect(() => {
    if (!authReady || !user) return;

    setDataLoading(true);
    const uid = user.uid;
    const profilePath = `users/${uid}`;
    const habitsPath = `users/${uid}/habits`;
    const logsPath = `users/${uid}/dailyLogs`;

    let profileLoaded = false;
    let habitsLoaded = false;
    let logsLoaded = false;

    const checkLoaded = () => {
      if (profileLoaded && habitsLoaded && logsLoaded) {
        setDataLoading(false);
      }
    };

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        profileLoaded = true;
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        } else {
          void seedInitialAccount(user, localTheme).catch(surfaceAsyncError);
        }
        checkLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, profilePath);
      }
    );

    const habitsQuery = query(
      collection(db, 'users', uid, 'habits'),
      where('userId', '==', uid),
      orderBy('sortOrder', 'asc')
    );

    const unsubHabits = onSnapshot(
      habitsQuery,
      (snap) => {
        habitsLoaded = true;
        const list = snap.docs.map((d) => d.data() as DisciplineHabit);
        setHabits(list);
        checkLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, habitsPath);
      }
    );

    const logsQuery = query(
      collection(db, 'users', uid, 'dailyLogs'),
      where('userId', '==', uid)
    );

    const unsubLogs = onSnapshot(
      logsQuery,
      (snap) => {
        logsLoaded = true;
        const nextMap: Record<string, DailyLog> = {};
        for (const d of snap.docs) {
          const data = d.data() as DailyLog;
          nextMap[data.dateKey] = data;
        }
        setLogsByDate(nextMap);
        checkLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, logsPath);
      }
    );

    return () => {
      unsubProfile();
      unsubHabits();
      unsubLogs();
    };
  }, [authReady, user, localTheme, seedInitialAccount, surfaceAsyncError]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextTheme: ThemeMode = effectiveTheme === 'dark' ? 'light' : 'dark';
    setLocalTheme(nextTheme);
    if (!user || !profile) return;
    const path = `users/${user.uid}`;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        theme: nextTheme,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }, [effectiveTheme, user, profile]);

  const writeDailyLog = useCallback(
    async (
      dateKey: string,
      nextCompleted: string[],
      nextProgressMap: Record<string, number>,
      nextNote: string
    ) => {
      if (!user) return;
      if (!VALIDATION_LIMITS.DATE_KEY_REGEX.test(dateKey)) return;

      const uid = user.uid;
      const path = `users/${uid}/dailyLogs/${dateKey}`;
      const existingLog = logsByDate[dateKey];

      const boundedCompleted = Array.from(new Set(nextCompleted))
        .filter((id) => typeof id === 'string' && VALIDATION_LIMITS.ID_REGEX.test(id))
        .slice(0, VALIDATION_LIMITS.MAX_COMPLETED_ARRAY);

      const boundedProgress: Record<string, number> = {};
      for (const [k, v] of Object.entries(nextProgressMap).slice(0, 50)) {
        if (VALIDATION_LIMITS.ID_REGEX.test(k) && Number.isFinite(v) && v >= 0) {
          boundedProgress[k] = Math.round(v * 100) / 100;
        }
      }

      const boundedNote = nextNote.slice(0, VALIDATION_LIMITS.NOTE_MAX);

      try {
        if (!existingLog) {
          await setDoc(doc(db, 'users', uid, 'dailyLogs', dateKey), {
            dateKey,
            userId: uid,
            completedHabitIds: boundedCompleted,
            progressMap: boundedProgress,
            note: boundedNote,
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(doc(db, 'users', uid, 'dailyLogs', dateKey), {
            completedHabitIds: boundedCompleted,
            progressMap: boundedProgress,
            note: boundedNote,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, existingLog ? OperationType.UPDATE : OperationType.CREATE, path);
      }
    },
    [user, logsByDate]
  );

  const toggleHabitForDate = useCallback(
    async (dateKey: string, habit: DisciplineHabit) => {
      const current = logsByDate[dateKey];
      const currentCompleted = current?.completedHabitIds ?? [];
      const currentProgress = { ...(current?.progressMap ?? {}) };
      const currentNote = current?.note ?? '';

      const isDone = currentCompleted.includes(habit.id);
      let nextCompleted: string[];

      if (isDone) {
        nextCompleted = currentCompleted.filter((id) => id !== habit.id);
        if (habit.trackType === 'numeric') {
          currentProgress[habit.id] = 0;
        }
      } else {
        nextCompleted = [...currentCompleted, habit.id];
        if (habit.trackType === 'numeric') {
          currentProgress[habit.id] = habit.targetValue;
        }
      }

      await writeDailyLog(dateKey, nextCompleted, currentProgress, currentNote);
    },
    [logsByDate, writeDailyLog]
  );

  const stepHabitProgress = useCallback(
    async (dateKey: string, habit: DisciplineHabit, delta: number) => {
      const current = logsByDate[dateKey];
      const currentCompleted = current?.completedHabitIds ?? [];
      const currentProgress = { ...(current?.progressMap ?? {}) };
      const currentNote = current?.note ?? '';

      const prevValue = currentProgress[habit.id] ?? (currentCompleted.includes(habit.id) ? habit.targetValue : 0);
      const rawNext = Math.max(0, Math.min(habit.targetValue * 2, prevValue + delta));
      const nextValue = Math.round(rawNext * 10) / 10;
      currentProgress[habit.id] = nextValue;

      let nextCompleted = currentCompleted.filter((id) => id !== habit.id);
      if (nextValue >= habit.targetValue) {
        nextCompleted = [...nextCompleted, habit.id];
      }

      await writeDailyLog(dateKey, nextCompleted, currentProgress, currentNote);
    },
    [logsByDate, writeDailyLog]
  );

  const saveDailyNote = useCallback(
    async (dateKey: string, note: string) => {
      const current = logsByDate[dateKey];
      const currentCompleted = current?.completedHabitIds ?? [];
      const currentProgress = { ...(current?.progressMap ?? {}) };
      await writeDailyLog(dateKey, currentCompleted, currentProgress, note);
    },
    [logsByDate, writeDailyLog]
  );

  const addHabit = useCallback(
    async (input: HabitFormInput) => {
      if (!user) return;
      const uid = user.uid;
      const cleanTitle = input.title.trim().slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX);
      if (!cleanTitle) return;

      const slug = cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28);
      const habitId = `${slug || 'habit'}-${Date.now().toString(36)}`.slice(0, 64);
      const path = `users/${uid}/habits/${habitId}`;

      const nextSort =
        habits.length > 0 ? Math.min(999, Math.max(...habits.map((h) => h.sortOrder)) + 1) : 0;

      const targetVal =
        input.trackType === 'numeric'
          ? Math.max(1, Math.min(1000, Number(input.targetValue) || 1))
          : 1;
      const stepVal =
        input.trackType === 'numeric'
          ? Math.max(0.1, Math.min(100, Number(input.stepValue) || 1))
          : 1;

      const cleanTargetLabel =
        input.targetLabel.trim().slice(0, VALIDATION_LIMITS.TARGET_LABEL_MAX) ||
        (input.trackType === 'numeric' ? `${targetVal} ${input.unit}`.trim() : 'Daily check');

      try {
        await setDoc(doc(db, 'users', uid, 'habits', habitId), {
          id: habitId,
          userId: uid,
          title: cleanTitle,
          category: input.category,
          targetLabel: cleanTargetLabel,
          iconKey: input.iconKey,
          trackType: input.trackType,
          targetValue: targetVal,
          stepValue: stepVal,
          unit: (input.unit || '').trim().slice(0, VALIDATION_LIMITS.UNIT_MAX),
          sortOrder: nextSort,
          archived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [user, habits]
  );

  const updateHabit = useCallback(
    async (habitId: string, input: HabitFormInput) => {
      if (!user) return;
      const uid = user.uid;
      const path = `users/${uid}/habits/${habitId}`;

      const cleanTitle = input.title.trim().slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX);
      if (!cleanTitle) return;

      const targetVal =
        input.trackType === 'numeric'
          ? Math.max(1, Math.min(1000, Number(input.targetValue) || 1))
          : 1;
      const stepVal =
        input.trackType === 'numeric'
          ? Math.max(0.1, Math.min(100, Number(input.stepValue) || 1))
          : 1;

      const cleanTargetLabel =
        input.targetLabel.trim().slice(0, VALIDATION_LIMITS.TARGET_LABEL_MAX) ||
        (input.trackType === 'numeric' ? `${targetVal} ${input.unit}`.trim() : 'Daily check');

      try {
        await updateDoc(doc(db, 'users', uid, 'habits', habitId), {
          title: cleanTitle,
          category: input.category,
          targetLabel: cleanTargetLabel,
          iconKey: input.iconKey,
          trackType: input.trackType,
          targetValue: targetVal,
          stepValue: stepVal,
          unit: (input.unit || '').trim().slice(0, VALIDATION_LIMITS.UNIT_MAX),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const toggleArchiveHabit = useCallback(
    async (habit: DisciplineHabit) => {
      if (!user) return;
      const path = `users/${user.uid}/habits/${habit.id}`;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'habits', habit.id), {
          archived: !habit.archived,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (!user) return;
      const path = `users/${user.uid}/habits/${habitId}`;
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'habits', habitId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user]
  );

  const updateCampaignSettings = useCallback(
    async (
      campaignTitle: string,
      campaignStartDate: string,
      campaignMonths: CampaignDurationMonths
    ) => {
      if (!user) return;
      const path = `users/${user.uid}`;
      const cleanTitle =
        campaignTitle.trim().slice(0, VALIDATION_LIMITS.CAMPAIGN_TITLE_MAX) ||
        'Multi-Month Discipline Protocol';
      const validStart = VALIDATION_LIMITS.DATE_KEY_REGEX.test(campaignStartDate)
        ? campaignStartDate
        : getLocalDateKey();
      const validMonths = CAMPAIGN_DURATIONS.includes(campaignMonths) ? campaignMonths : 3;

      try {
        await updateDoc(doc(db, 'users', user.uid), {
          campaignTitle: cleanTitle,
          campaignStartDate: validStart,
          campaignMonths: validMonths,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user]
  );

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);
  const archivedHabits = useMemo(() => habits.filter((h) => h.archived), [habits]);

  const missingCoreHabits = useMemo(() => {
    const existingIds = new Set(habits.map((h) => h.id));
    return CORE_DEFAULT_HABITS.filter((tpl) => !existingIds.has(tpl.id));
  }, [habits]);

  const syncMissingCoreHabits = useCallback(async () => {
    if (!user || missingCoreHabits.length === 0) return;
    const uid = user.uid;
    const path = `users/${uid}/habits`;
    let nextSort =
      habits.length > 0 ? Math.min(900, Math.max(...habits.map((h) => h.sortOrder)) + 1) : 0;

    try {
      const batch = writeBatch(db);
      missingCoreHabits.forEach((tpl) => {
        const habitRef = doc(db, 'users', uid, 'habits', tpl.id);
        batch.set(habitRef, {
          id: tpl.id,
          userId: uid,
          title: tpl.title.slice(0, VALIDATION_LIMITS.HABIT_TITLE_MAX),
          category: tpl.category,
          targetLabel: tpl.targetLabel.slice(0, VALIDATION_LIMITS.TARGET_LABEL_MAX),
          iconKey: tpl.iconKey,
          trackType: tpl.trackType,
          targetValue: tpl.targetValue,
          stepValue: tpl.stepValue,
          unit: tpl.unit.slice(0, VALIDATION_LIMITS.UNIT_MAX),
          sortOrder: nextSort++,
          archived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }, [user, habits, missingCoreHabits]);

  const value: DisciplineContextValue = {
    user,
    authReady,
    dataLoading,
    authError,
    profile,
    habits,
    activeHabits,
    archivedHabits,
    missingCoreHabits,
    logsByDate,
    theme: effectiveTheme,
    signInWithGoogle,
    signOut,
    toggleTheme,
    toggleHabitForDate,
    stepHabitProgress,
    saveDailyNote,
    addHabit,
    syncMissingCoreHabits,
    updateHabit,
    toggleArchiveHabit,
    deleteHabit,
    updateCampaignSettings,
  };

  return <DisciplineContext.Provider value={value}>{children}</DisciplineContext.Provider>;
}

export function useDiscipline(): DisciplineContextValue {
  const ctx = useContext(DisciplineContext);
  if (!ctx) {
    throw new Error('useDiscipline must be used inside DisciplineProvider');
  }
  return ctx;
}
