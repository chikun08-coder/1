/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import { Header } from './components/Header';
import { BottomNav, NavTab } from './components/BottomNav';
import { TheoryTrainingView } from './components/theory/TheoryTrainingView';
import type { CheatSheetAnkiJumpTarget } from './components/calc/ResidentCalcCheatSheet';
import { QuickLogModal } from './components/QuickLogModal';
import { AutoStudyTracker } from './components/AutoStudyTracker';

const CalculationSpeedView = lazy(() =>
  import('./components/calc/CalculationSpeedView').then((m) => ({ default: m.CalculationSpeedView }))
);
const RoadmapView = lazy(() =>
  import('./components/roadmap/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);
const CustomAnkiStudio = lazy(() =>
  import('./components/anki/CustomAnkiStudio').then((m) => ({ default: m.CustomAnkiStudio }))
);
const HeatmapHubView = lazy(() =>
  import('./components/heatmap/HeatmapHubView').then((m) => ({ default: m.HeatmapHubView }))
);
import { StorageService, isRealStudySession } from './services/storage';
import { getJSTDateString, addDaysJST } from './utils/date';
import {
  auth,
  onAuthStateChanged,
  signInWithGoogle,
  signOutFromGoogle,
  User,
} from './firebase';
import {
  hydrateAndMergeFromSupabase,
  migrateLocalStateToSupabase,
  syncSupabaseSessionAndProfileNow,
  scheduleSupabaseTheorySync,
  scheduleSupabaseCalculationSync,
  scheduleSupabaseAnkiCardSync,
  scheduleSupabaseMilestoneSync,
  scheduleSupabaseDailyMenuSync,
  flushPendingSupabaseWrites,
  getIsApplyingSupabaseRemoteUpdate,
  resetSupabaseSyncCache,
} from './services/supabaseSync';
import {
  SubjectInfo,
  TheoryItem,
  CalculationItem,
  AnkiCard,
  StudySession,
  SubjectId,
  MonthlyMilestone,
  TheorySRSData,
} from './types';

export default function App() {
  // Navigation: Default to 'theory' as user explicitly prioritized
  const [currentTab, setCurrentTab] = useState<NavTab>('theory');

  // Core Data Stores with LocalStorage synchronization
  const [subjects, setSubjects] = useState<SubjectInfo[]>(() => StorageService.getSubjects());
  const [theories, setTheories] = useState<TheoryItem[]>(() => StorageService.getTheories());
  const [calculations, setCalculations] = useState<CalculationItem[]>(() => StorageService.getCalculations());
  const [ankiCards, setAnkiCards] = useState<AnkiCard[]>(() => StorageService.getAnkiCards());
  const [sessions, setSessions] = useState<StudySession[]>(() => StorageService.getSessions());
  const [milestones, setMilestones] = useState<MonthlyMilestone[]>(() => StorageService.getMilestones());

  // Quick Log, Navigation Jumps & Sync state
  const [isQuickLogOpen, setIsQuickLogOpen] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [jumpTheoryTarget, setJumpTheoryTarget] = useState<{
    theoryId?: string;
    level?: number;
    focusWeak?: boolean;
    viewFormat?: string;
    ts: number;
  } | null>(null);
  const [jumpCalcTarget, setJumpCalcTarget] = useState<{
    id?: string;
    ts: number;
  } | null>(null);
  const [jumpAnkiTarget, setJumpAnkiTarget] = useState<
    (CheatSheetAnkiJumpTarget & { ts: number }) | null
  >(null);
  const [mistakeReturnContext, setMistakeReturnContext] = useState<{
    view: 'dashboard' | 'notes';
    label?: string;
  } | null>(null);

  // Firebase Auth state (used for Google Sign-In + ID Token verification with Express/Supabase)
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const lastJstDateRef = useRef<string>(getJSTDateString());
  const isHydratedRef = useRef<boolean>(false);
  const [isStorageHydrated, setIsStorageHydrated] = useState<boolean>(false);
  const lastCalcBackfillSigRef = useRef<string>('');
  const idbHydrationPromiseRef = useRef<Promise<void> | null>(null);
  const authUserRef = useRef<User | null>(null);
  const lastCloudAutoMinsRef = useRef<Map<string, number>>(new Map());
  const lastSupabasePullRef = useRef<number>(0);
  const unauthPushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lastSavedSubjectsRef = useRef<SubjectInfo[]>(subjects);
  const lastSavedTheoriesRef = useRef<TheoryItem[]>(theories);
  const lastSavedCalculationsRef = useRef<CalculationItem[]>(calculations);
  const lastSavedAnkiCardsRef = useRef<AnkiCard[]>(ankiCards);
  const lastSavedSessionsRef = useRef<StudySession[]>(sessions);
  const lastSavedMilestonesRef = useRef<MonthlyMilestone[]>(milestones);

  const reloadStoresIntoState = () => {
    const nextSubjects = StorageService.getSubjects();
    const nextTheories = StorageService.getTheories();
    const nextCalculations = StorageService.getCalculations();
    const nextAnkiCards = StorageService.getAnkiCards();
    const nextSessions = StorageService.getSessions();
    const nextMilestones = StorageService.getMilestones();

    lastSavedSubjectsRef.current = nextSubjects;
    lastSavedTheoriesRef.current = nextTheories;
    lastSavedCalculationsRef.current = nextCalculations;
    lastSavedAnkiCardsRef.current = nextAnkiCards;
    lastSavedSessionsRef.current = nextSessions;
    lastSavedMilestonesRef.current = nextMilestones;

    setSubjects(nextSubjects);
    setTheories(nextTheories);
    setCalculations(nextCalculations);
    setAnkiCards(nextAnkiCards);
    setSessions(nextSessions);
    setMilestones(nextMilestones);
  };

  // Boot: IndexedDB Hydration + Auth Listener (Supabase via Express) + Focus/Rollover Watchers
  useEffect(() => {
    let isMounted = true;

    const runIdbHydration = async () => {
      setSyncStatus('syncing');
      try {
        const restored = await StorageService.hydrateFromIndexedDB();
        isHydratedRef.current = true;
        if (isMounted) setIsStorageHydrated(true);
        if (isMounted && restored) {
          reloadStoresIntoState();
          window.dispatchEvent(new Event('tax_exam_sync_updated'));
        }

        // Legacy server sync only when NOT authenticated with Google (pullFromServer pushes automatically if server lags behind)
        if (!auth.currentUser) {
          const pullRes = await StorageService.pullFromServer(false);
          if (pullRes.updated && isMounted) {
            reloadStoresIntoState();
            window.dispatchEvent(new Event('tax_exam_sync_updated'));
          }
          if (isMounted) setSyncStatus('synced');
        }
      } catch {
        isHydratedRef.current = true;
        if (isMounted) {
          setIsStorageHydrated(true);
          if (!auth.currentUser) setSyncStatus('error');
        }
      }
    };

    const hydrationPromise = runIdbHydration();
    idbHydrationPromiseRef.current = hydrationPromise;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      authUserRef.current = user;
      if (isMounted) {
        setAuthUser(user);
        setAuthError(null);
      }

      if (!user) {
        resetSupabaseSyncCache();
        if (isMounted) setSyncStatus('idle');
        return;
      }

      // Always await local IndexedDB + LocalStorage rescue BEFORE merging with Supabase
      try {
        await hydrationPromise;
      } catch {}

      if (!isMounted) return;
      setSyncStatus('syncing');
      try {
        const updated = await hydrateAndMergeFromSupabase(user);
        let needsBulkMigrate = false;
        try {
          needsBulkMigrate =
            localStorage.getItem(`tax_exam_supabase_migrated_v1_${user.uid}`) !== 'true' ||
            localStorage.getItem('tax_exam_supabase_dirty') === 'true';
        } catch {}
        if (needsBulkMigrate) {
          await migrateLocalStateToSupabase(user, { verify: false });
        }
        lastSupabasePullRef.current = Date.now();
        if (!isMounted) return;
        if (updated) {
          reloadStoresIntoState();
          window.dispatchEvent(new Event('tax_exam_sync_updated'));
        }
        setSyncStatus('synced');
      } catch (err) {
        console.warn('Supabase initial sync error:', err);
        if (isMounted) setSyncStatus('error');
      }
    });

    const checkJstRollover = () => {
      const currentJst = getJSTDateString();
      if (currentJst !== lastJstDateRef.current) {
        lastJstDateRef.current = currentJst;
        StorageService.saveDailySnapshot(true);
        window.dispatchEvent(
          new CustomEvent('tax_exam_date_rollover', { detail: { date: currentJst } })
        );
      }
    };

    const handleFocusSync = async () => {
      checkJstRollover();
      const activeUser = authUserRef.current;
      if (activeUser) {
        if (document.visibilityState === 'hidden') return;
        const now = Date.now();
        if (now - lastSupabasePullRef.current < 30000) return;
        lastSupabasePullRef.current = now;
        try {
          await flushPendingSupabaseWrites(activeUser);
          const updated = await hydrateAndMergeFromSupabase(activeUser);
          if (updated && isMounted) {
            reloadStoresIntoState();
            window.dispatchEvent(new Event('tax_exam_sync_updated'));
            setSyncStatus('synced');
          }
        } catch {}
        return;
      }

      try {
        const res = await StorageService.pullFromServer(false);
        if (res.updated && isMounted) {
          reloadStoresIntoState();
          window.dispatchEvent(new Event('tax_exam_sync_updated'));
          setSyncStatus('synced');
        }
        if (res.needsPush) {
          await StorageService.pushToServer();
        }
      } catch {}
    };

    // Mirror granular Daily Menu & SRS mutations to Supabase via coalesced Express batching
    const handleLocalDailyMutation = (e: Event) => {
      const activeUser = authUserRef.current;
      if (!activeUser || getIsApplyingSupabaseRemoteUpdate()) return;
      const detail = (e as CustomEvent)?.detail;
      if (detail?.key && typeof detail.value === 'string') {
        scheduleSupabaseDailyMenuSync(activeUser, detail.key, detail.value, detail.updatedAt, 3000);
      }
    };

    const handleLocalSrsMutation = (e: Event) => {
      const activeUser = authUserRef.current;
      if (!activeUser || getIsApplyingSupabaseRemoteUpdate()) return;
      const detail = (e as CustomEvent)?.detail;
      const srsMap = detail?.data as Record<string, TheorySRSData> | undefined;
      if (!srsMap) return;
      const allTheories = StorageService.getTheories();
      Object.entries(srsMap).forEach(([theoryId, srsItem]) => {
        const matched = allTheories.find((t) => t.id === theoryId);
        if (matched && srsItem) {
          scheduleSupabaseTheorySync(activeUser, matched, srsItem, 3000);
        }
      });
    };

    const handleFlushOnLeave = () => {
      if (authUserRef.current && (document.visibilityState === 'hidden' || !document.hasFocus())) {
        flushPendingSupabaseWrites(authUserRef.current).catch(() => {});
      }
    };

    const handlePageHide = () => {
      if (authUserRef.current) {
        flushPendingSupabaseWrites(authUserRef.current).catch(() => {});
      }
    };

    const handleSaved = () => {
      if (isMounted) setSyncStatus('synced');
    };

    const rolloverInterval = setInterval(checkJstRollover, 30000);

    window.addEventListener('tax_exam_sync_saved', handleSaved);
    window.addEventListener('tax_exam_local_daily_mutation', handleLocalDailyMutation);
    window.addEventListener('tax_exam_local_srs_mutation', handleLocalSrsMutation);
    window.addEventListener('focus', handleFocusSync);
    window.addEventListener('pagehide', handlePageHide);
    document.addEventListener('visibilitychange', handleFocusSync);
    document.addEventListener('visibilitychange', handleFlushOnLeave);

    return () => {
      isMounted = false;
      unsubAuth();
      clearInterval(rolloverInterval);
      window.removeEventListener('tax_exam_sync_saved', handleSaved);
      window.removeEventListener('tax_exam_local_daily_mutation', handleLocalDailyMutation);
      window.removeEventListener('tax_exam_local_srs_mutation', handleLocalSrsMutation);
      window.removeEventListener('focus', handleFocusSync);
      window.removeEventListener('pagehide', handlePageHide);
      document.removeEventListener('visibilitychange', handleFocusSync);
      document.removeEventListener('visibilitychange', handleFlushOnLeave);
    };
  }, []);

  const handleSignInGoogle = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-blocked') {
        setAuthError('ポップアップがブロックされました。ブラウザのポップアップ許可をオンにしてお試しください。');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError('ログインがキャンセルされました。');
      } else {
        setAuthError('Googleログインに失敗しました。通信状況をご確認のうえ再度お試しください。');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOutGoogle = async () => {
    try {
      await signOutFromGoogle();
      setAuthError(null);
    } catch {
      setAuthError('ログアウト処理に失敗しました。');
    }
  };

  // Manual Instant Sync Trigger (Supabase)
  const handleSyncNow = async () => {
    const activeUser = authUserRef.current;
    setSyncStatus('syncing');
    try {
      if (activeUser) {
        await flushPendingSupabaseWrites(activeUser);
        await hydrateAndMergeFromSupabase(activeUser);
        const res = await migrateLocalStateToSupabase(activeUser);
        lastSupabasePullRef.current = Date.now();
        reloadStoresIntoState();
        window.dispatchEvent(new Event('tax_exam_sync_updated'));
        setSyncStatus(res.ok ? 'synced' : 'error');
      } else {
        await StorageService.pushToServer();
        const pullRes = await StorageService.pullFromServer(false);
        if (pullRes.updated) {
          reloadStoresIntoState();
          window.dispatchEvent(new Event('tax_exam_sync_updated'));
        }
        setSyncStatus('synced');
      }
    } catch {
      setSyncStatus('error');
    }
  };

  // Sync state to LocalStorage ONLY AFTER initial IndexedDB hydration completes (and skip already-saved references)
  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedSubjectsRef.current === subjects) return;
    lastSavedSubjectsRef.current = subjects;
    StorageService.saveSubjects(subjects);
  }, [subjects]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedTheoriesRef.current === theories) return;
    lastSavedTheoriesRef.current = theories;
    StorageService.saveTheories(theories);
  }, [theories]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedCalculationsRef.current === calculations) return;
    lastSavedCalculationsRef.current = calculations;
    StorageService.saveCalculations(calculations);
    if (authUserRef.current) return;
    const timer = setTimeout(() => {
      if (!authUserRef.current) StorageService.pushToServer().catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [calculations]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedAnkiCardsRef.current === ankiCards) return;
    lastSavedAnkiCardsRef.current = ankiCards;
    StorageService.saveAnkiCards(ankiCards);
  }, [ankiCards]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedSessionsRef.current === sessions) return;
    lastSavedSessionsRef.current = sessions;
    StorageService.saveSessions(sessions);
    if (authUserRef.current) return;
    const timer = setTimeout(() => {
      if (!authUserRef.current) StorageService.pushToServer().catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [sessions]);

  useEffect(() => {
    if (!isHydratedRef.current) return;
    if (lastSavedMilestonesRef.current === milestones) return;
    lastSavedMilestonesRef.current = milestones;
    StorageService.saveMilestones(milestones);
    if (authUserRef.current) return;
    const timer = setTimeout(() => {
      if (!authUserRef.current) StorageService.pushToServer().catch(() => {});
    }, 1500);
    return () => clearTimeout(timer);
  }, [milestones]);

  const handleUpdateMilestones = useCallback((updated: MonthlyMilestone[]) => {
    lastSavedMilestonesRef.current = updated;
    setMilestones(updated);
    StorageService.saveMilestones(updated);
    if (authUserRef.current) {
      updated.forEach((m) => scheduleSupabaseMilestoneSync(authUserRef.current!, m, 3000));
    }
  }, []);

  // Total Study Hours (memoized)
  const totalHours = useMemo(() => {
    const totalMinutes = sessions.reduce((acc, s) => acc + (s.minutes > 0 ? s.minutes : 0), 0);
    const sessionHours = Math.round((totalMinutes / 60) * 10) / 10;
    const subjectSumHours = Math.round(subjects.reduce((acc, s) => acc + (s.currentHours || 0), 0) * 10) / 10;
    return Math.max(sessionHours, subjectSumHours);
  }, [sessions, subjects]);

  // Streak calculation (memoized)
  const streakDays = useMemo(() => {
    const activeSessions = sessions.filter((s) => s.minutes > 0);
    if (activeSessions.length === 0) return 1;
    const uniqueDates = new Set(activeSessions.map((s) => s.date));
    const today = getJSTDateString();

    let streak = 0;
    const startOffset = uniqueDates.has(today) ? 0 : 1;

    for (let i = startOffset; i < 365; i++) {
      const dateStr = addDaysJST(today, -i);
      if (uniqueDates.has(dateStr)) {
        streak++;
      } else {
        break;
      }
    }
    return Math.max(1, streak);
  }, [sessions]);

  // Handle study time record (synchronously persisted to LocalStorage + IDB + Snapshot + Supabase)
  const handleRecordStudyTime = useCallback((
    subjectId: SubjectId,
    minutes: number,
    notes: string,
    type: StudySession['type'] = 'theory'
  ) => {
    const newSession: StudySession = {
      id: 'ses-' + Date.now(),
      date: getJSTDateString(),
      subjectId,
      minutes,
      type,
      notes,
    };
    const nextSessions = [newSession, ...StorageService.getSessions()];
    lastSavedSessionsRef.current = nextSessions;
    StorageService.saveSessions(nextSessions);
    setSessions(nextSessions);

    const nextSubjects = StorageService.getSubjects().map((s) => {
      if (s.id === subjectId) {
        const currentTotal = Math.round(((s.currentHours * 60 + minutes) / 60) * 10) / 10;
        return { ...s, currentHours: currentTotal };
      }
      return s;
    });
    lastSavedSubjectsRef.current = nextSubjects;
    StorageService.saveSubjects(nextSubjects);
    setSubjects(nextSubjects);

    StorageService.setLocalTimestamp(Date.now());
    StorageService.saveDailySnapshot(false);
    if (authUserRef.current) {
      syncSupabaseSessionAndProfileNow(authUserRef.current, newSession, nextSubjects).catch(() => {});
    } else {
      StorageService.pushToServer().catch(() => {});
    }
  }, []);

  // Live incremental checkpoint & finalization for AutoStudyTracker (upserts deterministic session ID)
  const handleUpsertAutoSession = useCallback((
    sessionRunId: string,
    subjectId: SubjectId,
    totalMinutes: number,
    notes: string,
    type: StudySession['type'] = 'theory',
    forceCloudSync: boolean = false
  ) => {
    const cleanRunId = String(sessionRunId || Date.now()).replace(/[^a-zA-Z0-9_\-]/g, '');
    const sesId = `ses-auto-${cleanRunId}`;
    const currentSessions = StorageService.getSessions();
    const existingIdx = currentSessions.findIndex((s) => s.id === sesId);
    const existing = existingIdx >= 0 ? currentSessions[existingIdx] : null;
    const prevMinutes = existing ? existing.minutes : 0;
    const clampedMinutes = Math.min(1440, Math.max(prevMinutes, Math.round(totalMinutes)));
    if (clampedMinutes <= 0) return;

    const deltaMinutes = clampedMinutes - prevMinutes;
    const upsertedSession: StudySession = {
      id: sesId,
      date: existing?.date || getJSTDateString(),
      subjectId: existing?.subjectId || subjectId,
      minutes: clampedMinutes,
      type,
      notes,
    };

    const nextSessions =
      existingIdx >= 0
        ? currentSessions.map((s, idx) => (idx === existingIdx ? upsertedSession : s))
        : [upsertedSession, ...currentSessions];

    lastSavedSessionsRef.current = nextSessions;
    StorageService.saveSessions(nextSessions);
    setSessions(nextSessions);

    const targetSubId = upsertedSession.subjectId;
    const nextSubjects = StorageService.getSubjects().map((s) => {
      if (s.id === targetSubId && deltaMinutes > 0) {
        const currentTotal = Math.round(((s.currentHours * 60 + deltaMinutes) / 60) * 10) / 10;
        return { ...s, currentHours: currentTotal };
      }
      return s;
    });
    lastSavedSubjectsRef.current = nextSubjects;
    StorageService.saveSubjects(nextSubjects);
    setSubjects(nextSubjects);

    StorageService.setLocalTimestamp(Date.now());
    StorageService.saveDailySnapshot(forceCloudSync);
    if (authUserRef.current) {
      const prevCloudMins = lastCloudAutoMinsRef.current.get(sesId) || 0;
      const shouldSyncCloud =
        forceCloudSync || prevCloudMins === 0 || clampedMinutes - prevCloudMins >= 5;
      if (shouldSyncCloud) {
        lastCloudAutoMinsRef.current.set(sesId, clampedMinutes);
        syncSupabaseSessionAndProfileNow(authUserRef.current, upsertedSession, nextSubjects).catch(
          () => {}
        );
      }
    } else {
      StorageService.pushToServer().catch(() => {});
    }
  }, []);

  // Theory update handler - single persist via useEffect + batch sync to Supabase
  const handleUpdateTheory = useCallback((updated: TheoryItem) => {
    setTheories((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    if (authUserRef.current) {
      scheduleSupabaseTheorySync(authUserRef.current, updated, undefined, 3000);
    } else {
      if (unauthPushTimerRef.current) clearTimeout(unauthPushTimerRef.current);
      unauthPushTimerRef.current = setTimeout(() => {
        unauthPushTimerRef.current = null;
        if (!authUserRef.current) StorageService.pushToServer().catch(() => {});
      }, 1500);
    }
  }, []);

  // Calculation update & add handlers
  const handleUpdateCalculation = useCallback((updated: CalculationItem) => {
    const stamped: CalculationItem = { ...updated, updatedAt: Date.now() };
    setCalculations((prev) => prev.map((c) => (c.id === stamped.id ? stamped : c)));
    if (authUserRef.current) {
      scheduleSupabaseCalculationSync(authUserRef.current, stamped, 3000);
    }
  }, []);

  const handleAddCalculation = useCallback((newItem: CalculationItem) => {
    const stamped: CalculationItem = { ...newItem, updatedAt: Date.now() };
    setCalculations((prev) => [stamped, ...prev]);
    if (authUserRef.current) {
      scheduleSupabaseCalculationSync(authUserRef.current, stamped, 3000);
    }
  }, []);

  // Anki cards update & add handlers
  const handleAddAnkiCards = useCallback((newCards: AnkiCard[]) => {
    const stamped = newCards.map((c) => ({ ...c, updatedAt: Date.now() }));
    setAnkiCards((prev) => [...stamped, ...prev]);
    if (authUserRef.current) {
      stamped.forEach((c) => scheduleSupabaseAnkiCardSync(authUserRef.current!, c, 3000));
    }
  }, []);

  const handleUpdateAnkiCard = useCallback((updated: AnkiCard) => {
    const stamped: AnkiCard = { ...updated, updatedAt: Date.now() };
    setAnkiCards((prev) => prev.map((c) => (c.id === stamped.id ? stamped : c)));
    if (authUserRef.current) {
      scheduleSupabaseAnkiCardSync(authUserRef.current, stamped, 3000);
    }
  }, []);

  const handleBatchUpsertAnkiCards = useCallback((updatedCards: AnkiCard[]) => {
    const now = Date.now();
    const stamped = updatedCards.map((c) => ({ ...c, updatedAt: now }));
    const updatedMap = new Map(stamped.map((c) => [c.id, c]));
    setAnkiCards((prev) => {
      const next = prev.map((c) => updatedMap.get(c.id) || c);
      stamped.forEach((c) => {
        if (!prev.some((p) => p.id === c.id)) next.unshift(c);
      });
      return next;
    });
    if (authUserRef.current) {
      stamped.forEach((c) => scheduleSupabaseAnkiCardSync(authUserRef.current!, c, 3000));
    }
  }, []);

  // Idempotent historical backfill: sync past 計算Muscle+ person/exam solves & reflections to per-person Anki cards
  useEffect(() => {
    if (!isStorageHydrated || calculations.length === 0 || ankiCards.length === 0) return;

    let sig = `${ankiCards.length}|`;
    for (let i = 0; i < calculations.length; i++) {
      const c = calculations[i];
      if (!c.id.startsWith('res-past-') && !c.id.startsWith('res-sim-')) continue;
      const logs = c.logs || [];
      sig += `${c.id}:${logs.length}:${logs[0]?.id || ''};`;
    }
    if (lastCalcBackfillSigRef.current === sig) return;
    lastCalcBackfillSigRef.current = sig;

    let cancelled = false;
    const timer = setTimeout(() => {
      import('./utils/calcAnkiSync')
        .then(({ backfillCalcHistoryToAnkiCards }) => {
          if (cancelled) return;
          const synced = backfillCalcHistoryToAnkiCards({
            calculations,
            ankiCards,
          });
          if (synced.newReviewLogs.length > 0) {
            StorageService.appendAnkiReviewLogs(synced.newReviewLogs);
          }
          if (synced.updatedCards.length > 0) {
            handleBatchUpsertAnkiCards(synced.updatedCards);
          }
        })
        .catch(() => {});
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [isStorageHydrated, calculations, ankiCards, handleBatchUpsertAnkiCards]);

  // Restore state callback (after JSON backup import or manual restore)
  const handleRestoreData = useCallback(() => {
    reloadStoresIntoState();
    window.dispatchEvent(new Event('tax_exam_sync_updated'));
    if (authUserRef.current) {
      setSyncStatus('syncing');
      migrateLocalStateToSupabase(authUserRef.current, { verify: false })
        .then((res) => setSyncStatus(res.ok ? 'synced' : 'error'))
        .catch(() => setSyncStatus('error'));
    }
  }, []);

  const handleJumpToTheory = useCallback(
    (
      theoryId?: string,
      level?: number,
      viewFormat?: string,
      returnToMistake?: { view: 'dashboard' | 'notes'; label?: string }
    ) => {
      setJumpTheoryTarget({ theoryId, level, focusWeak: true, viewFormat, ts: Date.now() });
      setMistakeReturnContext(returnToMistake || null);
      setCurrentTab('theory');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleReturnToMistakeNote = useCallback(() => {
    const view = mistakeReturnContext?.view === 'notes' ? '__mistake_notes__' : '__mistake_dashboard__';
    setMistakeReturnContext(null);
    setJumpCalcTarget({ id: view, ts: Date.now() });
    setCurrentTab('calc');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [mistakeReturnContext]);

  const handleJumpToCalculation = useCallback((calcId?: string) => {
    setMistakeReturnContext(null);
    setJumpCalcTarget({ id: calcId, ts: Date.now() });
    setCurrentTab('calc');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToAnki = useCallback((target?: CheatSheetAnkiJumpTarget) => {
    if (target) {
      setJumpAnkiTarget({ ...target, ts: Date.now() });
    }
    setCurrentTab('anki');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateToRoadmap = useCallback(() => {
    setCurrentTab('roadmap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToAnkiRoot = useCallback(() => {
    handleJumpToAnki();
  }, [handleJumpToAnki]);

  const handleJumpToCalcCheatSheet = useCallback(() => {
    handleJumpToCalculation('__cheat_sheet__');
  }, [handleJumpToCalculation]);

  const handleJumpToRetirementMuscle = useCallback(() => {
    handleJumpToCalculation('__retirement_muscle__');
  }, [handleJumpToCalculation]);

  const handleOpenQuickLog = useCallback(() => {
    setIsQuickLogOpen(true);
  }, []);

  const handleExportBackup = useCallback(() => StorageService.exportBackup(), []);

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col font-sans pb-20 md:pb-6">
      {/* Universal Top Header */}
      <Header
        subjects={subjects}
        totalHours={totalHours}
        streakDays={streakDays}
        onOpenQuickLog={handleOpenQuickLog}
        onExportBackup={handleExportBackup}
        syncStatus={syncStatus}
        onSyncNow={handleSyncNow}
        authUser={authUser}
        authLoading={authLoading}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 md:p-6 transition-all">
        <AutoStudyTracker
          currentTab={currentTab}
          onSaveSession={handleRecordStudyTime}
          onUpsertAutoSession={handleUpsertAutoSession}
        />

        {currentTab === 'theory' && (
          <TheoryTrainingView
            theories={theories}
            milestones={milestones}
            ankiCards={ankiCards}
            calculations={calculations}
            initialJumpTarget={jumpTheoryTarget}
            mistakeReturnContext={mistakeReturnContext}
            onReturnToMistakeNote={mistakeReturnContext ? handleReturnToMistakeNote : undefined}
            onUpdateTheory={handleUpdateTheory}
            onUpdateAnkiCard={handleUpdateAnkiCard}
            onUpdateCalculation={handleUpdateCalculation}
            onRecordStudyTime={handleRecordStudyTime}
            onNavigateToRoadmap={handleNavigateToRoadmap}
            onJumpToCalculation={handleJumpToCalculation}
            onJumpToAnki={handleJumpToAnkiRoot}
            onJumpToCalcCheatSheet={handleJumpToCalcCheatSheet}
            onJumpToRetirementMuscle={handleJumpToRetirementMuscle}
          />
        )}

        <Suspense
          fallback={
            <div className="py-12 text-center text-xs font-bold text-slate-400">
              読み込み中...
            </div>
          }
        >
          {currentTab === 'calc' && (
            <CalculationSpeedView
              calculations={calculations}
              theories={theories}
              ankiCards={ankiCards}
              initialCalcId={jumpCalcTarget?.id}
              initialCalcTs={jumpCalcTarget?.ts}
              onUpdateCalculation={handleUpdateCalculation}
              onAddCalculation={handleAddCalculation}
              onAddAnkiCards={handleAddAnkiCards}
              onUpdateAnkiCard={handleUpdateAnkiCard}
              onBatchUpsertAnkiCards={handleBatchUpsertAnkiCards}
              onJumpToAnki={handleJumpToAnki}
              onJumpToTheory={handleJumpToTheory}
              onRecordStudyTime={handleRecordStudyTime}
            />
          )}

          {currentTab === 'roadmap' && (
            <RoadmapView
              subjects={subjects}
              sessions={sessions}
              theories={theories}
              calculations={calculations}
              ankiCards={ankiCards}
              milestones={milestones}
              streakDays={streakDays}
              onUpdateMilestones={handleUpdateMilestones}
              onOpenQuickLog={handleOpenQuickLog}
              onRestoreData={handleRestoreData}
              onJumpToTheory={handleJumpToTheory}
              onJumpToCalculation={handleJumpToCalculation}
              onJumpToAnki={handleJumpToAnkiRoot}
              authUser={authUser}
              authLoading={authLoading}
              authError={authError}
              syncStatus={syncStatus}
              onSignInGoogle={handleSignInGoogle}
              onSignOutGoogle={handleSignOutGoogle}
              onSyncNow={handleSyncNow}
            />
          )}

          {currentTab === 'anki' && (
            <CustomAnkiStudio
              ankiCards={ankiCards}
              theories={theories}
              initialJumpTarget={jumpAnkiTarget}
              onAddAnkiCards={handleAddAnkiCards}
              onUpdateAnkiCard={handleUpdateAnkiCard}
              onBatchUpsertAnkiCards={handleBatchUpsertAnkiCards}
              onJumpToCalcCheatSheet={handleJumpToCalcCheatSheet}
              onJumpToRetirementMuscle={handleJumpToRetirementMuscle}
              onRecordStudyTime={handleRecordStudyTime}
            />
          )}

          {currentTab === 'heatmap' && (
            <HeatmapHubView
              subjects={subjects}
              sessions={sessions}
              theories={theories}
              ankiCards={ankiCards}
              onJumpToTheory={handleJumpToTheory}
              onOpenQuickLog={handleOpenQuickLog}
            />
          )}
        </Suspense>
      </main>

      {/* Mobile-First Sticky Bottom Navigation */}
      <BottomNav currentTab={currentTab} onSelectTab={setCurrentTab} />

      {/* Quick Study Session Modal */}
      <QuickLogModal
        isOpen={isQuickLogOpen}
        onClose={() => setIsQuickLogOpen(false)}
        onSaveSession={(ses) => {
          const nextSessions = [ses, ...StorageService.getSessions()];
          lastSavedSessionsRef.current = nextSessions;
          StorageService.saveSessions(nextSessions);
          setSessions(nextSessions);

          const nextSubjects = StorageService.getSubjects().map((s) => {
            if (s.id === ses.subjectId) {
              const currentTotal = Math.round(((s.currentHours * 60 + ses.minutes) / 60) * 10) / 10;
              return { ...s, currentHours: currentTotal };
            }
            return s;
          });
          lastSavedSubjectsRef.current = nextSubjects;
          StorageService.saveSubjects(nextSubjects);
          setSubjects(nextSubjects);

          StorageService.setLocalTimestamp(Date.now());
          StorageService.saveDailySnapshot(false);
          window.dispatchEvent(
            new CustomEvent('tax_exam_manual_session_logged', {
              detail: { minutes: ses.minutes },
            })
          );
          if (authUserRef.current) {
            syncSupabaseSessionAndProfileNow(authUserRef.current, ses, nextSubjects).catch(() => {});
          } else {
            StorageService.pushToServer().catch(() => {});
          }
        }}
      />
    </div>
  );
}
