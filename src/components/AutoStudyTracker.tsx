import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, Square, Clock, Infinity as InfinityIcon } from 'lucide-react';
import { SubjectId, StudySession } from '../types';
import { formatTimeDigital } from '../utils/confetti';
import { SUBJECT_NAMES } from '../utils/analytics';
import {
  AutoTrackerState,
  StorageService,
  pickNewerAutoTrackerState,
} from '../services/storage';

interface AutoStudyTrackerProps {
  currentTab: 'theory' | 'calc' | 'roadmap' | 'anki' | 'heatmap';
  onSaveSession: (
    subjectId: SubjectId,
    minutes: number,
    notes: string,
    type: StudySession['type']
  ) => void;
  onUpsertAutoSession?: (
    sessionRunId: string,
    subjectId: SubjectId,
    totalMinutes: number,
    notes: string,
    type: StudySession['type'],
    forceCloudSync?: boolean
  ) => void;
}

const INACTIVITY_PAUSE_SECONDS = 300; // 5 minutes inactivity auto-pause

function makeRunId(now: number = Date.now()): string {
  return `r${now}-${Math.random().toString(36).slice(2, 6)}`;
}

function createInitialState(): AutoTrackerState {
  const saved = StorageService.getAutoTrackerStateSync();
  const now = Date.now();
  if (saved && (saved.elapsedSeconds > 0 || (saved.isRunning && !saved.isManualPaused))) {
    let recoveredElapsed = saved.elapsedSeconds;
    let recoveredRunning = false;
    let recoveredPauseReason: string | null = null;

    // Catch up elapsed wall-clock seconds if timer was actively running across quick reload/restart
    if (saved.isRunning && !saved.isManualPaused) {
      const gapMs = Math.max(0, now - (saved.lastTickAt || saved.updatedAt || now));
      if (saved.keepRunningMode) {
        const catchupSec = Math.max(0, Math.floor((now - (saved.lastTickAt || now)) / 1000));
        recoveredElapsed += catchupSec;
        recoveredRunning = true;
      } else {
        const idleDeadlineMs = (saved.lastActiveAt || now) + INACTIVITY_PAUSE_SECONDS * 1000;
        const effectiveEndMs = Math.min(now, idleDeadlineMs);
        const catchupSec = Math.max(0, Math.floor((effectiveEndMs - (saved.lastTickAt || now)) / 1000));
        recoveredElapsed += catchupSec;
        if (gapMs < INACTIVITY_PAUSE_SECONDS * 1000 && now < idleDeadlineMs) {
          recoveredRunning = true;
        } else {
          recoveredPauseReason = '5分間無操作のため自動一時停止';
        }
      }
    }

    return {
      ...saved,
      elapsedSeconds: recoveredElapsed,
      isRunning: recoveredRunning,
      keepRunningMode: Boolean(saved.keepRunningMode),
      lastTickAt: now,
      updatedAt: now,
      ...(recoveredPauseReason ? { isManualPaused: false } : {}),
    };
  }

  return {
    sessionRunId: makeRunId(now),
    elapsedSeconds: 0,
    committedMinutes: 0,
    subjectId: saved?.subjectId || 'resident',
    activityType: saved?.activityType || 'theory',
    isRunning: false,
    isManualPaused: false,
    keepRunningMode: Boolean(saved?.keepRunningMode),
    startedAt: now,
    lastActiveAt: now,
    lastTickAt: now,
    updatedAt: saved?.updatedAt || 0,
    ...(saved?.resetAt ? { resetAt: saved.resetAt } : {}),
  };
}

const AutoTrackerClockReadout: React.FC<{
  elapsedRef: React.MutableRefObject<number>;
  subscribe: (listener: (seconds: number) => void) => () => void;
}> = React.memo(({ elapsedRef, subscribe }) => {
  const [displaySeconds, setDisplaySeconds] = useState<number>(() => elapsedRef.current);

  useEffect(() => {
    setDisplaySeconds(elapsedRef.current);
    return subscribe((sec) => setDisplaySeconds(sec));
  }, [elapsedRef, subscribe]);

  return (
    <div className="font-mono text-base sm:text-lg font-extrabold text-white tabular-nums tracking-wider px-2">
      {formatTimeDigital(displaySeconds)}
    </div>
  );
});

export const AutoStudyTracker: React.FC<AutoStudyTrackerProps> = React.memo(({
  currentTab,
  onSaveSession,
  onUpsertAutoSession,
}) => {
  const initialRef = useRef<AutoTrackerState | null>(null);
  if (!initialRef.current) {
    initialRef.current = createInitialState();
  }
  const initial = initialRef.current;

  const [hasElapsed, setHasElapsed] = useState<boolean>(initial.elapsedSeconds > 0);
  const [committedMinutes, setCommittedMinutes] = useState<number>(initial.committedMinutes);
  const [subjectId, setSubjectId] = useState<SubjectId>(initial.subjectId);
  const [activityType, setActivityType] = useState<StudySession['type']>(initial.activityType);
  const [isRunning, setIsRunning] = useState<boolean>(initial.isRunning);
  const [keepRunningMode, setKeepRunningMode] = useState<boolean>(Boolean(initial.keepRunningMode));
  const [pauseReason, setPauseReason] = useState<string | null>(
    initial.elapsedSeconds > 0 && !initial.isRunning ? '前回タイマー自動復元（再開待機中）' : null
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const sessionRunIdRef = useRef<string>(initial.sessionRunId);
  const startedAtRef = useRef<number>(initial.startedAt);
  const lastInteractionRef = useRef<number>(initial.lastActiveAt || Date.now());
  const lastTickAtRef = useRef<number>(initial.lastTickAt || Date.now());
  const isManualPausedRef = useRef<boolean>(Boolean(initial.isManualPaused));
  const keepRunningModeRef = useRef<boolean>(Boolean(initial.keepRunningMode));
  const elapsedRef = useRef<number>(initial.elapsedSeconds);
  const committedMinutesRef = useRef<number>(initial.committedMinutes);
  const subjectRef = useRef<SubjectId>(initial.subjectId);
  const activityRef = useRef<StudySession['type']>(initial.activityType);
  const isRunningRef = useRef<boolean>(initial.isRunning);
  const resetAtRef = useRef<number | undefined>(initial.resetAt);
  const clockListenersRef = useRef<Set<(seconds: number) => void>>(new Set());

  const subscribeClock = useCallback((listener: (seconds: number) => void) => {
    clockListenersRef.current.add(listener);
    return () => {
      clockListenersRef.current.delete(listener);
    };
  }, []);

  const isStudyTab = currentTab === 'theory' || currentTab === 'calc' || currentTab === 'anki';

  const getTypeLabel = useCallback((type: StudySession['type']) => {
    if (type === 'calc') return '計算演習';
    if (type === 'anki') return 'Anki暗記';
    return '理論演習';
  }, []);

  const lastPersistedSecRef = useRef<number>(initial.elapsedSeconds);

  const persistSnapshot = useCallback(
    (overrides: Partial<AutoTrackerState> = {}, forceIdb: boolean = false) => {
      const now = Date.now();
      const nextElapsed = overrides.elapsedSeconds ?? elapsedRef.current;
      const nextCommitted = overrides.committedMinutes ?? committedMinutesRef.current;
      const nextReset = overrides.resetAt ?? resetAtRef.current;

      const snapshot: AutoTrackerState = {
        sessionRunId: overrides.sessionRunId ?? sessionRunIdRef.current,
        elapsedSeconds: nextElapsed,
        committedMinutes: nextCommitted,
        subjectId: overrides.subjectId ?? subjectRef.current,
        activityType: overrides.activityType ?? activityRef.current,
        isRunning: overrides.isRunning ?? isRunningRef.current,
        isManualPaused: overrides.isManualPaused ?? isManualPausedRef.current,
        keepRunningMode: overrides.keepRunningMode ?? keepRunningModeRef.current,
        startedAt: overrides.startedAt ?? startedAtRef.current,
        lastActiveAt: overrides.lastActiveAt ?? lastInteractionRef.current,
        lastTickAt: overrides.lastTickAt ?? lastTickAtRef.current,
        updatedAt: overrides.updatedAt ?? now,
        ...(nextReset ? { resetAt: nextReset } : {}),
      };

      if (nextElapsed > 0 || (nextReset && nextReset > 0) || overrides.keepRunningMode !== undefined) {
        lastPersistedSecRef.current = nextElapsed;
        StorageService.saveAutoTrackerState(snapshot, forceIdb);
      }
    },
    []
  );

  // Live auto-checkpoint whenever a full new minute completes (protects against crash/restart!)
  const commitCompletedMinutesIfNeeded = useCallback(
    (sec: number, sub: SubjectId, act: StudySession['type']) => {
      const completedMins = Math.floor(sec / 60);
      if (completedMins > committedMinutesRef.current && completedMins >= 1) {
        committedMinutesRef.current = completedMins;
        setCommittedMinutes(completedMins);
        const note = `自動追尾タイマー記録（${getTypeLabel(act)}）`;
        if (onUpsertAutoSession) {
          onUpsertAutoSession(sessionRunIdRef.current, sub, completedMins, note, act, false);
        }
        persistSnapshot({ elapsedSeconds: sec, committedMinutes: completedMins }, true);
      }
    },
    [getTypeLabel, onUpsertAutoSession, persistSnapshot]
  );

  // Sync refs with React state (only fires on state changes, NOT every second!)
  useEffect(() => {
    committedMinutesRef.current = committedMinutes;
    subjectRef.current = subjectId;
    activityRef.current = activityType;
    isRunningRef.current = isRunning;
  }, [committedMinutes, subjectId, activityType, isRunning]);

  const applyElapsedSeconds = useCallback(
    (nextSec: number, checkPersistAndCommit: boolean = true) => {
      const clamped = Math.max(0, nextSec);
      elapsedRef.current = clamped;
      setHasElapsed((prev) => (prev !== (clamped > 0) ? clamped > 0 : prev));
      clockListenersRef.current.forEach((listener) => listener(clamped));
      if (checkPersistAndCommit && clamped > 0) {
        if (clamped - lastPersistedSecRef.current >= 15 || clamped < lastPersistedSecRef.current) {
          persistSnapshot({ elapsedSeconds: clamped }, false);
        }
        commitCompletedMinutesIfNeeded(clamped, subjectRef.current, activityRef.current);
      }
    },
    [persistSnapshot, commitCompletedMinutesIfNeeded]
  );

  // Initial minute commit check on mount if recovered >= 60s
  useEffect(() => {
    if (elapsedRef.current > 0) {
      commitCompletedMinutesIfNeeded(elapsedRef.current, subjectRef.current, activityRef.current);
    }
  }, [commitCompletedMinutesIfNeeded]);

  // Recover higher/newer timer state asynchronously from IndexedDB (e.g., if LocalStorage was wiped after dev-server restart)
  useEffect(() => {
    let mounted = true;
    const tryRecoverFromIDB = async () => {
      const best = await StorageService.getBestAutoTrackerStateAsync();
      if (!mounted || !best) return;

      const currentSnap: AutoTrackerState = {
        sessionRunId: sessionRunIdRef.current,
        elapsedSeconds: elapsedRef.current,
        committedMinutes: committedMinutesRef.current,
        subjectId: subjectRef.current,
        activityType: activityRef.current,
        isRunning: isRunningRef.current,
        isManualPaused: isManualPausedRef.current,
        keepRunningMode: keepRunningModeRef.current,
        startedAt: startedAtRef.current,
        lastActiveAt: lastInteractionRef.current,
        lastTickAt: lastTickAtRef.current,
        updatedAt: elapsedRef.current > 0 ? Date.now() : 0,
        ...(resetAtRef.current ? { resetAt: resetAtRef.current } : {}),
      };

      const winner = pickNewerAutoTrackerState(currentSnap, best);
      if (!winner) return;

      if (winner.elapsedSeconds > elapsedRef.current) {
        const now = Date.now();
        let restoredSec = winner.elapsedSeconds;
        let shouldRun = false;
        const winnerKeepRunning = Boolean(winner.keepRunningMode);
        if (winner.isRunning && !winner.isManualPaused) {
          if (winnerKeepRunning) {
            restoredSec += Math.max(0, Math.floor((now - (winner.lastTickAt || now)) / 1000));
            shouldRun = true;
          } else {
            const idleDeadline = (winner.lastActiveAt || now) + INACTIVITY_PAUSE_SECONDS * 1000;
            const endMs = Math.min(now, idleDeadline);
            restoredSec += Math.max(0, Math.floor((endMs - (winner.lastTickAt || now)) / 1000));
            shouldRun = now < idleDeadline;
          }
        }

        sessionRunIdRef.current = winner.sessionRunId;
        startedAtRef.current = winner.startedAt || now;
        lastInteractionRef.current = Math.max(lastInteractionRef.current, winner.lastActiveAt || now);
        lastTickAtRef.current = now;
        isManualPausedRef.current = Boolean(winner.isManualPaused);
        keepRunningModeRef.current = winnerKeepRunning;
        committedMinutesRef.current = winner.committedMinutes || 0;
        resetAtRef.current = winner.resetAt;

        setSubjectId(winner.subjectId);
        setActivityType(winner.activityType);
        applyElapsedSeconds(restoredSec, true);
        setCommittedMinutes(winner.committedMinutes || 0);
        setKeepRunningMode(winnerKeepRunning);
        setIsRunning(shouldRun);
        setPauseReason(shouldRun ? null : '前回タイマー自動復元（再開待機中）');
        setSavedNotice(`前回の計測 ${formatTimeDigital(restoredSec)} を自動復元しました`);
        setTimeout(() => setSavedNotice(null), 4500);
      }
    };

    tryRecoverFromIDB();
    window.addEventListener('tax_exam_sync_updated', tryRecoverFromIDB);
    return () => {
      mounted = false;
      window.removeEventListener('tax_exam_sync_updated', tryRecoverFromIDB);
    };
  }, [applyElapsedSeconds]);

  // Sync detected activity type when user switches tabs
  useEffect(() => {
    if (currentTab === 'theory') setActivityType('theory');
    else if (currentTab === 'calc') setActivityType('calc');
    else if (currentTab === 'anki') setActivityType('anki');
  }, [currentTab]);

  // Listen to study activity, manual session logs, and page lifecycle events for synchronous flushing
  useEffect(() => {
    const markActivity = (e?: Event) => {
      const now = Date.now();
      const isExplicitStudyEvent = e?.type === 'tax_exam_study_activity';

      if (!isExplicitStudyEvent && isRunningRef.current && now - lastInteractionRef.current < 1000) {
        return;
      }

      const detail = (e as CustomEvent)?.detail;
      if (detail?.subjectId && detail.subjectId !== subjectRef.current) {
        if (committedMinutesRef.current === 0) {
          setSubjectId(detail.subjectId);
        }
      }
      if (detail?.type && detail.type !== activityRef.current) {
        setActivityType(detail.type);
      }

      lastInteractionRef.current = now;

      if ((isStudyTab || isExplicitStudyEvent) && !isManualPausedRef.current) {
        if (!isRunningRef.current) {
          lastTickAtRef.current = now;
          setIsRunning(true);
          setPauseReason(null);
        }
      }
    };

    const handleManualLogged = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      const loggedMinutes = Number(detail?.minutes) || 0;
      if (loggedMinutes > 0 && elapsedRef.current > 0) {
        // Deduct only from uncommitted seconds so auto-checkpointed minutes are never corrupted
        const floorSeconds = committedMinutesRef.current * 60;
        applyElapsedSeconds(Math.max(floorSeconds, elapsedRef.current - loggedMinutes * 60), false);
      }
    };

    const flushBeforeHideOrUnload = () => {
      const now = Date.now();
      let nextElapsed = elapsedRef.current;
      if (isRunningRef.current) {
        const idleDeadline = lastInteractionRef.current + INACTIVITY_PAUSE_SECONDS * 1000;
        const effectiveEnd = keepRunningModeRef.current ? now : Math.min(now, idleDeadline);
        const delta = Math.max(0, Math.floor((effectiveEnd - lastTickAtRef.current) / 1000));
        if (delta > 0) {
          nextElapsed += delta;
          lastTickAtRef.current = effectiveEnd;
          applyElapsedSeconds(nextElapsed, false);
        }
      }
      commitCompletedMinutesIfNeeded(nextElapsed, subjectRef.current, activityRef.current);
      persistSnapshot({ elapsedSeconds: nextElapsed, lastTickAt: lastTickAtRef.current, updatedAt: now }, true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushBeforeHideOrUnload();
      } else if (document.visibilityState === 'visible' && isRunningRef.current) {
        const now = Date.now();
        if (keepRunningModeRef.current) {
          const delta = Math.max(0, Math.floor((now - lastTickAtRef.current) / 1000));
          lastTickAtRef.current = now;
          if (delta > 0) {
            applyElapsedSeconds(elapsedRef.current + delta, true);
          }
        } else {
          const idleDeadline = lastInteractionRef.current + INACTIVITY_PAUSE_SECONDS * 1000;
          const effectiveEnd = Math.min(now, idleDeadline);
          const delta = Math.max(0, Math.floor((effectiveEnd - lastTickAtRef.current) / 1000));
          if (delta > 0) {
            lastTickAtRef.current = effectiveEnd;
            applyElapsedSeconds(elapsedRef.current + delta, true);
          }
          if (now >= idleDeadline) {
            setIsRunning(false);
            setPauseReason('5分間無操作のため自動一時停止');
          } else {
            lastTickAtRef.current = now;
          }
        }
      }
    };

    window.addEventListener('tax_exam_study_activity', markActivity);
    window.addEventListener('tax_exam_manual_session_logged', handleManualLogged);
    window.addEventListener('pointerdown', markActivity, { passive: true });
    window.addEventListener('keydown', markActivity, { passive: true });
    window.addEventListener('pagehide', flushBeforeHideOrUnload);
    window.addEventListener('beforeunload', flushBeforeHideOrUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('tax_exam_study_activity', markActivity);
      window.removeEventListener('tax_exam_manual_session_logged', handleManualLogged);
      window.removeEventListener('pointerdown', markActivity);
      window.removeEventListener('keydown', markActivity);
      window.removeEventListener('pagehide', flushBeforeHideOrUnload);
      window.removeEventListener('beforeunload', flushBeforeHideOrUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isStudyTab, commitCompletedMinutesIfNeeded, persistSnapshot, applyElapsedSeconds]);

  // Wall-clock accurate timer tick + optional 5-minute inactivity auto-pause
  useEffect(() => {
    if (!isRunning) return;
    lastTickAtRef.current = Date.now();

    const timer = setInterval(() => {
      const now = Date.now();
      if (!keepRunningModeRef.current) {
        const idleDeadline = lastInteractionRef.current + INACTIVITY_PAUSE_SECONDS * 1000;
        if (now >= idleDeadline) {
          const catchup = Math.max(0, Math.floor((idleDeadline - lastTickAtRef.current) / 1000));
          if (catchup > 0) {
            applyElapsedSeconds(elapsedRef.current + catchup, true);
          }
          lastTickAtRef.current = idleDeadline;
          setIsRunning(false);
          setPauseReason('5分間無操作のため自動一時停止');
          persistSnapshot({ isRunning: false, lastTickAt: idleDeadline, updatedAt: now }, true);
          return;
        }
      }

      const deltaSec = Math.floor((now - lastTickAtRef.current) / 1000);
      if (deltaSec >= 1) {
        lastTickAtRef.current += deltaSec * 1000;
        applyElapsedSeconds(elapsedRef.current + deltaSec, true);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, persistSnapshot, applyElapsedSeconds]);

  const handleToggleKeepRunningMode = () => {
    const now = Date.now();
    const nextMode = !keepRunningModeRef.current;
    keepRunningModeRef.current = nextMode;
    setKeepRunningMode(nextMode);
    lastInteractionRef.current = now;

    if (nextMode) {
      if (!isRunningRef.current) {
        isManualPausedRef.current = false;
        lastTickAtRef.current = now;
        isRunningRef.current = true;
        setIsRunning(true);
        setPauseReason(null);
        persistSnapshot(
          {
            keepRunningMode: true,
            isRunning: true,
            isManualPaused: false,
            lastActiveAt: now,
            lastTickAt: now,
            updatedAt: now,
          },
          true
        );
      } else {
        setPauseReason(null);
        persistSnapshot({ keepRunningMode: true, lastActiveAt: now, updatedAt: now }, true);
      }
    } else {
      persistSnapshot({ keepRunningMode: false, lastActiveAt: now, updatedAt: now }, true);
    }
  };

  const handleTogglePause = () => {
    const now = Date.now();
    if (isRunning) {
      isManualPausedRef.current = true;
      setIsRunning(false);
      setPauseReason('手動一時停止中');
      persistSnapshot({ isRunning: false, isManualPaused: true, lastTickAt: now, updatedAt: now }, true);
      if (committedMinutesRef.current >= 1 && onUpsertAutoSession) {
        const note = `自動追尾タイマー記録（${getTypeLabel(activityRef.current)}）`;
        onUpsertAutoSession(
          sessionRunIdRef.current,
          subjectRef.current,
          Math.max(committedMinutesRef.current, Math.floor(elapsedRef.current / 60)),
          note,
          activityRef.current,
          true
        );
      }
    } else {
      isManualPausedRef.current = false;
      lastInteractionRef.current = now;
      lastTickAtRef.current = now;
      setIsRunning(true);
      setPauseReason(null);
      persistSnapshot({ isRunning: true, isManualPaused: false, lastActiveAt: now, lastTickAt: now, updatedAt: now }, true);
    }
  };

  const handleSubjectChange = (nextSub: SubjectId) => {
    // If previous run already committed minutes for the old subject, finalize & start a fresh run for the new subject
    if (committedMinutesRef.current > 0 && nextSub !== subjectRef.current) {
      const note = `自動追尾タイマー記録（${getTypeLabel(activityRef.current)}）`;
      const finalMins = Math.max(committedMinutesRef.current, Math.round(elapsedRef.current / 60));
      if (onUpsertAutoSession && finalMins > 0) {
        onUpsertAutoSession(sessionRunIdRef.current, subjectRef.current, finalMins, note, activityRef.current, true);
      }
      const now = Date.now();
      sessionRunIdRef.current = makeRunId(now);
      startedAtRef.current = now;
      committedMinutesRef.current = 0;
      applyElapsedSeconds(0, false);
      setCommittedMinutes(0);
      setSavedNotice(`${SUBJECT_NAMES[subjectRef.current]} ${finalMins}分を保存し、${SUBJECT_NAMES[nextSub]}へ切替ました`);
      setTimeout(() => setSavedNotice(null), 3500);
    }
    setSubjectId(nextSub);
  };

  const handleFinishAndSave = () => {
    const now = Date.now();
    isManualPausedRef.current = false;
    setIsRunning(false);
    setPauseReason(null);

    const finalSecs = elapsedRef.current;
    const finalMins =
      finalSecs >= 60 ? Math.max(committedMinutesRef.current, Math.round(finalSecs / 60)) : 0;
    const typeLabel = getTypeLabel(activityType);

    if (finalMins >= 1) {
      const note = `自動追尾タイマー記録（${typeLabel}）`;
      if (onUpsertAutoSession) {
        onUpsertAutoSession(sessionRunIdRef.current, subjectId, finalMins, note, activityType, true);
      } else {
        onSaveSession(subjectId, finalMins, note, activityType);
      }
      setSavedNotice(`${SUBJECT_NAMES[subjectId]} ${finalMins}分を記録・同期しました`);
      setTimeout(() => setSavedNotice(null), 4000);
    } else {
      setSavedNotice('1分未満のため保存をスキップしました');
      setTimeout(() => setSavedNotice(null), 3000);
    }

    const nextRunId = makeRunId(now);
    sessionRunIdRef.current = nextRunId;
    startedAtRef.current = now;
    lastInteractionRef.current = now;
    lastTickAtRef.current = now;
    committedMinutesRef.current = 0;
    resetAtRef.current = now;

    applyElapsedSeconds(0, false);
    setCommittedMinutes(0);

    StorageService.saveAutoTrackerState(
      {
        sessionRunId: nextRunId,
        elapsedSeconds: 0,
        committedMinutes: 0,
        subjectId,
        activityType,
        isRunning: false,
        isManualPaused: false,
        keepRunningMode: keepRunningModeRef.current,
        startedAt: now,
        lastActiveAt: now,
        lastTickAt: now,
        updatedAt: now,
        resetAt: now,
      },
      true
    );
  };

  return (
    <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
          <Clock
            className={`w-4 h-4 ${
              isRunning
                ? keepRunningMode
                  ? 'text-cyan-400'
                  : 'text-lime-400'
                : 'text-slate-400'
            }`}
          />
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="font-bold text-slate-200 whitespace-nowrap">自動学習トラッカー</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-400 truncate">
              {savedNotice
                ? savedNotice
                : isRunning
                ? keepRunningMode
                  ? committedMinutes > 0
                    ? `ずっと記録中（自動停止なし · ${committedMinutes}分自動保存済）`
                    : 'ずっと記録中（操作なしでも停止しません）'
                  : committedMinutes > 0
                  ? `自動追尾中（${committedMinutes}分まで自動保存済）`
                  : '演習操作を自動追尾中（5分無操作で停止）'
                : pauseReason
                ? committedMinutes > 0
                  ? `${pauseReason}（${committedMinutes}分保存済）`
                  : pauseReason
                : keepRunningMode
                ? 'ずっと記録モード待機中（停止せず連続計測）'
                : '理論・計算・Anki操作で自動計測開始'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center flex-wrap gap-2 sm:gap-2.5 ml-auto shrink-0">
        <select
          value={subjectId}
          onChange={(e) => handleSubjectChange(e.target.value as SubjectId)}
          aria-label="計測対象科目"
          className="min-h-[36px] bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200 rounded-lg px-2 py-1 focus:outline-none focus:border-lime-400"
        >
          <option value="resident">住民税</option>
          <option value="liquor">酒税法</option>
          <option value="bookkeeping">簿記論</option>
          <option value="financial">財務諸表論</option>
        </select>

        <AutoTrackerClockReadout elapsedRef={elapsedRef} subscribe={subscribeClock} />

        <button
          type="button"
          onClick={handleToggleKeepRunningMode}
          aria-pressed={keepRunningMode}
          title={
            keepRunningMode
              ? 'ずっと記録ON（無操作でも自動停止しません）— クリックで5分自動停止に戻す'
              : 'ずっと記録モードをONにして計測開始（理論サブノート等の放置暗記向け）'
          }
          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 border ${
            keepRunningMode
              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/60 hover:bg-cyan-500/30'
              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500 hover:text-white'
          }`}
        >
          <InfinityIcon className={`w-3.5 h-3.5 ${keepRunningMode ? 'text-cyan-300' : 'text-slate-400'}`} />
          <span>{keepRunningMode ? 'ずっと記録 ON' : 'ずっと記録'}</span>
        </button>

        <button
          type="button"
          onClick={handleTogglePause}
          className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 ${
            isRunning
              ? 'bg-violet-500/20 text-violet-200 border border-violet-500/50 hover:bg-violet-500/30'
              : 'bg-lime-400 text-slate-950 hover:bg-lime-300'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5" />
              <span>一時停止</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              <span>{hasElapsed ? '再開' : '開始'}</span>
            </>
          )}
        </button>

        {hasElapsed && (
          <button
            type="button"
            onClick={handleFinishAndSave}
            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-500/90 hover:bg-rose-400 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
          >
            <Square className="w-3 h-3 fill-white" />
            <span>記録して終了</span>
          </button>
        )}
      </div>
    </div>
  );
});
