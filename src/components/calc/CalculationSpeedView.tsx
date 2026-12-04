import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  CheckCircle,
  XCircle,
  Flame,
  AlertCircle,
  Plus,
  TrendingDown,
  Award,
  ArrowLeft,
  ArrowRight,
  FileText,
  Image as ImageIcon,
  CheckSquare,
  Square,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  X,
  Eye,
  EyeOff,
  ExternalLink,
  BookOpen,
  ClipboardList,
  Sparkles,
  Link2,
} from 'lucide-react';
import {
  AnkiCard,
  AnkiReviewLog,
  CalculationItem,
  CalculationLog,
  CalcStageLap,
  MistakeCauseId,
  MistakeLinkedTarget,
  MistakeNoteRecord,
  SubjectId,
  StudySession,
  TheoryItem,
  UserExamReflection,
  UserExamReflectionHistoryEntry,
  UserExamReflectionWrongPerson,
} from '../../types';
import { StorageService } from '../../services/storage';
import { firePRCelebration, formatSeconds, formatTimeDigital } from '../../utils/confetti';
import { getJSTDateString } from '../../utils/date';
import { computeCalculationDiagnostics, SUBJECT_NAMES } from '../../utils/analytics';
import {
  MISTAKE_CAUSE_LIST,
  MISTAKE_CAUSE_META,
  normalizeMistakeCause,
  extractMistakeCauses,
} from '../../utils/adventureOs';
import {
  CALC_MISTAKE_CAUSES_7,
  getCalcMistakePrescription,
  createMistakeNoteRecord,
  resolveTheoryFiveStageProgress,
  recordTheoryStageAttempt,
  evaluateCalcSpeedGate,
  evaluateCalcPersonSpeedGate,
  acceptCalcSpeedShortening,
  acceptCalcPersonSpeedShortening,
  dismissCalcSpeedShortening,
  dismissCalcPersonSpeedShortening,
  revertCalcToAccuracyPhase,
  revertCalcPersonToAccuracyPhase,
  getEffectiveCalcTargetMinutes,
  getEffectiveCalcPersonTargetMinutes,
  evaluateCalcExamScopeSummary,
  CalcExamScopeSummary,
} from '../../utils/learningOs';
import {
  CALC_STAGES,
  buildStageTargets,
  getPastExamDetail,
  getPersonTimeBudgetMap,
  getPersonTimeBudgetMinutes,
  normalizeTaxpayerName,
} from '../../data/residentPastExams';
import {
  CheatSheetAnkiJumpTarget,
  CheatSheetJumpTarget,
  ResidentCalcCheatSheet,
} from './ResidentCalcCheatSheet';
import { RetirementMuscleStudio } from './RetirementMuscleStudio';
import { PensionAndWidowMasterStudio } from './PensionAndWidowMasterStudio';
import { MistakeNotesPanel } from './MistakeNotesPanel';
import { MistakeDashboard } from './MistakeDashboard';
import { MistakeLinkPicker } from './MistakeLinkPicker';
import { dedupeMistakeLinkedTargets } from '../../utils/mistakeLinkage';
import { CalcTheoryLinkPanel } from './CalcTheoryLinkPanel';
import { RETIREMENT_BASIC_STEPS, RETIREMENT_SPECIAL_FLOWS } from '../../data/retirementTaxGuide';
import { LiquorPastExamAnalysisView } from './LiquorPastExamAnalysisView';
import {
  syncCalcLogToAnkiCards,
  syncReflectionEntryToAnkiCards,
} from '../../utils/calcAnkiSync';
import type { BookkeepingCalcDetail } from '../../data/bookkeepingProfitLossTypes';
import {
  BOOKKEEPING_PL_CHAPTER_META,
  getBookkeepingIndexEntry,
  isBookkeepingProfitLossId,
} from '../../data/bookkeepingProfitLossIndex';
import {
  loadBookkeepingCalcDetail,
  prefetchBookkeepingCalcDetails,
} from '../../data/bookkeepingProfitLoss';
import type { BookkeepingGuideJumpTarget } from './BookkeepingTextbookGuide';

const BookkeepingTextbookGuide = lazy(() =>
  import('./BookkeepingTextbookGuide').then((m) => ({ default: m.BookkeepingTextbookGuide }))
);
const BookkeepingAnswerSheetView = lazy(() =>
  import('./BookkeepingAnswerSheetView').then((m) => ({ default: m.BookkeepingAnswerSheetView }))
);
const BookkeepingProblemMaterialsView = lazy(() =>
  import('./BookkeepingAnswerSheetView').then((m) => ({
    default: m.BookkeepingProblemMaterialsView,
  }))
);

interface CalculationSpeedViewProps {
  calculations: CalculationItem[];
  theories?: TheoryItem[];
  ankiCards?: AnkiCard[];
  initialCalcId?: string;
  initialCalcTs?: number;
  onUpdateCalculation: (updated: CalculationItem) => void;
  onAddCalculation: (newItem: CalculationItem) => void;
  onAddAnkiCards?: (cards: AnkiCard[]) => void;
  onUpdateAnkiCard?: (updated: AnkiCard) => void;
  onBatchUpsertAnkiCards?: (cards: AnkiCard[]) => void;
  onJumpToAnki?: (target: CheatSheetAnkiJumpTarget) => void;
  onJumpToTheory?: (
    theoryId?: string,
    level?: number,
    viewFormat?: string,
    returnToMistake?: { view: 'dashboard' | 'notes'; label?: string }
  ) => void;
  onRecordStudyTime: (
    subjectId: SubjectId,
    minutes: number,
    note: string,
    type?: StudySession['type']
  ) => void;
}

const ERROR_LABELS: Record<
  Exclude<CalculationLog['errorCategory'], 'none'>,
  { label: string; color: string; desc: string }
> = {
  lack_of_knowledge: {
    label: MISTAKE_CAUSE_META.lack_of_knowledge.label,
    color: MISTAKE_CAUSE_META.lack_of_knowledge.chipClass,
    desc: MISTAKE_CAUSE_META.lack_of_knowledge.desc,
  },
  recall_failure: {
    label: MISTAKE_CAUSE_META.recall_failure.label,
    color: MISTAKE_CAUSE_META.recall_failure.chipClass,
    desc: MISTAKE_CAUSE_META.recall_failure.desc,
  },
  identification_miss: {
    label: MISTAKE_CAUSE_META.identification_miss.label,
    color: MISTAKE_CAUSE_META.identification_miss.chipClass,
    desc: MISTAKE_CAUSE_META.identification_miss.desc,
  },
  observation_miss: {
    label: MISTAKE_CAUSE_META.observation_miss.label,
    color: MISTAKE_CAUSE_META.observation_miss.chipClass,
    desc: MISTAKE_CAUSE_META.observation_miss.desc,
  },
  judgment_miss: {
    label: MISTAKE_CAUSE_META.judgment_miss.label,
    color: MISTAKE_CAUSE_META.judgment_miss.chipClass,
    desc: MISTAKE_CAUSE_META.judgment_miss.desc,
  },
  structure_gap: {
    label: MISTAKE_CAUSE_META.structure_gap.label,
    color: MISTAKE_CAUSE_META.structure_gap.chipClass,
    desc: MISTAKE_CAUSE_META.structure_gap.desc,
  },
  execution_miss: {
    label: MISTAKE_CAUSE_META.execution_miss.label,
    color: MISTAKE_CAUSE_META.execution_miss.chipClass,
    desc: MISTAKE_CAUSE_META.execution_miss.desc,
  },
  speed_shortage: {
    label: MISTAKE_CAUSE_META.speed_shortage.label,
    color: MISTAKE_CAUSE_META.speed_shortage.chipClass,
    desc: MISTAKE_CAUSE_META.speed_shortage.desc,
  },
  time_allocation_miss: {
    label: MISTAKE_CAUSE_META.time_allocation_miss.label,
    color: MISTAKE_CAUSE_META.time_allocation_miss.chipClass,
    desc: MISTAKE_CAUSE_META.time_allocation_miss.desc,
  },
  procedure_stalled: {
    label: '⑤ 判断ミス（解法不発）',
    color: 'bg-amber-950/60 text-amber-300 border-amber-800/60',
    desc: '資料を見て次の工程が即座に出ず手が止まった',
  },
  calc_mistake: {
    label: '⑥ 処理ミス（計算・転記）',
    color: 'bg-cyan-950/60 text-cyan-300 border-cyan-800/60',
    desc: '電卓打ち間違い・端数処理（百円/千円未満切捨・切上）ミス',
  },
  misread: {
    label: '④ 観察ミス（読み違い）',
    color: 'bg-purple-950/60 text-purple-300 border-purple-800/60',
    desc: '前提条件・注記（30万以下・補てん・政治団体等）の見落とし',
  },
};

const MISTAKE_REASON_TAGS = [
  'R9改正ライン（62万/89万/123万）',
  '非課税判定（35万加算・均等割）',
  '給与・年金・事業所得',
  '配当・譲渡（分離/総合/損益通算）',
  '人的控除（配偶者/扶養/特定親族）',
  '物的控除（医療費/保険/小規模）',
  '調整控除',
  '配当控除・配当株割控除',
  '住宅借入金等特別税額控除',
  '寄附金税額控除（R8 IT基礎考慮）',
  '端数処理（百円/千円未満）',
  '資料見落とし・転記ミス',
];

function createEmptyReflection(examId: string = ''): UserExamReflection {
  return {
    examId,
    userAnswers: {},
    mistakeTags: {},
    memo: '',
    updatedAt: Date.now(),
    history: [],
  };
}

function loadExamReflection(examId?: string): UserExamReflection {
  if (!examId) return createEmptyReflection('');
  try {
    const saved = localStorage.getItem(`resident_reflection_${examId}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        examId,
        userAnswers: parsed?.userAnswers || {},
        mistakeTags: parsed?.mistakeTags || {},
        memo: typeof parsed?.memo === 'string' ? parsed.memo : '',
        updatedAt: typeof parsed?.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
        history: Array.isArray(parsed?.history) ? parsed.history : [],
      };
    }
  } catch {}
  return createEmptyReflection(examId);
}

function persistExamReflection(examId: string | undefined, reflection: UserExamReflection) {
  if (!examId) return;
  try {
    localStorage.setItem(`resident_reflection_${examId}`, JSON.stringify(reflection));
  } catch {}
}

function parseTaxYenInput(raw: string): number | null {
  const normalized = String(raw || '')
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[,\s円]/g, '')
    .trim();
  if (!normalized) return null;
  if (!/^-?\d+$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

interface CalcStopwatchReadoutProps {
  elapsedSecondsRef: React.MutableRefObject<number>;
  subscribeElapsed: (cb: (sec: number) => void) => () => void;
  syncVersion: number;
  stageStartSecond: number;
  stageLabel: string;
  stageTargetSeconds: number;
  stageGuide: string;
  effectiveBestTimeSeconds: number;
}

const CalcStopwatchReadout: React.FC<CalcStopwatchReadoutProps> = React.memo(({
  elapsedSecondsRef,
  subscribeElapsed,
  syncVersion,
  stageStartSecond,
  stageLabel,
  stageTargetSeconds,
  stageGuide,
  effectiveBestTimeSeconds,
}) => {
  const [seconds, setSeconds] = useState<number>(() => elapsedSecondsRef.current);

  useEffect(() => {
    setSeconds(elapsedSecondsRef.current);
  }, [syncVersion, elapsedSecondsRef]);

  useEffect(() => {
    return subscribeElapsed(setSeconds);
  }, [subscribeElapsed]);

  const stageElapsed = Math.max(0, seconds - stageStartSecond);
  const isStageOverBudget = stageTargetSeconds > 0 && stageElapsed > stageTargetSeconds;

  return (
    <>
      <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-xs px-2">
        <div className="text-slate-300 font-semibold">
          現在工程：{' '}
          <span className="text-cyan-300 font-bold">{stageLabel}</span>
        </div>
        <div
          className={`font-mono tabular-nums font-bold ${
            isStageOverBudget ? 'text-rose-400' : 'text-slate-300'
          }`}
        >
          工程経過 {formatTimeDigital(stageElapsed)} / 目安{' '}
          {formatTimeDigital(stageTargetSeconds)}
        </div>
      </div>

      <div className="text-5xl md:text-6xl font-black font-mono text-white tabular-nums tracking-wider">
        {formatTimeDigital(seconds)}
      </div>

      <p className="text-[11px] text-slate-400 text-center max-w-lg">
        {stageGuide}
      </p>

      {effectiveBestTimeSeconds > 0 && seconds > 0 && (
        <div className="text-xs font-mono tabular-nums">
          {seconds < effectiveBestTimeSeconds ? (
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              自己ベストより {formatSeconds(effectiveBestTimeSeconds - seconds)} リード中
            </span>
          ) : (
            <span className="text-rose-400 font-semibold">
              自己ベスト比 +{formatSeconds(seconds - effectiveBestTimeSeconds)} 経過
            </span>
          )}
        </div>
      )}
    </>
  );
});

export const CalculationSpeedView: React.FC<CalculationSpeedViewProps> = React.memo(({
  calculations,
  theories = [],
  ankiCards = [],
  initialCalcId,
  initialCalcTs,
  onUpdateCalculation,
  onAddCalculation,
  onAddAnkiCards,
  onUpdateAnkiCard,
  onBatchUpsertAnkiCards,
  onJumpToAnki,
  onJumpToTheory,
  onRecordStudyTime,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<SubjectId>('resident');
  const [residentFilter, setResidentFilter] = useState<'past_exam' | 'sim_exam' | 'drill' | 'all' | 'cheat_sheet' | 'retirement_muscle'>('past_exam');
  const [liquorFilter, setLiquorFilter] = useState<'past_analysis' | 'drill'>('past_analysis');
  const [bookkeepingFilter, setBookkeepingFilter] = useState<'wb_problem' | 'tb_example' | 'all' | 'textbook_guide'>('wb_problem');
  const [bookkeepingChapterFilter, setBookkeepingChapterFilter] = useState<'all' | number>('all');
  const [bkGuideInitialTarget, setBkGuideInitialTarget] = useState<BookkeepingGuideJumpTarget | null>(null);
  const [requestedRetireDrillId, setRequestedRetireDrillId] = useState<string | undefined>(undefined);
  const [cheatSheetInitialTarget, setCheatSheetInitialTarget] = useState<CheatSheetJumpTarget | null>(null);
  const [returnToMistakeView, setReturnToMistakeView] = useState<{
    view: 'dashboard' | 'notes';
    label?: string;
    targetTitle?: string;
  } | null>(null);
  const [selectedCalcId, setSelectedCalcId] = useState<string>('');
  const [showWeakPanel, setShowWeakPanel] = useState<boolean>(true);
  const [isPensionWidowModalOpen, setIsPensionWidowModalOpen] = useState<boolean>(false);

  // Learning OS states (■5, ■6, ■7)
  const [showMistakeNotesView, setShowMistakeNotesView] = useState<boolean>(false);
  const [showMistakeDashboard, setShowMistakeDashboard] = useState<boolean>(false);
  const [mistakeNotes, setMistakeNotes] = useState<MistakeNoteRecord[]>(() =>
    StorageService.getMistakeNotes()
  );
  const [calcPracticeMode, setCalcPracticeMode] = useState<'full' | 'efficiency'>('full');
  const [retryAttempted, setRetryAttempted] = useState<boolean>(false);
  const [retryPassed, setRetryPassed] = useState<boolean | undefined>(undefined);
  const [showQuickMistakeForm, setShowQuickMistakeForm] = useState<boolean>(false);
  const [quickWrongJudgment, setQuickWrongJudgment] = useState<string>('');
  const [quickCorrectJudgment, setQuickCorrectJudgment] = useState<string>('');
  const [quickNextCheckPoint, setQuickNextCheckPoint] = useState<string>('');
  const [quickLinkedTargets, setQuickLinkedTargets] = useState<MistakeLinkedTarget[]>([]);
  const [quickSavedNoteId, setQuickSavedNoteId] = useState<string | undefined>(undefined);

  useEffect(() => {
    // Ensure default resident 76th re-exam mistake notes are present
    const notes = StorageService.getMistakeNotes();
    if (notes.length === 0) {
      const defaultNotes = [
        {
          id: 'seed-res-76re-1',
          subjectId: 'resident' as SubjectId,
          sourceKind: 'calc' as const,
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲：株式譲渡）',
          wrongJudgment: '非上場株式の譲渡損を上場株式の譲渡益と損益通算してしまった',
          correctJudgment: '非上場株式の譲渡損は上場株式等の譲渡益と損益通算不可（切り捨て）。分離課税の株式等譲渡所得割5%のみ計算',
          cause: 'judgment_miss' as MistakeCauseId,
          nextCheckPoint: '譲渡所得の明細で「非上場」と「上場」の区分を確認し、非上場譲渡損の通算不可ルールを思い出す',
          relapseCount: 1,
          priorityScore: 95,
          status: 'active' as const,
          retestHistory: [],
          createdAt: Date.now() - 86400000 * 2,
          updatedAt: Date.now() - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-2',
          subjectId: 'resident' as SubjectId,
          sourceKind: 'calc' as const,
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の妻：一時所得・配偶者特別控除）',
          wrongJudgment: '一時所得の1/2計算やR9改正の配偶者特別控除下限（62万円超）の判定を見落とした',
          correctJudgment: '一時所得は（収入－経費－50万）×1/2。R9改正により配偶者特別控除の合計所得下限は62万円超に引上げ',
          cause: 'lack_of_knowledge' as MistakeCauseId,
          nextCheckPoint: 'クイズ賞金・懸賞等の一時所得は必ず1/2にしてから特別控除を引く。R9改正の62万円超ラインに注意',
          relapseCount: 1,
          priorityScore: 90,
          status: 'active' as const,
          retestHistory: [],
          createdAt: Date.now() - 86400000 * 2,
          updatedAt: Date.now() - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-3',
          subjectId: 'resident' as SubjectId,
          sourceKind: 'calc' as const,
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の長男：人間ドック費用）',
          wrongJudgment: '人間ドックの受診費用を医療費控除の対象に含めてしまった',
          correctJudgment: '疾病の治療等ではない人間ドック費用（異常なし）は医療費控除の対象外。助成金も無関係',
          cause: 'observation_miss' as MistakeCauseId,
          nextCheckPoint: '医療費の注記で「疾病の治療等」か「健康診断・人間ドック（異常なし）」かを厳しく選別する',
          relapseCount: 1,
          priorityScore: 85,
          status: 'active' as const,
          retestHistory: [],
          createdAt: Date.now() - 86400000 * 2,
          updatedAt: Date.now() - 86400000 * 2,
        },
        {
          id: 'seed-res-76re-4',
          subjectId: 'resident' as SubjectId,
          sourceKind: 'calc' as const,
          sourceId: 'res-past-76-re',
          topic: '第76回 住民税 本試験（再試験）（甲の父：山林所得・概算経費）',
          wrongJudgment: '山林所得の概算経費（租特法30）の計算式を間違えた',
          correctJudgment: '租特法30の山林概算経費は（収入－経費）×50%＋経費。そこから山林特別控除50万を引く',
          cause: 'recall_failure' as MistakeCauseId,
          nextCheckPoint: '「租特法30」の記載があれば（収－経）×50%＋経費の算式を反射的に適用する',
          relapseCount: 1,
          priorityScore: 88,
          status: 'active' as const,
          retestHistory: [],
          createdAt: Date.now() - 86400000 * 2,
          updatedAt: Date.now() - 86400000 * 2,
        },
      ];
      defaultNotes.forEach((n) => StorageService.saveMistakeNote(n));
      setMistakeNotes(StorageService.getMistakeNotes());
    }
  }, []);

  useEffect(() => {
    const refreshMistakeNotes = (e?: Event) => {
      if (e && e.type === 'tax_exam_local_daily_mutation') {
        const key = (e as CustomEvent)?.detail?.key;
        if (key && key !== 'tax_exam_notion_os_mistake_notes_v1') return;
      }
      setMistakeNotes(StorageService.getMistakeNotes());
    };
    window.addEventListener('tax_exam_sync_updated', refreshMistakeNotes);
    window.addEventListener('tax_exam_local_daily_mutation', refreshMistakeNotes);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', refreshMistakeNotes);
      window.removeEventListener('tax_exam_local_daily_mutation', refreshMistakeNotes);
    };
  }, []);

  // Stopwatch + 5-stage lap state (1Hz ticks live in elapsedSecondsRef + CalcStopwatchReadout)
  const elapsedSecondsRef = useRef<number>(0);
  const [hasElapsed, setHasElapsed] = useState<boolean>(false);
  const [finishedElapsedSeconds, setFinishedElapsedSeconds] = useState<number>(0);
  const [stopwatchSyncVersion, setStopwatchSyncVersion] = useState<number>(0);
  const stopwatchListenersRef = useRef<Set<(sec: number) => void>>(new Set());
  const subscribeElapsed = useCallback((cb: (sec: number) => void) => {
    stopwatchListenersRef.current.add(cb);
    return () => {
      stopwatchListenersRef.current.delete(cb);
    };
  }, []);
  const resetElapsedCounter = useCallback(() => {
    elapsedSecondsRef.current = 0;
    setHasElapsed(false);
    setFinishedElapsedSeconds(0);
    setStopwatchSyncVersion((v) => v + 1);
    stopwatchListenersRef.current.forEach((cb) => cb(0));
  }, []);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [currentStageIdx, setCurrentStageIdx] = useState<number>(0);
  const [stageStartSecond, setStageStartSecond] = useState<number>(0);
  const [recordedStageLaps, setRecordedStageLaps] = useState<CalcStageLap[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Result dialog / completion modal state
  const [isFinishing, setIsFinishing] = useState<boolean>(false);
  const [isCorrectInput, setIsCorrectInput] = useState<boolean>(true);
  const [errorCategory, setErrorCategory] = useState<CalculationLog['errorCategory']>('none');
  const [selectedMistakeCauses, setSelectedMistakeCauses] = useState<MistakeCauseId[]>([]);
  const [memoInput, setMemoInput] = useState<string>('');

  // Left-pane past-exam reader & excerpt viewer state
  const [materialTab, setMaterialTab] = useState<'problem' | 'excerpt'>('problem');
  const [hintMode, setHintMode] = useState<'exam' | 'review'>('exam');
  const [checkedMaterials, setCheckedMaterials] = useState<Record<string, boolean>>({});
  const [largeMaterialFont, setLargeMaterialFont] = useState<boolean>(false);
  const [excerptGroup, setExcerptGroup] = useState<'problems' | 'tacAnswers'>('problems');
  const [selectedExcerptIdx, setSelectedExcerptIdx] = useState<number>(0);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Right-pane Answer Studio state
  const [answerTab, setAnswerTab] = useState<
    'summary' | 'process' | 'points' | 'reflection'
  >('summary');
  const [solveScope, setSolveScope] = useState<'all' | string>('all');
  const [showOnlyTargetMaterial, setShowOnlyTargetMaterial] = useState<boolean>(false);
  const [blindReflectionInput, setBlindReflectionInput] = useState<boolean>(false);
  const [activeMistakePerson, setActiveMistakePerson] = useState<string>('');
  const [reflectionSavedNotice, setReflectionSavedNotice] = useState<string>('');
  const [userReflection, setUserReflection] = useState<UserExamReflection>(() =>
    createEmptyReflection('')
  );

  const [hideAnswersWhileRunning, setHideAnswersWhileRunning] = useState<boolean>(true);
  const [processFilterMode, setProcessFilterMode] = useState<'all' | 'required'>('all');
  const [selectedProcessPerson, setSelectedProcessPerson] = useState<string>('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [historyScopeFilter, setHistoryScopeFilter] = useState<'all' | 'active' | 'full' | 'person'>('all');

  // New problem modal state
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newCategory, setNewCategory] = useState<string>('');
  const [newTargetMinutes, setNewTargetMinutes] = useState<number>(10);

  const subjectCalcs = useMemo(() => {
    const base = calculations.filter((c) => c.subjectId === selectedSubject);
    if (selectedSubject === 'bookkeeping') {
      let filtered = base;
      if (bookkeepingFilter === 'wb_problem') {
        const wbs = base.filter((c) => c.id.startsWith('bk-wb-'));
        filtered = wbs.length > 0 ? wbs : base;
      } else if (bookkeepingFilter === 'tb_example') {
        const exs = base.filter((c) => c.id.startsWith('bk-ex-'));
        filtered = exs.length > 0 ? exs : base;
      }
      if (bookkeepingChapterFilter !== 'all') {
        const byChap = filtered.filter(
          (c) => getBookkeepingIndexEntry(c.id)?.chapter === bookkeepingChapterFilter
        );
        if (byChap.length > 0) filtered = byChap;
      }
      return filtered;
    }
    if (selectedSubject !== 'resident') return base;
    if (residentFilter === 'past_exam') {
      const past = base.filter((c) => c.id.startsWith('res-past-'));
      return past.length > 0 ? past : base;
    }
    if (residentFilter === 'sim_exam') {
      const sims = base.filter((c) => c.id.startsWith('res-sim-'));
      return sims.length > 0 ? sims : base;
    }
    if (residentFilter === 'drill') {
      const drills = base.filter((c) => !c.id.startsWith('res-past-') && !c.id.startsWith('res-sim-'));
      return drills.length > 0 ? drills : base;
    }
    return base;
  }, [calculations, selectedSubject, residentFilter, bookkeepingFilter, bookkeepingChapterFilter]);

  const currentCalc = useMemo(
    () => subjectCalcs.find((c) => c.id === selectedCalcId) || subjectCalcs[0],
    [subjectCalcs, selectedCalcId]
  );

  const pastExamDetail = useMemo(() => getPastExamDetail(currentCalc?.id), [currentCalc?.id]);
  const isBkProblem = useMemo(() => isBookkeepingProfitLossId(currentCalc?.id), [currentCalc?.id]);
  const [bkDetail, setBkDetail] = useState<BookkeepingCalcDetail | null>(null);
  const [bkDetailLoading, setBkDetailLoading] = useState<boolean>(false);

  useEffect(() => {
    const calcId = currentCalc?.id;
    if (!calcId || !isBookkeepingProfitLossId(calcId)) {
      setBkDetail(null);
      setBkDetailLoading(false);
      return;
    }
    let cancelled = false;
    setBkDetailLoading(true);
    loadBookkeepingCalcDetail(calcId)
      .then((loaded) => {
        if (cancelled) return;
        setBkDetail(loaded || null);
        setBkDetailLoading(false);
        if (loaded?.pedagogy.companionIds?.length) {
          prefetchBookkeepingCalcDetails(loaded.pedagogy.companionIds);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBkDetail(null);
          setBkDetailLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [currentCalc?.id]);

  const personBudgetMap = useMemo(
    () => (pastExamDetail ? getPersonTimeBudgetMap(pastExamDetail) : {}),
    [pastExamDetail]
  );

  const speedGate = useMemo(
    () => (currentCalc ? evaluateCalcSpeedGate(currentCalc) : null),
    [currentCalc]
  );

  const examScopeSummary = useMemo(
    () =>
      currentCalc
        ? evaluateCalcExamScopeSummary(currentCalc, pastExamDetail, userReflection)
        : null,
    [currentCalc, pastExamDetail, userReflection]
  );

  const activePersonSummary = useMemo(() => {
    if (solveScope === 'all' || !examScopeSummary) return null;
    return examScopeSummary.personMap[normalizeTaxpayerName(solveScope)] || null;
  }, [solveScope, examScopeSummary]);

  const activeSpeedGate = useMemo(() => {
    if (!currentCalc) return null;
    if (solveScope === 'all') return speedGate;
    if (activePersonSummary) return activePersonSummary.speedGate;
    const std = pastExamDetail ? getPersonTimeBudgetMinutes(pastExamDetail, solveScope) : 2;
    return evaluateCalcPersonSpeedGate(currentCalc, solveScope, std);
  }, [currentCalc, solveScope, speedGate, activePersonSummary, pastExamDetail]);

  const calcScopeSummaryMap = useMemo(() => {
    const map: Record<string, CalcExamScopeSummary> = {};
    // Only pre-evaluate summary for currentCalc and selected subject's active view to keep rendering lightweight and snappy
    if (currentCalc) {
      map[currentCalc.id] = evaluateCalcExamScopeSummary(currentCalc, pastExamDetail, userReflection);
    }
    return map;
  }, [currentCalc?.id, pastExamDetail, userReflection]);

  const getCalcSummary = (calc: CalculationItem): CalcExamScopeSummary => {
    if (calc.id === currentCalc?.id && examScopeSummary) return examScopeSummary;
    if (calcScopeSummaryMap[calc.id]) return calcScopeSummaryMap[calc.id];
    const detail = getPastExamDetail(calc.id);
    const evaluated = evaluateCalcExamScopeSummary(calc, detail, detail ? loadExamReflection(calc.id) : undefined);
    calcScopeSummaryMap[calc.id] = evaluated;
    return evaluated;
  };

  const effectiveTargetMinutes = useMemo(() => {
    if (solveScope !== 'all') {
      if (activePersonSummary) return activePersonSummary.effectiveTargetMinutes;
      const std = pastExamDetail ? getPersonTimeBudgetMinutes(pastExamDetail, solveScope) : 2;
      return getEffectiveCalcPersonTargetMinutes(currentCalc, solveScope, std);
    }
    return getEffectiveCalcTargetMinutes(currentCalc);
  }, [solveScope, activePersonSummary, pastExamDetail, currentCalc]);

  const effectiveBestTimeSeconds = useMemo(() => {
    if (!currentCalc) return 0;
    if (solveScope === 'all') return currentCalc.bestTimeSeconds;
    const normScope = normalizeTaxpayerName(solveScope);
    const personCorrectTimes = (currentCalc.logs || [])
      .filter(
        (l) =>
          l.solveScope === 'person' &&
          normalizeTaxpayerName(l.personName || '') === normScope &&
          l.isCorrect &&
          l.timeSeconds > 0
      )
      .map((l) => l.timeSeconds);
    return personCorrectTimes.length > 0 ? Math.min(...personCorrectTimes) : 0;
  }, [currentCalc, solveScope]);

  const stageTargets = useMemo(
    () => buildStageTargets(effectiveTargetMinutes),
    [effectiveTargetMinutes]
  );

  const updateUserAnswer = (
    name: string,
    field: 'pref' | 'muni',
    val: string
  ) => {
    const examId = pastExamDetail?.id || '';
    setUserReflection((prev) => {
      const next: UserExamReflection = {
        ...prev,
        examId,
        userAnswers: {
          ...prev.userAnswers,
          [name]: {
            pref: prev.userAnswers[name]?.pref || '',
            muni: prev.userAnswers[name]?.muni || '',
            [field]: val,
          },
        },
        updatedAt: Date.now(),
      };
      persistExamReflection(examId, next);
      return next;
    });
  };

  const setExemptZeroAnswer = (name: string) => {
    const examId = pastExamDetail?.id || '';
    setUserReflection((prev) => {
      const next: UserExamReflection = {
        ...prev,
        examId,
        userAnswers: {
          ...prev.userAnswers,
          [name]: { pref: '0', muni: '0' },
        },
        updatedAt: Date.now(),
      };
      persistExamReflection(examId, next);
      return next;
    });
  };

  const toggleMistakeTag = (name: string, tag: string) => {
    const examId = pastExamDetail?.id || '';
    setUserReflection((prev) => {
      const currentTags = prev.mistakeTags[name] || [];
      const nextTags = currentTags.includes(tag)
        ? currentTags.filter((t) => t !== tag)
        : [...currentTags, tag];
      const next: UserExamReflection = {
        ...prev,
        examId,
        mistakeTags: {
          ...prev.mistakeTags,
          [name]: nextTags,
        },
        updatedAt: Date.now(),
      };
      persistExamReflection(examId, next);
      return next;
    });
  };

  const updateMemo = (memo: string) => {
    const examId = pastExamDetail?.id || '';
    setUserReflection((prev) => {
      const next: UserExamReflection = {
        ...prev,
        examId,
        memo,
        updatedAt: Date.now(),
      };
      persistExamReflection(examId, next);
      return next;
    });
  };

  const reflectionEvaluation = useMemo(() => {
    if (!pastExamDetail) {
      return {
        rows: [] as Array<{
          name: string;
          correctPref: number;
          correctMuni: number;
          correctTotal: number;
          isExempt: boolean;
          prefInput: string;
          muniInput: string;
          prefNum: number | null;
          muniNum: number | null;
          hasEntered: boolean;
          isCompleteInput: boolean;
          isExactMatch: boolean;
          prefDiff: number;
          muniDiff: number;
          tags: string[];
        }>,
        checkedCount: 0,
        matchedCount: 0,
        wrongPersons: [] as UserExamReflectionWrongPerson[],
        flattenedTags: [] as string[],
      };
    }

    const rows = pastExamDetail.answerSummary.map((ans) => {
      const name = normalizeTaxpayerName(ans.name);
      const entry = userReflection.userAnswers[name] || userReflection.userAnswers[ans.name] || { pref: '', muni: '' };
      const prefNum = parseTaxYenInput(entry.pref);
      const muniNum = parseTaxYenInput(entry.muni);
      const hasEntered = prefNum !== null || muniNum !== null;
      const isCompleteInput = prefNum !== null && muniNum !== null;
      const userPrefVal = prefNum ?? 0;
      const userMuniVal = muniNum ?? 0;
      const prefDiff = userPrefVal - ans.prefTotal;
      const muniDiff = userMuniVal - ans.muniTotal;
      const isExactMatch = isCompleteInput && prefDiff === 0 && muniDiff === 0;
      const tags = userReflection.mistakeTags[name] || userReflection.mistakeTags[ans.name] || [];

      return {
        name,
        correctPref: ans.prefTotal,
        correctMuni: ans.muniTotal,
        correctTotal: ans.totalTax,
        isExempt: Boolean(ans.isExempt),
        prefInput: entry.pref,
        muniInput: entry.muni,
        prefNum,
        muniNum,
        hasEntered,
        isCompleteInput,
        isExactMatch,
        prefDiff,
        muniDiff,
        tags,
      };
    });

    const relevantRows =
      solveScope === 'all'
        ? rows
        : rows.filter((r) => r.name === normalizeTaxpayerName(solveScope));
    const enteredRows = relevantRows.filter((r) => r.hasEntered);
    const matchedCount = enteredRows.filter((r) => r.isExactMatch).length;
    const wrongPersons: UserExamReflectionWrongPerson[] = enteredRows
      .filter((r) => !r.isExactMatch)
      .map((r) => ({
        name: r.name,
        userPref: r.prefNum ?? 0,
        correctPref: r.correctPref,
        userMuni: r.muniNum ?? 0,
        correctMuni: r.correctMuni,
      }));

    const flattenedTags: string[] = [];
    rows.forEach((r) => {
      if (solveScope !== 'all' && r.name !== normalizeTaxpayerName(solveScope)) return;
      r.tags.forEach((t) => {
        flattenedTags.push(`${r.name}: ${t}`);
      });
    });

    return {
      rows,
      checkedCount: enteredRows.length,
      matchedCount,
      wrongPersons,
      flattenedTags,
    };
  }, [pastExamDetail, userReflection, solveScope]);

  const persistSyncedAnkiResult = (result: {
    updatedCards: AnkiCard[];
    newReviewLogs: AnkiReviewLog[];
  }) => {
    if (result.newReviewLogs.length > 0) {
      StorageService.appendAnkiReviewLogs(result.newReviewLogs);
    }
    if (result.updatedCards.length > 0) {
      if (onBatchUpsertAnkiCards) {
        onBatchUpsertAnkiCards(result.updatedCards);
      } else if (onUpdateAnkiCard) {
        result.updatedCards.forEach((c) => onUpdateAnkiCard(c));
      }
    }
  };

  const handleSaveReflectionHistory = (
    elapsedSecOverride?: number,
    options?: { skipAnkiSync?: boolean }
  ) => {
    if (!pastExamDetail) return;
    const entry: UserExamReflectionHistoryEntry = {
      id: 'ref-' + Date.now(),
      recordedAt: Date.now(),
      date: getJSTDateString(),
      solveScope: solveScope === 'all' ? 'all' : 'person',
      ...(solveScope !== 'all' ? { personName: solveScope } : {}),
      ...(typeof elapsedSecOverride === 'number' && elapsedSecOverride > 0
        ? { timeSeconds: elapsedSecOverride }
        : {}),
      matchedCount: reflectionEvaluation.matchedCount,
      totalCheckedCount: reflectionEvaluation.checkedCount,
      wrongPersons: reflectionEvaluation.wrongPersons,
      mistakeTags: Object.fromEntries(
        Object.entries(userReflection.mistakeTags).filter(([, list]) => list.length > 0)
      ),
      memo: userReflection.memo.trim(),
    };

    setUserReflection((prev) => {
      const next: UserExamReflection = {
        ...prev,
        examId: pastExamDetail.id,
        updatedAt: Date.now(),
        history: [entry, ...(prev.history || [])].slice(0, 30),
      };
      persistExamReflection(pastExamDetail.id, next);
      return next;
    });

    if (
      !options?.skipAnkiSync &&
      reflectionEvaluation.checkedCount > 0 &&
      ankiCards.length > 0
    ) {
      const checkedPersonNames = reflectionEvaluation.rows
        .filter(
          (r) =>
            r.hasEntered &&
            (solveScope === 'all' || r.name === normalizeTaxpayerName(solveScope))
        )
        .map((r) => r.name);
      if (checkedPersonNames.length > 0) {
        const synced = syncReflectionEntryToAnkiCards({
          examId: pastExamDetail.id,
          entry,
          checkedPersonNames,
          ankiCards,
        });
        persistSyncedAnkiResult(synced);
      }
    }

    setReflectionSavedNotice('振り返りを履歴に保存しました');
    setTimeout(() => setReflectionSavedNotice(''), 2500);
  };

  useEffect(() => {
    if (initialCalcId) {
      if (initialCalcId === '__mistake_dashboard__') {
        setIsRunning(false);
        setShowMistakeDashboard(true);
        setShowMistakeNotesView(false);
        setReturnToMistakeView(null);
        return;
      }
      if (initialCalcId === '__mistake_notes__') {
        setIsRunning(false);
        setShowMistakeDashboard(false);
        setShowMistakeNotesView(true);
        setReturnToMistakeView(null);
        return;
      }
      if (initialCalcId === '__cheat_sheet__') {
        setShowMistakeDashboard(false);
        setShowMistakeNotesView(false);
        setCheatSheetInitialTarget(null);
        setSelectedSubject('resident');
        setResidentFilter('cheat_sheet');
        return;
      }
      if (initialCalcId === '__bk_guide__' || initialCalcId.startsWith('__bk_guide__:')) {
        const suffix = initialCalcId.includes(':') ? initialCalcId.split(':')[1] : '';
        setIsRunning(false);
        setShowMistakeDashboard(false);
        setShowMistakeNotesView(false);
        setSelectedSubject('bookkeeping');
        setBookkeepingFilter('textbook_guide');
        if (suffix.startsWith('ch')) {
          const chNum = Number(suffix.slice(2));
          setBkGuideInitialTarget({ chapter: Number.isFinite(chNum) ? chNum : 1, ts: Date.now() });
        } else if (suffix) {
          setBkGuideInitialTarget({ topicId: suffix, ts: Date.now() });
        } else {
          setBkGuideInitialTarget({ chapter: 1, ts: Date.now() });
        }
        return;
      }
      if (initialCalcId === '__retirement_muscle__' || initialCalcId.startsWith('__retirement_muscle__:')) {
        const [, drillId] = initialCalcId.split(':');
        setShowMistakeDashboard(false);
        setShowMistakeNotesView(false);
        setSelectedSubject('resident');
        setRequestedRetireDrillId(drillId || undefined);
        setResidentFilter('retirement_muscle');
        return;
      }
      const isEff = initialCalcId.startsWith('__efficiency__:');
      const resolvedId = isEff ? initialCalcId.slice('__efficiency__:'.length) : initialCalcId;
      const target = calculations.find((c) => c.id === resolvedId);
      if (target) {
        setShowMistakeDashboard(false);
        setShowMistakeNotesView(false);
        if (isEff) setCalcPracticeMode('efficiency');
        setSelectedSubject(target.subjectId);
        if (target.subjectId === 'resident') {
          setResidentFilter(
            target.id.startsWith('res-past-')
              ? 'past_exam'
              : target.id.startsWith('res-sim-')
              ? 'sim_exam'
              : 'all'
          );
        } else if (target.subjectId === 'liquor') {
          setLiquorFilter('drill');
        } else if (target.subjectId === 'bookkeeping') {
          setBookkeepingChapterFilter('all');
          setBookkeepingFilter(
            target.id.startsWith('bk-ex-')
              ? 'tb_example'
              : target.id.startsWith('bk-wb-')
              ? 'wb_problem'
              : 'all'
          );
        }
        setSelectedCalcId(target.id);
      }
    }
  }, [initialCalcId, initialCalcTs, calculations]);

  useEffect(() => {
    if (
      initialCalcId &&
      initialCalcId !== '__mistake_dashboard__' &&
      initialCalcId !== '__mistake_notes__' &&
      initialCalcId !== '__cheat_sheet__' &&
      initialCalcId !== '__bk_guide__' &&
      !initialCalcId.startsWith('__bk_guide__:') &&
      initialCalcId !== '__retirement_muscle__' &&
      !initialCalcId.startsWith('__retirement_muscle__:')
    ) {
      const resolvedId = initialCalcId.startsWith('__efficiency__:')
        ? initialCalcId.slice('__efficiency__:'.length)
        : initialCalcId;
      const pendingTarget = calculations.find((c) => c.id === resolvedId);
      if (pendingTarget && pendingTarget.subjectId !== selectedSubject) {
        return;
      }
    }
    if (subjectCalcs.length > 0 && (!selectedCalcId || !subjectCalcs.some((c) => c.id === selectedCalcId))) {
      setSelectedCalcId(subjectCalcs[0].id);
    }
  }, [selectedSubject, residentFilter, bookkeepingFilter, bookkeepingChapterFilter, subjectCalcs, selectedCalcId, initialCalcId, calculations]);

  useEffect(() => {
    // Reset viewer-specific filters & load saved reflection cleanly when switching exams
    setSelectedExcerptIdx(0);
    setExcerptGroup('problems');
    setMaterialTab('problem');
    setSelectedProcessPerson('all');
    setSolveScope('all');
    setShowOnlyTargetMaterial(false);
    setExpandedLogId(null);
    setHistoryScopeFilter('all');
    setReflectionSavedNotice('');
    setUserReflection(loadExamReflection(pastExamDetail?.id));
    const firstPerson = pastExamDetail?.answerSummary?.[0]?.name;
    setActiveMistakePerson(firstPerson ? normalizeTaxpayerName(firstPerson) : '');
  }, [currentCalc?.id, pastExamDetail?.id]);

  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        const next = elapsedSecondsRef.current + 1;
        elapsedSecondsRef.current = next;
        if (next === 1) {
          setHasElapsed(true);
        }
        stopwatchListenersRef.current.forEach((cb) => cb(next));
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  const selectProblem = (calcId: string) => {
    if (isRunning || elapsedSecondsRef.current > 0) {
      setIsRunning(false);
      resetElapsedCounter();
      setCurrentStageIdx(0);
      setStageStartSecond(0);
      setRecordedStageLaps([]);
      setIsFinishing(false);
    }
    setSelectedCalcId(calcId);
  };

  const handleChangeSolveScope = (nextScope: 'all' | string) => {
    const normalized = nextScope === 'all' ? 'all' : normalizeTaxpayerName(nextScope);
    if (isRunning || elapsedSecondsRef.current > 0) {
      setIsRunning(false);
      resetElapsedCounter();
      setCurrentStageIdx(0);
      setStageStartSecond(0);
      setRecordedStageLaps([]);
      setIsFinishing(false);
    }
    setSolveScope(normalized);
    setSelectedProcessPerson(normalized);
    if (normalized !== 'all') {
      setActiveMistakePerson(normalized);
    }
  };

  const toggleStopwatch = () => {
    setIsRunning((prev) => !prev);
  };

  const resetStopwatch = () => {
    setIsRunning(false);
    resetElapsedCounter();
    setCurrentStageIdx(0);
    setStageStartSecond(0);
    setRecordedStageLaps([]);
    setIsFinishing(false);
    setRetryAttempted(false);
    setRetryPassed(undefined);
    setShowQuickMistakeForm(false);
    setQuickWrongJudgment('');
    setQuickCorrectJudgment('');
    setQuickNextCheckPoint('');
    setQuickLinkedTargets([]);
    setQuickSavedNoteId(undefined);
  };

  const commitCurrentStageLap = (advanceNext: boolean) => {
    const stage = stageTargets[currentStageIdx];
    if (!stage) return recordedStageLaps;
    const currentElapsed = elapsedSecondsRef.current;
    const stageActual = Math.max(1, currentElapsed - stageStartSecond);
    const lap: CalcStageLap = {
      stageId: stage.stageId,
      label: stage.label,
      targetSeconds: stage.targetSeconds,
      actualSeconds: stageActual,
    };
    const nextLaps = [
      ...recordedStageLaps.filter((l) => l.stageId !== stage.stageId),
      lap,
    ];
    setRecordedStageLaps(nextLaps);
    setStageStartSecond(currentElapsed);

    if (advanceNext && currentStageIdx < stageTargets.length - 1) {
      setCurrentStageIdx((prev) => prev + 1);
    }
    return nextLaps;
  };

  const prepareFinishModalDefaults = (finalSeconds: number) => {
    const hasWrongFromReflection = reflectionEvaluation.wrongPersons.length > 0;
    const isOverBudget = finalSeconds > effectiveTargetMinutes * 60;
    setIsCorrectInput(!hasWrongFromReflection);
    const defaultCauses: MistakeCauseId[] = [];
    if (hasWrongFromReflection) defaultCauses.push('execution_miss');
    if (isOverBudget) defaultCauses.push('speed_shortage');
    setSelectedMistakeCauses(defaultCauses);
    setErrorCategory(defaultCauses[0] || 'none');
    setMemoInput(userReflection.memo || '');
    setRetryAttempted(false);
    setRetryPassed(undefined);
    setShowQuickMistakeForm(false);
    setQuickWrongJudgment('');
    setQuickCorrectJudgment('');
    setQuickNextCheckPoint('');
    setQuickLinkedTargets([]);
    setQuickSavedNoteId(undefined);
  };

  const toggleMistakeCause = (causeId: MistakeCauseId) => {
    setSelectedMistakeCauses((prev) => {
      const next = prev.includes(causeId) ? prev.filter((c) => c !== causeId) : [...prev, causeId];
      setErrorCategory(next[0] || 'none');
      return next;
    });
  };

  const handleAdvanceOrFinishStage = () => {
    if (currentStageIdx < stageTargets.length - 1) {
      commitCurrentStageLap(true);
    } else {
      const finalLaps = commitCurrentStageLap(false);
      const finalSeconds = elapsedSecondsRef.current;
      setRecordedStageLaps(finalLaps);
      setIsRunning(false);
      setFinishedElapsedSeconds(finalSeconds);
      setIsFinishing(true);
      prepareFinishModalDefaults(finalSeconds);
    }
  };

  const handleEarlyFinish = () => {
    const currentElapsed = elapsedSecondsRef.current;
    if (currentElapsed === 0) return;
    const currentStage = stageTargets[currentStageIdx];
    if (currentStage && currentElapsed > stageStartSecond) {
      commitCurrentStageLap(false);
    }
    setIsRunning(false);
    setFinishedElapsedSeconds(currentElapsed);
    setIsFinishing(true);
    prepareFinishModalDefaults(currentElapsed);
  };

  const handleSaveLapRecord = () => {
    if (!currentCalc) return;

    const finalElapsed = finishedElapsedSeconds || elapsedSecondsRef.current;
    const isIndividual = solveScope !== 'all';
    const prevBest = effectiveBestTimeSeconds;
    const isPB = isCorrectInput && (prevBest === 0 || finalElapsed < prevBest);
    const targetSec = (effectiveTargetMinutes || 10) * 60;
    const isCompletedInTime = isCorrectInput && finalElapsed > 0 && finalElapsed <= targetSec;

    if (isPB) {
      firePRCelebration();
    }

    const normalizedPrimary = normalizeMistakeCause(selectedMistakeCauses[0] || errorCategory);
    const causesToSave: MistakeCauseId[] =
      selectedMistakeCauses.length > 0
        ? selectedMistakeCauses
        : !isCorrectInput && normalizedPrimary
        ? [normalizedPrimary]
        : [];

    let linkedMistakeNoteId = quickSavedNoteId;
    if (!isCorrectInput || reflectionEvaluation.wrongPersons.length > 0) {
      if (!linkedMistakeNoteId) {
        const primaryCause = selectedMistakeCauses[0] || 'judgment_miss';
        const wrongPersonNames = reflectionEvaluation.wrongPersons.map((w) => w.name).join('・');
        const topicLabel =
          solveScope === 'all'
            ? currentCalc.title
            : `${currentCalc.title}（個別:${solveScope}）`;
        const wrongDetail = wrongPersonNames ? `（相違: ${wrongPersonNames}）` : '';
        const autoNote = createMistakeNoteRecord({
          subjectId: currentCalc.subjectId,
          sourceKind: 'calc',
          sourceId: currentCalc.id,
          topic: topicLabel,
          wrongJudgment: memoInput.trim() || `計算結果に誤りまたは数値相違${wrongDetail}`,
          correctJudgment: 'TAC標準解答の算式・非課税判定・人的控除要件を確認',
          cause: primaryCause,
          nextCheckPoint: getCalcMistakePrescription(primaryCause).reviewMethod,
        });
        StorageService.saveMistakeNote(autoNote);
        setMistakeNotes(StorageService.getMistakeNotes());
        linkedMistakeNoteId = autoNote.id;
      }
    }

    const newLog: CalculationLog = {
      id: 'clog-' + Date.now(),
      date: getJSTDateString(),
      timeSeconds: finalElapsed,
      previousBestSeconds: prevBest || undefined,
      isCorrect: isCorrectInput,
      isCompletedInTime,
      errorCategory: isCorrectInput
        ? 'none'
        : causesToSave[0] || errorCategory || 'execution_miss',
      ...(causesToSave.length > 0 ? { mistakeCauses: causesToSave } : {}),
      memo: memoInput.trim(),
      isPersonalBest: isPB,
      solveScope: isIndividual ? 'person' : 'all',
      ...(isIndividual ? { personName: solveScope } : {}),
      targetMinutesUsed: effectiveTargetMinutes,
      speedPhaseUsed: activeSpeedGate?.phase || 'accuracy_fix',
      practiceMode: calcPracticeMode === 'efficiency' ? 'recall_first' : 'full',
      ...(retryAttempted ? { isRetryAttempt: true, retryPassed } : {}),
      ...(linkedMistakeNoteId ? { mistakeNoteId: linkedMistakeNoteId } : {}),
      ...(reflectionEvaluation.flattenedTags.length > 0
        ? { mistakeTags: reflectionEvaluation.flattenedTags }
        : {}),
      ...(reflectionEvaluation.wrongPersons.length > 0
        ? { wrongPersons: reflectionEvaluation.wrongPersons }
        : {}),
      ...(recordedStageLaps.length > 0 ? { stageLaps: recordedStageLaps } : {}),
    };

    // Individual-person runs preserve the full-exam bestTimeSeconds & consecutiveCorrect
    const newConsecutive = isIndividual
      ? currentCalc.consecutiveCorrect || 0
      : isCorrectInput
      ? (currentCalc.consecutiveCorrect || 0) + 1
      : 0;
    const newBestTime = isIndividual
      ? currentCalc.bestTimeSeconds
      : isPB
      ? finalElapsed
      : currentCalc.bestTimeSeconds;

    const updated: CalculationItem = {
      ...currentCalc,
      bestTimeSeconds: newBestTime,
      consecutiveCorrect: newConsecutive,
      logs: [newLog, ...(currentCalc.logs || [])],
      updatedAt: Date.now(),
    };

    if (ankiCards.length > 0) {
      const synced = syncCalcLogToAnkiCards({
        calcId: currentCalc.id,
        log: newLog,
        ankiCards,
      });
      persistSyncedAnkiResult(synced);
    }

    onUpdateCalculation(updated);

    if (
      pastExamDetail &&
      (reflectionEvaluation.checkedCount > 0 ||
        reflectionEvaluation.flattenedTags.length > 0 ||
        memoInput.trim().length > 0)
    ) {
      handleSaveReflectionHistory(finalElapsed, { skipAnkiSync: true });
    }

    if (finalElapsed >= 60) {
      const mins = Math.round(finalElapsed / 60);
      const scopeText = isIndividual ? `（個別:${solveScope}）` : '';
      onRecordStudyTime(
        selectedSubject,
        mins,
        `計算演習${scopeText}「${currentCalc.title}」所要:${formatSeconds(finalElapsed)} (${
          isCorrectInput ? '正解○' : '不正解×'
        })`,
        'calc'
      );
      window.dispatchEvent(
        new CustomEvent('tax_exam_manual_session_logged', { detail: { minutes: mins } })
      );
    }

    setIsFinishing(false);
    resetElapsedCounter();
    setCurrentStageIdx(0);
    setStageStartSecond(0);
    setRecordedStageLaps([]);
    setRetryAttempted(false);
    setRetryPassed(undefined);
    setShowQuickMistakeForm(false);
    setQuickSavedNoteId(undefined);
  };

  const handleQuickRecordRecallReview = () => {
    if (!currentCalc) return;
    const isIndividual = solveScope !== 'all';
    const newLog: CalculationLog = {
      id: 'clog-eff-' + Date.now(),
      date: getJSTDateString(),
      timeSeconds: Math.max(15, elapsedSecondsRef.current || 30),
      isCorrect: true,
      isCompletedInTime: true,
      errorCategory: 'none',
      memo: isIndividual
        ? `効率想起レビュー（${solveScope}）：解法ルート・算式・適用根拠を即想起`
        : '効率想起レビュー：解法ルート・算式・適用根拠を即想起',
      isPersonalBest: false,
      solveScope: isIndividual ? 'person' : 'all',
      ...(isIndividual ? { personName: solveScope } : {}),
      practiceMode: 'recall_first',
      targetMinutesUsed: effectiveTargetMinutes,
    };
    const updated: CalculationItem = {
      ...currentCalc,
      consecutiveCorrect: isIndividual
        ? currentCalc.consecutiveCorrect || 0
        : (currentCalc.consecutiveCorrect || 0) + 1,
      logs: [newLog, ...(currentCalc.logs || [])],
      updatedAt: Date.now(),
    };
    if (ankiCards.length > 0) {
      const synced = syncCalcLogToAnkiCards({
        calcId: currentCalc.id,
        log: newLog,
        ankiCards,
      });
      persistSyncedAnkiResult(synced);
    }

    onUpdateCalculation(updated);
    onRecordStudyTime(
      selectedSubject,
      1,
      `効率想起レビュー${isIndividual ? `（${solveScope}）` : ''}「${currentCalc.title}」解法・算式・根拠確認`,
      'calc'
    );
  };

  const handleAcceptSpeedShortening = () => {
    if (!currentCalc) return;
    if (solveScope === 'all') {
      onUpdateCalculation(acceptCalcSpeedShortening(currentCalc));
    } else {
      const std =
        activePersonSummary?.standardMinutes ||
        (pastExamDetail ? getPersonTimeBudgetMinutes(pastExamDetail, solveScope) : 2);
      onUpdateCalculation(acceptCalcPersonSpeedShortening(currentCalc, solveScope, std));
    }
  };

  const handleDismissSpeedShortening = () => {
    if (!currentCalc) return;
    if (solveScope === 'all') {
      onUpdateCalculation(dismissCalcSpeedShortening(currentCalc));
    } else {
      const std =
        activePersonSummary?.standardMinutes ||
        (pastExamDetail ? getPersonTimeBudgetMinutes(pastExamDetail, solveScope) : 2);
      onUpdateCalculation(dismissCalcPersonSpeedShortening(currentCalc, solveScope, std));
    }
  };

  const handleRevertAccuracyPhase = () => {
    if (!currentCalc) return;
    if (solveScope === 'all') {
      onUpdateCalculation(revertCalcToAccuracyPhase(currentCalc));
    } else {
      onUpdateCalculation(revertCalcPersonToAccuracyPhase(currentCalc, solveScope));
    }
  };

  const handleSaveQuickMistakeNote = () => {
    if (!currentCalc) return;
    const primaryCause = selectedMistakeCauses[0] || 'judgment_miss';
    const note = createMistakeNoteRecord({
      subjectId: currentCalc.subjectId,
      sourceKind: 'calc',
      sourceId: currentCalc.id,
      topic:
        solveScope === 'all'
          ? currentCalc.title
          : `${currentCalc.title}（個別:${solveScope}）`,
      wrongJudgment: quickWrongJudgment.trim() || memoInput.trim() || '解答判断・計算処理を誤った',
      correctJudgment: quickCorrectJudgment.trim() || '正しい算式・適用要件・端数処理を要確認',
      cause: primaryCause,
      nextCheckPoint: quickNextCheckPoint.trim() || getCalcMistakePrescription(primaryCause).reviewMethod,
      linkedTargets: dedupeMistakeLinkedTargets(quickLinkedTargets),
    });
    StorageService.saveMistakeNote(note);
    setMistakeNotes(StorageService.getMistakeNotes());
    setQuickSavedNoteId(note.id);
    setQuickLinkedTargets([]);
    setShowQuickMistakeForm(false);
  };

  const handleReturnFromLinkedReview = () => {
    const view = returnToMistakeView?.view || 'dashboard';
    setReturnToMistakeView(null);
    setCheatSheetInitialTarget(null);
    if (view === 'notes') {
      setShowMistakeNotesView(true);
      setShowMistakeDashboard(false);
    } else {
      setShowMistakeDashboard(true);
      setShowMistakeNotesView(false);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpFromMistake = (
    sourceView: 'dashboard' | 'notes',
    target: MistakeLinkedTarget,
    contextLabel?: string
  ) => {
    setIsRunning(false);
    if (target.kind === 'theory') {
      onJumpToTheory?.(target.id, 1, 'easy', {
        view: sourceView,
        label: contextLabel || target.label,
      });
      return;
    }

    setShowMistakeDashboard(false);
    setShowMistakeNotesView(false);
    setReturnToMistakeView({
      view: sourceView,
      label: contextLabel,
      targetTitle: target.label,
    });

    if (target.kind === 'cheat_sheet') {
      setSelectedSubject('resident');
      setResidentFilter('cheat_sheet');
      setCheatSheetInitialTarget({
        focusTopicId: target.id,
        returnLabel: contextLabel || target.label,
        ts: Date.now(),
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.kind === 'retirement_studio') {
      setSelectedSubject('resident');
      setRequestedRetireDrillId(undefined);
      setResidentFilter('retirement_muscle');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // target.kind === 'calc'
    const targetCalc = calculations.find((c) => c.id === target.id);
    if (targetCalc) {
      setSelectedSubject(targetCalc.subjectId);
      if (targetCalc.subjectId === 'resident') {
        setResidentFilter(
          targetCalc.id.startsWith('res-past-')
            ? 'past_exam'
            : targetCalc.id.startsWith('res-sim-')
            ? 'sim_exam'
            : 'drill'
        );
      }
      selectProblem(targetCalc.id);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpMultipleCheatSheetsFromMistake = (
    sourceView: 'dashboard' | 'notes',
    topicIds: string[],
    contextLabel?: string
  ) => {
    if (!topicIds || topicIds.length === 0) return;
    setIsRunning(false);
    setShowMistakeDashboard(false);
    setShowMistakeNotesView(false);
    setReturnToMistakeView({
      view: sourceView,
      label: contextLabel,
      targetTitle: `関連シート ${topicIds.length}件`,
    });
    setSelectedSubject('resident');
    setResidentFilter('cheat_sheet');
    setCheatSheetInitialTarget({
      focusTopicId: topicIds[0],
      linkedTopicIds: topicIds,
      returnLabel: contextLabel,
      ts: Date.now(),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateNewProblem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: CalculationItem = {
      id: 'calc-custom-' + Date.now(),
      subjectId: selectedSubject,
      title: newTitle.trim(),
      category: newCategory.trim() || '総合計算',
      targetMinutes: Number(newTargetMinutes) || 10,
      bestTimeSeconds: 0,
      consecutiveCorrect: 0,
      logs: [],
      updatedAt: Date.now(),
    };

    onAddCalculation(newItem);
    if (selectedSubject === 'resident') {
      setResidentFilter('all');
    }
    setSelectedCalcId(newItem.id);
    setShowNewModal(false);
    setNewTitle('');
    setNewCategory('');
  };

  const toggleMaterialCheck = (matId: string) => {
    setCheckedMaterials((prev) => ({ ...prev, [matId]: !prev[matId] }));
  };

  const diag = useMemo(() => computeCalculationDiagnostics(calculations), [calculations]);

  const currentStage = stageTargets[currentStageIdx] || stageTargets[0];

  const activeExcerpts = useMemo(() => {
    if (!pastExamDetail) return [];
    const list =
      excerptGroup === 'tacAnswers' && pastExamDetail.excerptImages.tacAnswers.length > 0
        ? pastExamDetail.excerptImages.tacAnswers
        : pastExamDetail.excerptImages.problems;
    return list;
  }, [pastExamDetail, excerptGroup]);

  const currentExcerpt = activeExcerpts[selectedExcerptIdx] || activeExcerpts[0];
  const shouldObscureAnswers = isRunning && hideAnswersWhileRunning;

  const formatYen = (v: number) => `${v.toLocaleString('ja-JP')}円`;

  return (
    <div className="space-y-5">
      {/* Top Subject & Track Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedSubject('resident')}
              className={`min-h-[38px] px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSubject === 'resident'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              住民税（R9改正・過去問）
            </button>
            <button
              type="button"
              onClick={() => setSelectedSubject('liquor')}
              className={`min-h-[38px] px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSubject === 'liquor'
                  ? 'bg-pink-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              酒税法（判定・計算）
            </button>
            <button
              type="button"
              onClick={() => setSelectedSubject('bookkeeping')}
              className={`min-h-[38px] px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSubject === 'bookkeeping'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              簿記論
            </button>
            <button
              type="button"
              onClick={() => setSelectedSubject('financial')}
              className={`min-h-[38px] px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedSubject === 'financial'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              財務諸表論
            </button>
          </div>

          {selectedSubject === 'resident' && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/70 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setResidentFilter('past_exam')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'past_exam'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                本試験過去問 (71〜76回)
              </button>
              <button
                type="button"
                onClick={() => setResidentFilter('sim_exam')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'sim_exam'
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                予想類題 (10題)
              </button>
              <button
                type="button"
                onClick={() => setResidentFilter('drill')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'drill'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                論点別スピード
              </button>
              <button
                type="button"
                onClick={() => setResidentFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'all'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                すべて
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setResidentFilter('cheat_sheet');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'cheat_sheet'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                    : 'text-emerald-300/80 hover:text-emerald-200 hover:bg-slate-800/70'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>直前暗記 (Ⅰ〜Ⅴ)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setRequestedRetireDrillId(undefined);
                  setResidentFilter('retirement_muscle');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  residentFilter === 'retirement_muscle'
                    ? 'text-slate-950 bg-amber-300 ring-2 ring-amber-400/70 shadow-lg shadow-amber-400/25'
                    : 'text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md shadow-amber-400/20'
                }`}
              >
                <span>🔥 退職所得 完全攻略Muscle+</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPensionWidowModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-black rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer text-slate-950 bg-indigo-400 hover:bg-indigo-300 shadow-md shadow-indigo-400/20"
              >
                <span>👑 公的年金＆寡婦ひとり親道場</span>
              </button>
            </div>
          )}

          {selectedSubject === 'liquor' && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/70 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setLiquorFilter('past_analysis');
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  liquorFilter === 'past_analysis'
                    ? 'bg-pink-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                本試験10年分析・対策 (67〜76回)
              </button>
              <button
                type="button"
                onClick={() => setLiquorFilter('drill')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  liquorFilter === 'drill'
                    ? 'bg-slate-800 text-pink-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                計算スピード・記録
              </button>
            </div>
          )}

          {selectedSubject === 'bookkeeping' && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-900/70 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setBookkeepingFilter('wb_problem')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bookkeepingFilter === 'wb_problem'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                問題集（66問）
              </button>
              <button
                type="button"
                onClick={() => setBookkeepingFilter('tb_example')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bookkeepingFilter === 'tb_example'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                教科書例題（77題）
              </button>
              <button
                type="button"
                onClick={() => setBookkeepingFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bookkeepingFilter === 'all'
                    ? 'bg-slate-800 text-blue-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                すべて
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setBookkeepingFilter('textbook_guide');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bookkeepingFilter === 'textbook_guide'
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                    : 'text-emerald-300/80 hover:text-emerald-200 hover:bg-slate-800/70'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>損益会計 教科書ガイド（Ch.1〜12）</span>
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setShowMistakeDashboard((v) => !v);
              if (!showMistakeDashboard) {
                setShowMistakeNotesView(false);
              }
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMistakeDashboard
                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                : 'text-cyan-300 bg-cyan-950/30 border-cyan-700/60 hover:bg-cyan-900/40'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>ミスノートダッシュボード</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setShowMistakeNotesView((v) => !v);
              if (!showMistakeNotesView) {
                setShowMistakeDashboard(false);
              }
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMistakeNotesView
                ? 'bg-rose-500 text-slate-950 border-rose-400'
                : 'text-rose-300 bg-rose-950/30 border-rose-700/60 hover:bg-rose-900/40'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>
              ミスノート管理（未克服 {mistakeNotes.filter((n) => n.status === 'active').length}件）
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>新しい問題を追加</span>
          </button>
        </div>
      </div>

      {returnToMistakeView &&
        !showMistakeDashboard &&
        !showMistakeNotesView &&
        !(selectedSubject === 'resident' && residentFilter === 'cheat_sheet') &&
        !(selectedSubject === 'liquor' && liquorFilter === 'past_analysis') && (
          <div className="p-3 rounded-xl bg-rose-950/35 border border-rose-500/50 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-rose-100">
              <span className="font-bold text-rose-300">ミスノートから移動中:</span>{' '}
              <span>{returnToMistakeView.targetTitle || '関連項目'}</span>
              {returnToMistakeView.label && (
                <span className="text-slate-300 ml-2">（元記録: {returnToMistakeView.label}）</span>
              )}
            </div>
            <button
              type="button"
              onClick={handleReturnFromLinkedReview}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>ミスノートへ戻る</span>
            </button>
          </div>
        )}

      {showMistakeDashboard ? (
        <MistakeDashboard
          calculations={calculations}
          theories={theories}
          onSelectCalculation={(calcId, scope) => {
            const matchedCalc = calculations.find((c) => c.id === calcId);
            setShowMistakeDashboard(false);
            setReturnToMistakeView({
              view: 'dashboard',
              label: matchedCalc?.title,
              targetTitle: matchedCalc?.title,
            });
            setSelectedSubject(matchedCalc?.subjectId || 'resident');
            if (!matchedCalc || matchedCalc.subjectId === 'resident') {
              setResidentFilter(
                calcId.startsWith('res-past-')
                  ? 'past_exam'
                  : calcId.startsWith('res-sim-')
                  ? 'sim_exam'
                  : 'drill'
              );
            }
            selectProblem(calcId);
            if (scope) {
              setSolveScope(scope);
            }
          }}
          onJumpToCheatSheet={(searchQuery) => {
            setShowMistakeDashboard(false);
            setReturnToMistakeView({
              view: 'dashboard',
              label: searchQuery,
              targetTitle: '直前暗記シート (Ⅰ〜Ⅴ)',
            });
            setSelectedSubject('resident');
            setResidentFilter('cheat_sheet');
            setCheatSheetInitialTarget({
              searchQuery,
              returnLabel: searchQuery,
              ts: Date.now(),
            });
          }}
          onJumpToLinkedTarget={(target, contextLabel) =>
            handleJumpFromMistake('dashboard', target, contextLabel)
          }
          onJumpToMultipleCheatSheets={(topicIds, contextLabel) =>
            handleJumpMultipleCheatSheetsFromMistake('dashboard', topicIds, contextLabel)
          }
        />
      ) : showMistakeNotesView ? (
        <MistakeNotesPanel
          notes={mistakeNotes}
          theories={theories}
          calculations={calculations}
          defaultSubjectId={selectedSubject}
          defaultTopic={currentCalc?.title || ''}
          defaultSourceId={currentCalc?.id}
          onSaveNote={(note) => {
            StorageService.saveMistakeNote(note);
            setMistakeNotes(StorageService.getMistakeNotes());
          }}
          onJumpToLinkedTarget={(target, noteTopic) =>
            handleJumpFromMistake('notes', target, noteTopic)
          }
          onJumpToMultipleCheatSheets={(topicIds, noteTopic) =>
            handleJumpMultipleCheatSheetsFromMistake('notes', topicIds, noteTopic)
          }
        />
      ) : selectedSubject === 'resident' && residentFilter === 'retirement_muscle' ? (
        <RetirementMuscleStudio
          initialDrillId={requestedRetireDrillId}
          onBackToCalcList={() => setResidentFilter('drill')}
        />
      ) : selectedSubject === 'resident' && residentFilter === 'cheat_sheet' ? (
        <ResidentCalcCheatSheet
          calculations={calculations}
          ankiCards={ankiCards}
          initialTarget={cheatSheetInitialTarget}
          onReturnToMistakeNote={returnToMistakeView ? handleReturnFromLinkedReview : undefined}
          onAddAnkiCards={onAddAnkiCards}
          onJumpToAnki={onJumpToAnki}
          onJumpToPastExams={() => setResidentFilter('past_exam')}
          onJumpToCalculation={(calcId) => {
            if (!calcId) {
              setResidentFilter('past_exam');
              return;
            }
            setSelectedSubject('resident');
            setResidentFilter(
              calcId.startsWith('res-past-')
                ? 'past_exam'
                : calcId.startsWith('res-sim-')
                ? 'sim_exam'
                : 'drill'
            );
            selectProblem(calcId);
          }}
        />
      ) : selectedSubject === 'liquor' && liquorFilter === 'past_analysis' ? (
        <LiquorPastExamAnalysisView
          onJumpToAnki={onJumpToAnki}
          onJumpToTheory={(theoryId) => onJumpToTheory?.(theoryId)}
          onJumpToCalc={(calcId) => {
            setSelectedSubject('liquor');
            setLiquorFilter('drill');
            selectProblem(calcId);
          }}
        />
      ) : selectedSubject === 'bookkeeping' && bookkeepingFilter === 'textbook_guide' ? (
        <Suspense
          fallback={
            <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 text-center text-xs text-slate-400">
              教科書ガイドを読み込み中...
            </div>
          }
        >
          <BookkeepingTextbookGuide
            initialTarget={bkGuideInitialTarget}
            onBackToProblems={() => setBookkeepingFilter('wb_problem')}
            onJumpToProblem={(calcId) => {
              setSelectedSubject('bookkeeping');
              setBookkeepingChapterFilter('all');
              setBookkeepingFilter(calcId.startsWith('bk-ex-') ? 'tb_example' : 'wb_problem');
              selectProblem(calcId);
            }}
          />
        </Suspense>
      ) : (
        <>
          {/* Bottleneck Stage & Weak Diagnostics Banner */}
          {(diag.weakItems.length > 0 || diag.stageBottlenecks.length > 0) && (
        <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>スピード診断・ボトルネック工程</span>
              <span className="text-slate-400 font-mono tabular-nums">
                · 正答率 {diag.accuracyPercent}% · 時間内完了率{' '}
                {diag.onTimeRatePercent !== null ? `${diag.onTimeRatePercent}%` : '未計測'} ·
                PR達成 {diag.prCount}回
                {diag.shortenedCalcCount > 0 ? ` · 時短中 ${diag.shortenedCalcCount}問` : ''}
              </span>
              {diag.stageBottlenecks[0] && (
                <span className="text-amber-300 font-mono tabular-nums">
                  · 最遅工程 {diag.stageBottlenecks[0].label} (目標比{' '}
                  {diag.stageBottlenecks[0].ratioPercent}%)
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowWeakPanel((v) => !v)}
              className="text-xs text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {showWeakPanel ? '閉じる' : '開く'}
            </button>
          </div>

          {showWeakPanel && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {diag.weakItems.slice(0, 3).map((w) => (
                <button
                  key={w.calcId}
                  type="button"
                  onClick={() => {
                    setSelectedSubject(w.subjectId);
                    if (w.subjectId === 'resident') {
                      setResidentFilter(
                        w.calcId.startsWith('res-past-')
                          ? 'past_exam'
                          : w.calcId.startsWith('res-sim-')
                          ? 'sim_exam'
                          : 'all'
                      );
                    }
                    selectProblem(w.calcId);
                  }}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 text-left cursor-pointer transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="text-cyan-400 font-bold">{SUBJECT_NAMES[w.subjectId]}</span>
                    <span className="text-rose-400 truncate">{w.reasonLabel}</span>
                  </div>
                  <div className="text-xs font-bold text-white truncate">{w.title}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main 2-Pane Exam Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE (lg:col-span-5): Problem Selector + App-Complete Materials / PDF Excerpt */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1 font-semibold">
            <span>
              {selectedSubject === 'bookkeeping'
                ? '簿記論・損益会計 セレクタ（問題集66問＋例題77題）'
                : '演習問題セレクタ（R9税制改正統一・森林環境税除外）'}
            </span>
            <span className="font-mono tabular-nums">{subjectCalcs.length}問</span>
          </div>

          {selectedSubject === 'bookkeeping' && (
            <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-slate-900/70 border border-slate-800">
              <button
                type="button"
                onClick={() => setBookkeepingChapterFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  bookkeepingChapterFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                全章
              </button>
              {BOOKKEEPING_PL_CHAPTER_META.filter((m) => m.chapter >= 2).map((meta) => (
                <button
                  key={meta.chapter}
                  type="button"
                  onClick={() => setBookkeepingChapterFilter(meta.chapter)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                    bookkeepingChapterFilter === meta.chapter
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Ch.{meta.chapter}
                </button>
              ))}
            </div>
          )}

          {/* Problem List */}
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {subjectCalcs.map((calc) => {
              const isSelected = calc.id === currentCalc?.id;
              const detail = getPastExamDetail(calc.id);
              const scopeSummary = getCalcSummary(calc);
              const { fullExam, latestOverallLog } = scopeSummary;
              const itemGate = fullExam.speedGate;
              const activeTargetMin = itemGate.currentTargetMinutes;
              const targetSec = activeTargetMin * 60;
              const hasFullPB = fullExam.bestTimeSeconds > 0;
              const targetGapSec = hasFullPB ? fullExam.bestTimeSeconds - targetSec : null;
              const latestScopeLabel = latestOverallLog
                ? latestOverallLog.solveScope === 'person' && latestOverallLog.personName
                  ? `[個別:${normalizeTaxpayerName(latestOverallLog.personName)}]`
                  : '[通し]'
                : '';

              return (
                <button
                  key={calc.id}
                  type="button"
                  onClick={() => selectProblem(calc.id)}
                  className={`w-full p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-slate-900 border-cyan-500/70'
                      : 'bg-slate-900/50 border-slate-800 hover:bg-slate-900 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-1">
                    <span className="truncate">
                      {detail ? `${detail.examNo} · ${detail.priorityBadge}` : calc.category}
                    </span>
                    <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                      {itemGate.phase === 'speed_shortening' ? (
                        <>
                          <span className="text-cyan-400 font-semibold mr-2">
                            時短Lv.{itemGate.shorteningLevel}
                          </span>
                          <span className="text-amber-300 font-semibold">目標 {activeTargetMin}分</span>
                          <span className="text-slate-500 ml-1">
                            (標準{itemGate.standardTargetMinutes}分)
                          </span>
                        </>
                      ) : (
                        <>
                          {itemGate.shouldRecommendShortening ? (
                            <span className="text-lime-400 font-semibold mr-2">時短推奨</span>
                          ) : itemGate.accurateStreak === 1 ? (
                            <span className="text-amber-400 mr-2">正確1/2</span>
                          ) : calc.consecutiveCorrect > 0 ? (
                            <span className="text-amber-400 mr-2">{calc.consecutiveCorrect}連続</span>
                          ) : null}
                          目標 {activeTargetMin}分
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-sm font-bold text-white line-clamp-1">{calc.title}</div>

                  <div className="mt-2 pt-2 border-t border-slate-800/70 space-y-1 text-xs font-mono tabular-nums">
                    <div className="flex items-center justify-between flex-wrap gap-1.5">
                      <div className="flex items-center gap-1.5 text-slate-400">
                        <span>通し:</span>
                        {hasFullPB ? (
                          <strong className="text-cyan-400">
                            {formatSeconds(fullExam.bestTimeSeconds)}
                          </strong>
                        ) : fullExam.attemptCount > 0 ? (
                          <strong className="text-rose-400">実施済(要見直し)</strong>
                        ) : (
                          <strong className="text-amber-400/90">未実施</strong>
                        )}
                        {targetGapSec !== null && (
                          <span className={targetGapSec <= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            ({targetGapSec <= 0
                              ? `-${formatSeconds(Math.abs(targetGapSec))}`
                              : `+${formatSeconds(targetGapSec)}`}
                            )
                          </span>
                        )}
                      </div>

                      {latestOverallLog && (
                        <span
                          className={`text-[11px] font-bold ${
                            latestOverallLog.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {latestScopeLabel} {formatSeconds(latestOverallLog.timeSeconds)}{' '}
                          {latestOverallLog.isCorrect ? '○' : '×'}
                        </span>
                      )}
                    </div>

                    {scopeSummary.totalPersons > 0 && (
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
                        <span
                          className={
                            scopeSummary.attemptedPersonsCount > 0
                              ? 'text-slate-200 font-semibold'
                              : 'text-slate-500'
                          }
                        >
                          個別 済{scopeSummary.attemptedPersonsCount}/{scopeSummary.totalPersons}名
                        </span>
                        {scopeSummary.solidPersonsCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400">
                              安定{scopeSummary.solidPersonsCount}
                            </span>
                          </>
                        )}
                        {scopeSummary.unattemptedPersonsCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-400">
                              未{scopeSummary.unattemptedPersonsCount}
                            </span>
                          </>
                        )}
                        {scopeSummary.retryPersonsCount > 0 && scopeSummary.topRetryPerson && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`font-bold ${
                                scopeSummary.mistakeRetryCount > 0
                                  ? 'text-rose-400'
                                  : 'text-amber-300'
                              }`}
                            >
                              要再{scopeSummary.retryPersonsCount}名（
                              {scopeSummary.topRetryPerson.personName}
                              {scopeSummary.retryPersonsCount > 1 ? ' 他' : ''}）
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Problem Materials & PDF Excerpt Reader */}
          {pastExamDetail ? (
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
              {/* Sub-tab header */}
              <div className="p-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-950/60">
                <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMaterialTab('problem')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      materialTab === 'problem'
                        ? 'bg-slate-800 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5 text-cyan-400" />
                    <span>問題文・資料（消込可）</span>
                  </button>
                  {pastExamDetail.excerptImages.problems.length +
                    pastExamDetail.excerptImages.tacAnswers.length >
                    0 && (
                    <button
                      type="button"
                      onClick={() => setMaterialTab('excerpt')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        materialTab === 'excerpt'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        PDF抜粋 (
                        {pastExamDetail.excerptImages.problems.length +
                          pastExamDetail.excerptImages.tacAnswers.length}
                        )
                      </span>
                    </button>
                  )}
                </div>

                {materialTab === 'problem' ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center p-0.5 bg-slate-900 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setHintMode('exam')}
                        className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          hintMode === 'exam'
                            ? 'bg-cyan-500/20 text-cyan-200'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        本番仕様（ヒントなし）
                      </button>
                      <button
                        type="button"
                        onClick={() => setHintMode('review')}
                        className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          hintMode === 'review'
                            ? 'bg-amber-500/20 text-amber-200'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        復習ガイドあり
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLargeMaterialFont((v) => !v)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-300 bg-slate-900 border border-slate-800 rounded-lg hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {largeMaterialFont ? '文字: 大' : '文字: 標準'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCheckedMaterials({})}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      消込リセット
                    </button>
                  </div>
                ) : (
                  pastExamDetail.ntaPdfUrl && (
                    <a
                      href={pastExamDetail.ntaPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
                    >
                      <span>国税庁原本PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )
                )}
              </div>

              {materialTab === 'problem' ? (
                <div
                  className={`p-4 space-y-4 max-h-[640px] overflow-y-auto ${
                    largeMaterialFont ? 'text-sm leading-relaxed' : 'text-xs leading-relaxed'
                  }`}
                >
                  {/* Prompt lead & Preconditions */}
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-400">
                      <span>{pastExamDetail.unifiedEraLabel}</span>
                      {hintMode === 'review' && (
                        <span className="text-amber-300">{pastExamDetail.originalEraLabel}</span>
                      )}
                    </div>
                    <p className="text-slate-200 whitespace-pre-wrap">{pastExamDetail.promptLead}</p>
                    <div className="pt-2 border-t border-slate-800/80 space-y-1 text-slate-300">
                      <div className="font-bold text-slate-200">【問題の前提条件】</div>
                      {pastExamDetail.preconditions.map((cond, idx) => (
                        <div key={idx}>{cond}</div>
                      ))}
                    </div>
                  </div>

                  {/* Individual Mode Focus Banner inside Materials */}
                  {solveScope !== 'all' && (
                    <div className="p-3 rounded-xl bg-cyan-950/30 border border-cyan-500/40 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-cyan-200 font-semibold">
                        個別演習フォーカス中：<span className="font-bold text-white">{solveScope}</span>
                        <span className="text-cyan-300 font-mono tabular-nums ml-2">
                          (目安 {effectiveTargetMinutes}分)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowOnlyTargetMaterial((v) => !v)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-200 hover:text-white cursor-pointer whitespace-nowrap"
                        >
                          {showOnlyTargetMaterial ? '家族の資料も表示' : '対象者のみ表示'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeSolveScope('all')}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap"
                        >
                          全員通しに戻す
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Taxpayers & clickable checkable materials */}
                  <div className="space-y-3">
                    {[...pastExamDetail.taxpayers]
                      .sort((a, b) => {
                        if (solveScope === 'all') return 0;
                        const aMatch = normalizeTaxpayerName(a.name) === solveScope ? 0 : 1;
                        const bMatch = normalizeTaxpayerName(b.name) === solveScope ? 0 : 1;
                        return aMatch - bMatch;
                      })
                      .filter((person) => {
                        if (solveScope === 'all' || !showOnlyTargetMaterial) return true;
                        return normalizeTaxpayerName(person.name) === solveScope;
                      })
                      .map((person) => {
                        const normPersonName = normalizeTaxpayerName(person.name);
                        const personBudget = getPersonTimeBudgetMinutes(pastExamDetail, normPersonName);
                        const isFocusedPerson = solveScope !== 'all' && solveScope === normPersonName;
                        const isDimmedOther = solveScope !== 'all' && solveScope !== normPersonName;

                        return (
                      <div
                        key={person.id}
                        className={`p-3.5 rounded-xl border space-y-2 transition-colors ${
                          isFocusedPerson
                            ? 'bg-slate-950 border-cyan-500/70'
                            : isDimmedOther
                            ? 'bg-slate-950/40 border-slate-800/70 opacity-85'
                            : 'bg-slate-950/70 border-slate-800'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-1.5 border-b border-slate-800/70">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <div className="font-bold text-white text-sm">{person.name}</div>
                            <span className="text-[11px] font-mono tabular-nums text-amber-300 font-semibold">
                              目安 {personBudget}分
                            </span>
                            {isDimmedOther && (
                              <span className="text-[11px] text-slate-400">
                                （扶養・控除判定用）
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="text-[11px] text-slate-400 font-mono">
                              {person.dobOrAge}
                              {person.relationNote ? `（${person.relationNote}）` : ''}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                handleChangeSolveScope(isFocusedPerson ? 'all' : normPersonName)
                              }
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                                isFocusedPerson
                                  ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                                  : 'bg-slate-900 text-cyan-300 border border-slate-700 hover:border-cyan-500/60'
                              }`}
                            >
                              {isFocusedPerson ? '個別計測中' : 'この人だけ解く'}
                            </button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          {person.materials.map((m) => {
                            const checked = Boolean(checkedMaterials[m.id]);
                            const showReformHighlight = hintMode === 'review' && m.isReformed;
                            return (
                              <div
                                key={m.id}
                                className={`rounded-lg transition-colors ${
                                  checked
                                    ? 'bg-slate-900/40 text-slate-500'
                                    : showReformHighlight
                                    ? 'bg-amber-950/20 border border-amber-800/40 text-slate-100'
                                    : 'text-slate-200 hover:bg-slate-900/70'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => toggleMaterialCheck(m.id)}
                                  className="w-full flex items-start gap-2 text-left p-2 cursor-pointer"
                                >
                                  {checked ? (
                                    <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                  ) : (
                                    <Square className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
                                  )}
                                  <span className={`flex-1 tabular-nums whitespace-pre-wrap ${checked ? 'line-through' : ''}`}>
                                    {m.text}
                                    {showReformHighlight && !checked && (
                                      <span className="ml-2 text-[11px] font-semibold text-amber-400">
                                        [R9改正対象]
                                      </span>
                                    )}
                                  </span>
                                </button>

                                {m.table && (
                                  <div className="px-2 pb-2 pl-8 space-y-1">
                                    {m.table.unitNote && (
                                      <div className="text-right text-[11px] text-slate-400 font-mono">
                                        {m.table.unitNote}
                                      </div>
                                    )}
                                    <div className="overflow-x-auto rounded-lg border border-slate-800">
                                      <table className="w-full text-[11px] border-collapse font-mono tabular-nums">
                                        <thead>
                                          <tr className="bg-slate-900 text-slate-300">
                                            {m.table.headers.map((h, hIdx) => (
                                              <th
                                                key={hIdx}
                                                className="px-2 py-1.5 text-left font-semibold border-b border-slate-800 whitespace-nowrap"
                                              >
                                                {h}
                                              </th>
                                            ))}
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {m.table.rows.map((row, rIdx) => (
                                            <tr key={rIdx} className="border-b border-slate-800/60 last:border-b-0">
                                              {row.map((cell, cIdx) => {
                                                const isNum = /^[0-9,]+$/.test(cell.trim());
                                                return (
                                                  <td
                                                    key={cIdx}
                                                    className={`px-2 py-1.5 whitespace-nowrap ${
                                                      isNum ? 'text-right' : 'text-left'
                                                    } ${checked ? 'text-slate-500 line-through' : 'text-slate-200'}`}
                                                  >
                                                    {cell}
                                                  </td>
                                                );
                                              })}
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                )}

                                {m.notes && m.notes.length > 0 && (
                                  <div className={`px-2 pb-2 pl-8 space-y-0.5 text-[11px] ${checked ? 'text-slate-600 line-through' : 'text-slate-400'}`}>
                                    {m.notes.map((n, nIdx) => (
                                      <div key={nIdx} className="whitespace-pre-wrap">
                                        {n}
                                      </div>
                                    ))}
                                  </div>
                                )}

                                {hintMode === 'review' && m.hintText && (
                                  <div className="mx-2 mb-2 ml-8 px-2.5 py-1.5 rounded bg-slate-900/90 border border-slate-800 text-[11px] text-cyan-300">
                                    解説ガイド: {m.hintText}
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
                </div>
              ) : (
                <div className="p-4 space-y-3">
                  {pastExamDetail.excerptImages.tacAnswers.length > 0 && (
                    <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setExcerptGroup('problems');
                          setSelectedExcerptIdx(0);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                          excerptGroup === 'problems'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        問題原紙 ({pastExamDetail.excerptImages.problems.length}頁)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExcerptGroup('tacAnswers');
                          setSelectedExcerptIdx(0);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                          excerptGroup === 'tacAnswers'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        TAC解答・答案用紙 ({pastExamDetail.excerptImages.tacAnswers.length}頁)
                      </button>
                    </div>
                  )}

                  {/* Page selector row */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {activeExcerpts.map((page, idx) => (
                      <button
                        key={page.src}
                        type="button"
                        onClick={() => setSelectedExcerptIdx(idx)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          idx === selectedExcerptIdx
                            ? 'bg-cyan-500/20 border-cyan-500 text-cyan-200'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        P.{idx + 1}
                      </button>
                    ))}
                  </div>

                  {/* High-Performance Digital Problem & Answer Document Viewer */}
                  {currentExcerpt && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-300">
                        <span className="font-bold text-cyan-300 truncate flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-cyan-400" />
                          <span>{currentExcerpt.title}（公式デジタル問題・答案用紙）</span>
                        </span>
                        <span className="text-[10px] bg-cyan-950/80 text-cyan-300 px-2 py-0.5 rounded border border-cyan-800">
                          R9改正統一版
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 space-y-3 text-xs text-slate-200 max-h-[500px] overflow-y-auto shadow-inner">
                        <div className="font-bold text-white border-b border-slate-800 pb-2">
                          {pastExamDetail.label}
                        </div>
                        {pastExamDetail.promptLead && (
                          <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800 text-slate-300 leading-relaxed whitespace-pre-wrap">
                            {pastExamDetail.promptLead}
                          </div>
                        )}
                        {pastExamDetail.taxpayers && pastExamDetail.taxpayers.length > 0 && (
                          <div className="space-y-2">
                            <div className="font-bold text-cyan-400 text-[11px] uppercase tracking-wider">
                              【問題の主要資料・納税者一覧】
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                              {pastExamDetail.taxpayers.map((tp) => (
                                <div key={tp.id} className="bg-slate-900 p-3 rounded-lg border border-slate-800 space-y-1.5">
                                  <div className="font-bold text-white flex items-center justify-between">
                                    <span>{tp.name}（{tp.dobOrAge}）</span>
                                    {tp.relationNote && (
                                      <span className="text-[10px] text-slate-400 font-normal">{tp.relationNote}</span>
                                    )}
                                  </div>
                                  {tp.materials?.map((mat) => (
                                    <div key={mat.id} className="text-[11px] text-slate-300 bg-slate-950/60 p-2 rounded border border-slate-800/60 space-y-1">
                                      <div className="font-semibold text-amber-200/90 whitespace-pre-wrap">{mat.text}</div>
                                      {mat.hintText && (
                                        <div className="text-[10px] text-cyan-300 font-mono">💡 ヒント・要点: {mat.hintText}</div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="text-center pt-2 text-[10px] text-slate-500">
                          ※ 公式過去問データの完全テキスト表示モード（高速・軽量・オフライン対応）
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : isBkProblem ? (
            bkDetail ? (
              <Suspense
                fallback={
                  <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400">
                    問題資料を読み込み中...
                  </div>
                }
              >
                <BookkeepingProblemMaterialsView
                  detail={bkDetail}
                  onJumpToGuideTopic={(topicId) => {
                    setIsRunning(false);
                    setBkGuideInitialTarget({
                      chapter: bkDetail.chapter,
                      topicId,
                      ts: Date.now(),
                    });
                    setBookkeepingFilter('textbook_guide');
                  }}
                  onSelectProblem={(calcId) => {
                    setBookkeepingChapterFilter('all');
                    setBookkeepingFilter(calcId.startsWith('bk-ex-') ? 'tb_example' : 'wb_problem');
                    selectProblem(calcId);
                  }}
                />
              </Suspense>
            ) : (
              <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400">
                {bkDetailLoading ? '損益会計の問題データを読み込み中...' : '問題データが見つかりませんでした。'}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400 space-y-1.5">
                <div className="font-bold text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-cyan-400" />
                  <span>個別ドリルモード</span>
                </div>
                <p>
                  個別・論点別問題は手元の問題集・計算テキストを開き、右側の5工程ストップウォッチで目標時間以内の完答を計測してください。
                </p>
              </div>

              {currentCalc?.id.startsWith('res-calc-retire-') && (() => {
                const retireMetaMap: Record<
                  string,
                  {
                    drillId: string;
                    flowName: string;
                    focusNote: string;
                    specialIds: string[];
                  }
                > = {
                  'res-calc-retire-1': {
                    drillId: 'ret-1',
                    flowName: '基本9ステップフロー（単体・一般退職）',
                    focusNote: 'STEP 4で「A：一般退職」と判定し、STEP 6で控除後に×1/2を適用します。',
                    specialIds: [],
                  },
                  'res-calc-retire-2': {
                    drillId: 'ret-2',
                    flowName: '基本9ステップフロー（特定役員分岐）',
                    focusNote: 'STEP 4で「B：特定役員（役員勤続5年以下）」と判定し、STEP 6で×1/2を適用しないのが最大分岐です。',
                    specialIds: [],
                  },
                  'res-calc-retire-3': {
                    drillId: 'ret-4',
                    flowName: '基本9ステップフロー（短期300万超分岐）',
                    focusNote: 'STEP 4で「C：短期退職」と判定し、STEP 6で「150万円＋(控除後−300万円)」へ分岐します。',
                    specialIds: [],
                  },
                  'res-calc-retire-4': {
                    drillId: 'ret-8',
                    flowName: '特殊フロー S3・S4＋基本9ステップフロー',
                    focusNote: '同一年2社重複の20万円調整（S3）や前職控除改訂の全体切上・前職切捨（S4）でSTEP 2〜3を組替えてからSTEP 4以降を実行します。',
                    specialIds: ['S3', 'S4'],
                  },
                };
                const meta = retireMetaMap[currentCalc.id] || retireMetaMap['res-calc-retire-1'];
                const activeSpecials = RETIREMENT_SPECIAL_FLOWS.filter((s) =>
                  meta.specialIds.includes(s.id)
                );

                return (
                  <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/35 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-extrabold text-amber-300">
                        使用する攻略フロー：{meta.flowName}
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">{meta.focusNote}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {RETIREMENT_BASIC_STEPS.map((st) => (
                        <div
                          key={st.stepNum}
                          className="px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px]"
                        >
                          <div className="font-mono font-bold text-cyan-300">
                            STEP {st.stepNum}｜{st.shortTitle}
                          </div>
                          <div className="text-slate-400 mt-0.5 truncate">{st.judge}</div>
                        </div>
                      ))}
                    </div>

                    {activeSpecials.length > 0 && (
                      <div className="space-y-1.5 pt-1 border-t border-slate-800">
                        <div className="text-[11px] font-bold text-rose-300">併用する特殊ケース手順</div>
                        {activeSpecials.map((sp) => (
                          <div
                            key={sp.id}
                            className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30 text-[11px] space-y-1.5"
                          >
                            <div className="font-bold text-rose-200">
                              [{sp.id}] {sp.title}
                            </div>
                            {sp.steps.map((stepItem, i) => (
                              <div key={i} className="text-slate-300 leading-relaxed">
                                <span className="font-mono text-rose-300 font-bold">[{stepItem.code}]</span>{' '}
                                <span className="font-semibold text-white">{stepItem.title}</span>：{stepItem.rule}
                              </div>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsRunning(false);
                        setRequestedRetireDrillId(meta.drillId);
                        setResidentFilter('retirement_muscle');
                      }}
                      className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors cursor-pointer"
                    >
                      <Flame className="w-4 h-4" />
                      <span>この問題の数値入力ドリル（ステップ解説付き）を開く</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* RIGHT PANE (lg:col-span-7): 5-Stage Lap Stopwatch + Completion + TAC Answer Studio */}
        <div className="lg:col-span-7 space-y-5">
          {currentCalc && (
            <>
              {/* Stopwatch & Stage Lap Hero */}
              <div className="p-5 md:p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
                  <div className="space-y-1">
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <Timer className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>{currentCalc.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-amber-300 font-semibold">
                        {solveScope === 'all'
                          ? `全員通し 目標 ${effectiveTargetMinutes}分以内`
                          : `個別単位「${solveScope}」 目安 ${effectiveTargetMinutes}分以内${
                              activePersonSummary &&
                              effectiveTargetMinutes < activePersonSummary.standardMinutes
                                ? ` (標準${activePersonSummary.standardMinutes}分)`
                                : ''
                            }`}
                      </span>
                      {pastExamDetail && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-300 font-semibold">令和9年度統一</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-lg md:text-xl font-extrabold text-white">
                      {currentCalc.title}
                      {solveScope !== 'all' && (
                        <span className="ml-2 text-sm font-bold text-cyan-300">
                          / {solveScope} 単体
                        </span>
                      )}
                    </h3>
                    {examScopeSummary && (
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5">
                        {solveScope === 'all' ? (
                          <>
                            <span
                              className={
                                examScopeSummary.fullExam.attemptCount > 0
                                  ? 'text-slate-200 font-semibold'
                                  : 'text-amber-400 font-semibold'
                              }
                            >
                              {examScopeSummary.fullExam.attemptCount > 0
                                ? `通し ${examScopeSummary.fullExam.attemptCount}回 · 正答率 ${examScopeSummary.fullExam.accuracyPercent}%`
                                : '通し 未実施'}
                            </span>
                            {examScopeSummary.totalPersons > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  個別 済{examScopeSummary.attemptedPersonsCount}/
                                  {examScopeSummary.totalPersons}名
                                </span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    examScopeSummary.retryPersonsCount > 0
                                      ? 'text-rose-400 font-bold'
                                      : 'text-emerald-400'
                                  }
                                >
                                  要再演習 {examScopeSummary.retryPersonsCount}名
                                </span>
                              </>
                            )}
                          </>
                        ) : activePersonSummary ? (
                          <>
                            <span className="text-slate-200 font-semibold">
                              {solveScope} 個別 {activePersonSummary.attemptCount}回
                              {activePersonSummary.accuracyPercent !== null
                                ? ` · 正答率 ${activePersonSummary.accuracyPercent}%`
                                : ''}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>標準目安 {activePersonSummary.standardMinutes}分</span>
                            <span aria-hidden="true">·</span>
                            {activePersonSummary.isRetryRecommended ? (
                              <span className="text-rose-400 font-bold">
                                もっかい推奨: {activePersonSummary.retryReasons.join(' / ')}
                              </span>
                            ) : activePersonSummary.status === 'solid' ? (
                              <span className="text-emerald-400 font-bold">○ 安定クリア</span>
                            ) : (
                              <span className="text-amber-300">未演習（通しと別計測）</span>
                            )}
                          </>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 flex items-center gap-4 shrink-0">
                    <div>
                      <div className="text-[11px] text-slate-400">
                        {solveScope === 'all' ? '通し自己ベスト' : `${solveScope} ベスト`}
                      </div>
                      <div className="font-mono font-bold text-cyan-400 text-sm tabular-nums">
                        {effectiveBestTimeSeconds > 0
                          ? formatSeconds(effectiveBestTimeSeconds)
                          : '未計測'}
                      </div>
                    </div>
                    <div className="w-px h-7 bg-slate-800" />
                    <div>
                      <div className="text-[11px] text-slate-400">目標ペース</div>
                      <div className="font-mono font-bold text-amber-400 text-sm tabular-nums">
                        {effectiveBestTimeSeconds > 0
                          ? `-${Math.max(10, Math.round(effectiveBestTimeSeconds * 0.05))}秒超え`
                          : `${effectiveTargetMinutes}分切り`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Speed Shortening Gate & Phase Control (Independent for Full Exam and Per-Taxpayer) */}
                {activeSpeedGate && (
                  <div className="space-y-2">
                    {activeSpeedGate.shouldRecommendShortening && (
                      <div className="p-3.5 rounded-xl bg-cyan-950/25 border border-cyan-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-extrabold text-cyan-300">
                            {solveScope === 'all' ? '全員通し' : `個別「${solveScope}」`} ·{' '}
                            {activeSpeedGate.phase === 'accuracy_fix'
                              ? '連続2回の正確性合格を達成 · 時短モード移行推奨'
                              : `時短目標(${activeSpeedGate.currentTargetMinutes}分) 連続2回時間内完答 · 段階短縮推奨`}
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {activeSpeedGate.recommendReason}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 flex-wrap">
                          <button
                            type="button"
                            onClick={handleAcceptSpeedShortening}
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                          >
                            時短モード開始 ({activeSpeedGate.currentTargetMinutes}分→
                            {activeSpeedGate.nextShortenedTargetMinutes}分)
                          </button>
                          <button
                            type="button"
                            onClick={handleDismissSpeedShortening}
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            現状維持
                          </button>
                        </div>
                      </div>
                    )}

                    {activeSpeedGate.shouldSuggestRevert && (
                      <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <div className="text-xs font-extrabold text-amber-300">
                            {solveScope === 'all' ? '全員通し' : `個別「${solveScope}」`} · 正確性の再確認を推奨（時短一時停止）
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {activeSpeedGate.revertReason}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleRevertAccuracyPhase}
                          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          標準{activeSpeedGate.standardTargetMinutes}分へ戻して手順再固定
                        </button>
                      </div>
                    )}

                    <div className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center flex-wrap gap-1.5 font-mono tabular-nums text-slate-300">
                        <span className="text-slate-400 font-semibold">
                          [{solveScope === 'all' ? '全員通し' : `個別:${solveScope}`}]
                        </span>
                        {activeSpeedGate.phase === 'speed_shortening' ? (
                          <>
                            <span className="text-cyan-300 font-bold">
                              時短チャレンジ Lv.{activeSpeedGate.shorteningLevel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              現在目標{' '}
                              <strong className="text-amber-300">
                                {activeSpeedGate.currentTargetMinutes}分
                              </strong>
                              <span className="text-slate-500 ml-1">
                                (標準{activeSpeedGate.standardTargetMinutes}分 / -
                                {activeSpeedGate.savedMinutesPerSolve}分)
                              </span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-400">
                              {activeSpeedGate.canShortenFurther
                                ? `次段階まで時間内○ ${Math.min(2, activeSpeedGate.shortenedOnTimeStreak)}/2`
                                : `下限目標(${activeSpeedGate.minFloorMinutes}分)到達済`}
                            </span>
                          </>
                        ) : (
                          <>
                            <span className="text-emerald-300 font-bold">手順・正確性固定フェーズ</span>
                            <span aria-hidden="true">·</span>
                            <span>標準目標 {activeSpeedGate.standardTargetMinutes}分</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-400">
                              {activeSpeedGate.canShortenFurther
                                ? `時短ゲート 連続正確 ${Math.min(2, activeSpeedGate.accurateStreak)}/2回`
                                : '最短目安(1分)固定'}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {activeSpeedGate.phase === 'accuracy_fix' &&
                          !activeSpeedGate.shouldRecommendShortening &&
                          activeSpeedGate.accurateStreak >= 2 &&
                          activeSpeedGate.canShortenFurther && (
                            <button
                              type="button"
                              onClick={handleAcceptSpeedShortening}
                              className="text-xs font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap"
                            >
                              時短切替 ({activeSpeedGate.nextShortenedTargetMinutes}分)
                            </button>
                          )}
                        {activeSpeedGate.phase === 'speed_shortening' && (
                          <button
                            type="button"
                            onClick={handleRevertAccuracyPhase}
                            className="text-xs font-semibold text-slate-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
                          >
                            標準{activeSpeedGate.standardTargetMinutes}分へ戻す
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ■7 Efficiency Recall Mode vs Full Solve Mode Toggle */}
                <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>演習スタイル切替（■7 効率的復習 / 本番フル計算）</span>
                    </div>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setCalcPracticeMode('full')}
                        className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                          calcPracticeMode === 'full'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        フル計算演習（タイマー計測）
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsRunning(false);
                          setCalcPracticeMode('efficiency');
                        }}
                        className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                          calcPracticeMode === 'efficiency'
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        ⚡ 効率想起レビュー（解法・算式・根拠のみ）
                      </button>
                    </div>
                  </div>

                  {calcPracticeMode === 'efficiency' && (
                    <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/40 space-y-2.5 text-xs">
                      <div className="text-amber-200 font-bold">
                        問題文を見て「① 解法ルート」「② 計算算式・税率/限度額」「③ 適用判断根拠」を30秒で頭の中に再現してください。
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        毎回すべてをフル計算せず、即想起できる論点は時短ログで回転させ、構造が曖昧・手順が止まった問題だけ下のタイマーで実際に解き切ります。
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleQuickRecordRecallReview}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                        >
                          即想起できた（時短レビュー記録）
                        </button>
                        <button
                          type="button"
                          onClick={() => setCalcPracticeMode('full')}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/50 text-amber-300 font-bold text-xs cursor-pointer"
                        >
                          曖昧・構造に不安 → フル計算演習に切替
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Individual-Person / Full-Exam Solve Scope Selector & Retry Status Strip */}
                {pastExamDetail && pastExamDetail.processBlocks.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-300">
                        演習単位の切替（全員通し / 納税者ごと個別演習・人別目安＆状態）
                      </span>
                      <span className="font-mono tabular-nums">
                        全{pastExamDetail.processBlocks.length}名計{' '}
                        {examScopeSummary
                          ? examScopeSummary.fullExam.speedGate.currentTargetMinutes
                          : pastExamDetail.targetMinutes}
                        分
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {(() => {
                        const fullStatus = examScopeSummary?.fullExam.status || 'unattempted';
                        const fullBest = examScopeSummary?.fullExam.bestTimeSeconds || 0;
                        const fullTarget =
                          examScopeSummary?.fullExam.speedGate.currentTargetMinutes ||
                          pastExamDetail.targetMinutes;
                        const fullBadgeText =
                          fullStatus === 'needs_retry'
                            ? '要再'
                            : fullStatus === 'practiced_slow' && fullBest > 0
                            ? `超 ${formatSeconds(fullBest)}`
                            : fullStatus === 'solid' && fullBest > 0
                            ? `○ ${formatSeconds(fullBest)}`
                            : '未';
                        const fullActive = solveScope === 'all';
                        const fullToneClass = fullActive
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : fullStatus === 'needs_retry'
                          ? 'bg-slate-950 text-rose-200 border-rose-500/50 hover:border-rose-400'
                          : fullStatus === 'practiced_slow'
                          ? 'bg-slate-950 text-amber-200 border-amber-500/40 hover:border-amber-400'
                          : fullStatus === 'solid'
                          ? 'bg-slate-950 text-emerald-200 border-emerald-500/40 hover:border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600';

                        return (
                          <button
                            type="button"
                            onClick={() => handleChangeSolveScope('all')}
                            className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer transition-colors font-mono tabular-nums flex items-center gap-1.5 ${fullToneClass}`}
                          >
                            <span>全員通し ({fullTarget}分)</span>
                            <span
                              className={`text-[10px] ${
                                fullActive
                                  ? 'text-slate-900 font-extrabold'
                                  : fullStatus === 'needs_retry'
                                  ? 'text-rose-400'
                                  : fullStatus === 'practiced_slow'
                                  ? 'text-amber-300'
                                  : fullStatus === 'solid'
                                  ? 'text-emerald-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {fullBadgeText}
                            </span>
                          </button>
                        );
                      })()}

                      {pastExamDetail.processBlocks.map((b) => {
                        const normName = normalizeTaxpayerName(b.personName);
                        const personStat = examScopeSummary?.personMap[normName];
                        const mins =
                          personStat?.effectiveTargetMinutes || personBudgetMap[normName] || 1;
                        const active = solveScope === normName;
                        const st = personStat?.status || 'unattempted';
                        const bestSec = personStat?.bestTimeSeconds || 0;
                        const latestSec = personStat?.latestLog?.timeSeconds || 0;
                        const isShortened =
                          personStat?.speedGate.phase === 'speed_shortening';

                        const statusLabel =
                          st === 'needs_retry'
                            ? '要再'
                            : st === 'practiced_slow'
                            ? `超 ${formatSeconds(latestSec || bestSec)}`
                            : st === 'solid'
                            ? `○ ${formatSeconds(bestSec || latestSec)}`
                            : '未';

                        const toneClass = active
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                          : st === 'needs_retry'
                          ? 'bg-slate-950 text-rose-200 border-rose-500/55 hover:border-rose-400'
                          : st === 'practiced_slow'
                          ? 'bg-slate-950 text-amber-200 border-amber-500/45 hover:border-amber-400'
                          : st === 'solid'
                          ? 'bg-slate-950 text-emerald-200 border-emerald-500/45 hover:border-emerald-400'
                          : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-cyan-500/60 hover:text-white';

                        return (
                          <button
                            key={b.personName}
                            type="button"
                            onClick={() => handleChangeSolveScope(normName)}
                            title={
                              personStat?.retryReasons.length
                                ? personStat.retryReasons.join(' / ')
                                : `${normName} 標準${personStat?.standardMinutes ?? mins}分`
                            }
                            className={`px-3 py-1.5 min-h-[38px] rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors font-mono tabular-nums flex items-center gap-1.5 ${toneClass}`}
                          >
                            <span>
                              {normName} ({mins}分{isShortened ? '⚡' : ''})
                            </span>
                            <span
                              className={`text-[10px] font-bold ${
                                active
                                  ? 'text-slate-900'
                                  : st === 'needs_retry'
                                  ? 'text-rose-400'
                                  : st === 'practiced_slow'
                                  ? 'text-amber-300'
                                  : st === 'solid'
                                  ? 'text-emerald-400'
                                  : 'text-slate-500'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Taxpayer Mastery Summary & 1-Tap Retry Recommendation Strip */}
                    {examScopeSummary && examScopeSummary.totalPersons > 0 && (
                      <div className="pt-2.5 border-t border-slate-800/80 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono tabular-nums text-[11px] text-slate-400">
                            <span
                              className={
                                examScopeSummary.fullExam.attemptCount > 0
                                  ? 'text-slate-200 font-semibold'
                                  : 'text-amber-300 font-semibold'
                              }
                            >
                              通し {examScopeSummary.fullExam.attemptCount > 0 ? '済' : '未'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-200">
                              個別 済{examScopeSummary.attemptedPersonsCount}/
                              {examScopeSummary.totalPersons}名
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400">
                              安定 {examScopeSummary.solidPersonsCount}名
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>未着手 {examScopeSummary.unattemptedPersonsCount}名</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                examScopeSummary.retryPersonsCount > 0
                                  ? 'text-rose-400 font-bold'
                                  : 'text-slate-400'
                              }
                            >
                              要再演習 {examScopeSummary.retryPersonsCount}名
                            </span>
                          </div>

                          {(() => {
                            const targetRetry =
                              examScopeSummary.topRetryPerson &&
                              solveScope !== examScopeSummary.topRetryPerson.personName
                                ? examScopeSummary.topRetryPerson
                                : examScopeSummary.retryPersons.find(
                                    (p) => p.personName !== solveScope
                                  ) || null;

                            if (targetRetry) {
                              return (
                                <button
                                  type="button"
                                  onClick={() => handleChangeSolveScope(targetRetry.personName)}
                                  className="px-3 py-1.5 min-h-[34px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/50 text-rose-200 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                                >
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                  <span>
                                    もっかい推奨: {targetRetry.personName}（
                                    {targetRetry.retryReasons[0]}）
                                  </span>
                                  <ArrowRight className="w-3 h-3 shrink-0" />
                                </button>
                              );
                            }

                            if (
                              examScopeSummary.nextUnattemptedPerson &&
                              solveScope !== examScopeSummary.nextUnattemptedPerson.personName
                            ) {
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleChangeSolveScope(
                                      examScopeSummary.nextUnattemptedPerson!.personName
                                    )
                                  }
                                  className="px-3 py-1.5 min-h-[34px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                                >
                                  <span>
                                    次の未着手: {examScopeSummary.nextUnattemptedPerson.personName} (
                                    {examScopeSummary.nextUnattemptedPerson.effectiveTargetMinutes}分)
                                  </span>
                                  <ArrowRight className="w-3 h-3 shrink-0" />
                                </button>
                              );
                            }

                            if (
                              examScopeSummary.fullExam.attemptCount === 0 &&
                              solveScope !== 'all'
                            ) {
                              return (
                                <button
                                  type="button"
                                  onClick={() => handleChangeSolveScope('all')}
                                  className="px-3 py-1.5 min-h-[34px] rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/45 text-amber-200 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                                >
                                  <span>
                                    全員通し（{examScopeSummary.fullExam.speedGate.currentTargetMinutes}分）へ
                                  </span>
                                  <ArrowRight className="w-3 h-3 shrink-0" />
                                </button>
                              );
                            }

                            return null;
                          })()}
                        </div>

                        {examScopeSummary.retryPersons.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="text-rose-300 font-bold shrink-0">
                              誤答・時間超過 要再演習:
                            </span>
                            {examScopeSummary.retryPersons.map((rp) => {
                              const isCurrent = solveScope === rp.personName;
                              return (
                                <button
                                  key={rp.personName}
                                  type="button"
                                  onClick={() => handleChangeSolveScope(rp.personName)}
                                  className={`px-2.5 py-1 rounded-md border text-[11px] font-mono tabular-nums cursor-pointer whitespace-nowrap transition-colors ${
                                    isCurrent
                                      ? 'bg-rose-500/25 border-rose-400 text-white font-bold'
                                      : 'bg-slate-950 border-slate-800 text-rose-200 hover:border-rose-500/60'
                                  }`}
                                >
                                  {rp.personName}: {rp.retryReasons.join(' · ')}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 5-Stage Progress Rail */}
                <div className="grid grid-cols-5 gap-1.5">
                  {stageTargets.map((stage, idx) => {
                    const doneLap = recordedStageLaps.find((l) => l.stageId === stage.stageId);
                    const isActive = idx === currentStageIdx && !isFinishing;
                    const deltaSec = doneLap ? doneLap.actualSeconds - stage.targetSeconds : null;

                    return (
                      <button
                        key={stage.stageId}
                        type="button"
                        disabled={isRunning}
                        onClick={() => {
                          if (!isRunning && elapsedSecondsRef.current === 0) setCurrentStageIdx(idx);
                        }}
                        className={`p-2 rounded-xl border text-left transition-colors ${
                          isActive
                            ? 'bg-cyan-500/15 border-cyan-500/70 text-white'
                            : doneLap
                            ? 'bg-slate-950 border-emerald-800/60 text-slate-200'
                            : 'bg-slate-950/60 border-slate-800/80 text-slate-400'
                        }`}
                      >
                        <div className="text-[11px] font-bold truncate">{stage.shortLabel}</div>
                        <div className="text-[11px] font-mono tabular-nums mt-0.5">
                          目安 {formatTimeDigital(stage.targetSeconds)}
                        </div>
                        {doneLap && deltaSec !== null && (
                          <div
                            className={`text-[11px] font-mono font-bold tabular-nums mt-0.5 ${
                              deltaSec <= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatTimeDigital(doneLap.actualSeconds)} ({deltaSec <= 0 ? `${deltaSec}s` : `+${deltaSec}s`})
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Digital Stopwatch Display */}
                <div className="py-5 px-4 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col items-center space-y-4">
                  <CalcStopwatchReadout
                    elapsedSecondsRef={elapsedSecondsRef}
                    subscribeElapsed={subscribeElapsed}
                    syncVersion={stopwatchSyncVersion}
                    stageStartSecond={stageStartSecond}
                    stageLabel={currentStage?.label || ''}
                    stageTargetSeconds={currentStage?.targetSeconds || 0}
                    stageGuide={CALC_STAGES[currentStageIdx]?.guide || ''}
                    effectiveBestTimeSeconds={effectiveBestTimeSeconds}
                  />

                  {/* Primary Action Controls (1-Tap Lap Transition) */}
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    {isRunning && (
                      <button
                        type="button"
                        onClick={handleAdvanceOrFinishStage}
                        className="flex items-center gap-2 px-6 py-3 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        {currentStageIdx < stageTargets.length - 1 ? (
                          <>
                            <span>この工程を確定 → 次へ</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            <span>完答・全ラップ確定</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={toggleStopwatch}
                      className={`flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl font-extrabold text-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        isRunning
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                      }`}
                    >
                      {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>
                        {isRunning ? '一時停止' : hasElapsed ? '再開する' : '計測スタート'}
                      </span>
                    </button>

                    {!isRunning && hasElapsed && (
                      <button
                        type="button"
                        onClick={handleEarlyFinish}
                        className="flex items-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>完答・記録</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={resetStopwatch}
                      className="p-3 min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 border border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors flex items-center justify-center"
                      title="リセット"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Completion & 4 Error Classification Drawer */}
                {isFinishing && (
                  <div className="p-5 rounded-2xl bg-slate-950 border border-cyan-500/60 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <span className="text-sm font-extrabold text-white flex items-center gap-2 font-mono tabular-nums">
                        <Award className="w-4 h-4 text-cyan-400" />
                        <span>
                          {solveScope === 'all' ? '全員通し' : `個別:${solveScope}`} 合計タイム{' '}
                          {formatSeconds(finishedElapsedSeconds)} の結果登録
                        </span>
                      </span>
                      <span className="text-xs text-slate-400">
                        工程別ラップ & 4大ミス・最終数値記録
                      </span>
                    </div>

                    {pastExamDetail && (
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-200">
                            答え合わせタブとの連動（最終数値・ミス記録）
                          </div>
                          {reflectionEvaluation.checkedCount > 0 ? (
                            <div className="font-mono tabular-nums text-[11px] text-slate-300">
                              入力済み {reflectionEvaluation.checkedCount}名 · 一致{' '}
                              <span className="text-emerald-400 font-bold">
                                {reflectionEvaluation.matchedCount}名
                              </span>
                              {reflectionEvaluation.wrongPersons.length > 0 && (
                                <span className="text-rose-400 font-bold ml-2">
                                  · 相違 {reflectionEvaluation.wrongPersons.length}名（
                                  {reflectionEvaluation.wrongPersons.map((w) => w.name).join('・')}）
                                </span>
                              )}
                            </div>
                          ) : (
                            <div className="text-[11px] text-slate-400">
                              先に「答え合わせ・ミス振り返り」タブで県民税・市民税を入力すると、どの数値が違ったかもこの回の記録に自動保存されます。
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setAnswerTab('reflection')}
                          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-cyan-500/50 text-cyan-300 hover:text-white font-semibold cursor-pointer whitespace-nowrap"
                        >
                          答え合わせを入力する
                        </button>
                      </div>
                    )}

                    {recordedStageLaps.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {recordedStageLaps.map((lap) => {
                          const gap = lap.actualSeconds - lap.targetSeconds;
                          return (
                            <div
                              key={lap.stageId}
                              className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono tabular-nums"
                            >
                              <div className="text-[11px] text-slate-400 truncate">{lap.label}</div>
                              <div className="font-bold text-white mt-0.5">
                                {formatSeconds(lap.actualSeconds)}
                              </div>
                              <div className={gap <= 0 ? 'text-emerald-400 text-[11px]' : 'text-rose-400 text-[11px]'}>
                                {gap <= 0 ? `目標比 ${gap}秒` : `目標比 +${gap}秒`}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsCorrectInput(true);
                          const isOver = finishedElapsedSeconds > effectiveTargetMinutes * 60;
                          const kept = isOver
                            ? selectedMistakeCauses.filter(
                                (c) => c === 'speed_shortage' || c === 'time_allocation_miss'
                              )
                            : [];
                          setSelectedMistakeCauses(kept);
                          setErrorCategory('none');
                        }}
                        className={`min-h-[44px] py-2.5 px-4 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                          isCorrectInput
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>
                          完答・正解（○）
                          {finishedElapsedSeconds <= effectiveTargetMinutes * 60 ? ' · 時間内' : ' · 時間超過'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsCorrectInput(false)}
                        className={`min-h-[44px] py-2.5 px-4 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                          !isCorrectInput
                            ? 'bg-rose-500 text-white border-rose-400'
                            : 'bg-slate-900 text-slate-400 border-slate-800'
                        }`}
                      >
                        <XCircle className="w-4 h-4" />
                        <span>失点・見直し（×）</span>
                      </button>
                    </div>

                    {calcPracticeMode === 'full' &&
                      isCorrectInput &&
                      activeSpeedGate &&
                      activeSpeedGate.canShortenFurther &&
                      ((activeSpeedGate.phase === 'accuracy_fix' &&
                        activeSpeedGate.accurateStreak === 1) ||
                        (activeSpeedGate.phase === 'speed_shortening' &&
                          activeSpeedGate.shortenedOnTimeStreak === 1 &&
                          finishedElapsedSeconds <= effectiveTargetMinutes * 60)) && (
                        <div className="px-3 py-2 rounded-xl bg-cyan-950/25 border border-cyan-500/40 text-[11px] text-cyan-200 font-mono tabular-nums">
                          {activeSpeedGate.phase === 'accuracy_fix'
                            ? `${solveScope === 'all' ? '全員通し' : `個別「${solveScope}」`}でこの記録が連続2回の正確性合格となり、目標時間の短縮（${activeSpeedGate.currentTargetMinutes}分→${activeSpeedGate.nextShortenedTargetMinutes}分）を自動推奨します。`
                            : `${solveScope === 'all' ? '全員通し' : `個別「${solveScope}」`}で時短目標（${activeSpeedGate.currentTargetMinutes}分）を2連続・時間内完答となり、${activeSpeedGate.nextShortenedTargetMinutes}分への段階短縮が提案されます。`}
                        </div>
                      )}

                    {!isCorrectInput && (
                      <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/45 space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-extrabold text-amber-300">
                            ■5 解説を見る前にもう一度自力で解く（再挑戦チャレンジ）
                          </span>
                          {retryAttempted && (
                            <span
                              className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded border ${
                                retryPassed
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                  : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              }`}
                            >
                              {retryPassed ? '再挑戦で自力解決 ○' : '再挑戦でも詰まった ×'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          解説を見る前に、手が止まった箇所や計算し直しをもう一度だけ自力で確認してから結果を記録しましょう。
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRetryAttempted(true);
                              setRetryPassed(true);
                            }}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              retryAttempted && retryPassed === true
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                                : 'bg-slate-900 border-slate-700 text-emerald-300 hover:bg-slate-800'
                            }`}
                          >
                            解説なしで解き直せた（○）
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRetryAttempted(true);
                              setRetryPassed(false);
                            }}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                              retryAttempted && retryPassed === false
                                ? 'bg-rose-500 text-white border-rose-400'
                                : 'bg-slate-900 border-slate-700 text-rose-300 hover:bg-slate-800'
                            }`}
                          >
                            再挑戦しても不明（解説＆ミスノートへ）
                          </button>
                        </div>
                      </div>
                    )}

                    {(!isCorrectInput || finishedElapsedSeconds > effectiveTargetMinutes * 60) && (
                      <div className="space-y-3 p-3.5 bg-slate-900 rounded-xl border border-slate-800">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="text-xs font-bold text-rose-300">
                            計算ミス7分類（複数選択可 · 原因別の処方箋を表示）:
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {selectedMistakeCauses.length}件選択
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          {CALC_MISTAKE_CAUSES_7.map((cause) => {
                            const isCatSelected = selectedMistakeCauses.includes(cause.id);
                            return (
                              <button
                                key={cause.id}
                                type="button"
                                onClick={() => toggleMistakeCause(cause.id)}
                                title={cause.shortDesc}
                                className={`min-h-[44px] p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                                  isCatSelected
                                    ? `${cause.chipClass} font-bold ring-1 ring-white/25`
                                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                                }`}
                              >
                                <div className="font-bold text-white leading-tight">{cause.label}</div>
                                <div className="text-[10px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                                  {cause.shortDesc}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {selectedMistakeCauses.length > 0 && (
                          <div className="space-y-1.5 pt-1 border-t border-slate-800">
                            <div className="text-[11px] font-bold text-cyan-300">
                              選択原因に対する復習処方箋:
                            </div>
                            {selectedMistakeCauses.map((cid) => {
                              const rx = getCalcMistakePrescription(cid);
                              return (
                                <div
                                  key={cid}
                                  className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px] space-y-0.5"
                                >
                                  <div className="font-bold text-white">{rx.label}：{rx.shortDesc}</div>
                                  <div className="text-cyan-300">推奨アクション: {rx.reviewMethod}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {!isCorrectInput && (
                          <div className="pt-2 border-t border-slate-800 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-rose-200">
                                ■6 ミスノート・弱点管理へ同時登録（再発追跡・再テスト対象化）
                              </span>
                              {quickSavedNoteId ? (
                                <span className="text-[11px] font-bold text-emerald-400">
                                  ✓ ミスノートに登録済み
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setShowQuickMistakeForm((v) => !v)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-500/50 text-rose-200 text-[11px] font-bold cursor-pointer hover:bg-rose-500/30"
                                >
                                  {showQuickMistakeForm ? '入力欄を閉じる' : 'ミスノートを作成'}
                                </button>
                              )}
                            </div>

                            {showQuickMistakeForm && !quickSavedNoteId && (
                              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5 text-xs">
                                <input
                                  type="text"
                                  value={quickWrongJudgment}
                                  onChange={(e) => setQuickWrongJudgment(e.target.value)}
                                  placeholder="誤った判断（例: ひとり親より先に寡婦で判定してしまった）"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <input
                                  type="text"
                                  value={quickCorrectJudgment}
                                  onChange={(e) => setQuickCorrectJudgment(e.target.value)}
                                  placeholder="正しい判断（例: 生計一の子62万以下を先に見てひとり親控除を優先）"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <input
                                  type="text"
                                  value={quickNextCheckPoint}
                                  onChange={(e) => setQuickNextCheckPoint(e.target.value)}
                                  placeholder="次回確認ポイント（空欄なら原因別処方を自動設定）"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                                />
                                <MistakeLinkPicker
                                  selectedTargets={quickLinkedTargets}
                                  onChange={setQuickLinkedTargets}
                                  contextText={`${currentCalc?.title || ''} ${quickWrongJudgment} ${quickCorrectJudgment} ${memoInput}`}
                                  subjectId={currentCalc?.subjectId}
                                  sourceId={currentCalc?.id}
                                  theories={theories}
                                  calculations={calculations}
                                  compact={true}
                                />
                                <button
                                  type="button"
                                  onClick={handleSaveQuickMistakeNote}
                                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs cursor-pointer"
                                >
                                  この誤答をミスノートへ保存
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <label className="text-xs text-slate-400 block mb-1">
                        つまずき箇所・次回の時短メモ:
                      </label>
                      <input
                        type="text"
                        value={memoInput}
                        onChange={(e) => setMemoInput(e.target.value)}
                        placeholder="例: 特定親族41万の判定は即決、住宅借入金と調整控除の転記を省略できた"
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsFinishing(false)}
                        className="px-3.5 py-2 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                      >
                        キャンセル
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveLapRecord}
                        className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                      >
                        記録を確定する
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Bookkeeping Profit & Loss Interactive Answer Sheet + Solution + 2nd-grade Bridge */}
              {isBkProblem && (
                bkDetail ? (
                  <Suspense
                    fallback={
                      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400">
                        答案用紙・解説を読み込み中...
                      </div>
                    }
                  >
                    <BookkeepingAnswerSheetView
                      detail={bkDetail}
                      isRunning={isRunning}
                      hideAnswersWhileRunning={hideAnswersWhileRunning}
                      onToggleHideAnswers={() => setHideAnswersWhileRunning((v) => !v)}
                      onSelectProblem={(calcId) => {
                        setBookkeepingChapterFilter('all');
                        setBookkeepingFilter(calcId.startsWith('bk-ex-') ? 'tb_example' : 'wb_problem');
                        selectProblem(calcId);
                      }}
                      onJumpToGuideTopic={(topicId) => {
                        setIsRunning(false);
                        setBkGuideInitialTarget({
                          chapter: bkDetail.chapter,
                          topicId,
                          ts: Date.now(),
                        });
                        setBookkeepingFilter('textbook_guide');
                      }}
                    />
                  </Suspense>
                ) : (
                  <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400">
                    {bkDetailLoading ? '答案用紙を読み込み中...' : ''}
                  </div>
                )
              )}

              {/* TAC Standard Answer & R9 Reform Studio (Past Exams) */}
              {pastExamDetail && (
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
                      <button
                        type="button"
                        onClick={() => setAnswerTab('summary')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                          answerTab === 'summary'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        結論税額一覧
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswerTab('process')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                          answerTab === 'process'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        TAC計算過程（省略基準）
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswerTab('points')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                          answerTab === 'points'
                            ? 'bg-slate-800 text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        R9改正差分＆出題ポイント
                      </button>
                      <button
                        type="button"
                        onClick={() => setAnswerTab('reflection')}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                          answerTab === 'reflection'
                            ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <span>答え合わせ・ミス振り返り</span>
                        {reflectionEvaluation.wrongPersons.length > 0 && (
                          <span className="font-mono tabular-nums text-[11px] text-rose-400">
                            ×{reflectionEvaluation.wrongPersons.length}
                          </span>
                        )}
                      </button>
                    </div>

                    {isRunning && (
                      <button
                        type="button"
                        onClick={() => setHideAnswersWhileRunning((v) => !v)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                      >
                        {hideAnswersWhileRunning ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-amber-400" />
                            <span>解答を表示する</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            <span>演習中は解答を隠す</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {shouldObscureAnswers ? (
                    <div className="py-10 px-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                      <div className="text-sm font-bold text-white">タイムアタック計測中</div>
                      <p className="text-xs text-slate-400">
                        集中維持のため解答・TAC計算過程を非表示にしています。完答後、または右上の「解答を表示する」でいつでも確認できます。
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* TAB 1: Final Tax Amounts Table (TAC 2-Table Layout) */}
                      {answerTab === 'summary' && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-slate-100">○甲及び甲の家族の税額</span>
                            <span className="text-slate-400">（単位：円）</span>
                          </div>

                          {/* Table 1: 令和9年度分として納付すべき税額 */}
                          <div className="overflow-x-auto rounded-lg border border-slate-700/80">
                            <table className="w-full text-xs border-collapse bg-slate-950/60">
                              <thead className="bg-slate-900/90 text-slate-200">
                                <tr>
                                  <th
                                    rowSpan={2}
                                    className="py-2 px-3 font-semibold text-center border-b border-r-2 border-slate-700/80 whitespace-nowrap"
                                  >
                                    氏　名
                                  </th>
                                  <th
                                    rowSpan={2}
                                    className="py-2 px-3 font-semibold text-center border-b border-r border-slate-700/80 min-w-[160px]"
                                  >
                                    令和9年度分として納付すべき税額の合計額
                                  </th>
                                  <th
                                    colSpan={2}
                                    className="py-1.5 px-3 font-semibold text-center border-b border-slate-700/80 whitespace-nowrap"
                                  >
                                    令和9年度分として納付すべき税額の内訳
                                  </th>
                                </tr>
                                <tr>
                                  <th className="py-1.5 px-3 font-semibold text-center border-b border-r border-slate-700/80 whitespace-nowrap w-28">
                                    県民税
                                  </th>
                                  <th className="py-1.5 px-3 font-semibold text-center border-b border-slate-700/80 whitespace-nowrap w-28">
                                    市民税
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/80">
                                {pastExamDetail.answerSummary.map((row) => (
                                  <tr
                                    key={row.name}
                                    className={row.reformedChanged ? 'bg-amber-950/15' : ''}
                                  >
                                    <td className="py-2 px-3 font-bold text-white border-r-2 border-slate-700/80 whitespace-nowrap">
                                      <span>{row.name}</span>
                                      {row.isExempt && (
                                        <span className="ml-1.5 text-[11px] font-semibold text-emerald-400">
                                          非課税
                                        </span>
                                      )}
                                      {row.reformedChanged && (
                                        <span className="ml-1.5 text-[11px] font-semibold text-amber-400">
                                          R9変動
                                        </span>
                                      )}
                                      {row.note && (
                                        <div className="text-[11px] font-normal text-slate-400 mt-0.5 whitespace-normal max-w-[240px]">
                                          {row.note}
                                        </div>
                                      )}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-cyan-300 border-r border-slate-800/80 whitespace-nowrap">
                                      {row.totalTax.toLocaleString()}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-200 border-r border-slate-800/80 whitespace-nowrap">
                                      {row.prefTotal.toLocaleString()}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                                      {row.muniTotal.toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          {/* Table 2: 令和8年度中に特別徴収された税額 */}
                          <div className="overflow-x-auto rounded-lg border border-slate-700/80">
                            <table className="w-full text-xs border-collapse bg-slate-950/60">
                              <thead className="bg-slate-900/90 text-slate-200">
                                <tr>
                                  <th
                                    rowSpan={2}
                                    className="py-2 px-3 font-semibold text-center border-b border-r-2 border-slate-700/80 whitespace-nowrap"
                                  >
                                    氏　名
                                  </th>
                                  <th
                                    rowSpan={2}
                                    className="py-2 px-3 font-semibold text-center border-b border-r border-slate-700/80 min-w-[160px]"
                                  >
                                    令和8年度中に特別徴収された税額
                                  </th>
                                  <th
                                    colSpan={2}
                                    className="py-1.5 px-3 font-semibold text-center border-b border-slate-700/80 whitespace-nowrap"
                                  >
                                    令和8年度中に特別徴収された税額の内訳
                                  </th>
                                </tr>
                                <tr>
                                  <th className="py-1.5 px-3 font-semibold text-center border-b border-r border-slate-700/80 whitespace-nowrap w-28">
                                    県民税
                                  </th>
                                  <th className="py-1.5 px-3 font-semibold text-center border-b border-slate-700/80 whitespace-nowrap w-28">
                                    市民税
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/80">
                                {pastExamDetail.answerSummary.map((row) => (
                                  <tr
                                    key={row.name}
                                    className={row.specialCollectedTotal > 0 ? 'bg-slate-900/40' : ''}
                                  >
                                    <td className="py-2 px-3 font-bold text-white border-r-2 border-slate-700/80 whitespace-nowrap">
                                      {row.name}
                                    </td>
                                    <td
                                      className={`py-2 px-3 text-right font-mono tabular-nums font-bold border-r border-slate-800/80 whitespace-nowrap ${
                                        row.specialCollectedTotal > 0
                                          ? 'text-amber-300'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {row.specialCollectedTotal.toLocaleString()}
                                    </td>
                                    <td
                                      className={`py-2 px-3 text-right font-mono tabular-nums border-r border-slate-800/80 whitespace-nowrap ${
                                        row.specialCollectedPref > 0
                                          ? 'text-slate-200'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {row.specialCollectedPref.toLocaleString()}
                                    </td>
                                    <td
                                      className={`py-2 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                                        row.specialCollectedMuni > 0
                                          ? 'text-slate-200'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {row.specialCollectedMuni.toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
                            <span>{pastExamDetail.expectedScoreBreakdown}</span>
                            <span>森林環境税：対象外</span>
                          </div>
                        </div>
                      )}

                      {/* TAB 2: TAC Process & Omissible Guide (2-Column Ledger Layout) */}
                      {answerTab === 'process' && (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 overflow-x-auto">
                              <button
                                type="button"
                                onClick={() => setSelectedProcessPerson('all')}
                                className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                                  selectedProcessPerson === 'all'
                                    ? 'bg-slate-800 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                全員
                              </button>
                              {pastExamDetail.processBlocks.map((b) => {
                                const normName = normalizeTaxpayerName(b.personName);
                                const mins = personBudgetMap[normName] || 1;
                                return (
                                  <button
                                    key={b.personName}
                                    type="button"
                                    onClick={() => setSelectedProcessPerson(b.personName)}
                                    className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap font-mono tabular-nums ${
                                      selectedProcessPerson === b.personName
                                        ? 'bg-slate-800 text-white'
                                        : 'text-slate-400 hover:text-white'
                                    }`}
                                  >
                                    {b.personName} ({mins}分)
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800">
                              <button
                                type="button"
                                onClick={() => setProcessFilterMode('all')}
                                className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                                  processFilterMode === 'all'
                                    ? 'bg-cyan-500/20 text-cyan-200'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                全工程
                              </button>
                              <button
                                type="button"
                                onClick={() => setProcessFilterMode('required')}
                                className={`px-2.5 py-1 text-[11px] font-bold rounded cursor-pointer whitespace-nowrap ${
                                  processFilterMode === 'required'
                                    ? 'bg-amber-500/20 text-amber-200'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                ◎必須＋配点箇所のみ
                              </button>
                            </div>
                          </div>

                          <div className="text-xs font-bold text-slate-200">○計算過程</div>

                          <div className="space-y-4 max-h-[640px] overflow-y-auto pr-1">
                            {pastExamDetail.processBlocks
                              .filter(
                                (b) =>
                                  selectedProcessPerson === 'all' ||
                                  normalizeTaxpayerName(b.personName) ===
                                    normalizeTaxpayerName(selectedProcessPerson)
                              )
                              .map((block) => {
                                const visibleSteps = block.steps.filter(
                                  (s) =>
                                    processFilterMode === 'all' || s.importance === 'required'
                                );
                                if (visibleSteps.length === 0) return null;

                                const orderedSections: {
                                  sectionLabel: string;
                                  items: typeof visibleSteps;
                                }[] = [];
                                for (const step of visibleSteps) {
                                  const lastGroup =
                                    orderedSections[orderedSections.length - 1];
                                  if (
                                    lastGroup &&
                                    lastGroup.sectionLabel === step.sectionLabel
                                  ) {
                                    lastGroup.items.push(step);
                                  } else {
                                    orderedSections.push({
                                      sectionLabel: step.sectionLabel,
                                      items: [step],
                                    });
                                  }
                                }

                                const blockBudget =
                                  personBudgetMap[normalizeTaxpayerName(block.personName)] || 1;

                                return (
                                  <div
                                    key={block.personName}
                                    className="rounded-lg bg-slate-950 border border-slate-700/80 overflow-hidden"
                                  >
                                    <div className="px-3.5 py-2 bg-slate-900/90 border-b-2 border-slate-700/80 flex items-center justify-between gap-2 text-xs font-extrabold text-cyan-300">
                                      <span>{block.personName}</span>
                                      <span className="font-mono tabular-nums text-[11px] text-amber-300 font-semibold">
                                        個別計算目安 {blockBudget}分
                                      </span>
                                    </div>

                                    <div className="divide-y divide-slate-800/70">
                                      {orderedSections.map((sec, secIdx) => (
                                        <div key={secIdx} className="px-3.5 py-2.5 space-y-1.5">
                                          <div className="text-xs font-bold text-slate-100 whitespace-pre-wrap">
                                            {sec.sectionLabel}
                                          </div>
                                          <div className="space-y-1.5">
                                            {sec.items.map((step, itemIdx) => {
                                              const lines = step.formula
                                                ? step.formula.split('\n')
                                                : [];
                                              const lastLine =
                                                lines.length > 0
                                                  ? lines[lines.length - 1].trim()
                                                  : '';
                                              const keiMatch = lastLine.match(
                                                /^計[\s　]+(.+)$/
                                              );
                                              const subtotalValue = keiMatch
                                                ? keiMatch[1].trim()
                                                : null;
                                              const displayFormula = keiMatch
                                                ? lines.slice(0, -1).join('\n').trim()
                                                : step.formula;

                                              return (
                                                <div
                                                  key={itemIdx}
                                                  className={`grid grid-cols-1 md:grid-cols-[minmax(220px,38%)_1fr] gap-2 md:gap-4 px-2 py-1.5 rounded text-xs ${
                                                    step.isReformedHighlight
                                                      ? 'bg-amber-950/25 ring-1 ring-amber-800/50'
                                                      : ''
                                                  }`}
                                                >
                                                  {/* Left Ledger Column: Item Name + Right-Aligned Amount (+ Optional 計 Subtotal) */}
                                                  <div className="space-y-1">
                                                    <div className="flex items-baseline justify-between gap-3 pl-2">
                                                      <span className="text-slate-200 font-medium">
                                                        {step.label}
                                                      </span>
                                                      <span
                                                        className={`font-mono tabular-nums font-bold text-amber-300 whitespace-nowrap ${
                                                          subtotalValue
                                                            ? 'border-b border-slate-500 pb-0.5'
                                                            : ''
                                                        }`}
                                                      >
                                                        {step.amountText}
                                                      </span>
                                                    </div>
                                                    {subtotalValue && (
                                                      <div className="flex items-baseline justify-between gap-3 pl-8">
                                                        <span className="text-slate-400 font-semibold">
                                                          計
                                                        </span>
                                                        <span className="font-mono tabular-nums font-bold text-cyan-200 whitespace-nowrap">
                                                          {subtotalValue}
                                                        </span>
                                                      </div>
                                                    )}
                                                  </div>

                                                  {/* Right Ledger Column: Formula + Inline Points & Omission Tag */}
                                                  <div className="space-y-1">
                                                    {displayFormula && (
                                                      <div className="font-mono text-[11px] text-slate-300 tabular-nums whitespace-pre-wrap leading-relaxed">
                                                        {displayFormula}
                                                      </div>
                                                    )}
                                                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                                      {step.points !== undefined && (
                                                        <span className="font-mono text-cyan-400">
                                                          [{step.points}]
                                                        </span>
                                                      )}
                                                      <span
                                                        className={`font-semibold ${
                                                          step.importance === 'required'
                                                            ? 'text-emerald-400'
                                                            : 'text-slate-400'
                                                        }`}
                                                      >
                                                        {step.importance === 'required'
                                                          ? '◎必須'
                                                          : '△時短省略可'}
                                                      </span>
                                                      {step.omitTip && (
                                                        <span className="text-slate-400">
                                                          省略コツ: {step.omitTip}
                                                        </span>
                                                      )}
                                                    </div>
                                                  </div>
                                                </div>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      {/* TAB 3: R9 Diffs & NTA Exam Points */}
                      {answerTab === 'points' && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <div className="text-xs font-bold text-amber-300">
                              令和9年度税制改正（令和8年分所得）修正ポイント
                            </div>
                            <div className="space-y-2">
                              {pastExamDetail.taxReformDiffs.map((diff, idx) => (
                                <div
                                  key={idx}
                                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1"
                                >
                                  <div className="flex items-center justify-between gap-2 font-bold text-white">
                                    <span>{diff.topic}</span>
                                    <span className="text-cyan-400 font-mono shrink-0">
                                      対象: {diff.impactedPerson}
                                    </span>
                                  </div>
                                  <div className="text-slate-400 font-mono tabular-nums">
                                    旧(R8): {diff.oldValue}
                                  </div>
                                  <div className="text-amber-300 font-mono tabular-nums font-semibold">
                                    新(R9): {diff.newValue}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                              <div className="text-xs font-bold text-white">
                                {pastExamDetail.id.startsWith('res-sim-')
                                  ? '本試験ミックス出題・狙いのポイント'
                                  : '国税庁 出題のポイント'}
                              </div>
                              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                                {pastExamDetail.ntaExamPoints.map((pt, idx) => (
                                  <li key={idx}>・{pt}</li>
                                ))}
                              </ul>
                            </div>

                            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                              <div className="text-xs font-bold text-white">
                                解答への道・スピード配点戦略
                              </div>
                              <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                                {pastExamDetail.examRoadNotes.map((note, idx) => (
                                  <li key={idx}>・{note}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* TAB 4: Answer Checking & Mistake Reflection */}
                      {answerTab === 'reflection' && (
                        <div className="space-y-4">
                          {/* Top Summary & Controls */}
                          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                            <div className="space-y-0.5 text-xs">
                              <div className="font-bold text-white flex items-center gap-2 flex-wrap">
                                <span>最終税額の答え合わせ＆ミス振り返り</span>
                                <span className="font-mono tabular-nums text-cyan-300">
                                  照合 {reflectionEvaluation.checkedCount}名 · 一致{' '}
                                  {reflectionEvaluation.matchedCount}名
                                </span>
                                {reflectionEvaluation.wrongPersons.length > 0 && (
                                  <span className="font-mono tabular-nums text-rose-400">
                                    · 誤答 {reflectionEvaluation.wrongPersons.length}名
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                算出した「県民税」「市民税」を入力すると差額を自動判定し、ミス原因タグ・メモと共に履歴へ残せます。
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setBlindReflectionInput((v) => !v)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                              >
                                {blindReflectionInput ? '正解を表示' : '正解を隠して入力'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveReflectionHistory()}
                                className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs cursor-pointer whitespace-nowrap"
                              >
                                この回の答え・ミスを履歴保存
                              </button>
                            </div>
                          </div>

                          {reflectionSavedNotice && (
                            <div className="px-3 py-2 rounded-lg bg-emerald-950/40 border border-emerald-700/60 text-xs font-bold text-emerald-300">
                              ✓ {reflectionSavedNotice}
                            </div>
                          )}

                          {/* Final Answer Input & Exact Diff Table */}
                          <div className="overflow-x-auto rounded-lg border border-slate-700/80">
                            <table className="w-full text-xs border-collapse bg-slate-950/70">
                              <thead className="bg-slate-900/90 text-slate-200">
                                <tr>
                                  <th className="py-2 px-3 text-left font-semibold border-b border-r border-slate-700/80 whitespace-nowrap">
                                    納税者（目安）
                                  </th>
                                  <th className="py-2 px-3 text-left font-semibold border-b border-r border-slate-700/80 whitespace-nowrap">
                                    自分の解答：県民税
                                  </th>
                                  <th className="py-2 px-3 text-left font-semibold border-b border-r border-slate-700/80 whitespace-nowrap">
                                    自分の解答：市民税
                                  </th>
                                  <th className="py-2 px-3 text-right font-semibold border-b border-r border-slate-700/80 whitespace-nowrap">
                                    TAC正解（県 / 市）
                                  </th>
                                  <th className="py-2 px-3 text-left font-semibold border-b border-slate-700/80 whitespace-nowrap">
                                    判定・差額・ミス記録
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-800/80">
                                {reflectionEvaluation.rows
                                  .filter(
                                    (r) =>
                                      solveScope === 'all' ||
                                      r.name === normalizeTaxpayerName(solveScope)
                                  )
                                  .map((row) => {
                                    const budget = personBudgetMap[row.name] || 1;
                                    const isMistakeOpen = activeMistakePerson === row.name;

                                    return (
                                      <tr
                                        key={row.name}
                                        className={
                                          row.hasEntered && !row.isExactMatch
                                            ? 'bg-rose-950/15'
                                            : row.isExactMatch
                                            ? 'bg-emerald-950/10'
                                            : ''
                                        }
                                      >
                                        <td className="py-2 px-3 border-r border-slate-800/80 whitespace-nowrap align-top">
                                          <div className="font-bold text-white">{row.name}</div>
                                          <div className="text-[11px] font-mono tabular-nums text-slate-400">
                                            目安 {budget}分{row.isExempt ? ' · 非課税' : ''}
                                          </div>
                                          {row.isExempt && (
                                            <button
                                              type="button"
                                              onClick={() => setExemptZeroAnswer(row.name)}
                                              className="mt-1 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-emerald-300 hover:border-emerald-500/60 cursor-pointer"
                                            >
                                              0円(非課税)を入力
                                            </button>
                                          )}
                                        </td>

                                        <td className="py-2 px-2.5 border-r border-slate-800/80 align-top">
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            value={row.prefInput}
                                            onChange={(e) =>
                                              updateUserAnswer(row.name, 'pref', e.target.value)
                                            }
                                            placeholder="例: 68300"
                                            className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-white focus:outline-none focus:border-cyan-500"
                                          />
                                        </td>

                                        <td className="py-2 px-2.5 border-r border-slate-800/80 align-top">
                                          <input
                                            type="text"
                                            inputMode="numeric"
                                            value={row.muniInput}
                                            onChange={(e) =>
                                              updateUserAnswer(row.name, 'muni', e.target.value)
                                            }
                                            placeholder="例: 104100"
                                            className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono tabular-nums text-right text-white focus:outline-none focus:border-cyan-500"
                                          />
                                        </td>

                                        <td className="py-2 px-3 text-right font-mono tabular-nums border-r border-slate-800/80 whitespace-nowrap align-top">
                                          {blindReflectionInput ? (
                                            <span className="text-slate-500">非表示中</span>
                                          ) : (
                                            <div className="space-y-0.5">
                                              <div className="text-slate-200">
                                                県 {row.correctPref.toLocaleString()}
                                              </div>
                                              <div className="text-slate-200">
                                                市 {row.correctMuni.toLocaleString()}
                                              </div>
                                            </div>
                                          )}
                                        </td>

                                        <td className="py-2 px-3 align-top space-y-1.5 min-w-[190px]">
                                          {!row.hasEntered ? (
                                            <span className="text-slate-500">未入力</span>
                                          ) : row.isExactMatch ? (
                                            <div className="flex items-center gap-1 font-bold text-emerald-400">
                                              <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                                              <span>○ 完全一致</span>
                                            </div>
                                          ) : (
                                            <div className="space-y-0.5 font-mono tabular-nums">
                                              <div className="flex items-center gap-1 font-bold text-rose-400">
                                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                                                <span>× 数値不一致</span>
                                              </div>
                                              {!blindReflectionInput && (
                                                <div className="text-[11px] text-rose-300">
                                                  {row.prefNum === null
                                                    ? '県:未入力'
                                                    : row.prefDiff === 0
                                                    ? '県:一致'
                                                    : `県:${row.prefDiff > 0 ? '+' : ''}${row.prefDiff.toLocaleString()}円`}
                                                  {' / '}
                                                  {row.muniNum === null
                                                    ? '市:未入力'
                                                    : row.muniDiff === 0
                                                    ? '市:一致'
                                                    : `市:${row.muniDiff > 0 ? '+' : ''}${row.muniDiff.toLocaleString()}円`}
                                                </div>
                                              )}
                                            </div>
                                          )}

                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setActiveMistakePerson(
                                                  isMistakeOpen ? '' : row.name
                                                )
                                              }
                                              className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer ${
                                                isMistakeOpen
                                                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                                                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                                              }`}
                                            >
                                              {isMistakeOpen
                                                ? 'タグ選択中'
                                                : `ミス原因 (${row.tags.length})`}
                                            </button>
                                          </div>
                                          {row.tags.length > 0 && (
                                            <div className="text-[11px] text-amber-300 leading-snug">
                                              {row.tags.join(' · ')}
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })}
                              </tbody>
                            </table>
                          </div>

                          {/* Mistake Tag Picker for Active Taxpayer */}
                          {activeMistakePerson && (
                            <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-amber-300">
                                  「{activeMistakePerson}」のミス内容を選択（複数可）
                                </span>
                                <div className="flex items-center gap-1.5 overflow-x-auto">
                                  {reflectionEvaluation.rows.map((r) => (
                                    <button
                                      key={r.name}
                                      type="button"
                                      onClick={() => setActiveMistakePerson(r.name)}
                                      className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                                        activeMistakePerson === r.name
                                          ? 'bg-amber-500 text-slate-950 font-bold'
                                          : 'bg-slate-900 text-slate-400 hover:text-white'
                                      }`}
                                    >
                                      {r.name}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="flex flex-wrap gap-1.5">
                                {MISTAKE_REASON_TAGS.map((tag) => {
                                  const selected = (
                                    userReflection.mistakeTags[activeMistakePerson] || []
                                  ).includes(tag);
                                  return (
                                    <button
                                      key={tag}
                                      type="button"
                                      onClick={() => toggleMistakeTag(activeMistakePerson, tag)}
                                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                                        selected
                                          ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                                      }`}
                                    >
                                      {selected ? `✓ ${tag}` : tag}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Reflection Memo */}
                          <div className="space-y-1.5">
                            <label className="text-xs font-bold text-slate-300 block">
                              今回の敗因・次回見返すメモ（自動保存）:
                            </label>
                            <textarea
                              rows={3}
                              value={userReflection.memo}
                              onChange={(e) => updateMemo(e.target.value)}
                              placeholder="例: 甲の特定親族特別控除45万と、父の住宅借入金控除の調整控除5%計算で見落とし。次回は基礎控除と扶養62万ラインを最初に丸囲みする。"
                              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 leading-relaxed"
                            />
                          </div>

                          {/* Past Mistakes & Wrong Figures Archive */}
                          <div className="space-y-2 pt-2 border-t border-slate-800">
                            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                              <span>過去の誤答数値・ミス振り返り履歴</span>
                              <span className="font-mono tabular-nums text-slate-400">
                                {(userReflection.history || []).length}件
                              </span>
                            </div>

                            {(!userReflection.history || userReflection.history.length === 0) ? (
                              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 text-center">
                                まだ保存された振り返り履歴がありません。上の「この回の答え・ミスを履歴保存」またはタイマー完答記録から履歴を残せます。
                              </div>
                            ) : (
                              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                {userReflection.history.map((item) => {
                                  const tagList = Object.entries(item.mistakeTags || {}).flatMap(
                                    ([person, tags]) => tags.map((t) => `${person}: ${t}`)
                                  );
                                  return (
                                    <div
                                      key={item.id}
                                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
                                        <div className="flex items-center gap-2">
                                          <span className="text-slate-400">{item.date}</span>
                                          <span className="font-bold text-cyan-300">
                                            {item.solveScope === 'person' && item.personName
                                              ? `個別:${item.personName}`
                                              : '全員通し'}
                                          </span>
                                          {item.timeSeconds && (
                                            <span className="text-white font-bold">
                                              {formatSeconds(item.timeSeconds)}
                                            </span>
                                          )}
                                        </div>
                                        <div className="font-bold">
                                          {item.wrongPersons.length === 0 ? (
                                            <span className="text-emerald-400">
                                              ○ 一致 {item.matchedCount}/{item.totalCheckedCount}名
                                            </span>
                                          ) : (
                                            <span className="text-rose-400">
                                              × 誤答 {item.wrongPersons.length}名（一致{' '}
                                              {item.matchedCount}/{item.totalCheckedCount}名）
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {item.wrongPersons.length > 0 && (
                                        <div className="p-2 rounded-lg bg-rose-950/20 border border-rose-900/40 space-y-1 font-mono tabular-nums text-[11px]">
                                          <div className="font-bold text-rose-300">
                                            間違えた最終数値:
                                          </div>
                                          {item.wrongPersons.map((wp) => {
                                            const pDiff = wp.userPref - wp.correctPref;
                                            const mDiff = wp.userMuni - wp.correctMuni;
                                            return (
                                              <div key={wp.name} className="text-slate-200">
                                                <span className="font-bold text-white mr-2">
                                                  {wp.name}
                                                </span>
                                                県 {wp.userPref.toLocaleString()} (正解{' '}
                                                {wp.correctPref.toLocaleString()} / 差{' '}
                                                {pDiff >= 0 ? `+${pDiff.toLocaleString()}` : pDiff.toLocaleString()}
                                                ) · 市 {wp.userMuni.toLocaleString()} (正解{' '}
                                                {wp.correctMuni.toLocaleString()} / 差{' '}
                                                {mDiff >= 0 ? `+${mDiff.toLocaleString()}` : mDiff.toLocaleString()}
                                                )
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}

                                      {tagList.length > 0 && (
                                        <div className="text-[11px] text-amber-300">
                                          ミス項目: {tagList.join(' · ')}
                                        </div>
                                      )}
                                      {item.memo && (
                                        <div className="text-slate-300 whitespace-pre-wrap">
                                          メモ: {item.memo}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ■8 Theory <-> Calculation Rationale Linkage Panel */}
              {theories.length > 0 && (
                <CalcTheoryLinkPanel
                  calcItem={currentCalc}
                  theories={theories}
                  onJumpToTheory={(theoryId, level) => onJumpToTheory?.(theoryId, level)}
                  onRecordTheoryApplicationPass={(theoryId, calcTitle, score) => {
                    const th = theories.find((t) => t.id === theoryId);
                    if (!th) return;
                    const map = StorageService.getTheoryFiveStageMap();
                    const cur = resolveTheoryFiveStageProgress(th, map[theoryId]);
                    const next = recordTheoryStageAttempt(cur, 'application', {
                      passed: true,
                      score,
                      method: `計算連携「${calcTitle}」根拠説明`,
                    });
                    StorageService.saveTheoryFiveStageProgress(theoryId, next);
                  }}
                />
              )}

              {/* Recent Measurement History (with stage breakdown & scope filter) */}
              {(() => {
                const allLogs = currentCalc.logs || [];
                const activeScopeNorm =
                  solveScope === 'all' ? 'all' : normalizeTaxpayerName(solveScope);
                const fullLogsCount = allLogs.filter(
                  (l) => l.solveScope !== 'person'
                ).length;
                const personLogsCount = allLogs.filter(
                  (l) => l.solveScope === 'person'
                ).length;
                const activeScopeCount = allLogs.filter((l) =>
                  activeScopeNorm === 'all'
                    ? l.solveScope !== 'person'
                    : l.solveScope === 'person' &&
                      normalizeTaxpayerName(l.personName || '') === activeScopeNorm
                ).length;

                const filteredLogs = allLogs.filter((l) => {
                  if (historyScopeFilter === 'full') return l.solveScope !== 'person';
                  if (historyScopeFilter === 'person') return l.solveScope === 'person';
                  if (historyScopeFilter === 'active') {
                    return activeScopeNorm === 'all'
                      ? l.solveScope !== 'person'
                      : l.solveScope === 'person' &&
                          normalizeTaxpayerName(l.personName || '') === activeScopeNorm;
                  }
                  return true;
                });

                return (
                  <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-300">
                      <span>タイム・工程別ラップ履歴（Muscle+ログ）</span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {allLogs.length > 0 && (
                          <div className="flex items-center gap-0.5 p-0.5 bg-slate-950 rounded-lg border border-slate-800 text-[11px] font-mono tabular-nums">
                            <button
                              type="button"
                              onClick={() => setHistoryScopeFilter('all')}
                              className={`px-2 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                                historyScopeFilter === 'all'
                                  ? 'bg-slate-800 text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              すべて ({allLogs.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryScopeFilter('active')}
                              className={`px-2 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                                historyScopeFilter === 'active'
                                  ? 'bg-cyan-500/20 text-cyan-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              選択中:{activeScopeNorm === 'all' ? '通し' : activeScopeNorm} (
                              {activeScopeCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryScopeFilter('full')}
                              className={`px-2 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                                historyScopeFilter === 'full'
                                  ? 'bg-amber-500/20 text-amber-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              通し ({fullLogsCount})
                            </button>
                            <button
                              type="button"
                              onClick={() => setHistoryScopeFilter('person')}
                              className={`px-2 py-1 rounded-md cursor-pointer whitespace-nowrap ${
                                historyScopeFilter === 'person'
                                  ? 'bg-cyan-500/20 text-cyan-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              個別 ({personLogsCount})
                            </button>
                          </div>
                        )}
                        <span className="text-slate-400 font-mono tabular-nums">
                          {filteredLogs.length}件表示
                        </span>
                      </div>
                    </div>

                    {allLogs.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                        まだ演習記録がありません。上のタイマーで1本目を計測しましょう。
                      </div>
                    ) : filteredLogs.length === 0 ? (
                      <div className="text-center py-6 text-xs text-slate-500 bg-slate-950/50 rounded-xl border border-slate-800">
                        選択中の単位（{activeScopeNorm === 'all' ? '全員通し' : activeScopeNorm}
                        ）の履歴はまだありません。
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {filteredLogs.map((log) => {
                          const causesList = extractMistakeCauses(
                            log.errorCategory,
                            log.mistakeCauses
                          );
                          const errorInfo =
                            log.errorCategory !== 'none' ? ERROR_LABELS[log.errorCategory] : null;
                          const isExpanded = expandedLogId === log.id;
                          const hasLaps = Array.isArray(log.stageLaps) && log.stageLaps.length > 0;
                          const logBudgetMin =
                            log.targetMinutesUsed ||
                            (log.solveScope === 'person' && log.personName
                              ? personBudgetMap[normalizeTaxpayerName(log.personName)] || 2
                              : currentCalc.targetMinutes);
                          const logDeltaSec = log.timeSeconds - logBudgetMin * 60;
                          const isLogOverTime = log.timeSeconds > 0 && logDeltaSec > 0;

                          return (
                            <div
                              key={log.id}
                              className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 font-mono tabular-nums flex-wrap">
                                  <span className="text-slate-400">{log.date}</span>
                                  {log.solveScope === 'person' && log.personName ? (
                                    <span className="font-bold text-cyan-300">
                                      [個別: {normalizeTaxpayerName(log.personName)}]
                                    </span>
                                  ) : (
                                    <span className="font-bold text-amber-300">[全員通し]</span>
                                  )}
                                  <span
                                    className={`font-bold ${
                                      log.isCorrect ? 'text-emerald-400' : 'text-rose-400'
                                    }`}
                                  >
                                    {log.isCorrect ? '○ 正解' : '× ミス'}
                                  </span>
                                  <span
                                    className={`text-[11px] font-semibold ${
                                      isLogOverTime ? 'text-amber-300' : 'text-cyan-300'
                                    }`}
                                  >
                                    {isLogOverTime
                                      ? `時間超過 (+${formatSeconds(logDeltaSec)})`
                                      : `時間内 (目標${logBudgetMin}分)`}
                                  </span>
                                  <span className="font-bold text-white text-sm">
                                    {formatSeconds(log.timeSeconds)}
                                  </span>
                                  {log.isPersonalBest && (
                                    <span className="text-amber-400 font-bold flex items-center gap-0.5">
                                      <Flame className="w-3 h-3 fill-amber-400" />
                                      自己ベスト
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                  {causesList.length > 0 ? (
                                    causesList.map((cid) => (
                                      <span key={cid} className="text-rose-300 font-semibold">
                                        {MISTAKE_CAUSE_META[cid].label}
                                      </span>
                                    ))
                                  ) : (
                                    errorInfo && (
                                      <span className="text-rose-300 font-semibold">
                                        {errorInfo.label}
                                      </span>
                                    )
                                  )}
                                  {hasLaps && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedLogId(isExpanded ? null : log.id)
                                      }
                                      className="text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer whitespace-nowrap"
                                    >
                                      {isExpanded ? '工程ラップを閉じる' : '工程ラップを見る'}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {Array.isArray(log.wrongPersons) && log.wrongPersons.length > 0 && (
                                <div className="p-2 rounded-lg bg-rose-950/20 border border-rose-900/40 text-[11px] font-mono tabular-nums space-y-0.5">
                                  <div className="font-bold text-rose-300">数値相違記録:</div>
                                  {log.wrongPersons.map((wp) => (
                                    <div key={wp.name} className="text-slate-300">
                                      {wp.name}: 県 {wp.userPref.toLocaleString()} (正解{' '}
                                      {wp.correctPref.toLocaleString()}) · 市{' '}
                                      {wp.userMuni.toLocaleString()} (正解{' '}
                                      {wp.correctMuni.toLocaleString()})
                                    </div>
                                  ))}
                                </div>
                              )}

                              {Array.isArray(log.mistakeTags) && log.mistakeTags.length > 0 && (
                                <div className="text-[11px] text-amber-300">
                                  ミス箇所: {log.mistakeTags.join(' · ')}
                                </div>
                              )}

                              {log.memo && <div className="text-slate-400">{log.memo}</div>}

                              {isExpanded && hasLaps && (
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-2 border-t border-slate-800/80 font-mono tabular-nums">
                                  {log.stageLaps!.map((lap) => {
                                    const delta = lap.actualSeconds - lap.targetSeconds;
                                    return (
                                      <div
                                        key={lap.stageId}
                                        className="p-2 rounded-lg bg-slate-900 border border-slate-800"
                                      >
                                        <div className="text-[10px] text-slate-400 truncate">
                                          {lap.label}
                                        </div>
                                        <div className="font-bold text-white">
                                          {formatSeconds(lap.actualSeconds)}
                                        </div>
                                        <div
                                          className={`text-[10px] ${
                                            delta <= 0 ? 'text-emerald-400' : 'text-rose-400'
                                          }`}
                                        >
                                          {delta <= 0 ? `${delta}秒` : `+${delta}秒`}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </div>
        </>
      )}

      {/* PDF Excerpt Zoom Lightbox */}
      {lightboxOpen && currentExcerpt && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/90 p-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800 text-white">
            <div className="text-sm font-bold truncate">{currentExcerpt.title}</div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={selectedExcerptIdx <= 0}
                onClick={() => setSelectedExcerptIdx((i) => Math.max(0, i - 1))}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 cursor-pointer"
                title="前ページ"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono tabular-nums">
                {selectedExcerptIdx + 1} / {activeExcerpts.length}
              </span>
              <button
                type="button"
                disabled={selectedExcerptIdx >= activeExcerpts.length - 1}
                onClick={() =>
                  setSelectedExcerptIdx((i) => Math.min(activeExcerpts.length - 1, i + 1))
                }
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 disabled:opacity-40 cursor-pointer"
                title="次ページ"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxZoom((z) => (z >= 1.8 ? 1 : Number((z + 0.4).toFixed(1))))}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono cursor-pointer whitespace-nowrap"
              >
                倍率 {Math.round(lightboxZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800 cursor-pointer"
                title="閉じる"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto flex items-start justify-center p-4">
            <img
              src={currentExcerpt.src}
              alt={currentExcerpt.title}
              referrerPolicy="no-referrer"
              className={`rounded-lg bg-white shadow-2xl h-auto max-w-none transition-transform duration-150 ${
                lightboxZoom >= 1.7
                  ? 'w-[1400px]'
                  : lightboxZoom >= 1.3
                  ? 'w-[1100px]'
                  : 'w-full max-w-4xl'
              }`}
            />
          </div>
        </div>
      )}

      {/* Modal: Add New Calculation Drill */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 shadow-2xl text-slate-200">
            <h3 className="text-base font-bold text-white mb-4">計算タイムアタック問題の新規登録</h3>
            <form onSubmit={handleCreateNewProblem} className="space-y-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">問題タイトル *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例: TAC個別計算 問題12（上場株式配当・譲渡・外国税額控除）"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">カテゴリ</label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    placeholder="TAC個別 / 大原総合"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">目標制限時間 (分)</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={newTargetMinutes}
                    onChange={(e) => setNewTargetMinutes(Number(e.target.value))}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl cursor-pointer"
                >
                  登録する
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PensionAndWidowMasterStudio
        isOpen={isPensionWidowModalOpen}
        onClose={() => setIsPensionWidowModalOpen(false)}
      />
    </div>
  );
});
