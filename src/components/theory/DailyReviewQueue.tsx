import React, { useState, useMemo, useEffect, useRef, useDeferredValue, useCallback, lazy, Suspense } from 'react';
import {
  Play, CheckCircle2, ChevronRight, ChevronDown,
  RotateCcw, X, BookOpen, Layers, Zap, Check,
  Settings, Sparkles, Flame, GraduationCap, Award,
  ArrowRight, ArrowLeft, Eye, EyeOff, Folder, Clock,
  Square, CheckSquare, RefreshCw, CalendarClock
} from 'lucide-react';
import {
  TheoryItem, SubjectId, TheorySubSection, TheoryParentSection,
  TheorySRSData, AnkiCard, AnkiRating, AnkiReviewLog, FsrsSettings,
  CalculationItem, MistakeCauseId, TheoryRecallChecks, AnkiMistakeLog,
  ThreeDayRetentionSchedule, StudySession
} from '../../types';
const ThreeDayRetentionPanel = lazy(() =>
  import('./ThreeDayRetentionPanel').then((m) => ({ default: m.ThreeDayRetentionPanel }))
);
import {
  THREE_DAY_SLOT_DEFINITIONS,
  getThreeDaySlotTimingState,
} from '../../utils/learningOs';
import { firePRCelebration } from '../../utils/confetti';
import { StorageService } from '../../services/storage';
import { auth } from '../../firebase';
import { FormattedTheoryBody, TheoryColorLegend } from './FormattedTheoryBody';
import {
  getJSTDateString,
  getJSTMonthKey,
  getJSTCalendarParts,
  formatCleanPillarHeading,
} from '../../utils/date';
import {
  parseDeckPath,
  buildDeckTree,
  cardMatchesDeckPrefix,
  getAnkiStageBadge,
  isCardLearningWaiting,
  sortQueueCards,
  buildStepsFromCard,
  TAC_STAGE_ORDER,
  TAC_STAGE_STYLES,
  STEP_TONE_STYLES,
} from '../../utils/ankiEngine';
import {
  buildFsrsStudyQueue,
  CARD_TYPE_META,
  classifyFsrsCardState,
  computeCardRetrievability,
  getCardDueEpochMs,
  getCardDueJstDate,
  getDefaultSubjectFsrsConfig,
  inferCardType,
  previewAnkiCardFsrs,
  rateAnkiCardWithFsrs,
  rateTheorySrsWithFsrs,
  previewTheorySrsFsrs,
  computeTheoryRetrievability,
  RATING_GUIDE_ITEMS,
  SUBJECT_LABELS_JA,
} from '../../utils/fsrsEngine';
import {
  ABILITY_META,
  computeAdventureOsSnapshot,
  getSubjectShortLabel,
  MISTAKE_CAUSE_LIST,
  MISTAKE_CAUSE_META,
} from '../../utils/adventureOs';
import type { CardCheatSheetMatchResult } from '../../utils/calcCheatSheetLinkage';
const CheatSheetTopicModal = lazy(() =>
  import('../calc/CheatSheetTopicModal').then((m) => ({ default: m.CheatSheetTopicModal }))
);
const RetirementStepFlowBanner = lazy(() =>
  import('../calc/RetirementStepFlowBanner').then((m) => ({ default: m.RetirementStepFlowBanner }))
);
const RetirementStepLocationBadge = lazy(() =>
  import('../calc/RetirementStepFlowBanner').then((m) => ({ default: m.RetirementStepLocationBadge }))
);

function isRetirementAnkiCard(card: AnkiCard | null | undefined): boolean {
  if (!card) return false;
  const s = `${card.sourceExam || ''} ${card.tag || ''} ${card.front || ''}`;
  return (
    card.id.startsWith('tac1-08-ret') ||
    card.id.startsWith('tac1-09-ret') ||
    card.id.startsWith('tac1-10-ret') ||
    card.id.startsWith('tac1-11-ret') ||
    card.id.startsWith('tac1-12-ret') ||
    card.id.startsWith('tac1-13-ret') ||
    card.id.startsWith('tac1-14-ret') ||
    card.id.startsWith('tac1-15-ret') ||
    card.id.startsWith('tac1-16-ret') ||
    card.id.startsWith('tac1-17-ret') ||
    card.id.startsWith('tac1-18-ret') ||
    card.id.startsWith('tac1-19-ret') ||
    s.includes('4. 退職所得') ||
    s.includes('4.退職所得') ||
    s.includes('退職所得')
  );
}
import {
  isResidentCh1MaintenanceTheory,
  isResidentCh3MainTheory,
  isCh1MaintenanceDueToday,
} from '../../utils/theoryPriority';
import { DailyBookkeepingMenuPanel } from './DailyBookkeepingMenuPanel';

const ANKI_QUOTA_PRESETS: Array<{ value: number; label: string }> = [
  { value: 10, label: '10問' },
  { value: 20, label: '20問' },
  { value: 30, label: '30問🔥' },
  { value: 50, label: '50問' },
  { value: 100, label: '100問👑' },
  { value: 150, label: '150問' },
  { value: 200, label: '200問' },
  { value: -1, label: '全問' },
];

function formatAnkiDrillCardPreview(
  card: AnkiCard,
  todayStr: string,
  nowTick: number
): {
  title: string;
  subtitle: string;
  snippet: string;
  unitChip: string;
  statusLabel: string;
  statusTone: string;
  waitMinutes: number | null;
} {
  const parsed = parseDeckPath(card.deckName);
  const rawLines = (card.front || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const firstLine = rawLines[0] || '';
  let cleanTitle = firstLine
    .replace(/^【[^｜|】]+[｜|]\s*/, '')
    .replace(/】$/, '')
    .trim();
  if (!cleanTitle) {
    cleanTitle = card.sourceExam || 'Ankiカード';
  }

  const boilerplateRegex =
    /^(?:前提[:：]|世帯関係[:：]|【対象者の資料】|次の資料(?:に(?:より|基づき))?.{0,35}$|次の.+を計算しなさい|次の設例.+計算しなさい)/;
  const contentLines = rawLines.slice(1).filter((line) => !boilerplateRegex.test(line));
  const snippetLines = contentLines.length > 0 ? contentLines : rawLines.slice(1);
  const snippet = snippetLines.slice(0, 3).join(' / ');

  const unitChip = (parsed.minor || parsed.medium || parsed.major || '')
    .replace(/（[^）]*）/g, '')
    .trim();
  const subtitle = card.sourceExam || parsed.minor || parsed.medium || '';

  const state = classifyFsrsCardState(card);
  const isWaiting = isCardLearningWaiting(card, todayStr, nowTick);
  let waitMinutes: number | null = null;
  let statusLabel = '新規';
  let statusTone = 'bg-slate-800 text-slate-300 border-slate-700';

  if (isWaiting) {
    const diffMs = Math.max(0, getCardDueEpochMs(card) - nowTick);
    waitMinutes = Math.max(1, Math.ceil(diffMs / 60000));
    statusLabel = `再確認 あと${waitMinutes}分`;
    statusTone = 'bg-indigo-950/80 text-indigo-300 border-indigo-600/60';
  } else if (state === 'learning' || state === 'relearning') {
    statusLabel = '2回目確認';
    statusTone = 'bg-amber-950/80 text-amber-300 border-amber-600/60';
  } else if (state === 'review') {
    const dueJst = getCardDueJstDate(card);
    if (dueJst < todayStr) {
      statusLabel = '期限超過';
      statusTone = 'bg-rose-950/80 text-rose-300 border-rose-600/60';
    } else {
      statusLabel = '本日期限';
      statusTone = 'bg-cyan-950/80 text-cyan-300 border-cyan-600/60';
    }
  }

  return {
    title: cleanTitle,
    subtitle,
    snippet,
    unitChip,
    statusLabel,
    statusTone,
    waitMinutes,
  };
}

interface AnkiDrillCardTileProps {
  card: AnkiCard;
  idx: number;
  todayStr: string;
  minuteNowTick: number;
  onStart: (idx: number) => void;
  onSkip: (cardId: string) => void;
}

const AnkiDrillCardTile: React.FC<AnkiDrillCardTileProps> = React.memo(({
  card,
  idx,
  todayStr,
  minuteNowTick,
  onStart,
  onSkip,
}) => {
  const preview = useMemo(
    () => formatAnkiDrillCardPreview(card, todayStr, minuteNowTick),
    [card, todayStr, minuteNowTick]
  );

  return (
    <div
      onClick={() => onStart(idx)}
      className="p-3 rounded-xl bg-slate-950/85 border border-slate-800 hover:border-amber-500/60 hover:bg-slate-950 transition-all cursor-pointer group flex flex-col justify-between text-xs"
    >
      <div>
        <div className="flex items-center justify-between gap-1.5 mb-1.5">
          <span className="text-[10px] font-mono font-bold text-slate-400 truncate">
            #{idx + 1} · {preview.unitChip}
          </span>
          <span
            className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${preview.statusTone}`}
          >
            {preview.statusLabel}
          </span>
        </div>

        <div className="font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-2 leading-snug">
          {preview.title}
        </div>

        {preview.snippet && (
          <div className="mt-1.5 text-[10px] text-slate-400 line-clamp-2 bg-slate-900/60 px-2 py-1.5 rounded border border-slate-800/80 leading-relaxed">
            {preview.snippet}
          </div>
        )}
      </div>

      <div className="mt-2.5 pt-1.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] gap-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSkip(card.id);
          }}
          className="text-slate-500 hover:text-slate-300 text-[10px] cursor-pointer"
          title="FSRS履歴を変更せず今日のリストから外す"
        >
          今日スキップ
        </button>
        <span className="text-amber-400 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5 shrink-0">
          <span>{card.estimatedMinutes ? `${card.estimatedMinutes}分 · ` : ''}演習</span>
          <ChevronRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
});

interface DailyReviewQueueProps {
  theories: TheoryItem[];
  selectedSubject: SubjectId;
  milestones?: import('../../types').MonthlyMilestone[];
  ankiCards?: AnkiCard[];
  calculations?: CalculationItem[];
  onUpdateTheory: (updated: TheoryItem) => void;
  onUpdateAnkiCard?: (updated: AnkiCard) => void;
  onUpdateCalculation?: (updated: CalculationItem) => void;
  onRecordStudyTime: (subjectId: SubjectId, minutes: number, note: string, type?: StudySession['type']) => void;
  getPillarState: (theory: TheoryItem, pillarKey: string, initialStatus?: any) => { status: 'mastered' | 'learning' | 'weak'; lockCount: number };
  updatePillarState: (theory: TheoryItem, pillarKey: string, newStatus: 'mastered' | 'learning' | 'weak', newLockCount: number) => void;
  onSelectTheory: (theoryId: string) => void;
  onNavigateToRoadmap?: () => void;
  onJumpToCalculation?: (calcId?: string) => void;
  onJumpToAnki?: () => void;
  onJumpToCalcCheatSheet?: () => void;
  onJumpToRetirementMuscle?: () => void;
}

export const DailyReviewQueue: React.FC<DailyReviewQueueProps> = React.memo(({
  theories,
  selectedSubject,
  milestones,
  ankiCards = [],
  calculations = [],
  onUpdateTheory,
  onUpdateAnkiCard,
  onUpdateCalculation,
  onRecordStudyTime,
  getPillarState,
  updatePillarState,
  onSelectTheory,
  onNavigateToRoadmap,
  onJumpToCalculation,
  onJumpToAnki,
  onJumpToCalcCheatSheet,
  onJumpToRetirementMuscle,
}) => {
  // Modes: 'notion' (Notionトグル暗記) | 'drill' (Anki演習) | '3day' (3日間定着朝夜)
  const [activeTab, setActiveTab] = useState<'drill' | 'notion' | '3day'>('notion');
  const [threeDayMap, setThreeDayMap] = useState<Record<string, ThreeDayRetentionSchedule>>(() =>
    StorageService.getThreeDayScheduleMap()
  );

  // Question count settings (user configurable & persisted; -1 = all matching cards)
  const [drillQuota, setDrillQuota] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('tax_exam_drill_quota');
      if (!saved) return 20;
      const parsed = parseInt(saved, 10);
      if (parsed === -1 || (!Number.isNaN(parsed) && parsed > 0)) return parsed;
      return 20;
    } catch {
      return 20;
    }
  });

  // 3-Tier Deck Filter (大・中・小) for Anki演習 — scoped by selectedSubject
  const defaultMajorForSubject = SUBJECT_LABELS_JA[selectedSubject] || 'all';
  const ankiMajorKey = `tax_exam_drill_anki_major_v2_${selectedSubject}`;
  const ankiMediumKey = `tax_exam_drill_anki_medium_v2_${selectedSubject}`;
  const ankiMinorKey = `tax_exam_drill_anki_minor_v2_${selectedSubject}`;

  const [ankiMajor, setAnkiMajor] = useState<string>(() => {
    try {
      return localStorage.getItem(`tax_exam_drill_anki_major_v2_${selectedSubject}`) || defaultMajorForSubject;
    } catch {
      return defaultMajorForSubject;
    }
  });
  const [ankiMedium, setAnkiMedium] = useState<string>(() => {
    try {
      return localStorage.getItem(`tax_exam_drill_anki_medium_v2_${selectedSubject}`) || 'all';
    } catch {
      return 'all';
    }
  });
  const [ankiMinor, setAnkiMinor] = useState<string>(() => {
    try {
      return localStorage.getItem(`tax_exam_drill_anki_minor_v2_${selectedSubject}`) || 'all';
    } catch {
      return 'all';
    }
  });
  const [ankiIncludeNonDue, setAnkiIncludeNonDue] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tax_exam_drill_include_non_due');
      return saved === 'true';
    } catch {
      return false;
    }
  });
  const [ankiQueueRefreshTick, setAnkiQueueRefreshTick] = useState<number>(0);

  const [fsrsSettings, setFsrsSettings] = useState<FsrsSettings>(() => StorageService.getFsrsSettings());
  const [reviewLogs, setReviewLogs] = useState<AnkiReviewLog[]>(() => StorageService.getAnkiReviewLogs());

  const [toggleQuota, setToggleQuota] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('tax_exam_toggle_quota');
      if (saved) {
        const n = parseInt(saved, 10);
        if (!Number.isNaN(n) && n > 0) return n;
      }
      return StorageService.getFsrsSettings().notionToggleQuota || 3;
    } catch {
      return 3;
    }
  });

  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Anki Drill Player modal state
  const [isDrillOpen, setIsDrillOpen] = useState<boolean>(false);
  const [drillPlayQueueIds, setDrillPlayQueueIds] = useState<string[]>([]);
  const [drillSessionInitialTotal, setDrillSessionInitialTotal] = useState<number>(0);
  const [drillIsLearnAheadMode, setDrillIsLearnAheadMode] = useState<boolean>(false);
  const [isDrillReviewMode, setIsDrillReviewMode] = useState<boolean>(false);
  const [currentDrillIndex, setCurrentDrillIndex] = useState<number>(0);
  const [isAnkiAnswerShown, setIsAnkiAnswerShown] = useState<boolean>(false);
  const [revealedStepCount, setRevealedStepCount] = useState<number>(0);
  const [checkedFrontLines, setCheckedFrontLines] = useState<Record<string, Record<number, boolean>>>({});
  const [drillReviewedInSession, setDrillReviewedInSession] = useState<number>(0);
  const [drillAgainInSession, setDrillAgainInSession] = useState<number>(0);
  const drillCardShownAtRef = useRef<number>(Date.now());
  const isDrillRatingLockRef = useRef<boolean>(false);
  const didMountReloadRef = useRef<boolean>(false);

  // Intellectual Adventure OS states (4-layer theory recall toggles + 1-tap Again cause bars + CheatSheet modal)
  const [theoryRecallMap, setTheoryRecallMap] = useState<Record<string, TheoryRecallChecks>>({});
  const [lastTheoryAgainCapture, setLastTheoryAgainCapture] = useState<{
    theoryId: string;
    logId: string;
    jstDate: string;
    causes: MistakeCauseId[];
  } | null>(null);
  const [lastDrillAgainCapture, setLastDrillAgainCapture] = useState<{
    cardId: string;
    logId: string;
    jstDate: string;
    title: string;
    causes: MistakeCauseId[];
  } | null>(null);
  const [isModalCheatSheetOpen, setIsModalCheatSheetOpen] = useState<boolean>(false);

  // Notion toggle local open/close state
  const [openNotionSections, setOpenNotionSections] = useState<Record<string, boolean>>({});

  // B+C fusion: Rotation offset for "別の3問にチェンジ 🔄" and graduated list toggle
  const [notionShuffleOffset, setNotionShuffleOffset] = useState<number>(0);
  const [showGraduatedList, setShowGraduatedList] = useState<boolean>(false);

  const [justSaved, setJustSaved] = useState<boolean>(false);

  useEffect(() => {
    let timer: any;
    const handleSyncSaved = () => {
      setJustSaved(true);
      clearTimeout(timer);
      timer = setTimeout(() => setJustSaved(false), 2000);
    };
    const refreshThreeDay = () => {
      setThreeDayMap(StorageService.getThreeDayScheduleMap());
    };
    const handleLocalDailyMutation = (e: Event) => {
      const key = (e as CustomEvent<{ key?: string }>)?.detail?.key;
      if (key && key !== 'tax_exam_notion_os_3day_v1') return;
      refreshThreeDay();
    };
    window.addEventListener('tax_exam_sync_saved', handleSyncSaved);
    window.addEventListener('tax_exam_sync_updated', refreshThreeDay);
    window.addEventListener('tax_exam_local_daily_mutation', handleLocalDailyMutation);
    return () => {
      window.removeEventListener('tax_exam_sync_saved', handleSyncSaved);
      window.removeEventListener('tax_exam_sync_updated', refreshThreeDay);
      window.removeEventListener('tax_exam_local_daily_mutation', handleLocalDailyMutation);
      clearTimeout(timer);
    };
  }, []);

  const threeDayPendingCount = useMemo(() => {
    const now = new Date();
    let count = 0;
    Object.values(threeDayMap || {}).forEach((sched) => {
      THREE_DAY_SLOT_DEFINITIONS.forEach((def) => {
        const st = getThreeDaySlotTimingState(sched.slots[def.slotId], now);
        if (st === 'due_now' || st === 'missed') count++;
      });
    });
    return count;
  }, [threeDayMap]);

  // Anki Spaced Repetition (SRS / FSRS-7) data for graduated & reviewed theories
  const [srsMap, setSrsMap] = useState<Record<string, TheorySRSData>>(() => {
    return StorageService.getTheorySRSData(selectedSubject);
  });

  useEffect(() => {
    setSrsMap(StorageService.getTheorySRSData(selectedSubject));
  }, [selectedSubject]);

  // Reactive JST Date (Asia/Tokyo) + intraday FSRS step tick
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [todayStr, setTodayStr] = useState<string>(() => getJSTDateString());

  useEffect(() => {
    const syncJstDate = () => {
      const latest = getJSTDateString();
      setTodayStr((prev) => (prev !== latest ? latest : prev));
    };
    const handleRolloverEvent = (e: Event) => {
      const detailDate = (e as CustomEvent)?.detail?.date;
      setTodayStr(detailDate || getJSTDateString());
    };

    const interval = setInterval(syncJstDate, 30000);
    window.addEventListener('tax_exam_date_rollover', handleRolloverEvent);
    window.addEventListener('focus', syncJstDate);
    document.addEventListener('visibilitychange', syncJstDate);

    return () => {
      clearInterval(interval);
      window.removeEventListener('tax_exam_date_rollover', handleRolloverEvent);
      window.removeEventListener('focus', syncJstDate);
      document.removeEventListener('visibilitychange', syncJstDate);
    };
  }, []);

  // Record FSRS-7 progression when a theory is cleared or all pillars mastered
  const handleRecordSRSProgress = (
    theoryId: string,
    isAllMastered: boolean,
    rating: AnkiRating = 'good'
  ) => {
    if (!isAllMastered) return;
    const theoryObj = theories.find((t) => t.id === theoryId);
    if (!theoryObj) return;

    const now = new Date();
    setSrsMap((prev) => {
      const current = prev[theoryId];
      const { updatedSrs, reviewLog } = rateTheorySrsWithFsrs(
        theoryObj,
        current,
        rating,
        fsrsSettings,
        now
      );
      StorageService.appendAnkiReviewLog(reviewLog);
      setReviewLogs(StorageService.getAnkiReviewLogs());
      const nextMap = { ...prev, [theoryId]: updatedSrs };
      StorageService.saveTheorySRSData(selectedSubject, nextMap);
      return nextMap;
    });
  };

  // Record FSRS-7 Lapse / Hard when a graduated theory pillar receives ❌ (again) or ○ (hard)
  const handleRecordSRSLapse = (theoryId: string, rating: 'again' | 'hard' = 'again') => {
    const theoryObj = theories.find((t) => t.id === theoryId);
    if (!theoryObj) return;

    const now = new Date();
    setSrsMap((prev) => {
      const current = prev[theoryId];
      if (!current) return prev;
      const { updatedSrs, reviewLog } = rateTheorySrsWithFsrs(
        theoryObj,
        current,
        rating,
        fsrsSettings,
        now
      );
      StorageService.appendAnkiReviewLog(reviewLog);
      setReviewLogs(StorageService.getAnkiReviewLogs());
      const nextMap = { ...prev, [theoryId]: updatedSrs };
      StorageService.saveTheorySRSData(selectedSubject, nextMap);
      return nextMap;
    });
  };

  const getTheoryRecallChecks = (theoryId: string): TheoryRecallChecks => {
    return (
      theoryRecallMap[theoryId] || {
        title: false,
        headings: false,
        requirements: false,
        verbatim: false,
      }
    );
  };

  const toggleTheoryRecallLayer = (theoryId: string, layer: keyof TheoryRecallChecks) => {
    setTheoryRecallMap((prev) => {
      const cur = prev[theoryId] || {
        title: false,
        headings: false,
        requirements: false,
        verbatim: false,
      };
      return {
        ...prev,
        [theoryId]: {
          ...cur,
          [layer]: !cur[layer],
        },
      };
    });
  };

  const handleRateTheoryFsrs = (theory: TheoryItem, rating: AnkiRating) => {
    const now = new Date();
    const recallChecks = getTheoryRecallChecks(theory.id);
    const hasAnyRecallFlag =
      recallChecks.title || recallChecks.headings || recallChecks.requirements || recallChecks.verbatim;
    let createdLog: AnkiReviewLog | null = null;

    setSrsMap((prev) => {
      const current = prev[theory.id];
      const { updatedSrs, reviewLog } = rateTheorySrsWithFsrs(
        theory,
        current,
        rating,
        fsrsSettings,
        now,
        120000
      );
      if (hasAnyRecallFlag) {
        reviewLog.recallChecks = recallChecks;
      }
      createdLog = reviewLog;
      StorageService.appendAnkiReviewLog(reviewLog);
      setReviewLogs(StorageService.getAnkiReviewLogs());
      const nextMap = { ...prev, [theory.id]: updatedSrs };
      StorageService.saveTheorySRSData(selectedSubject, nextMap);
      return nextMap;
    });
    if (rating === 'again' && createdLog) {
      const captured = createdLog as AnkiReviewLog;
      setLastTheoryAgainCapture({
        theoryId: theory.id,
        logId: captured.id,
        jstDate: captured.jstDate,
        causes: [],
      });
    } else if (lastTheoryAgainCapture?.theoryId === theory.id) {
      setLastTheoryAgainCapture(null);
    }
    if (rating === 'good' || rating === 'easy') {
      handleMarkTheoryCompleted(theory.id, theory.title, true);
    }
  };

  const handleToggleTheoryAgainCause = (causeId: MistakeCauseId) => {
    if (!lastTheoryAgainCapture) return;
    const exists = lastTheoryAgainCapture.causes.includes(causeId);
    const nextCauses = exists
      ? lastTheoryAgainCapture.causes.filter((c) => c !== causeId)
      : [...lastTheoryAgainCapture.causes, causeId];
    setLastTheoryAgainCapture({ ...lastTheoryAgainCapture, causes: nextCauses });
    StorageService.updateAnkiReviewLogMistakeCauses(
      lastTheoryAgainCapture.logId,
      nextCauses,
      lastTheoryAgainCapture.jstDate
    );
    setReviewLogs(StorageService.getAnkiReviewLogs());
  };

  const drillDoneKey = `tax_exam_drill_done_${selectedSubject}_${todayStr}`;
  const toggleDoneKey = `tax_exam_toggle_done_${selectedSubject}_${todayStr}`;
  const completedDrillItemsKey = `tax_exam_drill_completed_items_${selectedSubject}_${todayStr}`;
  const skippedDrillItemsKey = `tax_exam_drill_skipped_items_${selectedSubject}_${todayStr}`;
  const completedTheoriesKey = `tax_exam_notion_completed_theories_${selectedSubject}_${todayStr}`;

  const [drillDoneToday, setDrillDoneToday] = useState<boolean>(() => {
    try {
      const k = `tax_exam_drill_done_${selectedSubject}_${getJSTDateString()}`;
      return localStorage.getItem(k) === 'true';
    } catch {
      return false;
    }
  });

  const [toggleDoneToday, setToggleDoneToday] = useState<boolean>(() => {
    try {
      const k = `tax_exam_toggle_done_${selectedSubject}_${getJSTDateString()}`;
      return localStorage.getItem(k) === 'true';
    } catch {
      return false;
    }
  });

  // Per-item completion & skip sets for today (resets cleanly to {} when JST date rolls over!)
  const [completedDrillIds, setCompletedDrillIds] = useState<Record<string, boolean>>(() => {
    try {
      const k = `tax_exam_drill_completed_items_${selectedSubject}_${getJSTDateString()}`;
      const saved = localStorage.getItem(k);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [skippedDrillIds, setSkippedDrillIds] = useState<Record<string, boolean>>(() => {
    try {
      const k = `tax_exam_drill_skipped_items_${selectedSubject}_${getJSTDateString()}`;
      const saved = localStorage.getItem(k);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [reopenedDrillIds, setReopenedDrillIds] = useState<Record<string, boolean>>({});

  const [completedTheoryIds, setCompletedTheoryIds] = useState<Record<string, boolean>>(() => {
    try {
      const k = `tax_exam_notion_completed_theories_${selectedSubject}_${getJSTDateString()}`;
      const saved = localStorage.getItem(k);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Toggle to view completed items ("また見れる機能")
  const [showCompletedDrill, setShowCompletedDrill] = useState<boolean>(false);
  const [showCompletedNotion, setShowCompletedNotion] = useState<boolean>(false);

  useEffect(() => {
    const handleReload = () => {
      try {
        const savedDrillQuota = localStorage.getItem('tax_exam_drill_quota');
        if (savedDrillQuota) {
          const parsedDQ = parseInt(savedDrillQuota, 10);
          if (parsedDQ === -1 || (!Number.isNaN(parsedDQ) && parsedDQ > 0)) {
            setDrillQuota(parsedDQ);
          }
        }
        const savedMajor = localStorage.getItem(ankiMajorKey);
        setAnkiMajor(savedMajor || defaultMajorForSubject);
        const savedMedium = localStorage.getItem(ankiMediumKey);
        setAnkiMedium(savedMedium || 'all');
        const savedMinor = localStorage.getItem(ankiMinorKey);
        setAnkiMinor(savedMinor || 'all');
        const savedNonDue = localStorage.getItem('tax_exam_drill_include_non_due');
        if (savedNonDue !== null) setAnkiIncludeNonDue(savedNonDue === 'true');

        const latestFsrs = StorageService.getFsrsSettings();
        setFsrsSettings(latestFsrs);
        setReviewLogs(StorageService.getAnkiReviewLogs());

        const savedToggleQuota = localStorage.getItem('tax_exam_toggle_quota');
        if (savedToggleQuota) {
          const parsedTQ = parseInt(savedToggleQuota, 10);
          if (!Number.isNaN(parsedTQ) && parsedTQ > 0) setToggleQuota(parsedTQ);
        } else if (latestFsrs.notionToggleQuota > 0) {
          setToggleQuota(latestFsrs.notionToggleQuota);
        }
        setDrillDoneToday(localStorage.getItem(drillDoneKey) === 'true');
        setToggleDoneToday(localStorage.getItem(toggleDoneKey) === 'true');
        const savedDrill = localStorage.getItem(completedDrillItemsKey);
        setCompletedDrillIds(savedDrill ? JSON.parse(savedDrill) : {});
        const savedSkipped = localStorage.getItem(skippedDrillItemsKey);
        setSkippedDrillIds(savedSkipped ? JSON.parse(savedSkipped) : {});
        setReopenedDrillIds({});
        const savedTheories = localStorage.getItem(completedTheoriesKey);
        setCompletedTheoryIds(savedTheories ? JSON.parse(savedTheories) : {});
        setSrsMap(StorageService.getTheorySRSData(selectedSubject));
      } catch {
        setDrillDoneToday(false);
        setToggleDoneToday(false);
        setCompletedDrillIds({});
        setSkippedDrillIds({});
        setCompletedTheoryIds({});
      }
    };

    const syncFsrsSettings = () => {
      const latest = StorageService.getFsrsSettings();
      setFsrsSettings(latest);
      if (latest.notionToggleQuota > 0) {
        setToggleQuota(latest.notionToggleQuota);
      }
    };
    const syncFsrsLogs = () => setReviewLogs(StorageService.getAnkiReviewLogs());

    if (didMountReloadRef.current) {
      handleReload();
    } else {
      didMountReloadRef.current = true;
    }
    window.addEventListener('tax_exam_sync_updated', handleReload);
    window.addEventListener('tax_exam_fsrs_settings_updated', syncFsrsSettings);
    window.addEventListener('tax_exam_fsrs_logs_updated', syncFsrsLogs);
    window.addEventListener('storage', handleReload);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', handleReload);
      window.removeEventListener('tax_exam_fsrs_settings_updated', syncFsrsSettings);
      window.removeEventListener('tax_exam_fsrs_logs_updated', syncFsrsLogs);
      window.removeEventListener('storage', handleReload);
    };
  }, [
    drillDoneKey,
    toggleDoneKey,
    completedDrillItemsKey,
    skippedDrillItemsKey,
    completedTheoriesKey,
    selectedSubject,
    ankiMajorKey,
    ankiMediumKey,
    ankiMinorKey,
    defaultMajorForSubject,
  ]);

  // Handler to mark an individual drill item as completed
  const handleMarkDrillItemCompleted = (itemId: string) => {
    setReopenedDrillIds((prev) => {
      if (!prev[itemId]) return prev;
      const next = { ...prev };
      delete next[itemId];
      return next;
    });
    setCompletedDrillIds((prev) => {
      const next = { ...prev, [itemId]: true };
      StorageService.setDailyMenuItem(completedDrillItemsKey, JSON.stringify(next));
      return next;
    });
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  // WeakMap-cached extraction of parent sections per immutable TheoryItem reference
  const parentSectionsCacheRef = useRef<WeakMap<TheoryItem, TheoryParentSection[]>>(new WeakMap());
  const getParentSectionsForTheory = useCallback((theory: TheoryItem): TheoryParentSection[] => {
    const cached = parentSectionsCacheRef.current.get(theory);
    if (cached) return cached;

    let result: TheoryParentSection[];
    if (theory.parentSections && theory.parentSections.length > 0) {
      result = theory.parentSections;
    } else if (theory.structuredSubSections && theory.structuredSubSections.length > 0) {
      result = [
        {
          id: `p-${theory.id}`,
          num: '〔1〕',
          heading: '本問の主要柱構成',
          subSections: theory.structuredSubSections,
        },
      ];
    } else {
      result = [
        {
          id: `p-${theory.id}`,
          num: '〔1〕',
          heading: '答案構成・柱一覧',
          subSections: (theory.lv2Outline || []).map((line, idx) => ({
            num: `[${idx + 1}]`,
            heading: line,
            body: line,
          })),
        },
      ];
    }
    parentSectionsCacheRef.current.set(theory, result);
    return result;
  }, []);

  // Helper to compute theory mastery & graduation status (全柱◎マスター判定)
  const getTheoryMasteryStats = (theory: TheoryItem) => {
    const parents = getParentSectionsForTheory(theory);
    let totalPillars = 0;
    let masteredPillars = 0;
    let learningPillars = 0;
    let weakPillars = 0;

    parents.forEach((p) => {
      (p.subSections || []).forEach((s) => {
        totalPillars++;
        const state = getPillarState(theory, s.heading, s.status);
        if (state.status === 'mastered') masteredPillars++;
        else if (state.status === 'learning') learningPillars++;
        else weakPillars++;
      });
    });

    const isGraduated = totalPillars > 0 && masteredPillars === totalPillars;
    const hasWeak = weakPillars > 0;
    const hasLearning = learningPillars > 0;
    const isStarted = masteredPillars > 0 || learningPillars > 0 || (theory.history && theory.history.length > 0) || (theory.bestScore > 0);

    return {
      theory,
      totalPillars,
      masteredPillars,
      learningPillars,
      weakPillars,
      isGraduated,
      hasWeak,
      hasLearning,
      isStarted,
      remainingToGraduate: Math.max(0, totalPillars - masteredPillars),
    };
  };

  // Handler to mark an individual Notion theory as completed
  const handleMarkTheoryCompleted = (
    theoryId: string,
    theoryTitle: string,
    skipSrsUpdate: boolean = false
  ) => {
    setCompletedTheoryIds((prev) => {
      const next = { ...prev, [theoryId]: true };
      StorageService.setDailyMenuItem(completedTheoriesKey, JSON.stringify(next));

      // If all daily theories are now completed, mark toggleDoneToday = true
      const isAllNowCompleted = notionDailyTheories.every(
        (t) => t.id === theoryId || next[t.id]
      );
      if (isAllNowCompleted) {
        setToggleDoneToday(true);
        StorageService.setDailyMenuItem(toggleDoneKey, 'true');
      }

      return next;
    });

    if (!skipSrsUpdate) {
      // Advance Anki SRS interval only when completed directly without prior FSRS rating
      handleRecordSRSProgress(theoryId, true);
    }

    firePRCelebration();
    onRecordStudyTime(selectedSubject, 5, `Notionトグル暗記（${theoryTitle}）完了`);
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  // Handler to restore/uncomplete an individual Notion theory or drill item
  const handleUnmarkTheoryCompleted = (theoryId: string) => {
    setCompletedTheoryIds((prev) => {
      const next = { ...prev };
      delete next[theoryId];
      StorageService.setDailyMenuItem(completedTheoriesKey, JSON.stringify(next));
      return next;
    });
    setToggleDoneToday(false);
    StorageService.setDailyMenuItem(toggleDoneKey, 'false');
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  const handleUnmarkDrillItemCompleted = (itemId: string) => {
    setReopenedDrillIds((prev) => ({ ...prev, [itemId]: true }));
    setCompletedDrillIds((prev) => {
      const next = { ...prev };
      delete next[itemId];
      StorageService.setDailyMenuItem(completedDrillItemsKey, JSON.stringify(next));
      return next;
    });
    setDrillDoneToday(false);
    StorageService.setDailyMenuItem(drillDoneKey, 'false');
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  const handleSkipDrillCardToday = useCallback((itemId: string) => {
    setSkippedDrillIds((prev) => {
      const next = { ...prev, [itemId]: true };
      StorageService.setDailyMenuItem(skippedDrillItemsKey, JSON.stringify(next));
      return next;
    });
  }, [skippedDrillItemsKey]);

  const handleUnskipDrillCardToday = (itemId?: string) => {
    if (!itemId) {
      setSkippedDrillIds({});
      StorageService.setDailyMenuItem(skippedDrillItemsKey, '{}');
      return;
    }
    setSkippedDrillIds((prev) => {
      const next = { ...prev };
      delete next[itemId];
      StorageService.setDailyMenuItem(skippedDrillItemsKey, JSON.stringify(next));
      return next;
    });
  };

  // Persist quota & Anki deck preferences
  const handleUpdateDrillQuota = (num: number) => {
    setDrillQuota(num);
    setDrillDoneToday(false);
    StorageService.setDailyMenuItem('tax_exam_drill_quota', num.toString());
    StorageService.setDailyMenuItem(drillDoneKey, 'false');
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  const handleUpdateAnkiDeckSelection = (nextMajor: string, nextMedium: string, nextMinor: string) => {
    setAnkiMajor(nextMajor);
    setAnkiMedium(nextMedium);
    setAnkiMinor(nextMinor);
    setDrillDoneToday(false);
    StorageService.setDailyMenuItem(ankiMajorKey, nextMajor);
    StorageService.setDailyMenuItem(ankiMediumKey, nextMedium);
    StorageService.setDailyMenuItem(ankiMinorKey, nextMinor);
    StorageService.setDailyMenuItem(drillDoneKey, 'false');
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  const handleToggleIncludeNonDue = (nextVal: boolean) => {
    setAnkiIncludeNonDue(nextVal);
    setDrillDoneToday(false);
    StorageService.setDailyMenuItem('tax_exam_drill_include_non_due', nextVal ? 'true' : 'false');
    StorageService.setDailyMenuItem(drillDoneKey, 'false');
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  const handleUpdateToggleQuota = (num: number) => {
    setToggleQuota(num);
    StorageService.setDailyMenuItem('tax_exam_toggle_quota', num.toString());
    const updatedSettings = StorageService.saveFsrsSettings({
      ...fsrsSettings,
      notionToggleQuota: num,
    });
    setFsrsSettings(updatedSettings);
    if (!auth.currentUser) {
      setTimeout(() => {
        StorageService.pushToServer().catch(() => {});
      }, 600);
    }
  };

  // Filter subject theories (exclude D-rank theories tested in recent exams from automatic daily review)
  const subjectTheories = useMemo(() => {
    return theories.filter((t) => t.subjectId === selectedSubject && t.priorityRank !== 'D');
  }, [theories, selectedSubject]);

  // Mastery stats cached per-theory reference & vault version (tapping 1 pillar only recalculates 1 theory)
  const masteryEntryCacheRef = useRef<
    Map<
      string,
      {
        theoryRef: TheoryItem;
        vaultVer: number;
        getPillarRef: typeof getPillarState;
        stats: ReturnType<typeof getTheoryMasteryStats>;
      }
    >
  >(new Map());

  const theoriesMasteryList = useMemo(() => {
    const vaultVer = StorageService.getPillarVaultVersion();
    const cache = masteryEntryCacheRef.current;
    return subjectTheories.map((t) => {
      const prev = cache.get(t.id);
      if (prev && prev.theoryRef === t && prev.vaultVer === vaultVer && prev.getPillarRef === getPillarState) {
        return prev.stats;
      }
      const stats = getTheoryMasteryStats(t);
      cache.set(t.id, { theoryRef: t, vaultVer, getPillarRef: getPillarState, stats });
      return stats;
    });
  }, [subjectTheories, getPillarState]);

  const theoriesMasteryById = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getTheoryMasteryStats>>();
    theoriesMasteryList.forEach((m) => map.set(m.theory.id, m));
    return map;
  }, [theoriesMasteryList]);

  // Compute memory asset stats directly from theoriesMasteryList
  const assetStats = useMemo(() => {
    let totalPillars = 0;
    let masteredCount = 0;
    let learningCount = 0;
    let weakCount = 0;

    theoriesMasteryList.forEach((m) => {
      totalPillars += m.totalPillars;
      masteredCount += m.masteredPillars;
      learningCount += m.learningPillars;
      weakCount += m.weakPillars;
    });

    const retentionPercent = totalPillars > 0 ? Math.round((masteredCount / totalPillars) * 100) : 0;
    return { totalPillars, masteredCount, learningCount, weakCount, retentionPercent };
  }, [theoriesMasteryList]);

  // Current Month Milestone Progress Calculation (Strictly JST)
  const currentMonthData = useMemo(() => {
    const currentMonthKey = getJSTMonthKey();
    const { year, month, day: currentDay, lastDayOfMonth } = getJSTCalendarParts();
    const list = milestones || [];
    const activeMilestone = list.find((m) => m.monthKey === currentMonthKey) || list[0] || {
      monthKey: currentMonthKey,
      label: `${year}年${month}月`,
      phase: 'basic',
      phaseName: '第1期 第3章メイン移行＆1系維持',
      targetMasteredPillars: 15,
      targetTotalHours: 40,
      focusTheoriesNote: '【第3章メイン移行】3-4A/B・3-1・3-5骨格確立 ＋ 1系(納税義務者・非課税・減免)は維持復習',
    };

    const currentMastered = assetStats.masteredCount;
    const currentLearning = assetStats.learningCount;
    const target = activeMilestone.targetMasteredPillars;
    const remaining = Math.max(0, target - currentMastered);
    const progressPercent = Math.min(100, Math.round((currentMastered / Math.max(1, target)) * 100));

    const daysLeft = Math.max(1, lastDayOfMonth - currentDay + 1);
    const dailyPace = remaining > 0 ? (remaining / daysLeft).toFixed(1) : '0';

    const expectedRateByDay = (currentDay / lastDayOfMonth) * target;
    let paceStatus: 'ahead' | 'on_track' | 'behind' = 'on_track';
    let paceLabel = '順調（目標ペース維持）';
    let paceColor = 'text-emerald-400 bg-emerald-950/60 border-emerald-700/60';

    if (currentMastered >= target) {
      paceStatus = 'ahead';
      paceLabel = '今月目標達成！前倒し中';
      paceColor = 'text-yellow-300 bg-yellow-950/60 border-yellow-500/60';
    } else if (currentMastered >= expectedRateByDay) {
      paceStatus = 'ahead';
      paceLabel = '前倒しペースで進行中';
      paceColor = 'text-cyan-300 bg-cyan-950/60 border-cyan-700/60';
    } else if (currentMastered + currentLearning * 0.5 < expectedRateByDay * 0.7) {
      paceStatus = 'behind';
      paceLabel = '要加速（ペースアップ推奨）';
      paceColor = 'text-rose-300 bg-rose-950/60 border-rose-700/60';
    }

    return {
      milestone: activeMilestone,
      target,
      currentMastered,
      currentLearning,
      remaining,
      progressPercent,
      daysLeft,
      dailyPace,
      paceStatus,
      paceLabel,
      paceColor,
    };
  }, [milestones, assetStats, todayStr]);

  // =========================================================================
  // 1. ANKI 3-TIER DECK HIERARCHY & DAILY ANKI EXERCISE QUEUE
  // =========================================================================
  const activeAnkiCards = useMemo(() => {
    return ankiCards.filter((c) => !c.isDeleted);
  }, [ankiCards]);

  const ankiMinuteTick = Math.floor(nowTick / 60000) * 60000;

  const needDeckTree = activeTab === 'drill' || showSettings || ankiMajor !== 'all';
  const ankiDeckTree = useMemo(() => {
    if (!needDeckTree) return [];
    const customDecks = StorageService.getCustomAnkiDecks();
    return buildDeckTree(activeAnkiCards, customDecks, todayStr, ankiMinuteTick);
  }, [needDeckTree, activeAnkiCards, todayStr, ankiMinuteTick]);

  const selectedMajorNode = useMemo(() => {
    if (ankiMajor === 'all') return null;
    return ankiDeckTree.find((n) => n.name === ankiMajor) || null;
  }, [ankiDeckTree, ankiMajor]);

  const mediumOptions = useMemo(() => {
    return selectedMajorNode ? selectedMajorNode.children : [];
  }, [selectedMajorNode]);

  const selectedMediumNode = useMemo(() => {
    if (!selectedMajorNode || ankiMedium === 'all') return null;
    return mediumOptions.find((n) => n.name === ankiMedium) || null;
  }, [selectedMajorNode, mediumOptions, ankiMedium]);

  const minorOptions = useMemo(() => {
    return selectedMediumNode ? selectedMediumNode.children : [];
  }, [selectedMediumNode]);

  // Resolve validated major / medium / minor & prefix
  const resolvedDeckSelection = useMemo(() => {
    const validMajor = selectedMajorNode ? selectedMajorNode.name : 'all';
    const validMedium = validMajor !== 'all' && selectedMediumNode ? selectedMediumNode.name : 'all';
    const validMinor =
      validMedium !== 'all' && minorOptions.some((m) => m.name === ankiMinor)
        ? ankiMinor
        : 'all';

    let prefix = 'all';
    let label = 'すべてのデッキ（全科目）';
    if (validMajor !== 'all') {
      if (validMedium === 'all') {
        prefix = validMajor;
        label = `${validMajor} › すべて`;
      } else if (validMinor === 'all') {
        prefix = `${validMajor}::${validMedium}`;
        label = `${validMajor} › ${validMedium} › すべて`;
      } else {
        prefix = `${validMajor}::${validMedium}::${validMinor}`;
        label = `${validMajor} › ${validMedium} › ${validMinor}`;
      }
    }

    return {
      major: validMajor,
      medium: validMedium,
      minor: validMinor,
      prefix,
      label,
    };
  }, [selectedMajorNode, selectedMediumNode, minorOptions, ankiMinor]);

  // Build static metadata map decoupled from pillar/history mutations so pillar taps never rebuild Anki FSRS queues
  const staticTheoriesMapRef = useRef<{ sig: string; map: Map<string, TheoryItem> }>({
    sig: '',
    map: new Map(),
  });
  const theoriesById = useMemo(() => {
    let sig = `${theories.length}:`;
    for (let i = 0; i < theories.length; i++) {
      const t = theories[i];
      sig += `${t.id}|${t.priorityRank}|${t.category || ''}|${t.theoryNumber};`;
    }
    if (staticTheoriesMapRef.current.sig === sig) {
      return staticTheoriesMapRef.current.map;
    }
    const map = new Map<string, TheoryItem>();
    theories.forEach((t) => map.set(t.id, t));
    staticTheoriesMapRef.current = { sig, map };
    return map;
  }, [theories]);

  const deckScopedAnkiCards = useMemo(() => {
    return activeAnkiCards.filter((c) => cardMatchesDeckPrefix(c.deckName, resolvedDeckSelection.prefix));
  }, [activeAnkiCards, resolvedDeckSelection.prefix]);

  const fsrsDeckQueue = useMemo(() => {
    return buildFsrsStudyQueue({
      cards: deckScopedAnkiCards,
      settings: fsrsSettings,
      reviewLogs,
      now: new Date(nowTick),
      theoriesById,
    });
  }, [deckScopedAnkiCards, fsrsSettings, reviewLogs, theoriesById, todayStr, nowTick]);

  // Targeted single timeout for the earliest waiting intra-day Learning/Relearning card
  useEffect(() => {
    const waiting = fsrsDeckQueue.learningWaitingCards;
    if (waiting.length === 0) return;
    const earliestDueMs = getCardDueEpochMs(waiting[0]);
    const delayMs = Math.max(500, Math.min(300_000, earliestDueMs - Date.now() + 120));
    const timer = setTimeout(() => setNowTick(Date.now()), delayMs);
    return () => clearTimeout(timer);
  }, [fsrsDeckQueue.learningWaitingCards]);

  const ankiDeckStats = useMemo(() => {
    return {
      total: deckScopedAnkiCards.length,
      due: fsrsDeckQueue.queue.length,
      waiting: fsrsDeckQueue.learningWaitingCards.length,
      overdue: fsrsDeckQueue.overdueCards.length,
      futureExcluded: fsrsDeckQueue.futureExcludedCount,
      brandNew: fsrsDeckQueue.newPoolTotal,
    };
  }, [deckScopedAnkiCards.length, fsrsDeckQueue]);

  // Locked Daily Anki Exercise Snapshot (FSRS-7 v2):
  // - Strictly scoped to `deckScopedAnkiCards` so other decks NEVER inflate counts.
  // - Syncs cards graduated today in CustomAnkiStudio without losing denominator stability.
  const isCardDoneToday = (c: AnkiCard): boolean => {
    if (completedDrillIds[c.id]) return true;
    return (
      !reopenedDrillIds[c.id] &&
      c.lastReviewedDate === todayStr &&
      classifyFsrsCardState(c) === 'review' &&
      getCardDueJstDate(c) > todayStr
    );
  };

  const ankiDailyDeck = useMemo<AnkiCard[]>(() => {
    if (deckScopedAnkiCards.length === 0) return [];
    const cardMap = new Map<string, AnkiCard>();
    deckScopedAnkiCards.forEach((c) => cardMap.set(c.id, c));

    const dueIdsSet = new Set(fsrsDeckQueue.queue.map((c) => c.id));
    const snapshotKey = `tax_exam_drill_anki_snapshot_v2_${resolvedDeckSelection.prefix}_${todayStr}_q${drillQuota}_nd${ankiIncludeNonDue ? 1 : 0}_r${ankiQueueRefreshTick}`;

    if (ankiQueueRefreshTick === 0) {
      try {
        const cachedRaw = localStorage.getItem(snapshotKey);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          const lockedIds: string[] = Array.isArray(parsed)
            ? parsed
            : Array.isArray(parsed?.lockedIds)
            ? parsed.lockedIds
            : [];
          if (lockedIds.length > 0) {
            const resolved = lockedIds
              .map((id) => cardMap.get(id))
              .filter((c): c is AnkiCard => {
                if (!c) return false;
                if (!ankiIncludeNonDue) {
                  const isPreDueReview =
                    classifyFsrsCardState(c) === 'review' && getCardDueJstDate(c) > todayStr;
                  if (isPreDueReview && !completedDrillIds[c.id] && c.lastReviewedDate !== todayStr) {
                    return false;
                  }
                }
                return true;
              });
            if (resolved.length > 0) {
              return resolved;
            }
          }
        }
      } catch {}
    }

    const alreadyDoneTodayInDeck = deckScopedAnkiCards.filter(
      (c) =>
        Boolean(completedDrillIds[c.id]) ||
        (c.lastReviewedDate === todayStr &&
          classifyFsrsCardState(c) === 'review' &&
          getCardDueJstDate(c) > todayStr)
    );
    const nonDueCompletedInDeck = alreadyDoneTodayInDeck.filter((c) => !dueIdsSet.has(c.id));
    const targetLimit =
      drillQuota === -1
        ? ankiIncludeNonDue
          ? deckScopedAnkiCards.length
          : fsrsDeckQueue.queue.length + nonDueCompletedInDeck.length
        : Math.min(drillQuota, deckScopedAnkiCards.length);

    const dueCards = fsrsDeckQueue.queue;
    const nonDueCards = ankiIncludeNonDue
      ? sortQueueCards(
          deckScopedAnkiCards.filter((c) => !dueIdsSet.has(c.id)),
          todayStr
        )
      : [];

    const pool = [...alreadyDoneTodayInDeck, ...dueCards, ...nonDueCards];
    const picked: AnkiCard[] = [];
    const seen = new Set<string>();
    for (const c of pool) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      picked.push(c);
      if (picked.length >= targetLimit) break;
    }

    return picked;
  }, [
    deckScopedAnkiCards,
    fsrsDeckQueue.queue,
    drillQuota,
    resolvedDeckSelection.prefix,
    todayStr,
    ankiIncludeNonDue,
    ankiQueueRefreshTick,
    completedDrillIds,
  ]);

  const lastSnapshotIdsRef = useRef<string>('');
  useEffect(() => {
    if (ankiDailyDeck.length === 0) return;
    const snapshotKey = `tax_exam_drill_anki_snapshot_v2_${resolvedDeckSelection.prefix}_${todayStr}_q${drillQuota}_nd${ankiIncludeNonDue ? 1 : 0}_r${ankiQueueRefreshTick}`;
    const idsList = ankiDailyDeck.map((c) => c.id);
    const nextIds = JSON.stringify(idsList);
    if (lastSnapshotIdsRef.current === `${snapshotKey}:${nextIds}`) return;

    const serialized = JSON.stringify({
      lockedIds: idsList,
      updatedAt: Date.now(),
    });
    try {
      const prevRaw = localStorage.getItem(snapshotKey);
      const prevIds = prevRaw ? JSON.stringify(JSON.parse(prevRaw)?.lockedIds || []) : '';
      if (prevIds !== nextIds) {
        StorageService.setDailyMenuItem(snapshotKey, serialized);
      }
      lastSnapshotIdsRef.current = `${snapshotKey}:${nextIds}`;
    } catch {
      StorageService.setDailyMenuItem(snapshotKey, serialized);
      lastSnapshotIdsRef.current = `${snapshotKey}:${nextIds}`;
    }
  }, [ankiDailyDeck, resolvedDeckSelection.prefix, todayStr, drillQuota, ankiIncludeNonDue, ankiQueueRefreshTick]);

  // Active (due now & uncompleted), Waiting (1m-10m intraday step), Skipped, & Completed Anki Cards
  const completedAnkiDeck = useMemo(() => {
    return ankiDailyDeck.filter(isCardDoneToday);
  }, [ankiDailyDeck, completedDrillIds, reopenedDrillIds, todayStr]);

  const skippedAnkiDeck = useMemo(() => {
    if (drillDoneToday) return [];
    return ankiDailyDeck.filter((c) => !isCardDoneToday(c) && Boolean(skippedDrillIds[c.id]));
  }, [ankiDailyDeck, completedDrillIds, reopenedDrillIds, skippedDrillIds, drillDoneToday, todayStr]);

  const waitingAnkiDeck = useMemo(() => {
    if (drillDoneToday) return [];
    return ankiDailyDeck.filter(
      (c) =>
        !isCardDoneToday(c) &&
        !skippedDrillIds[c.id] &&
        isCardLearningWaiting(c, todayStr, nowTick)
    );
  }, [ankiDailyDeck, completedDrillIds, reopenedDrillIds, skippedDrillIds, drillDoneToday, todayStr, nowTick]);

  const activeAnkiDeck = useMemo(() => {
    if (drillDoneToday) return [];
    return ankiDailyDeck.filter(
      (c) =>
        !isCardDoneToday(c) &&
        !skippedDrillIds[c.id] &&
        !isCardLearningWaiting(c, todayStr, nowTick)
    );
  }, [ankiDailyDeck, completedDrillIds, reopenedDrillIds, skippedDrillIds, drillDoneToday, todayStr, nowTick]);

  const waitingInDeckCount = waitingAnkiDeck.length;

  const [adventureReady, setAdventureReady] = useState<boolean>(false);
  useEffect(() => {
    const t = setTimeout(() => setAdventureReady(true), 0);
    return () => clearTimeout(t);
  }, []);

  const deferredTheoriesForOs = useDeferredValue(theories);
  const deferredCalcsForOs = useDeferredValue(calculations);
  const deferredAnkiForOs = useDeferredValue(activeAnkiCards);
  const deferredLogsForOs = useDeferredValue(reviewLogs);
  const cachedAdventureSnapshotRef = useRef<ReturnType<typeof computeAdventureOsSnapshot> | null>(null);

  const adventureSnapshot = useMemo(() => {
    if (!adventureReady) {
      return {
        abilities: (['observation', 'identification', 'retrieval', 'judgment', 'execution'] as const).map((id) => ({
          id,
          label: ABILITY_META[id].label,
          subLabel: ABILITY_META[id].subLabel,
          hint: ABILITY_META[id].hint,
          score: null,
          sampleCount: 0,
          weakCauseCount: 0,
        })),
        weakTopics: [] as ReturnType<typeof computeAdventureOsSnapshot>['weakTopics'],
        topCauses: [] as ReturnType<typeof computeAdventureOsSnapshot>['topCauses'],
      };
    }
    if (isDrillOpen && cachedAdventureSnapshotRef.current) {
      return cachedAdventureSnapshotRef.current;
    }
    const snap = computeAdventureOsSnapshot({
      theories: deferredTheoriesForOs,
      calculations: deferredCalcsForOs,
      ankiCards: deferredAnkiForOs,
      reviewLogs: deferredLogsForOs,
      ankiMistakeLogs: StorageService.getAnkiMistakeLogs(),
      fsrsSettings,
    });
    cachedAdventureSnapshotRef.current = snap;
    return snap;
  }, [
    adventureReady,
    isDrillOpen,
    deferredTheoriesForOs,
    deferredCalcsForOs,
    deferredAnkiForOs,
    deferredLogsForOs,
    fsrsSettings,
  ]);

  // Graduated (全柱◎達成) vs In-Progress
  const graduatedTheories = useMemo(() => {
    return theoriesMasteryList.filter((m) => m.isGraduated).map((m) => m.theory);
  }, [theoriesMasteryList]);

  const activeNonGraduated = useMemo(() => {
    return theoriesMasteryList.filter((m) => !m.isGraduated);
  }, [theoriesMasteryList]);

  // Monthly Phase & Adaptive Quota Calculation (本試験カレンダー連動)
  const dynamicPhaseInfo = useMemo(() => {
    const phase = currentMonthData.milestone.phase; // 'basic' | 'applied' | 'pre_exam' | 'exam'
    const totalQuota = Math.max(1, toggleQuota);
    let targetNew =
      totalQuota === 1 ? 1 : Math.max(1, Math.round((totalQuota * 2) / 3));
    let targetReview = Math.max(0, totalQuota - targetNew);
    let phaseName = '第1期 基礎定着期';
    let phaseBadge = 'bg-cyan-950/80 text-cyan-300 border-cyan-700/70';
    let phaseRule = `新規優先 ${targetNew}問 : 復習 ${targetReview}問（新規を先頭表示）`;

    if (phase === 'applied') {
      targetNew = totalQuota === 1 ? 1 : Math.max(1, Math.round(totalQuota / 3));
      targetReview = Math.max(0, totalQuota - targetNew);
      phaseName = '第2期 応用展開期';
      phaseBadge = 'bg-indigo-950/80 text-indigo-300 border-indigo-700/70';
      phaseRule = `新規優先 ${targetNew}問 : 復習 ${targetReview}問（苦手克服＆定着強化）`;
    } else if (phase === 'pre_exam' || phase === 'exam') {
      targetReview = totalQuota;
      targetNew = 0;
      phaseName = '第3期 直前総仕上げ期';
      phaseBadge = 'bg-rose-950/80 text-rose-300 border-rose-700/70';
      phaseRule = `復習 ${totalQuota}問 : 新規 0問（全範囲の完全維持・総回転）`;
    }

    return {
      phase,
      phaseName,
      phaseBadge,
      phaseRule,
      targetReview,
      targetNew,
    };
  }, [currentMonthData.milestone.phase, toggleQuota]);

  // Count of Anki SRS due theories (all pillars mastered & nextDueDate <= today, or due Ch.1 maintenance)
  const dueTheoriesCount = useMemo(() => {
    return theoriesMasteryList.filter((m) => {
      const srs = srsMap[m.theory.id];
      if (isResidentCh1MaintenanceTheory(m.theory)) {
        return isCh1MaintenanceDueToday(m.theory, srs, todayStr);
      }
      if (m.isGraduated) {
        return !srs || !srs.nextDueDate || srs.nextDueDate <= todayStr;
      }
      return Boolean(srs?.nextDueDate && srs.nextDueDate <= todayStr);
    }).length;
  }, [theoriesMasteryList, srsMap, todayStr]);

  // =========================================================================
  // 2. NOTION TOGGLE DAILY THEORIES (Anki SRS × 本試験カレンダー動的配分)
  // =========================================================================
  interface NotionTheorySelection {
    theory: TheoryItem;
    reasonType: 'due_srs' | 'weak_review' | 'learning_review' | 'incubating' | 'new_forward' | 'maintenance';
    reasonBadge: string;
    reasonDesc: string;
    badgeStyle: string;
    remainingToGraduate: number;
    totalPillars: number;
    masteredPillars: number;
    isGraduated: boolean;
    srsData?: TheorySRSData;
    daysOverdue?: number;
  }

  // =========================================================================
  // 2. STABLE DAILY NOTION THEORY IDS (今日受講する3問のIDをセッション・日付で固定ロック)
  // =========================================================================
  const dailyNotionTheoryIds = useMemo<string[]>(() => {
    const quota = Math.min(Math.max(1, toggleQuota), subjectTheories.length || 1);
    const cacheKey = `tax_exam_notion_daily_ids_${selectedSubject}_${todayStr}_q${quota}_s${notionShuffleOffset}_v4_due_respect`;

    // 1. Check if already locked for today & this shuffle offset
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed: string[] = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length === quota) {
          const allExist = parsed.every((id) => subjectTheories.some((t) => t.id === id));
          if (allExist) {
            return parsed;
          }
        }
      }
    } catch {}

    // 2. Calculate stable selection for today
    const pickedIds: string[] = [];
    const usedIds = new Set<string>();

    // Analyze each theory's Anki SRS and Due status
    const analyzedList = theoriesMasteryList.map((m) => {
      const srs = srsMap[m.theory.id];
      const isCh1Maint = selectedSubject === 'resident' && isResidentCh1MaintenanceTheory(m.theory);
      const isCh3Main = selectedSubject === 'resident' && isResidentCh3MainTheory(m.theory);
      const hasFutureDueDate = Boolean(srs?.nextDueDate && srs.nextDueDate > todayStr);
      const isDue = isCh1Maint
        ? isCh1MaintenanceDueToday(m.theory, srs, todayStr)
        : m.isGraduated
        ? !srs || !srs.nextDueDate || srs.nextDueDate <= todayStr
        : Boolean(srs?.nextDueDate && srs.nextDueDate <= todayStr);
      let daysOverdue = 0;
      if (srs?.nextDueDate && srs.nextDueDate <= todayStr) {
        const diffMs = new Date(todayStr).getTime() - new Date(srs.nextDueDate).getTime();
        daysOverdue = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      }
      return {
        ...m,
        srs,
        isCh1Maint,
        isCh3Main,
        hasFutureDueDate,
        isDue,
        daysOverdue,
      };
    });

    const compareMainPriority = (
      a: (typeof analyzedList)[number],
      b: (typeof analyzedList)[number]
    ) => {
      if (a.isCh3Main !== b.isCh3Main) return a.isCh3Main ? -1 : 1;
      return (a.theory.priorityOrder || 99) - (b.theory.priorityOrder || 99);
    };

    const mainPoolSource = analyzedList.filter((m) => !m.isCh1Maint);
    const ch1MaintSource = analyzedList.filter((m) => m.isCh1Maint);

    // 1. Due theories (全柱◎だがAnki忘却曲線期日到来)
    const dueCandidates = mainPoolSource
      .filter((m) => m.isDue)
      .sort((a, b) => {
        if (b.daysOverdue !== a.daysOverdue) return b.daysOverdue - a.daysOverdue;
        return compareMainPriority(a, b);
      });

    // 2. Lapse / Weak / Learning candidates (期日待ち中でない未完全暗記・要復習論点のみ)
    const weakCandidates = mainPoolSource
      .filter((m) => !m.hasFutureDueDate && !m.isGraduated && m.isStarted && (m.hasWeak || m.hasLearning))
      .sort((a, b) => {
        if (b.weakPillars !== a.weakPillars) return b.weakPillars - a.weakPillars;
        return compareMainPriority(a, b);
      });

    // 2b. Chapter 1 Maintenance Review Pool (期日到来分のみ！安定期間中のものは絶対に出さない)
    const ch1MaintDueCandidates = ch1MaintSource
      .filter((m) => m.isDue)
      .sort((a, b) => {
        if (b.daysOverdue !== a.daysOverdue) return b.daysOverdue - a.daysOverdue;
        if (b.weakPillars !== a.weakPillars) return b.weakPillars - a.weakPillars;
        return (a.theory.priorityOrder || 99) - (b.theory.priorityOrder || 99);
      });

    // Combined Review Pool: due maintenance & overdue FSRS reviews first, then non-future weak main
    const ch1MaintenanceSlot =
      quota >= 2 && ch1MaintDueCandidates.length > 0
        ? [ch1MaintDueCandidates[notionShuffleOffset % ch1MaintDueCandidates.length]]
        : [];
    const reviewPool = [...dueCandidates, ...ch1MaintenanceSlot, ...weakCandidates];

    // 3. Fresh New candidates (未着手論点：第3章メインを最優先、1章・期日待ちは除外)
    const freshNewCandidates = mainPoolSource
      .filter((m) => !m.hasFutureDueDate && !m.isGraduated && !m.isStarted)
      .sort(compareMainPriority);

    // 4. Incubating candidates (攻略中の未卒業論点：期日待ちは除外)
    const incubatingCandidates = mainPoolSource
      .filter((m) => !m.hasFutureDueDate && !m.isGraduated && m.isStarted && !m.hasWeak && !m.hasLearning)
      .sort(compareMainPriority);

    // Forward Pool (Brand-new fresh theories FIRST!)
    const forwardPool = [...freshNewCandidates, ...incubatingCandidates];

    // When actual due reviews (FSRS due / Ch.1 maintenance due) exist, make sure they appear when due,
    // while keeping New theories at the top of the list.
    const actualDueCount = dueCandidates.length + ch1MaintenanceSlot.length;
    const targetNew =
      forwardPool.length === 0 || dynamicPhaseInfo.targetNew === 0
        ? 0
        : actualDueCount > dynamicPhaseInfo.targetReview
        ? Math.min(
            forwardPool.length,
            Math.max(quota >= 2 ? 1 : dynamicPhaseInfo.targetNew, quota - actualDueCount)
          )
        : Math.min(forwardPool.length, dynamicPhaseInfo.targetNew);

    // A. Fill New / Forward Slots FIRST so new theories always display at the top
    const availableForward = forwardPool.filter((m) => !usedIds.has(m.theory.id));
    const forwardOffset = notionShuffleOffset % Math.max(1, availableForward.length);
    const orderedForward = [
      ...availableForward.slice(forwardOffset),
      ...availableForward.slice(0, forwardOffset),
    ];
    for (const cand of orderedForward) {
      if (pickedIds.length >= targetNew) break;
      usedIds.add(cand.theory.id);
      pickedIds.push(cand.theory.id);
    }

    // B. Fill Review Slots AFTER New slots (includes due maintenance reviews)
    const availableReview = reviewPool.filter((m) => !usedIds.has(m.theory.id));
    const reviewOffset = notionShuffleOffset % Math.max(1, availableReview.length);
    const orderedReview = [
      ...availableReview.slice(reviewOffset),
      ...availableReview.slice(0, reviewOffset),
    ];
    for (const cand of orderedReview) {
      if (pickedIds.length >= quota) break;
      usedIds.add(cand.theory.id);
      pickedIds.push(cand.theory.id);
    }

    // C. If reviewPool had fewer items than remaining quota, fill extra New / Forward theories
    if (pickedIds.length < quota) {
      for (const cand of orderedForward) {
        if (pickedIds.length >= quota) break;
        if (usedIds.has(cand.theory.id)) continue;
        usedIds.add(cand.theory.id);
        pickedIds.push(cand.theory.id);
      }
    }

    // D. Fallback: Fill remaining quota ONLY from non-deferred (!hasFutureDueDate) main theories (never pull future-due theories early)
    if (pickedIds.length < quota) {
      const remainingMain = mainPoolSource
        .filter((m) => !m.hasFutureDueDate && !usedIds.has(m.theory.id))
        .sort(compareMainPriority);
      for (const cand of remainingMain) {
        if (pickedIds.length >= quota) break;
        usedIds.add(cand.theory.id);
        pickedIds.push(cand.theory.id);
      }
    }
    if (pickedIds.length < quota) {
      const remainingDueCh1 = ch1MaintDueCandidates.filter((m) => !usedIds.has(m.theory.id));
      for (const cand of remainingDueCh1) {
        if (pickedIds.length >= quota) break;
        usedIds.add(cand.theory.id);
        pickedIds.push(cand.theory.id);
      }
    }

    return pickedIds;
  }, [
    subjectTheories,
    theoriesMasteryList,
    srsMap,
    toggleQuota,
    notionShuffleOffset,
    dynamicPhaseInfo,
    todayStr,
    selectedSubject,
  ]);

  // Lock the chosen IDs for today outside useMemo so render stays pure
  useEffect(() => {
    if (dailyNotionTheoryIds.length === 0) return;
    const quota = Math.min(Math.max(1, toggleQuota), subjectTheories.length || 1);
    const cacheKey = `tax_exam_notion_daily_ids_${selectedSubject}_${todayStr}_q${quota}_s${notionShuffleOffset}_v4_due_respect`;
    const serialized = JSON.stringify(dailyNotionTheoryIds);
    try {
      if (localStorage.getItem(cacheKey) !== serialized) {
        StorageService.setDailyMenuItem(cacheKey, serialized);
      }
    } catch {
      StorageService.setDailyMenuItem(cacheKey, serialized);
    }
  }, [dailyNotionTheoryIds, toggleQuota, subjectTheories.length, selectedSubject, todayStr, notionShuffleOffset]);

  const notionDailyTheories = useMemo<TheoryItem[]>(() => {
    return dailyNotionTheoryIds
      .map((id) => subjectTheories.find((t) => t.id === id))
      .filter(Boolean) as TheoryItem[];
  }, [dailyNotionTheoryIds, subjectTheories]);

  // Map to get selection metadata & reason badge for any theory id
  const notionDailySelection = useMemo<NotionTheorySelection[]>(() => {
    return notionDailyTheories.map((theory) => {
      const stats = theoriesMasteryById.get(theory.id) || getTheoryMasteryStats(theory);
      const srs = srsMap[theory.id];
      const isCh1Maint = isResidentCh1MaintenanceTheory(theory);
      const isCh3Main = isResidentCh3MainTheory(theory);
      const isDue = isCh1Maint
        ? isCh1MaintenanceDueToday(theory, srs, todayStr)
        : stats.isGraduated
        ? !srs || !srs.nextDueDate || srs.nextDueDate <= todayStr
        : Boolean(srs?.nextDueDate && srs.nextDueDate <= todayStr);
      let daysOverdue = 0;
      if (srs?.nextDueDate && srs.nextDueDate <= todayStr) {
        const diffMs = new Date(todayStr).getTime() - new Date(srs.nextDueDate).getTime();
        daysOverdue = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      }

      let reasonType: NotionTheorySelection['reasonType'] = 'new_forward';
      let reasonBadge = isCh3Main ? '🎯 第3章メイン新規' : '✨ 新規前進';
      let reasonDesc = isCh3Main
        ? '第3章メイン論点の骨格インプット'
        : '重要論点の骨格インプット';
      let badgeStyle = isCh3Main
        ? 'bg-amber-950/80 text-amber-300 border-amber-600/80'
        : 'bg-indigo-950/80 text-indigo-300 border-indigo-700/80';

      if (isCh1Maint) {
        reasonType = 'maintenance';
        reasonBadge = stats.hasWeak ? '🔁 維持復習（1章・要補強）' : '🔁 維持復習（1章既習）';
        reasonDesc = srs?.intervalDays
          ? `第1章維持復習サイクル（前回から${srs.intervalDays}日経過・第3章メイン移行済み）`
          : '第1章（納税義務者・非課税・減免）の記憶保持用・定期維持チェック（メインは第3章）';
        badgeStyle = 'bg-cyan-950/80 text-cyan-300 border-cyan-700/70';
      } else if (isDue) {
        reasonType = 'due_srs';
        reasonBadge = '👑 定着復習（Anki期日）';
        reasonDesc = srs?.intervalDays
          ? `前回◎から${srs.intervalDays}日経過（忘却防止チェック）`
          : '忘却曲線による期日到来（定着想起）';
        badgeStyle = 'bg-yellow-950/80 text-yellow-300 border-yellow-600/80';
      } else if (stats.isGraduated) {
        reasonType = 'maintenance';
        reasonBadge = '👑 卒業生（全柱◎）';
        reasonDesc = '全柱マスター維持チェック';
        badgeStyle = 'bg-yellow-950/80 text-yellow-300 border-yellow-600/80';
      } else if (stats.hasWeak) {
        reasonType = 'weak_review';
        reasonBadge = isCh3Main ? '🔥 第3章・苦手復習' : '🔥 苦手復習';
        reasonDesc = `❌の柱が${stats.weakPillars}本残っています（忘却克服）`;
        badgeStyle = 'bg-rose-950/80 text-rose-300 border-rose-700/80';
      } else if (stats.hasLearning) {
        reasonType = 'learning_review';
        reasonBadge = isCh3Main ? '⚡ 第3章・要復習' : '⚡ 要復習';
        reasonDesc = '○の柱をマスター（◎）へ昇格';
        badgeStyle = 'bg-amber-950/80 text-amber-300 border-amber-700/80';
      } else if (stats.isStarted) {
        reasonType = 'incubating';
        reasonBadge = isCh3Main
          ? `🎯 第3章育成中（◎まであと${stats.remainingToGraduate}柱）`
          : `🌱 育成中（◎まであと${stats.remainingToGraduate}柱）`;
        reasonDesc = '全柱マスター（◎）で卒業＆Ankiサイクルへ';
        badgeStyle = 'bg-emerald-950/80 text-emerald-300 border-emerald-700/80';
      }

      return {
        theory,
        reasonType,
        reasonBadge,
        reasonDesc,
        badgeStyle,
        remainingToGraduate: stats.remainingToGraduate,
        totalPillars: stats.totalPillars,
        masteredPillars: stats.masteredPillars,
        isGraduated: stats.isGraduated,
        srsData: srs,
        daysOverdue,
      };
    });
  }, [notionDailyTheories, theoriesMasteryById, srsMap, todayStr]);

  const notionDailyMap = useMemo(() => {
    const map = new Map<string, NotionTheorySelection>();
    notionDailySelection.forEach((s) => map.set(s.theory.id, s));
    return map;
  }, [notionDailySelection]);

  // Active (uncompleted) Notion Theories & Completed Notion Theories
  const activeNotionTheories = useMemo(() => {
    return notionDailyTheories.filter((t) => !completedTheoryIds[t.id]);
  }, [notionDailyTheories, completedTheoryIds]);

  const completedNotionTheories = useMemo(() => {
    return notionDailyTheories.filter((t) => completedTheoryIds[t.id]);
  }, [notionDailyTheories, completedTheoryIds]);

  const theoryPreviewCacheRef = useRef<
    Map<
      string,
      {
        srs: TheorySRSData | undefined;
        fsrsSettings: FsrsSettings;
        todayStr: string;
        value: { previews: any; retrievability: number | null; difficulty: number; stability: number };
      }
    >
  >(new Map());

  const theoryPreviewsMap = useMemo(() => {
    const map = new Map<string, { previews: any; retrievability: number | null; difficulty: number; stability: number }>();
    const cache = theoryPreviewCacheRef.current;
    let nowForPreview: Date | null = null;

    activeNotionTheories.forEach((theory, tIdx) => {
      const isOpen = openNotionSections[`th-${theory.id}`] ?? (tIdx === 0);
      if (!isOpen) return;

      const srs = srsMap[theory.id];
      const prev = cache.get(theory.id);
      if (prev && prev.srs === srs && prev.fsrsSettings === fsrsSettings && prev.todayStr === todayStr) {
        map.set(theory.id, prev.value);
        return;
      }

      if (!nowForPreview) nowForPreview = new Date();
      const previews = previewTheorySrsFsrs(theory, srs, fsrsSettings, nowForPreview);
      const retrievability = computeTheoryRetrievability(theory, srs, fsrsSettings, nowForPreview);
      const value = {
        previews,
        retrievability,
        difficulty: srs?.fsrs?.difficulty ?? 5.0,
        stability: srs?.fsrs?.stability ?? 1.0,
      };
      cache.set(theory.id, { srs, fsrsSettings, todayStr, value });
      map.set(theory.id, value);
    });
    return map;
  }, [activeNotionTheories, openNotionSections, srsMap, fsrsSettings, todayStr]);

  // Anki Drill player navigation & step helpers
  const activeModalAnkiQueue = useMemo(() => {
    const map = new Map<string, AnkiCard>();
    activeAnkiCards.forEach((c) => map.set(c.id, c));
    if (isDrillOpen) {
      return drillPlayQueueIds
        .map((id) => map.get(id))
        .filter((c): c is AnkiCard => Boolean(c));
    }
    if (drillPlayQueueIds.length > 0) {
      return drillPlayQueueIds
        .map((id) => map.get(id))
        .filter((c): c is AnkiCard => Boolean(c));
    }
    return activeAnkiDeck;
  }, [activeAnkiCards, drillPlayQueueIds, activeAnkiDeck, isDrillOpen]);

  const currentAnkiCard = activeModalAnkiQueue[currentDrillIndex] || activeModalAnkiQueue[0] || null;

  const currentAnkiCardSteps = useMemo(() => {
    if (!currentAnkiCard) return [];
    const hasExplicitSteps = Boolean(currentAnkiCard.steps && currentAnkiCard.steps.length > 0);
    const hasStageHeadings = /^(?:Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ)\s+/m.test(currentAnkiCard.back || '') || /^【.+】/m.test(currentAnkiCard.back || '');
    if (!hasExplicitSteps && !hasStageHeadings) return [];
    return buildStepsFromCard(currentAnkiCard);
  }, [currentAnkiCard]);

  const currentAnkiStagesPresent = useMemo(() => {
    const present = new Set(currentAnkiCardSteps.map((s) => s.stage));
    const ordered = TAC_STAGE_ORDER.filter((st) => present.has(st));
    const extras = currentAnkiCardSteps
      .map((s) => s.stage)
      .filter((st) => !TAC_STAGE_ORDER.includes(st as (typeof TAC_STAGE_ORDER)[number]));
    return Array.from(new Set([...ordered, ...extras]));
  }, [currentAnkiCardSteps]);

  const visibleAnkiStepGroups = useMemo(() => {
    const count = isAnkiAnswerShown ? Math.min(currentAnkiCardSteps.length, Math.max(0, revealedStepCount)) : 0;
    const sliced = currentAnkiCardSteps.slice(0, count);
    const groups: Array<{ stage: string; items: Array<{ step: ReturnType<typeof buildStepsFromCard>[number]; index: number }> }> = [];
    const indexMap = new Map<string, number>();

    sliced.forEach((step, idx) => {
      const st = step.stage || 'Ⅰ 各種所得の金額';
      const existingIdx = indexMap.get(st);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push({ step, index: idx });
      } else {
        indexMap.set(st, groups.length);
        groups.push({ stage: st, items: [{ step, index: idx }] });
      }
    });

    return groups;
  }, [currentAnkiCardSteps, isAnkiAnswerShown, revealedStepCount]);

  const [currentAnkiCheatSheetMatch, setCurrentAnkiCheatSheetMatch] =
    useState<CardCheatSheetMatchResult | null>(null);

  useEffect(() => {
    drillCardShownAtRef.current = Date.now();
    isDrillRatingLockRef.current = false;
    setIsModalCheatSheetOpen(false);
    if (!isDrillOpen || !currentAnkiCard) {
      setCurrentAnkiCheatSheetMatch(null);
      return;
    }
    let cancelled = false;
    import('../../utils/calcCheatSheetLinkage')
      .then(({ findCheatSheetMatchForCard }) => {
        if (!cancelled) {
          setCurrentAnkiCheatSheetMatch(findCheatSheetMatchForCard(currentAnkiCard, theories));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentAnkiCard?.id, isDrillOpen, theories]);

  const currentFsrsPreviews = useMemo(() => {
    if (!currentAnkiCard) return null;
    return previewAnkiCardFsrs(currentAnkiCard, fsrsSettings, new Date());
  }, [currentAnkiCard, fsrsSettings]);

  const currentAnkiCardFsrsMeta = useMemo(() => {
    if (!currentAnkiCard) return null;
    const subCfg =
      fsrsSettings.perSubject[currentAnkiCard.subjectId] ||
      getDefaultSubjectFsrsConfig(currentAnkiCard.subjectId);
    const state = classifyFsrsCardState(currentAnkiCard);
    const dueJst = getCardDueJstDate(currentAnkiCard);
    const isPreDueReviewCard = state === 'review' && dueJst > todayStr;
    const retrievability = computeCardRetrievability(currentAnkiCard, subCfg, new Date());
    const cardTypeValue = inferCardType(currentAnkiCard);
    return {
      state,
      isPreDueReviewCard,
      retrievability,
      difficulty: currentAnkiCard.fsrs?.difficulty,
      stability: currentAnkiCard.fsrs?.stability,
      typeMeta: CARD_TYPE_META[cardTypeValue],
    };
  }, [currentAnkiCard, fsrsSettings, todayStr]);

  const toggleFrontLineCheck = (cardId: string, lineIdx: number) => {
    setCheckedFrontLines((prev) => {
      const cardChecks = prev[cardId] || {};
      return {
        ...prev,
        [cardId]: {
          ...cardChecks,
          [lineIdx]: !cardChecks[lineIdx],
        },
      };
    });
  };

  const resetCardLineChecks = (cardId: string) => {
    setCheckedFrontLines((prev) => {
      if (!prev[cardId]) return prev;
      const next = { ...prev };
      delete next[cardId];
      return next;
    });
  };

  const handleStartAnkiExercise = (
    customDeck?: AnkiCard[],
    startIdx: number = 0,
    reviewMode: boolean = false,
    isLearnAhead: boolean = false
  ) => {
    const targetQueue =
      customDeck && customDeck.length > 0
        ? customDeck
        : activeAnkiDeck.length > 0
        ? activeAnkiDeck
        : waitingAnkiDeck.length > 0
        ? waitingAnkiDeck
        : ankiDailyDeck;
    if (targetQueue.length === 0) return;

    setNowTick(Date.now());
    setDrillPlayQueueIds(targetQueue.map((c) => c.id));
    setDrillSessionInitialTotal(targetQueue.length);
    setDrillIsLearnAheadMode(isLearnAhead);
    setIsDrillReviewMode(reviewMode);
    setCurrentDrillIndex(Math.min(startIdx, Math.max(0, targetQueue.length - 1)));
    setIsAnkiAnswerShown(false);
    setRevealedStepCount(0);
    setDrillReviewedInSession(0);
    setDrillAgainInSession(0);
    drillCardShownAtRef.current = Date.now();
    isDrillRatingLockRef.current = false;
    setIsDrillOpen(true);
  };

  const handleStartActiveDrillTile = useCallback(
    (idx: number) => {
      handleStartAnkiExercise(activeAnkiDeck, idx, false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeAnkiDeck]
  );

  const handleRevealNextAnkiStep = () => {
    if (currentAnkiCardSteps.length === 0) {
      setIsAnkiAnswerShown(true);
      return;
    }
    if (!isAnkiAnswerShown) {
      setIsAnkiAnswerShown(true);
      setRevealedStepCount(1);
      return;
    }
    setRevealedStepCount((prev) => Math.min(currentAnkiCardSteps.length, prev + 1));
  };

  const handleStepBackAnki = () => {
    if (!isAnkiAnswerShown) return;
    if (revealedStepCount <= 1) {
      setRevealedStepCount(0);
      setIsAnkiAnswerShown(false);
      return;
    }
    setRevealedStepCount((prev) => Math.max(0, prev - 1));
  };

  const handleRevealAllAnkiSteps = () => {
    setIsAnkiAnswerShown(true);
    setRevealedStepCount(currentAnkiCardSteps.length);
  };

  const handleRateAnkiExerciseCard = (rating: AnkiRating) => {
    if (!currentAnkiCard || isDrillRatingLockRef.current) return;
    isDrillRatingLockRef.current = true;

    try {
      const now = new Date();
      const nowMs = now.getTime();
      const isCramPreDueCard =
        Boolean(isDrillReviewMode) || Boolean(currentAnkiCardFsrsMeta?.isPreDueReviewCard);

      let isGraduatedNow = true;
      let loggedReviewLog: AnkiReviewLog | null = null;

      if (!isCramPreDueCard) {
        const elapsedMs = Math.max(200, nowMs - drillCardShownAtRef.current);
        StorageService.recordAnkiReviewEvent(getJSTDateString(now), ankiCards);
        const { updatedCard, reviewLog } = rateAnkiCardWithFsrs(
          currentAnkiCard,
          rating,
          fsrsSettings,
          now,
          elapsedMs
        );
        if (currentAnkiCard.estimatedMinutes && currentAnkiCard.estimatedMinutes > 0) {
          reviewLog.estimatedSeconds = currentAnkiCard.estimatedMinutes * 60;
        }
        loggedReviewLog = reviewLog;
        StorageService.appendAnkiReviewLog(reviewLog);
        setReviewLogs(StorageService.getAnkiReviewLogs());
        if (onUpdateAnkiCard) {
          onUpdateAnkiCard(updatedCard);
        }
        // In FSRS-7: State.Review === 2 means graduated past intra-day Learning/Relearning steps
        isGraduatedNow = updatedCard.fsrs?.state === 2;
      }

      setNowTick(nowMs);
      const nextReviewedCount = drillReviewedInSession + 1;
      setDrillReviewedInSession(nextReviewedCount);

      if (rating === 'again') {
        setDrillAgainInSession((c) => c + 1);
        if (loggedReviewLog) {
          const previewLabel =
            currentAnkiCard.sourceExam ||
            currentAnkiCard.front.split('\n').map((l) => l.trim()).find(Boolean) ||
            'Ankiカード';
          setLastDrillAgainCapture({
            cardId: currentAnkiCard.id,
            logId: loggedReviewLog.id,
            jstDate: loggedReviewLog.jstDate,
            title: previewLabel.slice(0, 36),
            causes: [],
          });
        }
      } else {
        setLastDrillAgainCapture(null);
      }

      if (!isDrillReviewMode && isGraduatedNow) {
        handleMarkDrillItemCompleted(currentAnkiCard.id);
      }

      // Shrink active modal queue cleanly so remaining card count decreases on every rating:
      // - Graduated cards move to completedDrillIds
      // - Intraday waiting cards (1m Again / 6m Hard / 10m Good step 1) move to waitingAnkiDeck
      //   so user isn't trapped in an un-decrementing loop before their wait / step 2 prompt!
      const nextIds = drillPlayQueueIds.filter((id) => id !== currentAnkiCard.id);
      setDrillPlayQueueIds(nextIds);
      setIsAnkiAnswerShown(false);
      setRevealedStepCount(0);
      drillCardShownAtRef.current = Date.now();

      if (nextIds.length > 0) {
        setCurrentDrillIndex((idx) => Math.min(idx, nextIds.length - 1));
      } else {
        setCurrentDrillIndex(0);
        if (!isDrillReviewMode) {
          const allFinishedNow = ankiDailyDeck.every(
            (c) =>
              (isGraduatedNow && c.id === currentAnkiCard.id) ||
              isCardDoneToday(c) ||
              skippedDrillIds[c.id]
          );
          if (allFinishedNow) {
            firePRCelebration();
            setDrillDoneToday(true);
            StorageService.setDailyMenuItem(drillDoneKey, 'true');
            onRecordStudyTime(
              currentAnkiCard.subjectId || selectedSubject,
              Math.max(3, Math.round(nextReviewedCount * 1.2)),
              `毎日Anki演習（${resolvedDeckSelection.label} · ${ankiDailyDeck.length}枚）完了`
            );
            if (!auth.currentUser) {
              setTimeout(() => {
                StorageService.pushToServer().catch(() => {});
              }, 400);
            }
          }
        }
      }
    } finally {
      setTimeout(() => {
        isDrillRatingLockRef.current = false;
      }, 150);
    }
  };

  const handleToggleDrillAgainCause = (causeId: MistakeCauseId) => {
    if (!lastDrillAgainCapture) return;
    const exists = lastDrillAgainCapture.causes.includes(causeId);
    const nextCauses = exists
      ? lastDrillAgainCapture.causes.filter((c) => c !== causeId)
      : [...lastDrillAgainCapture.causes, causeId];
    setLastDrillAgainCapture({ ...lastDrillAgainCapture, causes: nextCauses });
    StorageService.updateAnkiReviewLogMistakeCauses(
      lastDrillAgainCapture.logId,
      nextCauses,
      lastDrillAgainCapture.jstDate
    );
    const primaryCat = (nextCauses[0] || 'lack_of_knowledge') as AnkiMistakeLog['lastCategory'];
    StorageService.saveAnkiMistakeLog(lastDrillAgainCapture.cardId, primaryCat, [], nextCauses);
    setReviewLogs(StorageService.getAnkiReviewLogs());
  };

  // Shared Pillar Evaluation helper for Notion Toggle (1-tap header & body buttons)
  const handleEvaluateNotionPillar = (
    theory: TheoryItem,
    sec: TheorySubSection,
    targetStatus: 'mastered' | 'learning' | 'weak'
  ) => {
    if (targetStatus === 'weak') {
      updatePillarState(theory, sec.heading, 'weak', 0);
      if (srsMap[theory.id]) {
        handleRecordSRSLapse(theory.id, 'again');
      }
      return;
    }
    if (targetStatus === 'learning') {
      updatePillarState(theory, sec.heading, 'learning', 1);
      if (srsMap[theory.id]) {
        handleRecordSRSLapse(theory.id, 'hard');
      }
      return;
    }
    // targetStatus === 'mastered'
    updatePillarState(theory, sec.heading, 'mastered', 2);
    firePRCelebration();

    const parentSecs = getParentSectionsForTheory(theory);
    let allDone = true;
    parentSecs.forEach((p) => {
      (p.subSections || []).forEach((s) => {
        if (s.heading === sec.heading) return;
        const curState = getPillarState(theory, s.heading, s.status);
        if (curState.status !== 'mastered') allDone = false;
      });
    });
    if (allDone) {
      handleRecordSRSProgress(theory.id, true);
    }
  };

  const toggleNotionItem = (key: string) => {
    setOpenNotionSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="bg-slate-900/90 rounded-2xl border border-slate-800 p-4 sm:p-5 shadow-xl space-y-4">
      {/* 🎯 Monthly Milestone & Progress Tracker Banner (今月の目標とリアルタイム進捗) */}
      <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-slate-950 via-slate-950 to-indigo-950/40 border border-indigo-500/30 space-y-2.5 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-black text-slate-950 bg-amber-400 px-2 py-0.5 rounded-md">
              {currentMonthData.milestone.label}
            </span>
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>🎯 今月の暗記目標:</span>
              <strong className="text-amber-300 font-mono text-sm">{currentMonthData.target}本</strong>
              <span className="text-slate-400 font-normal">（{currentMonthData.milestone.phaseName}）</span>
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${currentMonthData.paceColor}`}>
              {currentMonthData.paceLabel}
            </span>
          </div>

          {onNavigateToRoadmap && (
            <button
              onClick={onNavigateToRoadmap}
              className="text-[11px] font-bold text-indigo-300 hover:text-white flex items-center gap-1 self-start sm:self-auto cursor-pointer transition group"
            >
              <span>8月本試験までの全月別目標を見る</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}
        </div>

        {/* Progress Bar & Pace Counter */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-300 flex items-center gap-2 flex-wrap">
              <span>進捗: <strong className="text-emerald-400 font-black">{currentMonthData.currentMastered}本</strong> 完璧◎</span>
              <span className="text-slate-500">·</span>
              <span className="text-amber-400">{currentMonthData.currentLearning}本 骨格○</span>
              <span className="text-slate-500">·</span>
              <span className="text-slate-400 font-sans">
                {currentMonthData.remaining > 0 ? (
                  <>目標まであと <strong className="text-rose-300">{currentMonthData.remaining}本</strong>（日割 {currentMonthData.dailyPace}本/日）</>
                ) : (
                  <strong className="text-emerald-300">🎉 今月目標クリア！</strong>
                )}
              </span>
            </span>
            <span className="font-bold text-white tabular-nums">
              {currentMonthData.progressPercent}%
            </span>
          </div>

          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-indigo-400 rounded-full transition-all duration-500"
              style={{ width: `${currentMonthData.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Focus Theories Note */}
        {currentMonthData.milestone.focusTheoriesNote && (
          <div className="text-[11px] text-slate-400 flex items-center gap-1.5 bg-slate-900/60 px-2.5 py-1 rounded-lg border border-slate-850">
            <span className="text-amber-400 font-bold shrink-0">📌 今月の重点:</span>
            <span className="truncate text-slate-300">{currentMonthData.milestone.focusTheoriesNote}</span>
          </div>
        )}

        {/* Active Study Focus Transition Banner (Chapter 3 Main + Chapter 1 Maintenance) */}
        {selectedSubject === 'resident' && (
          <div className="text-[11px] flex items-center justify-between gap-2 flex-wrap bg-amber-950/25 px-2.5 py-1.5 rounded-lg border border-amber-700/40">
            <span className="text-amber-200 font-bold">
              🎯 現在 <span className="text-amber-300">第3章メイン攻略中</span>（3-4A/B・3-1・3-5 優先配分）
            </span>
            <span className="text-cyan-300 font-semibold">
              🔁 第1章(1-1/1-2/減免)は維持復習頻度で定期保持
            </span>
          </div>
        )}
      </div>

      {/* 🧭 Compact Home Focus Card: Intellectual Adventure OS (5 Abilities + Auto Weak Topics) */}
      <div className="p-3 sm:p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-black text-lime-300">🧭 今日の知的冒険フォーカス</span>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {adventureSnapshot.topCauses.length > 0
                ? `直近主因: ${adventureSnapshot.topCauses
                    .slice(0, 2)
                    .map((c) => `${MISTAKE_CAUSE_META[c.id].shortLabel} (${c.count}件)`)
                    .join(' · ')}`
                : '全4科目の弱点・未計測論点を自動抽出（即攻略で該当演習へ直行）'}
            </span>
          </div>
          {onNavigateToRoadmap && (
            <button
              type="button"
              onClick={onNavigateToRoadmap}
              className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 self-start sm:self-auto cursor-pointer"
            >
              <span>成長分析ボードを見る</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 5 Abilities Compact Bars */}
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {adventureSnapshot.abilities.map((ab) => (
            <div
              key={ab.id}
              className="p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1"
              title={`${ab.label}: ${ab.hint}`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-slate-300 truncate">{ab.label}</span>
                <span className="font-mono tabular-nums text-white">
                  {ab.score !== null ? ab.score : '--'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${ab.score !== null ? ab.score : 0}%`,
                    backgroundColor: ABILITY_META[ab.id].accentColor,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Top 3 Auto-Extracted Weak Topics Across 4 Subjects */}
        {adventureSnapshot.weakTopics.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            {adventureSnapshot.weakTopics.slice(0, 3).map((item) => {
              const kindBadge =
                item.kind === 'theory' ? '理論' : item.kind === 'calc' ? '計算' : 'Anki';
              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {getSubjectShortLabel(item.subjectId)}[{kindBadge}] ·{' '}
                      {item.reasonBadges.join(' · ') || item.recommendedAction}
                    </div>
                    <div className="text-xs font-bold text-slate-100 truncate mt-0.5">{item.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === 'theory') {
                        onSelectTheory(item.targetId);
                      } else if (item.kind === 'calc') {
                        onJumpToCalculation?.(item.targetId);
                      } else {
                        const targetCard = activeAnkiCards.find((c) => c.id === item.targetId);
                        setActiveTab('drill');
                        if (targetCard) {
                          handleStartAnkiExercise([targetCard], 0, false);
                        } else {
                          onJumpToAnki?.();
                        }
                      }
                    }}
                    title={item.recommendedAction}
                    className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    即攻略 ▶
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm sm:text-base font-black text-white flex items-center gap-1.5">
              <span>📅 本日のメニュー</span>
            </span>

            {/* Badges for completion */}
            {toggleDoneToday && (
              <span className="px-2 py-0.5 rounded-full bg-indigo-950 text-indigo-300 text-[10px] font-black border border-indigo-700/60 flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>Notion{notionDailyTheories.length}題完了</span>
              </span>
            )}
            {drillDoneToday && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-black border border-emerald-700/60 flex items-center gap-1">
                <Check className="w-3 h-3" />
                <span>Anki演習完了</span>
              </span>
            )}
          </div>

          {/* Memory Asset Meter */}
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-xs font-mono font-bold text-slate-300">
              記憶の定着資産: <strong className="text-emerald-400">{assetStats.masteredCount}</strong> / {assetStats.totalPillars}本 ({assetStats.retentionPercent}%)
            </span>
            <div className="w-28 sm:w-40 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 shrink-0">
              <div 
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500 rounded-full"
                style={{ width: `${assetStats.retentionPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right side controls: Settings button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`px-3 py-2 rounded-xl border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
              showSettings
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
            title="問題数・Anki対象デッキ（大・中・小）設定を変更"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="text-[11px]">問題数・デッキ設定</span>
          </button>
        </div>
      </div>

      {/* Settings Panel (Dropdown drawer) */}
      {showSettings && (
        <div className="p-3.5 sm:p-4 rounded-xl bg-slate-950 border border-amber-500/30 space-y-3.5 animate-in fade-in duration-150 text-xs">
          <div className="font-bold text-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-amber-300">
              <Settings className="w-3.5 h-3.5" />
              <span>毎日の問題数・Ankiデッキ（大・中・小）設定</span>
            </span>
            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-white text-[11px] px-2 py-1 rounded hover:bg-slate-900 cursor-pointer"
            >
              閉じる
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
            {/* Notion Toggle Quota */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="font-bold text-slate-300 flex items-center justify-between">
                  <span>📑 Notionトグル骨格暗記</span>
                  <span className="text-indigo-400 font-mono font-black">{toggleQuota}題</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  柱の想起・開閉確認・◎○❌自己判定を行う本格理論の題数
                </p>
              </div>
              <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                {[1, 2, 3, 5, 7].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleUpdateToggleQuota(num)}
                    className={`flex-1 min-w-[44px] py-1.5 rounded text-[11px] font-bold border transition cursor-pointer ${
                      toggleQuota === num
                        ? 'bg-indigo-600 text-white border-indigo-500 font-black'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {num}題{num === 3 ? '⭐' : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Anki Exercise Quota & 3-Tier Deck Selector */}
            <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-3">
              <div className="space-y-1">
                <div className="font-bold text-slate-300 flex items-center justify-between">
                  <span>⚡ Anki演習 問題数・対象デッキ</span>
                  <span className="text-amber-400 font-mono font-black tabular-nums">
                    {drillQuota === -1 ? `全問 (${ankiDeckStats.total}枚)` : `${drillQuota}問`}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-snug">
                  Anki / FSRS忘却曲線（もう一度／難しい／正解／簡単）連動で本日の演習カードを出題
                </p>
              </div>

              {/* 3-Tier Deck Selector: 大分類 / 中分類 / 小分類 */}
              <div className="space-y-2 p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-300 flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5 text-amber-400" />
                    <span>対象デッキ選択（大 › 中 › 小）</span>
                  </span>
                  {resolvedDeckSelection.major !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateAnkiDeckSelection('all', 'all', 'all')}
                      className="text-[10px] text-amber-400 hover:text-amber-300 underline cursor-pointer"
                    >
                      全デッキに戻す
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {/* 大分類 */}
                  <label className="space-y-1 block">
                    <span className="text-[10px] font-bold text-slate-400 block">大分類（科目）</span>
                    <select
                      value={resolvedDeckSelection.major}
                      onChange={(e) => handleUpdateAnkiDeckSelection(e.target.value, 'all', 'all')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500"
                    >
                      <option value="all">すべて（全{activeAnkiCards.length}枚）</option>
                      {ankiDeckTree.map((node) => (
                        <option key={node.fullPath} value={node.name}>
                          {node.name}（期日{node.dueCount}/{node.totalCount}）
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* 中分類 */}
                  <label className="space-y-1 block">
                    <span className="text-[10px] font-bold text-slate-400 block">中分類（区分）</span>
                    <select
                      value={resolvedDeckSelection.medium}
                      disabled={resolvedDeckSelection.major === 'all' || mediumOptions.length === 0}
                      onChange={(e) => handleUpdateAnkiDeckSelection(resolvedDeckSelection.major, e.target.value, 'all')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500 disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <option value="all">
                        {resolvedDeckSelection.major === 'all' ? '大分類を先に選択' : `すべて（${selectedMajorNode?.totalCount || 0}枚）`}
                      </option>
                      {mediumOptions.map((node) => (
                        <option key={node.fullPath} value={node.name}>
                          {node.name}（期日{node.dueCount}/{node.totalCount}）
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* 小分類 */}
                  <label className="space-y-1 block">
                    <span className="text-[10px] font-bold text-slate-400 block">小分類（単元・回）</span>
                    <select
                      value={resolvedDeckSelection.minor}
                      disabled={resolvedDeckSelection.medium === 'all' || minorOptions.length === 0}
                      onChange={(e) =>
                        handleUpdateAnkiDeckSelection(resolvedDeckSelection.major, resolvedDeckSelection.medium, e.target.value)
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500 disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <option value="all">
                        {resolvedDeckSelection.medium === 'all'
                          ? '中分類を先に選択'
                          : minorOptions.length === 0
                          ? '（小分類なし）'
                          : `すべて（${selectedMediumNode?.totalCount || 0}枚）`}
                      </option>
                      {minorOptions.map((node) => (
                        <option key={node.fullPath} value={node.name}>
                          {node.name}（期日{node.dueCount}/{node.totalCount}）
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400 pt-0.5">
                  <span>
                    選択中: <strong className="text-amber-300">{resolvedDeckSelection.label}</strong>
                  </span>
                  <span className="font-mono tabular-nums">
                    期日到来 <strong className="text-amber-400">{ankiDeckStats.due}</strong> / 全{ankiDeckStats.total}枚
                  </span>
                </div>
              </div>

              {/* Problem Count Presets */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold text-slate-400">出題枚数</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {ANKI_QUOTA_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handleUpdateDrillQuota(preset.value)}
                      className={`py-1.5 rounded text-[11px] font-bold border transition cursor-pointer tabular-nums ${
                        drillQuota === preset.value
                          ? 'bg-amber-500 text-slate-950 border-amber-400 font-black'
                          : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Explicit Cram Mode Toggle (disabled by default; pre-due cards never affect FSRS) */}
              <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={ankiIncludeNonDue}
                  onChange={(e) => handleToggleIncludeNonDue(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-amber-500 focus:ring-amber-500"
                />
                <span>
                  試験直前・臨時の全範囲確認 (Cram) を有効にする（期限前ReviewカードはFSRS履歴・期日を変更しません）
                </span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Mode Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 flex-wrap">
        <button
          onClick={() => setActiveTab('notion')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'notion'
              ? 'bg-indigo-600 text-white shadow-md font-black shadow-indigo-600/20'
              : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>📑 Notionトグル暗記（{notionDailyTheories.length}題 / 目安15分）</span>
          {toggleDoneToday && <Check className="w-3 h-3 text-emerald-400" />}
        </button>

        <button
          onClick={() => setActiveTab('drill')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'drill'
              ? 'bg-amber-500 text-slate-950 shadow-md font-black shadow-amber-500/20'
              : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>
            ⚡ Anki演習（残{activeAnkiDeck.length}/{ankiDailyDeck.length}枚
            {waitingInDeckCount > 0 ? ` · 待機${waitingInDeckCount}` : ''}）
          </span>
          {drillDoneToday && <Check className="w-3 h-3 text-emerald-950" />}
        </button>

        <button
          onClick={() => setActiveTab('3day')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === '3day'
              ? 'bg-cyan-500 text-slate-950 shadow-md font-black shadow-cyan-500/20'
              : 'text-slate-400 hover:text-slate-200 bg-slate-950/60 border border-slate-800'
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5" />
          <span>
            📅 3日間定着（朝夜）
            {threeDayPendingCount > 0
              ? ` · 要想起${threeDayPendingCount}枠`
              : Object.keys(threeDayMap).length > 0
              ? ` · ${Object.keys(threeDayMap).length}題管理`
              : ''}
          </span>
        </button>
      </div>

      {/* ================================================================= */}
      {/* TAB 1 (NOW SECOND): ANKI EXERCISE (大・中・小デッキ連動 FSRS演習) */}
      {/* ================================================================= */}
      {activeTab === 'drill' && (
        <div className="space-y-3">
          {/* Quick Inline Deck Switcher & Summary Bar */}
          <div className="p-3 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5 text-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
              {/* Inline Quick Selectors (科目 / 単元・回 / 枚数) */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 mr-1">
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span>対象:</span>
                </span>
                <select
                  aria-label="対象科目"
                  value={resolvedDeckSelection.major}
                  onChange={(e) => handleUpdateAnkiDeckSelection(e.target.value, 'all', 'all')}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  <option value="all">全科目（{activeAnkiCards.length}枚）</option>
                  {ankiDeckTree.map((node) => (
                    <option key={node.fullPath} value={node.name}>
                      {node.name}（{node.totalCount}枚）
                    </option>
                  ))}
                </select>

                {resolvedDeckSelection.major !== 'all' && mediumOptions.length > 1 && (
                  <select
                    aria-label="中分類"
                    value={resolvedDeckSelection.medium}
                    onChange={(e) => handleUpdateAnkiDeckSelection(resolvedDeckSelection.major, e.target.value, 'all')}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer max-w-[180px]"
                  >
                    <option value="all">すべて（{selectedMajorNode?.totalCount || 0}枚）</option>
                    {mediumOptions.map((node) => (
                      <option key={node.fullPath} value={node.name}>
                        {node.name}（{node.totalCount}枚）
                      </option>
                    ))}
                  </select>
                )}

                {resolvedDeckSelection.major !== 'all' &&
                  (() => {
                    const effectiveMedium =
                      mediumOptions.length === 1 ? mediumOptions[0] : selectedMediumNode;
                    const unitList = effectiveMedium ? effectiveMedium.children : [];
                    if (unitList.length === 0) return null;
                    return (
                      <select
                        aria-label="単元・回"
                        value={
                          effectiveMedium && resolvedDeckSelection.medium === effectiveMedium.name
                            ? resolvedDeckSelection.minor
                            : 'all'
                        }
                        onChange={(e) => {
                          const nextMinor = e.target.value;
                          handleUpdateAnkiDeckSelection(
                            resolvedDeckSelection.major,
                            nextMinor === 'all' ? 'all' : effectiveMedium!.name,
                            nextMinor
                          );
                        }}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer max-w-[220px]"
                      >
                        <option value="all">
                          {effectiveMedium!.name}（すべて・{effectiveMedium!.totalCount}枚）
                        </option>
                        {unitList.map((node) => (
                          <option key={node.fullPath} value={node.name}>
                            {node.name}（{node.totalCount}枚）
                          </option>
                        ))}
                      </select>
                    );
                  })()}

                <select
                  aria-label="出題枚数"
                  value={drillQuota}
                  onChange={(e) => handleUpdateDrillQuota(parseInt(e.target.value, 10))}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-300 focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {ANKI_QUOTA_PRESETS.map((preset) => (
                    <option key={preset.value} value={preset.value}>
                      上限 {preset.label.replace(/[🔥👑]/g, '')}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setNowTick(Date.now());
                    setAnkiQueueRefreshTick((t) => t + 1);
                  }}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer inline-flex items-center gap-1"
                  title="現在のFSRS期日に基づいて出題リストを再生成"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>再抽出</span>
                </button>
              </div>

              {/* Start CTA */}
              <div className="flex items-center gap-2 shrink-0">
                {activeAnkiDeck.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleStartAnkiExercise(activeAnkiDeck, 0, false, false)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 active:scale-95 transition shadow shadow-amber-400/20 shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>残り{activeAnkiDeck.length}枚スタート</span>
                  </button>
                ) : waitingInDeckCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleStartAnkiExercise(waitingAnkiDeck, 0, false, true)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition shadow shadow-indigo-500/20 shrink-0 cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>再確認待ち{waitingInDeckCount}枚を今すぐ完了</span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Clean Status Line */}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-slate-800/80 text-[11px]">
              <div className="flex items-center gap-2 flex-wrap text-slate-300 tabular-nums">
                <span>
                  本日メニュー <strong className="text-white font-mono">{ankiDailyDeck.length}枚</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span>
                  今すぐ演習 <strong className="text-amber-400 font-mono">{activeAnkiDeck.length}枚</strong>
                </span>
                {waitingInDeckCount > 0 && (
                  <>
                    <span className="text-slate-600">·</span>
                    <span>
                      再確認待ち <strong className="text-indigo-300 font-mono">{waitingInDeckCount}枚</strong>
                    </span>
                  </>
                )}
                <span className="text-slate-600">·</span>
                <span>
                  本日完了 <strong className="text-emerald-400 font-mono">{completedAnkiDeck.length}枚</strong>
                </span>
                {skippedAnkiDeck.length > 0 && (
                  <>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() => handleUnskipDrillCardToday()}
                      className="text-slate-400 hover:text-amber-300 underline cursor-pointer"
                    >
                      スキップ{skippedAnkiDeck.length}枚を戻す
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                {completedAnkiDeck.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCompletedDrill(!showCompletedDrill)}
                    className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition cursor-pointer flex items-center gap-1"
                  >
                    <span>{showCompletedDrill ? '完了分を隠す' : `完了分（${completedAnkiDeck.length}枚）`}</span>
                    <ChevronDown className={`w-3 h-3 transition-transform ${showCompletedDrill ? 'rotate-180' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSettings(true)}
                  className="text-[11px] text-slate-400 hover:text-amber-300 transition cursor-pointer"
                >
                  詳細設定
                </button>
              </div>
            </div>
          </div>

          {ankiDailyDeck.length === 0 ? (
            <div className="py-6 px-4 bg-slate-950/60 rounded-xl border border-slate-800 text-center space-y-2">
              <div className="text-sm font-bold text-slate-200">
                選択中のデッキに{ankiIncludeNonDue ? '出題可能なカード' : '本日の復習対象カード'}はありません
              </div>
              <p className="text-xs text-slate-400">
                期限前のカード（{ankiDeckStats.futureExcluded}枚）は記憶定着のため通常復習から除外されています。上のドロップダウンから別デッキを選ぶか、試験直前のみ設定からCram確認を有効にしてください。
              </p>
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>デッキ・設定を開く</span>
              </button>
            </div>
          ) : activeAnkiDeck.length === 0 && waitingInDeckCount > 0 ? (
            <div className="py-5 px-4 bg-indigo-950/30 rounded-xl border border-indigo-700/50 text-center space-y-2.5">
              <div className="flex items-center justify-center gap-2 text-indigo-300 font-bold text-sm">
                <Clock className="w-5 h-5 text-indigo-400" />
                <span>ステップ1完了！再確認待ちのカードが {waitingInDeckCount}枚 あります</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed max-w-xl mx-auto">
                1回目に「Good (10分後)」「Hard (6分後)」「Again (1分後)」を押したカードは2回目の確認待ちに入っています（本日完了 {completedAnkiDeck.length}枚）。時間経過で再出題されますが、今すぐ2回目を答えて本日完了にできます。
              </p>
              <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleStartAnkiExercise(waitingAnkiDeck, 0, false, true)}
                  className="text-xs font-black text-white px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 border border-indigo-400/50 inline-flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-indigo-500/20"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>待機中の {waitingInDeckCount}枚 を今すぐ再確認して本日完了にする ▶</span>
                </button>
              </div>
            </div>
          ) : activeAnkiDeck.length === 0 ? (
            <div className="py-5 px-4 bg-emerald-950/30 rounded-xl border border-emerald-800/40 text-center space-y-2">
              <div className="flex items-center justify-center gap-2 text-emerald-400 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>
                  本日のAnki演習（{completedAnkiDeck.length}枚完了
                  {skippedAnkiDeck.length > 0 ? ` · スキップ${skippedAnkiDeck.length}枚` : ''}）をクリアしました！
                </span>
              </div>
              <p className="text-xs text-slate-400">
                すべての評価結果が記憶モデル（D・S・R）へ反映されました。「完了分（{completedAnkiDeck.length}枚）」から内容を確認できます。
              </p>
              <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    const reopened: Record<string, boolean> = {};
                    ankiDailyDeck.forEach((c) => {
                      reopened[c.id] = true;
                    });
                    setReopenedDrillIds(reopened);
                    setCompletedDrillIds({});
                    setSkippedDrillIds({});
                    setDrillDoneToday(false);
                    StorageService.setDailyMenuItem(completedDrillItemsKey, '{}');
                    StorageService.setDailyMenuItem(skippedDrillItemsKey, '{}');
                    StorageService.setDailyMenuItem(drillDoneKey, 'false');
                    handleStartAnkiExercise(ankiDailyDeck, 0, false, false);
                  }}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/40 inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>リセットしてもう一度演習する</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('notion')}
                  className="text-xs font-bold text-indigo-300 hover:text-white px-3 py-1.5 rounded-lg bg-indigo-950/60 border border-indigo-700/60 inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Notionトグル{notionDailyTheories.length}題へ進む ▶</span>
                </button>
              </div>
            </div>
          ) : (
            /* Grid of active Anki cards */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {activeAnkiDeck.map((card, idx) => (
                <AnkiDrillCardTile
                  key={card.id}
                  card={card}
                  idx={idx}
                  todayStr={todayStr}
                  minuteNowTick={ankiMinuteTick}
                  onStart={handleStartActiveDrillTile}
                  onSkip={handleSkipDrillCardToday}
                />
              ))}
            </div>
          )}

          {/* Waiting Cards Section (visible even when active cards remain so users never wonder where rated cards went) */}
          {activeAnkiDeck.length > 0 && waitingAnkiDeck.length > 0 && (
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-2 text-indigo-300 font-bold">
                  <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span>再確認待ち（{waitingAnkiDeck.length}枚）</span>
                  <span className="text-[11px] font-normal text-slate-400">
                    1回目の評価後（1〜10分待ち）のカードです。時間経過か「今すぐ再確認」の完了で本日完了になります
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartAnkiExercise(waitingAnkiDeck, 0, false, true)}
                  className="text-[11px] font-bold text-white px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 transition cursor-pointer shrink-0"
                >
                  待機中をまとめて再確認 ▶
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {waitingAnkiDeck.map((card, wIdx) => {
                  const preview = formatAnkiDrillCardPreview(card, todayStr, nowTick);
                  return (
                    <div
                      key={`wait-${card.id}`}
                      onClick={() => handleStartAnkiExercise(waitingAnkiDeck, wIdx, false, true)}
                      className="p-2.5 rounded-xl bg-indigo-950/20 border border-indigo-800/50 hover:border-indigo-500 transition cursor-pointer flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-indigo-300 font-mono truncate">
                          {preview.unitChip} · {preview.statusLabel}
                        </div>
                        <div className="font-bold text-slate-200 truncate mt-0.5">{preview.title}</div>
                      </div>
                      <span className="text-[11px] font-bold text-indigo-300 shrink-0">再確認 ▶</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Completed Anki Cards Archive Section */}
          {showCompletedDrill && completedAnkiDeck.length > 0 && (
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>本日消化したAnkiカード一覧（{completedAnkiDeck.length}枚）</span>
                </span>
                <span className="text-[11px] text-slate-400">クリックで復習・未完了へ戻せます</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 opacity-85">
                {completedAnkiDeck.map((card, cIdx) => {
                  const preview = formatAnkiDrillCardPreview(card, todayStr, nowTick);
                  return (
                    <div
                      key={`done-${card.id}`}
                      className="p-3 rounded-xl bg-slate-950/40 border border-emerald-900/40 text-xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1 font-bold truncate">
                            <Check className="w-3 h-3 shrink-0" />
                            <span className="truncate">済 · {preview.unitChip}</span>
                          </span>
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-900 text-slate-400 border border-slate-800 shrink-0 tabular-nums">
                            {card.intervalDays}日後
                          </span>
                        </div>
                        <div className="font-medium text-slate-300 line-clamp-2 leading-snug">
                          {preview.title}
                        </div>
                      </div>

                      <div className="mt-2.5 pt-1.5 border-t border-slate-850 flex items-center justify-between text-[10px]">
                        <button
                          type="button"
                          onClick={() => handleUnmarkDrillItemCompleted(card.id)}
                          className="text-slate-400 hover:text-amber-400 underline cursor-pointer"
                        >
                          未完了に戻す
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartAnkiExercise(completedAnkiDeck, cIdx, true)}
                          className="text-indigo-300 hover:text-white font-bold cursor-pointer"
                        >
                          復習する ▶
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: NOTION TOGGLE 3 THEORIES (本丸：Notionトグル暗記 3題)       */}
      {/* ================================================================= */}
      {activeTab === 'notion' && (
        <div className="space-y-4">
          {/* Subheader banner with phase rule, Anki due alert, remaining count & graduated deck */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs flex-wrap p-2.5 rounded-xl bg-slate-950/60 border border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-300 font-bold">
                残り <strong className="text-indigo-400 font-mono text-sm">{activeNotionTheories.length}</strong> / {notionDailyTheories.length}題
              </span>
              <span className="text-slate-600">|</span>

              {/* 📅 本試験カレンダー連動フェーズバッジ */}
              <div className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${dynamicPhaseInfo.phaseBadge}`} title="税理士本試験までの学習月・習得状況に連動した出題比率">
                <span>📅 {dynamicPhaseInfo.phaseName}（{dynamicPhaseInfo.phaseRule}）</span>
              </div>

              {/* 👑 Anki忘却曲線期日到来バッジ */}
              {dueTheoriesCount > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/50 flex items-center gap-1" title="全柱◎の定着復習期日（3/7/14/30日後）が到来した論点">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>
                    {dynamicPhaseInfo.targetNew > 0
                      ? `新規理論優先表示（期日復習 ${dueTheoriesCount}題あり）`
                      : `Anki期日到来 ${dueTheoriesCount}題優先`}
                  </span>
                </span>
              )}

              {/* 🟢 即時永続化インジケーター */}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 transition-all ${
                  justSaved
                    ? 'bg-emerald-950 text-emerald-300 border-emerald-500 shadow-sm shadow-emerald-500/20'
                    : 'bg-slate-900/90 text-slate-400 border-slate-800'
                }`}
                title="柱（◎○❌）をタップするごとに0秒でローカル永続化とクラウド保存が実行されます"
              >
                <Check className={`w-3 h-3 ${justSaved ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span>{justSaved ? 'タップ即時保存完了 ✔' : '即時保存稼働中'}</span>
              </span>

              {/* 🎓 卒業・Anki定着復習デッキ一覧トグル */}
              <button
                type="button"
                onClick={() => setShowGraduatedList(!showGraduatedList)}
                className="text-[11px] font-bold text-yellow-300 hover:text-yellow-200 bg-yellow-950/50 border border-yellow-700/50 px-2 py-0.5 rounded-md flex items-center gap-1 transition cursor-pointer"
                title="全柱が◎（マスター）になりAnki分散学習に入った卒業論点一覧を表示"
              >
                <GraduationCap className="w-3.5 h-3.5 text-yellow-400" />
                <span>卒業デッキ: {graduatedTheories.length} / {subjectTheories.length}題</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${showGraduatedList ? 'rotate-180' : ''}`} />
              </button>

              {completedNotionTheories.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCompletedNotion(!showCompletedNotion)}
                  className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-slate-900 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition cursor-pointer flex items-center gap-1"
                >
                  <span>{showCompletedNotion ? '完了分を隠す' : `本日クリア（${completedNotionTheories.length}題）`}</span>
                  <ChevronDown className={`w-3 h-3 transition-transform ${showCompletedNotion ? 'rotate-180' : ''}`} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* すべて開く / すべて閉じる */}
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  activeNotionTheories.forEach((th) => {
                    next[`th-${th.id}`] = true;
                    getParentSectionsForTheory(th).forEach((p) => {
                      next[`p-${th.id}-${p.num}`] = true;
                      (p.subSections || []).forEach((s) => {
                        next[`sec-${th.id}-${p.num}-${s.heading}`] = true;
                      });
                    });
                  });
                  setOpenNotionSections(next);
                }}
                className="text-[10px] font-bold text-cyan-300 hover:text-white bg-slate-900 border border-cyan-800/60 px-2 py-1 rounded-lg transition cursor-pointer"
                title="表示中のすべての柱トグルを開いて条文を確認"
              >
                全柱を開く
              </button>
              <button
                type="button"
                onClick={() => {
                  const next: Record<string, boolean> = {};
                  activeNotionTheories.forEach((th, idx) => {
                    next[`th-${th.id}`] = idx === 0;
                    getParentSectionsForTheory(th).forEach((p) => {
                      next[`p-${th.id}-${p.num}`] = true;
                      (p.subSections || []).forEach((s) => {
                        next[`sec-${th.id}-${p.num}-${s.heading}`] = false;
                      });
                    });
                  });
                  setOpenNotionSections(next);
                }}
                className="text-[10px] font-bold text-slate-300 hover:text-white bg-slate-900 border border-slate-700 px-2 py-1 rounded-lg transition cursor-pointer"
                title="柱の中身をすべて閉じて見出しだけで暗唱チェック"
              >
                全柱を閉じる
              </button>

              {/* 🔄 別の3問にチェンジ ボタン */}
              <button
                type="button"
                onClick={() => setNotionShuffleOffset((p) => p + 1)}
                className="text-[11px] font-bold text-amber-300 hover:text-white bg-slate-900 hover:bg-slate-850 border border-amber-500/50 hover:border-amber-400 px-2.5 py-1 rounded-lg flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-sm"
                title="別の出題候補にローテーションします"
              >
                <RotateCcw className="w-3 h-3 text-amber-400" />
                <span>別の3問にチェンジ 🔄</span>
              </button>

              <div className="text-[11px] font-mono font-bold text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/60 hidden sm:block">
                厳選 {notionDailyTheories.length}題
              </div>
            </div>
          </div>

          {/* 色分け凡例バー */}
          <TheoryColorLegend className="px-1" />

          {/* 🎓 卒業生（全柱◎達成）× Anki忘却曲線復習デッキ ドロワー */}
          {showGraduatedList && (
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-yellow-950/30 via-slate-950 to-slate-950 border border-yellow-600/40 space-y-2.5 animate-in fade-in duration-150">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                <span className="font-bold text-yellow-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-yellow-400" />
                  <span>全柱マスター達成・Anki忘却曲線 定着デッキ（{graduatedTheories.length}題）</span>
                </span>
                <span className="text-[10px] text-slate-400">
                  全柱◎達成後、FSRS-7の記憶安定性（S）・難易度（D）・目標定着率に基づき最適な次回復習日が計算されます
                </span>
              </div>
              {graduatedTheories.length === 0 ? (
                <p className="text-xs text-slate-400 py-1">
                  まだ卒業した論点はありません。論点内のすべての柱を「◎ 完璧！」にすると卒業し、Anki分散学習デッキに登録されて次の論点へ進みます！
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {graduatedTheories.map((gt) => {
                    const srs = srsMap[gt.id];
                    const isDue = !srs || !srs.nextDueDate || srs.nextDueDate <= todayStr;
                    let daysLeft = 0;
                    if (srs?.nextDueDate) {
                      const diff = Math.ceil((new Date(srs.nextDueDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24));
                      daysLeft = diff;
                    }

                    return (
                      <div
                        key={`grad-${gt.id}`}
                        onClick={() => onSelectTheory(gt.id)}
                        className={`p-2.5 rounded-lg border flex items-center justify-between text-xs cursor-pointer group transition ${
                          isDue
                            ? 'bg-amber-950/40 border-amber-500/80 hover:border-amber-400'
                            : 'bg-slate-900/80 border-yellow-700/40 hover:border-yellow-500'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isDue ? 'text-amber-400' : 'text-yellow-400'}`} />
                          <span className="font-mono font-bold text-yellow-300">問{gt.theoryNumber}</span>
                          <span className="truncate text-slate-200 group-hover:text-white font-medium">{gt.title}</span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 ml-2">
                          <span className="text-[10px] font-mono font-bold text-indigo-300 bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-800">
                            {srs?.fsrs
                              ? `D:${srs.fsrs.difficulty.toFixed(1)} S:${srs.fsrs.stability.toFixed(1)}d`
                              : `Lv.${srs?.level || 1}（${srs?.intervalDays || 3}日）`}
                          </span>
                          {isDue ? (
                            <span className="text-[10px] font-bold text-amber-300 bg-amber-950/90 px-1.5 py-0.5 rounded border border-amber-500">
                              ⚠️ 本日期日！
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-850">
                              次回: {srs?.nextDueDate ? srs.nextDueDate.slice(5) : '予定'}（あと{daysLeft}日）
                            </span>
                          )}
                          {srs && srs.lapseCount > 0 && (
                            <span className="text-[9px] font-mono text-rose-400 bg-rose-950/60 px-1 rounded border border-rose-800/60" title={`忘却回数: ${srs.lapseCount}回`}>
                              忘{srs.lapseCount}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* All active Notion theories completed */}
          {activeNotionTheories.length === 0 ? (
            <div className="py-6 px-4 bg-indigo-950/30 rounded-2xl border border-indigo-800/40 text-center space-y-2.5">
              <div className="flex items-center justify-center gap-2 text-indigo-300 font-black text-sm sm:text-base">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span>🎉 本日のNotionトグル全{notionDailyTheories.length}題の暗記チェック完了！</span>
              </div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                素晴らしい集中力です！本日の重要理論の骨格が定着しました。下の「完了分を表示」からいつでも復習できます。
              </p>
              <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setCompletedTheoryIds({});
                    setToggleDoneToday(false);
                    StorageService.setDailyMenuItem(completedTheoriesKey, '{}');
                    StorageService.setDailyMenuItem(toggleDoneKey, 'false');
                    if (!auth.currentUser) {
                      setTimeout(() => {
                        StorageService.pushToServer().catch(() => {});
                      }, 600);
                    }
                  }}
                  className="text-xs font-bold text-amber-400 hover:text-amber-300 px-3 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/40 inline-flex items-center gap-1 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>リセットしてもう一度3題チェックする</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {activeNotionTheories.map((theory, tIdx) => {
                const parents = getParentSectionsForTheory(theory);
                const isTheoryOpen = openNotionSections[`th-${theory.id}`] ?? (tIdx === 0);
                const selection = notionDailyMap.get(theory.id);
                const stats = theoriesMasteryById.get(theory.id) || getTheoryMasteryStats(theory);

                return (
                  <div
                    key={theory.id}
                    className="rounded-2xl bg-slate-950/80 border border-slate-800 overflow-hidden shadow-md"
                  >
                    {/* 大トグル: 理論タイトル & 理由バッジ */}
                    <div
                      onClick={() => toggleNotionItem(`th-${theory.id}`)}
                      className="p-3.5 sm:p-4 bg-slate-900/90 hover:bg-slate-900 border-b border-slate-800/80 flex items-center justify-between gap-3 cursor-pointer select-none transition flex-wrap"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="text-slate-400 group-hover:text-white transition-transform">
                          {isTheoryOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </div>
                        <span className="text-xs font-mono font-black text-slate-950 bg-amber-400 px-2 py-0.5 rounded-md">
                          問{theory.theoryNumber}
                        </span>

                        {/* 出題理由バッジ (苦手復習 / 育成中 / 新規前進) */}
                        {selection && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${selection.badgeStyle}`}
                            title={selection.reasonDesc}
                          >
                            {selection.reasonBadge}
                          </span>
                        )}

                        {theory.subCategory && (
                          <span className="text-[10px] font-bold text-indigo-300 bg-indigo-950/80 border border-indigo-700/60 px-1.5 py-0.5 rounded">
                            {theory.subCategory}
                          </span>
                        )}

                        {isResidentCh3MainTheory(theory) && (
                          <span className="text-[10px] font-black text-amber-200 bg-amber-950/80 border border-amber-500/70 px-1.5 py-0.5 rounded">
                            🎯 3章メイン
                          </span>
                        )}

                        {isResidentCh1MaintenanceTheory(theory) && (
                          <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/80 border border-cyan-700/70 px-1.5 py-0.5 rounded">
                            🔁 維持復習
                          </span>
                        )}

                        <span className="font-bold text-white text-xs sm:text-sm">
                          {theory.title}
                        </span>

                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          theory.priorityRank === 'S'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800/80'
                            : 'bg-amber-950 text-amber-300 border border-amber-800/80'
                        }`}>
                          {theory.priorityRank}ランク
                        </span>

                        {/* 柱進捗ミニバッジ */}
                        <span className="text-[10px] font-mono font-bold text-slate-300 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                          ◎ {stats.masteredPillars} / {stats.totalPillars}柱
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* 1題クリアボタン（この理論を消して達成にする） */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMarkTheoryCompleted(theory.id, theory.title);
                          }}
                          className="text-[11px] font-black text-emerald-300 hover:text-white px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-600/70 inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-sm shadow-emerald-500/20"
                          title="この理論の暗記想起チェックを完了にしてメニューから消す"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>暗記完了！クリア ✔</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectTheory(theory.id);
                          }}
                          className="text-[11px] font-bold text-amber-400 hover:text-amber-300 px-2.5 py-1.5 rounded-lg bg-amber-950/40 border border-amber-800/40 inline-flex items-center gap-1 transition shrink-0"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>本格特訓 ▶</span>
                        </button>
                      </div>
                    </div>

                    {/* 🎊 卒業条件達成バナー（全柱マスター時） */}
                    {stats.isGraduated && (
                      <div className="mx-3 sm:mx-4 mt-3 mb-1 p-2.5 rounded-xl bg-gradient-to-r from-yellow-500/20 via-amber-500/25 to-yellow-500/20 border border-yellow-400/60 text-yellow-200 text-xs font-bold flex items-center justify-between gap-2 shadow-md shadow-yellow-500/10 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-yellow-400 shrink-0" />
                          <span>🎉 全{stats.totalPillars}柱マスター達成！卒業条件を満たしました</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] bg-yellow-500/20 border border-yellow-400/50 px-2 py-0.5 rounded font-mono text-yellow-200 font-black">
                            暗記100% 卒業 🎓
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkTheoryCompleted(theory.id, theory.title);
                            }}
                            className="text-[11px] bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-black px-2.5 py-1 rounded-md transition shadow flex items-center gap-1 cursor-pointer active:scale-95"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>クリアして次へ進む ▶</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* 中トグル & 小トグル一覧 */}
                    {isTheoryOpen && (
                      <div className="p-3 sm:p-4 space-y-3 bg-[#0A0F1D]/80">
                        {/* FSRS-7 4段階評価バー (Memoized O(1) Lookup) */}
                        {(() => {
                          const cached = theoryPreviewsMap.get(theory.id);
                          if (!cached) return null;
                          const { previews, retrievability, difficulty, stability } = cached;
                          const srs = srsMap[theory.id];

                          return (
                            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2 mb-3">
                              <div className="flex items-center justify-between text-[11px] text-slate-400 flex-wrap gap-2">
                                <div className="flex items-center gap-3 font-mono">
                                  <span>D(難度): <strong className="text-slate-200">{difficulty.toFixed(1)}</strong></span>
                                  <span>S(安定): <strong className="text-slate-200">{stability.toFixed(1)}日</strong></span>
                                  {retrievability !== null && (
                                    <span>R%(想起): <strong className={retrievability < 0.7 ? 'text-rose-400' : 'text-emerald-400'}>{(retrievability * 100).toFixed(0)}%</strong></span>
                                  )}
                                  <span>次回期日: <strong className="text-amber-300">{srs?.nextDueDate || todayStr}</strong></span>
                                </div>
                                <span className="text-[10px] text-indigo-300 font-bold bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800">
                                  🧠 FSRS-7 個別最適化学習
                                </span>
                              </div>

                              {/* 4-Layer Theory Recall Toggle Bar */}
                              <div className="flex items-center justify-between flex-wrap gap-2 pt-0.5">
                                <span className="text-[10px] font-bold text-slate-400">
                                  想起チェック（1タップ記録）:
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      { key: 'title', label: 'タイトル' },
                                      { key: 'headings', label: '見出し' },
                                      { key: 'requirements', label: '要件' },
                                      { key: 'verbatim', label: '原文' },
                                    ] as Array<{ key: keyof TheoryRecallChecks; label: string }>
                                  ).map((layer) => {
                                    const checked = getTheoryRecallChecks(theory.id)[layer.key];
                                    return (
                                      <button
                                        key={layer.key}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleTheoryRecallLayer(theory.id, layer.key);
                                        }}
                                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold transition cursor-pointer ${
                                          checked
                                            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                            : 'bg-slate-950 border-slate-700 text-slate-400 hover:text-slate-200'
                                        }`}
                                      >
                                        {checked ? '✓ ' : ''}
                                        {layer.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRateTheoryFsrs(theory, 'again');
                                  }}
                                  className="p-2 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/60 text-center transition active:scale-95 cursor-pointer"
                                >
                                  <div className="text-[11px] font-black text-rose-300">1. Again (忘却)</div>
                                  <div className="text-[10px] font-mono text-rose-400/80">
                                    {previews.again.scheduledDays === 0 ? '本日再復習' : `${previews.again.scheduledDays}日後`}
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRateTheoryFsrs(theory, 'hard');
                                  }}
                                  className="p-2 rounded-lg bg-amber-950/40 hover:bg-amber-900/60 border border-amber-800/60 text-center transition active:scale-95 cursor-pointer"
                                >
                                  <div className="text-[11px] font-black text-amber-300">2. Hard (困難)</div>
                                  <div className="text-[10px] font-mono text-amber-400/80">
                                    {previews.hard.scheduledDays === 0 ? '本日再復習' : `${previews.hard.scheduledDays.toFixed(1)}日後`}
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRateTheoryFsrs(theory, 'good');
                                  }}
                                  className="p-2 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-800/60 text-center transition active:scale-95 cursor-pointer"
                                >
                                  <div className="text-[11px] font-black text-emerald-300">3. Good (普通)</div>
                                  <div className="text-[10px] font-mono text-emerald-400/80">
                                    {previews.good.scheduledDays.toFixed(1)}日後 ✔
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRateTheoryFsrs(theory, 'easy');
                                  }}
                                  className="p-2 rounded-lg bg-cyan-950/40 hover:bg-cyan-900/60 border border-cyan-800/60 text-center transition active:scale-95 cursor-pointer"
                                >
                                  <div className="text-[11px] font-black text-cyan-300">4. Easy (簡単)</div>
                                  <div className="text-[10px] font-mono text-cyan-400/80">
                                    {previews.easy.scheduledDays.toFixed(1)}日後 ⚡
                                  </div>
                                </button>
                              </div>

                              {lastTheoryAgainCapture?.theoryId === theory.id && (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-2.5 rounded-lg bg-rose-950/35 border border-rose-500/40 space-y-1.5"
                                >
                                  <div className="flex items-center justify-between text-[11px] text-rose-200 font-bold">
                                    <span>Againの失点原因を1タップ記録（任意）</span>
                                    <button
                                      type="button"
                                      onClick={() => setLastTheoryAgainCapture(null)}
                                      className="text-slate-400 hover:text-white text-[10px]"
                                    >
                                      閉じる
                                    </button>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {MISTAKE_CAUSE_LIST.map((cause) => {
                                      const active = lastTheoryAgainCapture.causes.includes(cause.id);
                                      return (
                                        <button
                                          key={cause.id}
                                          type="button"
                                          onClick={() => handleToggleTheoryAgainCause(cause.id)}
                                          className={`min-h-[34px] px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                                            active
                                              ? cause.chipClass
                                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-rose-400/50'
                                          }`}
                                        >
                                          {cause.shortLabel}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        {parents.map((p, pIdx) => {
                          const isParentOpen = openNotionSections[`p-${theory.id}-${p.num}`] ?? true;

                          return (
                            <div
                              key={p.id || pIdx}
                              className="rounded-xl border border-slate-800/80 bg-slate-900/50 overflow-hidden"
                            >
                              {/* 中トグル (Parent Section Heading) */}
                              <div
                                onClick={() => toggleNotionItem(`p-${theory.id}-${p.num}`)}
                                className="px-3 py-2 bg-slate-900/80 flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer select-none border-b border-slate-800/60"
                              >
                                <div className="flex items-center gap-2">
                                  {isParentOpen ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                                  <span className="text-amber-400 font-mono">{p.num}</span>
                                  <span>{p.heading}</span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {p.subSections.length}本の柱
                                </span>
                              </div>

                              {/* 小トグル (Sub Sections / 各「柱」) */}
                              {isParentOpen && (
                                <div className="p-2 space-y-2">
                                  {p.subSections.map((sec, sIdx) => {
                                    const secKey = `sec-${theory.id}-${p.num}-${sec.heading}`;
                                    const isSecOpen = openNotionSections[secKey] ?? false;
                                    const pState = getPillarState(theory, sec.heading, sec.status);

                                    return (
                                      <div
                                        key={sIdx}
                                        className={`rounded-lg border transition-all ${
                                          pState.status === 'mastered'
                                            ? 'bg-emerald-950/20 border-emerald-800/40'
                                            : pState.status === 'learning'
                                            ? 'bg-amber-950/20 border-amber-800/40'
                                            : 'bg-slate-950 border-slate-800'
                                        }`}
                                      >
                                        {/* Pillar toggle bar with inline 1-tap ❌/○/◎ buttons */}
                                        <div
                                          onClick={() => toggleNotionItem(secKey)}
                                          className="p-2.5 flex items-center justify-between gap-2 cursor-pointer select-none text-xs"
                                        >
                                          <div className="flex items-center gap-2 flex-wrap min-w-0 flex-1">
                                            {isSecOpen ? <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" /> : <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />}
                                            <span className="font-mono text-slate-400 font-bold shrink-0">{sec.num}</span>
                                            <span className="font-bold text-slate-100 break-words">{formatCleanPillarHeading(sec.heading)}</span>
                                            {sec.imageUrl && (
                                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/60">
                                                🖼️ 図解画像あり
                                              </span>
                                            )}
                                          </div>

                                          {/* Inline 1-Tap Quick Status Switcher (works even without opening toggle!) */}
                                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center bg-slate-950/90 p-0.5 rounded-lg border border-slate-800 gap-0.5">
                                              <button
                                                type="button"
                                                onClick={() => handleEvaluateNotionPillar(theory, sec, 'weak')}
                                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition cursor-pointer ${
                                                  pState.status === 'weak'
                                                    ? 'bg-rose-950 text-rose-300 border border-rose-700 font-black shadow-sm'
                                                    : 'text-slate-500 hover:text-rose-300'
                                                }`}
                                                title="❌ 要復習にする"
                                              >
                                                ❌
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleEvaluateNotionPillar(theory, sec, 'learning')}
                                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition cursor-pointer ${
                                                  pState.status === 'learning'
                                                    ? 'bg-amber-950 text-amber-300 border border-amber-600 font-black shadow-sm'
                                                    : 'text-slate-500 hover:text-amber-300'
                                                }`}
                                                title="○ 骨格覚えたにする"
                                              >
                                                ○
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleEvaluateNotionPillar(theory, sec, 'mastered')}
                                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded transition cursor-pointer ${
                                                  pState.status === 'mastered'
                                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-500 font-black shadow-sm'
                                                    : 'text-slate-500 hover:text-emerald-300'
                                                }`}
                                                title="◎ 完璧マスターにする"
                                              >
                                                ◎
                                              </button>
                                            </div>
                                          </div>
                                        </div>

                                        {/* Pillar Content when opened */}
                                        {isSecOpen && (
                                          <div className="p-3 border-t border-slate-800/80 space-y-2.5 text-xs bg-slate-950/90 animate-in fade-in duration-100">
                                            {/* 💡 ようは */}
                                            {sec.essence && (
                                              <div className="p-2 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-cyan-200 text-xs font-medium flex items-start gap-1.5">
                                                <span className="font-bold text-cyan-400 shrink-0">💡 ようは:</span>
                                                <span>{sec.essence}</span>
                                              </div>
                                            )}

                                            {/* 🎵 呪文・語呂合わせ */}
                                            {sec.mnemonic && (
                                              <div className="p-2 rounded-lg bg-amber-950/40 border border-amber-800/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 shadow-sm">
                                                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                                <span>語呂: {sec.mnemonic}</span>
                                              </div>
                                            )}

                                            {/* 🔍 【一字一句暗記対策】深掘り解説トグル */}
                                            {sec.deepDiveNote && (
                                              <details className="group rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-950/30 via-slate-900 to-slate-950 p-2.5 shadow-md transition-all text-xs">
                                                <summary className="flex items-center justify-between cursor-pointer font-bold text-amber-300 hover:text-amber-200 select-none list-none">
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-black">
                                                      🔥 暗記深掘り解説
                                                    </span>
                                                    <span className="text-[11px] text-amber-200 font-bold">理屈・背景＆一字一句攻略ドリル</span>
                                                  </div>
                                                  <span className="text-[10px] text-amber-400/80 group-open:rotate-180 transition-transform duration-200">
                                                    ▼
                                                  </span>
                                                </summary>
                                                <div className="mt-2.5 pt-2 border-t border-amber-500/20 text-slate-200 leading-relaxed font-sans whitespace-pre-wrap text-[11px] bg-slate-950/80 p-2.5 rounded-lg border border-slate-800/80">
                                                  {sec.deepDiveNote}
                                                </div>
                                              </details>
                                            )}

                                            {/* 🖼️ 柱ごとのビジュアルイメージ図（生成画像） */}
                                            {sec.imageUrl && (
                                              <div className="rounded-lg bg-slate-900 border border-indigo-500/40 p-2 space-y-1.5">
                                                <div className="text-[10px] font-bold text-indigo-300">🖼️ イメージ図解（{p.num}{sec.num} {formatCleanPillarHeading(sec.heading)}）</div>
                                                <img
                                                  src={sec.imageUrl}
                                                  alt={`${p.num}${sec.num} ${formatCleanPillarHeading(sec.heading)} イメージ図`}
                                                  referrerPolicy="no-referrer"
                                                  className="w-full rounded-lg border border-slate-800 object-contain bg-slate-950"
                                                />
                                              </div>
                                            )}

                                            {/* 🗺️ 判定フロー図解 */}
                                            {sec.diagram && (
                                              <div className="rounded-lg bg-slate-900 border border-indigo-900/40 p-2 space-y-1">
                                                <div className="text-[10px] font-bold text-indigo-300">🗺️ 構造・判定フロー</div>
                                                <pre className="font-mono text-[10px] sm:text-[11px] text-indigo-200 leading-relaxed overflow-x-auto p-1.5 bg-slate-950 rounded border border-slate-800 whitespace-pre">
                                                  {sec.diagram}
                                                </pre>
                                              </div>
                                            )}

                                            {/* 本文（条文：改行・区切り・色分け表示） */}
                                            <FormattedTheoryBody
                                              body={sec.body}
                                              keywords={[
                                                ...(theory.clozeKeywords || []),
                                                ...(sec.keyPoints || []),
                                              ]}
                                              compact
                                            />

                                            {/* 🔑 暗記キーフレーズ */}
                                            {sec.keyPoints && sec.keyPoints.length > 0 && (
                                              <div className="flex flex-wrap gap-1 pt-1.5 border-t border-dashed border-slate-800">
                                                {sec.keyPoints.map((kp, kpI) => (
                                                  <span
                                                    key={kpI}
                                                    className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-amber-200/80 font-medium"
                                                  >
                                                    🔑 {kp}
                                                  </span>
                                                ))}
                                              </div>
                                            )}

                                            {/* 1-Tap Status Switcher */}
                                            <div className="pt-2 border-t border-slate-850 flex items-center justify-between gap-2 flex-wrap">
                                              <span className="text-[10px] text-slate-400">自己評価して更新:</span>
                                              <div className="flex items-center gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => handleEvaluateNotionPillar(theory, sec, 'weak')}
                                                  className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer ${
                                                    pState.status === 'weak'
                                                      ? 'bg-rose-950 text-rose-300 border-rose-600 font-black'
                                                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                                                  }`}
                                                >
                                                  ❌ まだ不安
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleEvaluateNotionPillar(theory, sec, 'learning')}
                                                  className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer ${
                                                    pState.status === 'learning'
                                                      ? 'bg-amber-950 text-amber-300 border-amber-600 font-black'
                                                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                                                  }`}
                                                >
                                                  ○ 骨格覚えた
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleEvaluateNotionPillar(theory, sec, 'mastered')}
                                                  className={`px-2 py-1 rounded text-[11px] font-bold border transition cursor-pointer ${
                                                    pState.status === 'mastered'
                                                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600 font-black'
                                                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                                                  }`}
                                                >
                                                  ◎ 完璧！
                                                </button>
                                              </div>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Bottom completion action bar for this theory */}
                        <div className="pt-3.5 mt-2 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap">
                          <div className="text-[11px] text-slate-300 flex items-center gap-2">
                            <span>本問の進捗:</span>
                            <span className="font-mono font-bold text-emerald-400">{stats.masteredPillars} / {stats.totalPillars}柱 完璧◎</span>
                            {stats.isGraduated ? (
                              <span className="text-[10px] font-bold text-yellow-300 bg-yellow-950/80 px-2 py-0.5 rounded border border-yellow-700/60">
                                🎓 全柱マスター達成済
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">
                                （あと{stats.remainingToGraduate}柱で卒業＆Ankiサイクルへ）
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleMarkTheoryCompleted(theory.id, theory.title)}
                            className="text-xs font-black text-white px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/50 flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 text-emerald-200" />
                            <span>この論点をクリアして次へ進む（残り {Math.max(0, activeNotionTheories.length - 1)}題）▶</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Completed Notion Theories Archive Section ("また見れる機能") */}
          {showCompletedNotion && completedNotionTheories.length > 0 && (
            <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>本日クリアした理論一覧（{completedNotionTheories.length}題）</span>
                </span>
                <span className="text-[11px] text-slate-400">クリックでいつでも再確認・復習可能</span>
              </div>

              <div className="space-y-2 opacity-90">
                {completedNotionTheories.map((theory) => (
                  <div
                    key={`done-notion-${theory.id}`}
                    className="p-3 rounded-xl bg-slate-950/60 border border-emerald-900/50 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                        <Check className="w-3.5 h-3.5" />
                        <span>クリア</span>
                      </span>
                      <span className="font-mono font-bold text-slate-400">問{theory.theoryNumber}</span>
                      <span className="font-bold text-slate-200">{theory.title}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-900 text-slate-400 border border-slate-800">
                        {theory.priorityRank}ランク
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleUnmarkTheoryCompleted(theory.id)}
                        className="text-[11px] text-slate-400 hover:text-amber-400 underline cursor-pointer"
                      >
                        未完了に戻す
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectTheory(theory.id)}
                        className="text-[11px] font-bold text-indigo-300 hover:text-white px-2.5 py-1 rounded-lg bg-indigo-950/60 border border-indigo-700/60 cursor-pointer"
                      >
                        中身を見る ▶
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: 3-DAY MORNING/NIGHT RETENTION (■3 3日間定着管理)           */}
      {/* ================================================================= */}
      {activeTab === '3day' && (
        <Suspense fallback={<div className="p-4 text-xs text-slate-400">読み込み中...</div>}>
          <ThreeDayRetentionPanel
            theories={theories}
            schedulesMap={threeDayMap}
            onSaveSchedule={(theoryId, nextSchedule) => {
              StorageService.saveThreeDaySchedule(theoryId, nextSchedule);
              setThreeDayMap((prev) => ({ ...prev, [theoryId]: nextSchedule }));
            }}
            onJumpToTheory={(theoryId) => onSelectTheory(theoryId)}
          />
        </Suspense>
      )}

      {/* ================================================================= */}
      {/* SEPARATE BOOKKEEPING (PROFIT & LOSS) DAILY MENU                   */}
      {/* ================================================================= */}
      <DailyBookkeepingMenuPanel
        calculations={calculations}
        onUpdateCalculation={onUpdateCalculation}
        onRecordStudyTime={onRecordStudyTime}
        onJumpToCalculation={onJumpToCalculation}
      />

      {/* ================================================================= */}
      {/* MODAL: ANKI EXERCISE PLAYER (大・中・小デッキ SM-2連動演習)       */}
      {/* ================================================================= */}
      {isDrillOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4">
          <div className="w-full max-w-2xl bg-[#0D131F] border border-slate-700 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            {currentAnkiCard ? (
              <>
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-black text-xs text-slate-950 bg-amber-400 px-2 py-0.5 rounded-md shrink-0 tabular-nums">
                    残り {activeModalAnkiQueue.length}枚
                    {drillSessionInitialTotal > activeModalAnkiQueue.length
                      ? ` / ${drillSessionInitialTotal}`
                      : ''}
                  </span>
                  {drillIsLearnAheadMode && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 shrink-0">
                      再確認ステップ（Good/Easyで本日完了）
                    </span>
                  )}
                  {(isDrillReviewMode || currentAnkiCardFsrsMeta?.isPreDueReviewCard) && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700/60 shrink-0">
                      Cram確認（FSRS非反映）
                    </span>
                  )}
                  <span className="text-xs font-bold text-slate-200 truncate">
                    {currentAnkiCard.deckName.replace(/::/g, ' › ')}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap text-[11px] text-slate-400 font-mono">
                  {currentAnkiCard.sourceExam && (
                    <span className="text-amber-300/90 font-sans font-semibold">{currentAnkiCard.sourceExam}</span>
                  )}
                  <span>·</span>
                  <span>{getAnkiStageBadge(currentAnkiCard).label}</span>
                  {currentAnkiCard.estimatedMinutes && (
                    <>
                      <span>·</span>
                      <span>目安{currentAnkiCard.estimatedMinutes}分</span>
                    </>
                  )}
                  {currentAnkiCardFsrsMeta && (
                    <>
                      <span>·</span>
                      <span>
                        {currentAnkiCardFsrsMeta.typeMeta.shortLabel} (D:{currentAnkiCardFsrsMeta.difficulty != null ? currentAnkiCardFsrsMeta.difficulty.toFixed(1) : '—'} / S:{currentAnkiCardFsrsMeta.stability != null ? `${currentAnkiCardFsrsMeta.stability.toFixed(1)}d` : '—'} / R:{currentAnkiCardFsrsMeta.retrievability != null ? `${Math.round(currentAnkiCardFsrsMeta.retrievability * 100)}%` : '新規'})
                      </span>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDrillOpen(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300 rounded-full"
                style={{
                  width: `${Math.max(
                    4,
                    Math.round(
                      ((Math.max(0, drillSessionInitialTotal - activeModalAnkiQueue.length)) /
                        Math.max(1, drillSessionInitialTotal || activeModalAnkiQueue.length)) *
                        100
                    )
                  )}%`,
                }}
              />
            </div>

            {/* Card Front (Interactive Checkable Lines) */}
            <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 flex-wrap">
                <span className="font-bold text-cyan-400">
                  問題（行タップで読了チェック可能）
                </span>
                <div className="flex items-center gap-2 font-mono tabular-nums">
                  {Object.values(checkedFrontLines[currentAnkiCard.id] || {}).some(Boolean) && (
                    <button
                      type="button"
                      onClick={() => resetCardLineChecks(currentAnkiCard.id)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[10px] font-bold cursor-pointer"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>チェック解除</span>
                    </button>
                  )}
                  <span>
                    正解 {currentAnkiCard.repetitions}回
                    {(currentAnkiCard.lapses || 0) > 0 && ` · 忘却 ${currentAnkiCard.lapses}回`}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5">
                {currentAnkiCard.front.split('\n').map((line, lineIdx) => {
                  if (!line.trim()) {
                    return <div key={lineIdx} className="h-1.5" />;
                  }
                  const isChecked = Boolean(checkedFrontLines[currentAnkiCard.id]?.[lineIdx]);
                  return (
                    <button
                      key={lineIdx}
                      type="button"
                      onClick={() => toggleFrontLineCheck(currentAnkiCard.id, lineIdx)}
                      className={`w-full flex items-start gap-2 px-2 py-1 text-left rounded-lg transition-colors border cursor-pointer ${
                        isChecked
                          ? 'bg-emerald-950/30 border-emerald-500/25 text-slate-500'
                          : 'bg-transparent border-transparent hover:bg-slate-900/70 hover:border-slate-800 text-slate-100'
                      }`}
                    >
                      <span className="shrink-0 mt-0.5">
                        {isChecked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-500" />
                        )}
                      </span>
                      <span
                        className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words font-medium ${
                          isChecked ? 'line-through decoration-slate-600' : ''
                        }`}
                      >
                        {line}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Reveal Answer CTA */}
              {!isAnkiAnswerShown && (
                <div className="pt-3 flex flex-col sm:flex-row gap-2">
                  {currentAnkiCardSteps.length > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={handleRevealNextAnkiStep}
                        className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 transition cursor-pointer"
                      >
                        <ArrowRight className="w-4 h-4" />
                        <span>1ステップずつ表示（1 / {currentAnkiCardSteps.length}）</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRevealAllAnkiSteps}
                        className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-xs px-4 transition cursor-pointer"
                      >
                        <Eye className="w-4 h-4 text-cyan-400" />
                        <span>すべて表示</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsAnkiAnswerShown(true)}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-4 transition cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      <span>解答・解説を見る</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Card Back (Steps Ledger OR Standard Back + KeyPoint + SM-2 Ratings) */}
            {isAnkiAnswerShown && (
              <div className="space-y-3.5">
                {isRetirementAnkiCard(currentAnkiCard) && (
                  <Suspense fallback={null}>
                    <RetirementStepFlowBanner
                      card={currentAnkiCard}
                      visibleSteps={visibleAnkiStepGroups.flatMap((g) => g.items.map((i) => i.step))}
                      onOpenManualModal={() => setIsModalCheatSheetOpen(true)}
                    />
                  </Suspense>
                )}
                {(currentAnkiCheatSheetMatch || isRetirementAnkiCard(currentAnkiCard)) && (
                  <div className="flex flex-wrap justify-end gap-2">
                    {isRetirementAnkiCard(currentAnkiCard) && onJumpToRetirementMuscle && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsDrillOpen(false);
                          onJumpToRetirementMuscle();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors cursor-pointer min-h-[38px]"
                      >
                        <Flame className="w-3.5 h-3.5" />
                        <span>計算Muscle+ 退職所得完全攻略を開く</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsModalCheatSheetOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-bold transition-colors cursor-pointer min-h-[38px]"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-cyan-300" />
                      <span>📘 全体構造・攻略フローを確認（暗記シート）</span>
                    </button>
                  </div>
                )}
                <div className="rounded-xl bg-[#0B1120] border border-slate-700/80 p-4 space-y-3">
                  {currentAnkiCardSteps.length > 0 ? (
                    <>
                      {/* Step Progression Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          {currentAnkiStagesPresent.map((st) => {
                            const stStyle = TAC_STAGE_STYLES[st] || TAC_STAGE_STYLES['Ⅰ 各種所得の金額'];
                            const isReached = visibleAnkiStepGroups.some((g) => g.stage === st);
                            return (
                              <span
                                key={st}
                                className={`px-2 py-0.5 rounded border font-semibold ${
                                  isReached ? stStyle.badge : 'bg-slate-900 text-slate-500 border-slate-800 opacity-60'
                                }`}
                              >
                                {st}
                              </span>
                            );
                          })}
                        </div>
                        <span className="text-[11px] font-mono font-bold text-amber-300 tabular-nums">
                          {Math.min(revealedStepCount, currentAnkiCardSteps.length)} / {currentAnkiCardSteps.length} ステップ
                        </span>
                      </div>

                      {/* Step Navigation Controls */}
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/80 border border-slate-800 rounded-xl p-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleStepBackAnki}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            <span>{revealedStepCount <= 1 ? '閉じる' : '1つ戻す'}</span>
                          </button>
                          {revealedStepCount < currentAnkiCardSteps.length ? (
                            <button
                              type="button"
                              onClick={handleRevealNextAnkiStep}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer"
                            >
                              <span>次へ ({revealedStepCount + 1}/{currentAnkiCardSteps.length})</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-bold">
                              <Check className="w-3 h-3" />
                              <span>全表示済</span>
                            </span>
                          )}
                        </div>
                        {revealedStepCount < currentAnkiCardSteps.length ? (
                          <button
                            type="button"
                            onClick={handleRevealAllAnkiSteps}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-[11px] font-bold border border-cyan-500/35 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>残り全部表示</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAnkiAnswerShown(false);
                              setRevealedStepCount(0);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold border border-slate-700 cursor-pointer"
                          >
                            <EyeOff className="w-3 h-3" />
                            <span>解答を隠す</span>
                          </button>
                        )}
                      </div>

                      {/* Grouped Calculation Steps */}
                      <div className="space-y-2.5">
                        {visibleAnkiStepGroups.map((group) => {
                          const stStyle = TAC_STAGE_STYLES[group.stage] || TAC_STAGE_STYLES['Ⅰ 各種所得の金額'];
                          return (
                            <div key={group.stage} className={`rounded-xl bg-slate-950 border ${stStyle.border} overflow-hidden`}>
                              <div className={`px-3 py-1.5 border-b ${stStyle.header} flex items-center justify-between text-[11px] font-extrabold`}>
                                <span>{group.stage}</span>
                                <span className="text-[10px] font-mono opacity-80">計算過程</span>
                              </div>
                              <div className="divide-y divide-slate-800/70">
                                {group.items.map(({ step, index }) => {
                                  const tone = STEP_TONE_STYLES[step.noteTone || 'reason'];
                                  return (
                                    <div key={index} className="p-2.5 sm:p-3 space-y-1.5 text-xs">
                                      <div className="flex items-baseline justify-between gap-2 flex-wrap">
                                        <span className="inline-flex items-center gap-1.5 text-slate-200 font-bold">
                                          <span className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-mono text-slate-300 shrink-0">
                                            {index + 1}
                                          </span>
                                          <span>{step.label}</span>
                                        </span>
                                        {step.amountText && (
                                          <span className="font-mono tabular-nums font-bold text-amber-300 whitespace-nowrap">
                                            {step.amountText}
                                          </span>
                                        )}
                                      </div>
                                      {isRetirementAnkiCard(currentAnkiCard) && (
                                        <Suspense fallback={null}>
                                          <RetirementStepLocationBadge step={step} card={currentAnkiCard} />
                                        </Suspense>
                                      )}
                                      {step.formula && (
                                        <div className="font-mono text-[11px] text-slate-200 tabular-nums whitespace-pre-wrap leading-relaxed bg-slate-900/55 border border-slate-800/80 rounded-lg px-2.5 py-1.5">
                                          {step.formula}
                                        </div>
                                      )}
                                      {step.note && (
                                        <div className={`rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed ${tone.box}`}>
                                          <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-bold mr-1.5 ${tone.badge}`}>
                                            {tone.label}
                                          </span>
                                          <span>{step.note}</span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    /* Standard Theory / Plain Flashcard Answer */
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-emerald-400">解答・解説</span>
                        <button
                          type="button"
                          onClick={() => setIsAnkiAnswerShown(false)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-white cursor-pointer"
                        >
                          <EyeOff className="w-3 h-3" />
                          <span>隠す</span>
                        </button>
                      </div>
                      <div className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-line font-mono bg-slate-900/60 border border-slate-800/80 rounded-lg p-3.5">
                        {currentAnkiCard.back}
                      </div>
                    </div>
                  )}

                  {currentAnkiCard.keyPoint &&
                    (currentAnkiCardSteps.length === 0 || revealedStepCount >= currentAnkiCardSteps.length) && (
                      <div className="rounded-lg bg-amber-500/10 border border-amber-500/35 px-3 py-2.5 text-xs text-amber-100 leading-relaxed">
                        <span className="font-bold text-amber-400 mr-1.5">合格の極意:</span>
                        {currentAnkiCard.keyPoint}
                      </div>
                    )}
                </div>

                {/* 4 FSRS-7 Rating Buttons */}
                {currentFsrsPreviews && (
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 flex-wrap gap-1">
                      <span>
                        FSRS-7 4段階評価（{currentAnkiCardFsrsMeta?.typeMeta.label}基準 · 忘却時は必ずAgain／Hard禁止）
                      </span>
                      <span className="font-mono tabular-nums">
                        本セッション: 評価 {drillReviewedInSession}回
                        {drillAgainInSession > 0 && ` · Again ${drillAgainInSession}回`}
                      </span>
                    </div>
                    {currentAnkiCardFsrsMeta && (
                      <div className="text-[10px] text-slate-400 bg-slate-950/60 border border-slate-800 rounded-lg px-2.5 py-1.5">
                        <strong className="text-rose-300">Again基準:</strong> {currentAnkiCardFsrsMeta.typeMeta.againRule}
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => handleRateAnkiExerciseCard('again')}
                        title={RATING_GUIDE_ITEMS[0].sub}
                        className="min-h-[56px] flex flex-col items-center justify-center rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/35 px-2.5 py-2 text-rose-300 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-bold">1. Again (忘却)</span>
                        <span className="text-[10px] text-rose-300/90 font-mono mt-0.5">
                          {currentAnkiCardFsrsMeta?.isPreDueReviewCard ? 'FSRS変更なし' : currentFsrsPreviews.again.label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateAnkiExerciseCard('hard')}
                        title={RATING_GUIDE_ITEMS[1].sub}
                        className="min-h-[56px] flex flex-col items-center justify-center rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 px-2.5 py-2 text-amber-300 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-bold">2. Hard (苦労正答)</span>
                        <span className="text-[10px] text-amber-300/90 font-mono mt-0.5">
                          {currentAnkiCardFsrsMeta?.isPreDueReviewCard ? 'FSRS変更なし' : currentFsrsPreviews.hard.label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateAnkiExerciseCard('good')}
                        title={RATING_GUIDE_ITEMS[2].sub}
                        className="min-h-[56px] flex flex-col items-center justify-center rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 px-2.5 py-2 text-emerald-300 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-bold">3. Good (普通)</span>
                        <span className="text-[10px] text-emerald-300/90 font-mono mt-0.5">
                          {currentAnkiCardFsrsMeta?.isPreDueReviewCard ? 'FSRS変更なし' : currentFsrsPreviews.good.label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRateAnkiExerciseCard('easy')}
                        title={RATING_GUIDE_ITEMS[3].sub}
                        className="min-h-[56px] flex flex-col items-center justify-center rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/35 px-2.5 py-2 text-cyan-300 transition-colors cursor-pointer"
                      >
                        <span className="text-xs font-bold">4. Easy (即答)</span>
                        <span className="text-[10px] text-cyan-300/90 font-mono mt-0.5">
                          {currentAnkiCardFsrsMeta?.isPreDueReviewCard ? 'FSRS変更なし' : currentFsrsPreviews.easy.label}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {lastDrillAgainCapture && (
              <div className="rounded-xl bg-rose-950/35 border border-rose-500/40 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-rose-200 truncate">
                    直前のAgain原因を1タップ記録（任意）: {lastDrillAgainCapture.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => setLastDrillAgainCapture(null)}
                    className="text-slate-400 hover:text-white text-[11px] shrink-0"
                  >
                    閉じる
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {MISTAKE_CAUSE_LIST.map((cause) => {
                    const active = lastDrillAgainCapture.causes.includes(cause.id);
                    return (
                      <button
                        key={cause.id}
                        type="button"
                        onClick={() => handleToggleDrillAgainCause(cause.id)}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[10px] font-bold transition cursor-pointer ${
                          active
                            ? cause.chipClass
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-rose-400/60'
                        }`}
                      >
                        {cause.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
              </>
            ) : (
              <div className="py-6 px-4 text-center space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsDrillOpen(false)}
                    className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {!isDrillReviewMode && waitingAnkiDeck.length > 0 ? (
                  <>
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-indigo-500/20 text-indigo-300">
                      <Clock className="w-7 h-7" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black text-white">
                        今すぐ解くカードを処理しました！（再確認待ち {waitingAnkiDeck.length}枚）
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed max-w-md mx-auto">
                        FSRS-7により、1回目に「Good (10分後)」「Hard (6分後)」「Again (1分後)」としたカードは再確認ステップに入っています（本日確定完了 {completedAnkiDeck.length}枚）。このまま続けて再確認して本日完了にすることもできます。
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => handleStartAnkiExercise(waitingAnkiDeck, 0, false, true)}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs cursor-pointer"
                      >
                        <Clock className="w-4 h-4" />
                        <span>待機中の {waitingAnkiDeck.length}枚 を今すぐ再確認して完了にする</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsDrillOpen(false)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 cursor-pointer"
                      >
                        <span>いったん閉じる</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-300">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-black text-white">
                        🎉 {isDrillReviewMode ? '復習確認を完了しました！' : `本日のFSRS-7演習を完了しました！`}
                      </h3>
                      <p className="text-xs text-slate-300">
                        {drillReviewedInSession}回の評価をFSRS-7記憶モデルへ保存しました。
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsDrillOpen(false)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>閉じる</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {isModalCheatSheetOpen && (currentAnkiCheatSheetMatch || isRetirementAnkiCard(currentAnkiCard)) && currentAnkiCard && (
        <Suspense fallback={null}>
          <CheatSheetTopicModal
            isOpen={isModalCheatSheetOpen}
            card={currentAnkiCard}
            match={currentAnkiCheatSheetMatch}
            onClose={() => setIsModalCheatSheetOpen(false)}
            onJumpToCheatSheet={
              onJumpToCalcCheatSheet
                ? () => {
                    setIsModalCheatSheetOpen(false);
                    setIsDrillOpen(false);
                    onJumpToCalcCheatSheet();
                  }
                : undefined
            }
            onJumpToRetirementMuscle={
              onJumpToRetirementMuscle
                ? () => {
                    setIsModalCheatSheetOpen(false);
                    setIsDrillOpen(false);
                    onJumpToRetirementMuscle();
                  }
                : undefined
            }
          />
        </Suspense>
      )}
    </div>
  );
});
