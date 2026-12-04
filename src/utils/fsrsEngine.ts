import {
  DefaultScheduler,
  defineScheduler,
  dateChrono,
  Rating,
  State,
  clamp,
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware,
  type Grade,
  type StepUnit,
} from 'ts-fsrs';
import {
  FSRS7Model,
  FSRS7Algorithm,
  FSRS7_MODEL_BOUNDS,
  FSRS7_DEFAULT_WEIGHTS,
  migrateFSRS7Parameters,
  checkFSRS7Parameters,
  clipFSRS7Parameters,
  curve as fsrs7Curve,
} from 'ts-fsrs/models/fsrs-7';
import { Reschedule } from 'ts-fsrs/reschedule';
import {
  AnkiCard,
  AnkiCardType,
  AnkiRating,
  AnkiReviewLog,
  FSRSCardState,
  FSRSMemorySnapshot,
  FSRSStateNumber,
  FsrsSettings,
  SubjectFsrsConfig,
  SubjectId,
  TheoryItem,
  TheorySRSData,
} from '../types';
import { addDaysJST, getJSTDateString } from './date';
import { isResidentCh1AnkiCard, isResidentCh3AnkiCard } from './theoryPriority';

export const FSRS7_WEIGHTS_VERSION = 'fsrs-7-default-v6';
export const FSRS_MIN_RETENTION = 0.85;
export const FSRS_MAX_RETENTION = 0.97;
export const FSRS_DEFAULT_RETENTION = 0.9;
export const FSRS_DEFAULT_GLOBAL_NEW_LIMIT = 30;
export const FSRS_DEFAULT_NOTION_QUOTA = 3;
export const FSRS_OPTIMIZER_MIN_LOGS = 400;

export const SUBJECT_PRIORITY_RANK: Record<SubjectId, number> = {
  resident: 0,
  liquor: 1,
  bookkeeping: 2,
  financial: 3,
};

export const SUBJECT_LABELS_JA: Record<SubjectId, string> = {
  resident: '住民税',
  liquor: '酒税法',
  bookkeeping: '簿記論',
  financial: '財務諸表論',
};

export const RETENTION_PRESETS: Array<{
  id: string;
  label: string;
  value: number;
  note: string;
  caution?: string;
}> = [
  { id: 'light', label: '負荷軽減', value: 0.85, note: '復習枚数を抑えたい期・他作業と両立時' },
  { id: 'standard', label: '標準 (推奨)', value: 0.9, note: '定着率と毎日の復習負荷の最適バランス' },
  { id: 'high', label: '定着重視', value: 0.93, note: '重点科目・本試験3〜4ヶ月前の強化用' },
  {
    id: 'exam',
    label: '試験直前',
    value: 0.95,
    note: '短期決戦向け',
    caution: '復習件数が標準比で約1.5〜2倍以上に増えるため常用は非推奨',
  },
];

export const CARD_TYPE_META: Record<
  AnkiCardType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    againRule: string;
    hardRule: string;
    goodRule: string;
    easyRule: string;
  }
> = {
  verbatim: {
    label: '一言一句暗記',
    shortLabel: '条文暗記',
    badgeClass: 'bg-rose-950/70 text-rose-300 border-rose-700/60',
    againRule: '重要語句・要件・主語/述語の欠落や順序誤りは原則 Again（忘れたのに Hard 禁止）',
    hardRule: '必須要件は合っているが思い出すのに強く詰まった場合のみ',
    goodRule: '条文・要件の表現通りに正確に再現できた',
    easyRule: '迷いなく即座に一字一句レベルで出力できた',
  },
  concept: {
    label: '趣旨理解',
    shortLabel: '趣旨',
    badgeClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-700/60',
    againRule: '制度趣旨・結論の筋が抜けた／誤った場合は Again',
    hardRule: '意味は正確に説明できたが言語化に時間がかかった',
    goodRule: '趣旨・理由付けと結論を正確に説明できた',
    easyRule: '本質を一瞬で構造化して説明できた',
  },
  number: {
    label: '数字・期限',
    shortLabel: '数字期限',
    badgeClass: 'bg-amber-950/70 text-amber-300 border-amber-700/60',
    againRule: '税率・金額・期限・日数の誤りは無条件で Again',
    hardRule: '正確な数値を答えたが検算・想起に時間がかかった',
    goodRule: '数字・期限・例外基準を正確に即答できた',
    easyRule: '計算・暗記数字を迷いゼロで即答できた',
  },
  general: {
    label: '概念・計算',
    shortLabel: '計算概念',
    badgeClass: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60',
    againRule: '手順が出ない・知識不足・読み違いで誤答は Again',
    hardRule: '正答したが解法想起や処理に時間がかかった',
    goodRule: '標準処理手順で正確に解答できた',
    easyRule: '処理手順とひっかけ回避まで即座に完了できた',
  },
};

export const RATING_GUIDE_ITEMS: Array<{
  rating: AnkiRating;
  gradeNum: 1 | 2 | 3 | 4;
  label: string;
  sub: string;
  warning?: string;
}> = [
  {
    rating: 'again',
    gradeNum: 1,
    label: 'もう一度 (Again)',
    sub: '思い出せない / 誤答 / 必須要件や数字の欠落',
    warning: '忘却時は必ずAgain（Hard禁止）',
  },
  {
    rating: 'hard',
    gradeNum: 2,
    label: '難しい (Hard)',
    sub: '正答できたが想起に強い努力・時間がかかった',
  },
  {
    rating: 'good',
    gradeNum: 3,
    label: '普通 (Good)',
    sub: '通常の労力で正確に再現・正答できた',
  },
  {
    rating: 'easy',
    gradeNum: 4,
    label: '簡単 (Easy)',
    sub: '迷いなく即座に正確に再現できた',
  },
];

// Same middleware pipeline as ts-fsrs DefaultScheduler('FSRS-7')
const fsrs7SchedulerDefinition = defineScheduler({
  model: FSRS7Model,
  chrono: dateChrono,
}).use(
  schedulerDesiredRetentionMiddleware,
  schedulerFuzzingMiddleware,
  schedulerStatsMiddleware,
  schedulerScheduledDaysMiddleware,
  schedulerLearningStepsMiddleware,
  schedulerMaximumIntervalMiddleware,
  schedulerMonotonicIntervalMiddleware
);

export function getDefaultSubjectFsrsConfig(subjectId: SubjectId): SubjectFsrsConfig {
  const defaultNewLimit = subjectId === 'resident' ? 12 : subjectId === 'liquor' ? 8 : 5;
  return {
    desiredRetention: FSRS_DEFAULT_RETENTION,
    dailyNewLimit: defaultNewLimit,
    learningSteps: ['1m', '10m'],
    relearningSteps: ['10m'],
    maximumInterval: 365,
    enableFuzz: true,
    weights: [...FSRS7_DEFAULT_WEIGHTS],
    weightsSource: 'default',
  };
}

export function getDefaultFsrsSettings(): FsrsSettings {
  return {
    version: 1,
    globalDailyNewLimit: FSRS_DEFAULT_GLOBAL_NEW_LIMIT,
    notionToggleQuota: FSRS_DEFAULT_NOTION_QUOTA,
    pauseNewCards: false,
    reviewPriorityMode: false,
    perSubject: {
      resident: getDefaultSubjectFsrsConfig('resident'),
      liquor: getDefaultSubjectFsrsConfig('liquor'),
      bookkeeping: getDefaultSubjectFsrsConfig('bookkeeping'),
      financial: getDefaultSubjectFsrsConfig('financial'),
    },
    updatedAt: 0,
  };
}

export function normalizeStepUnits(rawSteps: unknown, fallback: StepUnit[]): StepUnit[] {
  if (!Array.isArray(rawSteps)) return [...fallback];
  const valid = rawSteps
    .map((s) => String(s || '').trim())
    .filter((s): s is StepUnit => /^\d+(m|h|d)$/.test(s));
  return valid.length > 0 ? valid : [...fallback];
}

const DEFAULT_WEIGHTS_RESULT = { weights: FSRS7_DEFAULT_WEIGHTS, isCustom: false };
const sanitizedWeightsCache = new Map<string, { weights: number[]; isCustom: boolean }>();

export function sanitizeFsrsWeights(rawWeights: unknown): { weights: number[]; isCustom: boolean } {
  if (rawWeights === FSRS7_DEFAULT_WEIGHTS) {
    return DEFAULT_WEIGHTS_RESULT;
  }
  if (Array.isArray(rawWeights) && rawWeights.length === FSRS7_DEFAULT_WEIGHTS.length) {
    let key = '';
    let allFinite = true;
    const nums = new Array<number>(rawWeights.length);
    for (let i = 0; i < rawWeights.length; i++) {
      const n = Number(rawWeights[i]);
      if (!Number.isFinite(n)) {
        allFinite = false;
        break;
      }
      nums[i] = n;
      key += (i === 0 ? '' : '|') + n;
    }
    if (allFinite) {
      const cached = sanitizedWeightsCache.get(key);
      if (cached) return cached;
      try {
        const checked = checkFSRS7Parameters(nums);
        const clipped = clipFSRS7Parameters(checked);
        const isDefault = clipped.every((v, idx) => Math.abs(v - FSRS7_DEFAULT_WEIGHTS[idx]) < 1e-6);
        const result = { weights: clipped, isCustom: !isDefault };
        if (sanitizedWeightsCache.size >= 64) {
          const firstKey = sanitizedWeightsCache.keys().next().value;
          if (firstKey !== undefined) sanitizedWeightsCache.delete(firstKey);
        }
        sanitizedWeightsCache.set(key, result);
        return result;
      } catch {
        // Fallback to official FSRS-7 default weights
      }
    }
  }
  return { weights: [...FSRS7_DEFAULT_WEIGHTS], isCustom: false };
}

export function normalizeFsrsSettings(raw: Partial<FsrsSettings> | null | undefined): FsrsSettings {
  const def = getDefaultFsrsSettings();
  if (!raw || typeof raw !== 'object') return def;
  const subjects: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
  const perSubject = { ...def.perSubject };

  subjects.forEach((subId) => {
    const base = def.perSubject[subId];
    const inc = raw.perSubject?.[subId];
    if (!inc || typeof inc !== 'object') return;
    const { weights, isCustom } = sanitizeFsrsWeights(inc.weights);
    perSubject[subId] = {
      desiredRetention: clamp(
        Number(inc.desiredRetention) || base.desiredRetention,
        FSRS_MIN_RETENTION,
        FSRS_MAX_RETENTION
      ),
      dailyNewLimit: Math.max(0, Math.min(200, Math.round(Number(inc.dailyNewLimit ?? base.dailyNewLimit)))),
      learningSteps: normalizeStepUnits(inc.learningSteps, ['1m', '10m']),
      relearningSteps: normalizeStepUnits(inc.relearningSteps, ['10m']),
      maximumInterval: Math.max(7, Math.min(36500, Math.round(Number(inc.maximumInterval ?? base.maximumInterval)))),
      enableFuzz: typeof inc.enableFuzz === 'boolean' ? inc.enableFuzz : base.enableFuzz,
      weights,
      weightsSource: isCustom ? 'custom' : 'default',
    };
  });

  return {
    version: 1,
    globalDailyNewLimit: Math.max(
      0,
      Math.min(300, Math.round(Number(raw.globalDailyNewLimit ?? def.globalDailyNewLimit)))
    ),
    notionToggleQuota: Math.max(1, Math.min(30, Math.round(Number(raw.notionToggleQuota ?? def.notionToggleQuota)))),
    pauseNewCards: Boolean(raw.pauseNewCards),
    reviewPriorityMode: Boolean(raw.reviewPriorityMode),
    perSubject,
    ...(typeof raw.preMigrationBackupAt === 'string' ? { preMigrationBackupAt: raw.preMigrationBackupAt } : {}),
    updatedAt: Math.max(0, Number(raw.updatedAt) || 0),
  };
}

type Fsrs7SchedulerInstance = ReturnType<typeof fsrs7SchedulerDefinition.create>;
const schedulerCache = new Map<string, Fsrs7SchedulerInstance>();

export function createFsrs7Scheduler(subjectConfig: SubjectFsrsConfig, disableFuzz = false) {
  const learningSteps = normalizeStepUnits(subjectConfig.learningSteps, ['1m', '10m']);
  const relearningSteps = normalizeStepUnits(subjectConfig.relearningSteps, ['10m']);
  const { weights } = sanitizeFsrsWeights(subjectConfig.weights);
  const desiredRetention = clamp(
    Number(subjectConfig.desiredRetention) || FSRS_DEFAULT_RETENTION,
    FSRS_MIN_RETENTION,
    FSRS_MAX_RETENTION
  );
  const enableFuzz = disableFuzz ? false : Boolean(subjectConfig.enableFuzz);
  const maximumInterval = Math.max(7, Number(subjectConfig.maximumInterval) || 365);

  const cacheKey = `${desiredRetention}|${maximumInterval}|${enableFuzz ? 1 : 0}|${learningSteps.join(',')}|${relearningSteps.join(',')}|${weights.join(',')}`;
  const cached = schedulerCache.get(cacheKey);
  if (cached) return cached;

  const migratedWeights = migrateFSRS7Parameters(weights);
  const scheduler = fsrs7SchedulerDefinition.create({
    config: {
      fractionalDays: true,
      weights: migratedWeights,
      enableShortTerm: true,
      desiredRetention,
      learningSteps,
      relearningSteps,
      graduatingInterval: 1,
      allowModelOverride: true,
      enableFuzz,
      maximumInterval,
      clearStatsOnForget: false,
    },
  });

  if (schedulerCache.size >= 32) {
    const firstKey = schedulerCache.keys().next().value;
    if (firstKey !== undefined) schedulerCache.delete(firstKey);
  }
  schedulerCache.set(cacheKey, scheduler);
  return scheduler;
}

export async function createOfficialDefaultSchedulerAsync(subjectConfig: SubjectFsrsConfig, disableFuzz = false) {
  const learningSteps = normalizeStepUnits(subjectConfig.learningSteps, ['1m', '10m']);
  const relearningSteps = normalizeStepUnits(subjectConfig.relearningSteps, ['10m']);
  const { weights } = sanitizeFsrsWeights(subjectConfig.weights);
  return DefaultScheduler({
    version: 'FSRS-7',
    weights,
    enableShortTerm: true,
    desiredRetention: clamp(
      Number(subjectConfig.desiredRetention) || FSRS_DEFAULT_RETENTION,
      FSRS_MIN_RETENTION,
      FSRS_MAX_RETENTION
    ),
    learningSteps,
    relearningSteps,
    graduatingInterval: 1,
    allowModelOverride: true,
    enableFuzz: disableFuzz ? false : subjectConfig.enableFuzz,
    maximumInterval: Math.max(7, Number(subjectConfig.maximumInterval) || 365),
    clearStatsOnForget: false,
  });
}

export function ratingToGrade(rating: AnkiRating): Grade {
  switch (rating) {
    case 'again':
      return Rating.Again;
    case 'hard':
      return Rating.Hard;
    case 'good':
      return Rating.Good;
    case 'easy':
      return Rating.Easy;
  }
}

export function gradeToRating(grade: Grade | number): AnkiRating {
  if (grade === Rating.Again) return 'again';
  if (grade === Rating.Hard) return 'hard';
  if (grade === Rating.Easy) return 'easy';
  return 'good';
}

export function inferCardType(card: Pick<AnkiCard, 'cardType' | 'deckName' | 'front' | 'back' | 'theoryId'>): AnkiCardType {
  if (card.cardType) return card.cardType;
  const deck = card.deckName || '';
  const text = `${card.front || ''} ${card.back || ''}`;
  if (card.theoryId || deck.includes('理論')) {
    if (/[0-9０-９]+[%％日ヶ月年万円]|限度額|税率|期限|まで|以内/.test(text)) {
      return 'number';
    }
    if (/趣旨|理由|なぜ|意義/.test(card.front || '')) {
      return 'concept';
    }
    return 'verbatim';
  }
  if (/税率|期限|日数|控除額|限度額|何日|何％|いくら/.test(card.front || '')) {
    return 'number';
  }
  return 'general';
}

function parseJstYmdFast(s: string): [number, number, number] | null {
  if (!s || s.length !== 10 || s.charCodeAt(4) !== 45 || s.charCodeAt(7) !== 45) return null;
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(5, 7));
  const d = Number(s.slice(8, 10));
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  return [y, m, d];
}

export function parseJstDateToUtcDate(jstDateStr: string, hourJst = 12): Date {
  const parts = parseJstYmdFast(jstDateStr);
  if (!parts) return new Date();
  const [y, m, d] = parts;
  const hh = Math.max(0, Math.min(23, hourJst));
  // Subtract 9 hours in UTC to represent JST hour accurately
  return new Date(Date.UTC(y, m - 1, d, hh - 9, 0, 0, 0));
}

export function diffJstDays(fromJstDate: string, toJstDate: string): number {
  const p1 = parseJstYmdFast(fromJstDate);
  const p2 = parseJstYmdFast(toJstDate);
  if (!p1 || !p2) return 0;
  const a = Date.UTC(p1[0], p1[1] - 1, p1[2]);
  const b = Date.UTC(p2[0], p2[1] - 1, p2[2]);
  return Math.round((b - a) / 86_400_000);
}

export function classifyFsrsCardState(card: AnkiCard): FSRSCardState {
  if (card.fsrs) {
    if (card.fsrs.state === State.New) return 'new';
    if (card.fsrs.state === State.Learning) return 'learning';
    if (card.fsrs.state === State.Relearning) return 'relearning';
    return 'review';
  }
  if (
    !card.lastReviewedDate &&
    (card.repetitions || 0) === 0 &&
    !card.learningStep &&
    !card.relearning
  ) {
    return 'new';
  }
  if (card.relearning) return 'relearning';
  if ((typeof card.learningStep === 'number' && card.learningStep < 2) || (card.intervalDays || 0) <= 0) {
    return 'learning';
  }
  return 'review';
}

export function getCardDueJstDate(card: AnkiCard): string {
  if (card.fsrs?.dueJstDate && /^\d{4}-\d{2}-\d{2}$/.test(card.fsrs.dueJstDate)) {
    return card.fsrs.dueJstDate;
  }
  if (card.fsrs?.dueIso) {
    const dt = new Date(card.fsrs.dueIso);
    if (!Number.isNaN(dt.getTime())) return getJSTDateString(dt);
  }
  if (card.nextReviewDate && /^\d{4}-\d{2}-\d{2}$/.test(card.nextReviewDate)) {
    return card.nextReviewDate;
  }
  return getJSTDateString();
}

export function getCardDueEpochMs(card: AnkiCard): number {
  if (card.fsrs?.dueIso) {
    const parsed = Date.parse(card.fsrs.dueIso);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (typeof card.dueAt === 'number' && card.dueAt > 0) {
    return card.dueAt;
  }
  const jst = getCardDueJstDate(card);
  return parseJstDateToUtcDate(jst, 0).getTime();
}

function stateToScheduleStatus(state: State): 'new' | 'learning' | 'review' {
  if (state === State.New) return 'new';
  if (state === State.Review) return 'review';
  return 'learning';
}

export function toTsFsrsCardInput(card: AnkiCard, now: Date) {
  if (card.fsrs && card.fsrs.model === 'FSRS-7') {
    const f = card.fsrs;
    const dueAt = f.dueIso ? new Date(f.dueIso) : now;
    const lastReviewAt = f.lastReviewIso ? new Date(f.lastReviewIso) : null;
    const st = f.state as State;
    return {
      cardId: card.id,
      state: st,
      scheduleStatus: stateToScheduleStatus(st),
      stability: Math.max(0, Number(f.stability) || 0),
      stabilityFast: Math.max(0, Number(f.stabilityFast) || 0),
      difficulty: Math.max(0, Number(f.difficulty) || 0),
      reps: Math.max(0, Number(f.reps) || 0),
      lapses: Math.max(0, Number(f.lapses) || 0),
      learningStep: Math.max(0, Number(f.learningStep) || 0),
      scheduledDays: Math.max(0, Number(f.scheduledDays) || 0),
      dueAt: Number.isNaN(dueAt.getTime()) ? now : dueAt,
      lastReviewAt: lastReviewAt && !Number.isNaN(lastReviewAt.getTime()) ? lastReviewAt : null,
    };
  }

  // Gradual migration adapter from legacy SM-2 fields (does NOT synthesize fake revlogs)
  const legacyState = classifyFsrsCardState(card);
  if (legacyState === 'new') {
    return {
      cardId: card.id,
      state: State.New,
      scheduleStatus: 'new' as const,
      stability: 0,
      stabilityFast: 0,
      difficulty: 0,
      reps: 0,
      lapses: Math.max(0, Number(card.lapses) || 0),
      learningStep: 0,
      scheduledDays: 0,
      dueAt: now,
      lastReviewAt: null,
    };
  }

  const ease = Math.max(1.3, Number(card.easeFactor) || 2.5);
  const estDifficulty = clamp(5.5 - (ease - 2.5) * 2.5, 1.5, 9.5);
  const lastRevDate = card.lastReviewedDate ? parseJstDateToUtcDate(card.lastReviewedDate, 12) : new Date(now.getTime() - 86_400_000);
  const dueAt =
    card.dueAt && card.dueAt > 0
      ? new Date(card.dueAt)
      : card.nextReviewDate
      ? parseJstDateToUtcDate(card.nextReviewDate, 12)
      : now;

  if (legacyState === 'learning' || legacyState === 'relearning') {
    const s = Math.max(0.25, Number(card.intervalDays) || 0.25);
    const st = legacyState === 'relearning' ? State.Relearning : State.Learning;
    return {
      cardId: card.id,
      state: st,
      scheduleStatus: 'learning' as const,
      stability: s,
      stabilityFast: Math.max(0.1, s * 0.6),
      difficulty: estDifficulty,
      reps: Math.max(1, Number(card.repetitions) || 1),
      lapses: Math.max(0, Number(card.lapses) || 0),
      learningStep: Math.max(0, Number(card.learningStep) || 0),
      scheduledDays: Math.max(0, Number(card.intervalDays) || 0),
      dueAt,
      lastReviewAt: lastRevDate,
    };
  }

  // Legacy graduated review card
  const intervalDays = Math.max(1, Number(card.intervalDays) || 1);
  return {
    cardId: card.id,
    state: State.Review,
    scheduleStatus: 'review' as const,
    stability: intervalDays,
    stabilityFast: intervalDays,
    difficulty: estDifficulty,
    reps: Math.max(1, Number(card.repetitions) || 1),
    lapses: Math.max(0, Number(card.lapses) || 0),
    learningStep: 0,
    scheduledDays: intervalDays,
    dueAt,
    lastReviewAt: lastRevDate,
  };
}

export function computeCardRetrievability(
  card: AnkiCard,
  subjectConfig: SubjectFsrsConfig,
  now: Date = new Date()
): number | null {
  const cls = classifyFsrsCardState(card);
  if (cls === 'new') return null;

  const fsrsInput = toTsFsrsCardInput(card, now);
  if (fsrsInput.stability <= 0 || !fsrsInput.lastReviewAt) return null;

  const elapsedDays = Math.max(0, (now.getTime() - fsrsInput.lastReviewAt.getTime()) / 86_400_000);
  const { weights } = sanitizeFsrsWeights(subjectConfig.weights);
  const result = fsrs7Curve(weights, elapsedDays, {
    stability: fsrsInput.stability,
    stabilityFast: fsrsInput.stabilityFast || fsrsInput.stability,
    difficulty: clamp(fsrsInput.difficulty || 5, FSRS7_MODEL_BOUNDS.dMin, FSRS7_MODEL_BOUNDS.dMax),
  });
  return clamp(result.retrievability, 0, 1);
}

export function formatFsrsIntervalLabel(scheduledDays: number, dueAt: Date, now: Date): string {
  const diffMs = Math.max(0, dueAt.getTime() - now.getTime());
  const diffMins = Math.round(diffMs / 60_000);

  if (scheduledDays < 1 && diffMins < 60 * 12) {
    if (diffMins <= 1) return '1分後';
    if (diffMins < 60) return `${diffMins}分後`;
    const hours = Math.round((diffMins / 60) * 10) / 10;
    return `${hours}時間後`;
  }

  const days = Math.max(1, Math.round(scheduledDays));
  if (days >= 365) {
    const years = Math.round((days / 365) * 10) / 10;
    return `${days}日 (約${years}年)`;
  }
  if (days >= 30) {
    const months = Math.round((days / 30) * 10) / 10;
    return `${days}日 (約${months}ヶ月)`;
  }
  return `${days}日`;
}

export function previewAnkiCardFsrs(
  card: AnkiCard,
  settings: FsrsSettings,
  now: Date = new Date()
): Record<
  AnkiRating,
  {
    label: string;
    scheduledDays: number;
    dueIso: string;
    dueJstDate: string;
    nextState: FSRSStateNumber;
  }
> {
  const subjectCfg = settings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
  const scheduler = createFsrs7Scheduler(subjectCfg, true); // preview without fuzz jitter
  const inputCard = toTsFsrsCardInput(card, now);
  const previewIter = scheduler.preview({ card: inputCard, now });

  const out = {} as Record<
    AnkiRating,
    {
      label: string;
      scheduledDays: number;
      dueIso: string;
      dueJstDate: string;
      nextState: FSRSStateNumber;
    }
  >;

  for (const item of previewIter) {
    const r = gradeToRating(item.grade);
    const nextCard = item.card;
    const dueIso = nextCard.dueAt.toISOString();
    const dueJstDate =
      nextCard.state === State.Learning || nextCard.state === State.Relearning
        ? getJSTDateString(nextCard.dueAt)
        : addDaysJST(getJSTDateString(now), Math.max(1, Math.round(nextCard.scheduledDays)));
    out[r] = {
      label: formatFsrsIntervalLabel(nextCard.scheduledDays, nextCard.dueAt, now),
      scheduledDays: nextCard.scheduledDays,
      dueIso,
      dueJstDate,
      nextState: nextCard.state as FSRSStateNumber,
    };
  }
  return out;
}

export function rateAnkiCardWithFsrs(
  card: AnkiCard,
  rating: AnkiRating,
  settings: FsrsSettings,
  now: Date = new Date(),
  reviewDurationMs = 0
): {
  updatedCard: AnkiCard;
  reviewLog: AnkiReviewLog;
} {
  const subjectCfg = settings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
  const scheduler = createFsrs7Scheduler(subjectCfg, false);
  const inputCard = toTsFsrsCardInput(card, now);
  const preR = computeCardRetrievability(card, subjectCfg, now) ?? 0;

  const grade = ratingToGrade(rating);
  const result = scheduler.review({ card: inputCard, now, grade });
  const next = result.card;
  const revlog = result.revlog;

  const nowMs = now.getTime();
  const todayJst = getJSTDateString(now);
  const isIntradayLearning = next.state === State.Learning || next.state === State.Relearning;
  const roundedDays = isIntradayLearning ? 0 : Math.max(1, Math.round(next.scheduledDays));
  const dueJstDate = isIntradayLearning
    ? getJSTDateString(next.dueAt)
    : addDaysJST(todayJst, roundedDays);
  const dueIso = isIntradayLearning
    ? next.dueAt.toISOString()
    : next.dueAt.toISOString();

  const snapshot: FSRSMemorySnapshot = {
    model: 'FSRS-7',
    state: next.state as FSRSStateNumber,
    stability: Number(next.stability.toFixed(6)),
    stabilityFast: Number(next.stabilityFast.toFixed(6)),
    difficulty: Number(next.difficulty.toFixed(6)),
    reps: next.reps,
    lapses: next.lapses,
    learningStep: next.learningStep,
    scheduledDays: Number(next.scheduledDays.toFixed(4)),
    dueIso,
    dueJstDate,
    lastReviewIso: now.toISOString(),
    desiredRetentionUsed: subjectCfg.desiredRetention,
    weightsVersion: subjectCfg.weightsSource === 'custom' ? 'fsrs-7-custom' : FSRS7_WEIGHTS_VERSION,
  };

  // Sync legacy display fields cleanly without breaking existing UI/DB columns
  const legacyLearningStep =
    next.state === State.New
      ? 0
      : next.state === State.Learning || next.state === State.Relearning
      ? Math.min(1, next.learningStep)
      : 2;

  const updatedCard: AnkiCard = {
    ...card,
    cardType: inferCardType(card),
    fsrs: snapshot,
    intervalDays: roundedDays,
    repetitions: next.reps,
    lapses: next.lapses,
    easeFactor: Number(clamp(3.0 - (next.difficulty - 1) * 0.17, 1.3, 3.0).toFixed(2)),
    learningStep: legacyLearningStep,
    relearning: next.state === State.Relearning,
    dueAt: isIntradayLearning ? next.dueAt.getTime() : 0,
    nextReviewDate: dueJstDate,
    lastReviewedDate: todayJst,
    updatedAt: nowMs,
  };

  const elapsedDays = revlog.lastReviewAt
    ? Math.max(0, (nowMs - revlog.lastReviewAt.getTime()) / 86_400_000)
    : 0;

  const reviewLog: AnkiReviewLog = {
    id: `rev-${nowMs}-${Math.random().toString(36).slice(2, 8)}`,
    cardId: card.id,
    itemKind: 'anki',
    subjectId: card.subjectId,
    deckName: card.deckName,
    rating,
    ratingNum: grade as 1 | 2 | 3 | 4,
    reviewedAtMs: nowMs,
    reviewedAtIso: now.toISOString(),
    jstDate: todayJst,
    reviewDurationMs: Math.max(0, Math.min(3_600_000, Math.round(reviewDurationMs))),
    elapsedDays: Number(elapsedDays.toFixed(4)),
    scheduledDays: Number(next.scheduledDays.toFixed(4)),
    beforeState: {
      state: revlog.state as FSRSStateNumber,
      stability: Number((revlog.stability || 0).toFixed(6)),
      stabilityFast: Number((revlog.stabilityFast || 0).toFixed(6)),
      difficulty: Number((revlog.difficulty || 0).toFixed(6)),
      retrievability: Number(preR.toFixed(4)),
      dueIso: revlog.dueAt.toISOString(),
      learningStep: revlog.learningStep,
    },
    afterState: {
      state: snapshot.state,
      stability: snapshot.stability,
      stabilityFast: snapshot.stabilityFast,
      difficulty: snapshot.difficulty,
      dueIso: snapshot.dueIso,
      dueJstDate: snapshot.dueJstDate,
      learningStep: snapshot.learningStep,
    },
    desiredRetentionUsed: subjectCfg.desiredRetention,
    weightsVersion: snapshot.weightsVersion || FSRS7_WEIGHTS_VERSION,
  };

  return { updatedCard, reviewLog };
}

export function rateTheorySrsWithFsrs(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'title' | 'theoryNumber'>,
  prevSrs: TheorySRSData | undefined,
  rating: AnkiRating,
  settings: FsrsSettings,
  now: Date = new Date(),
  reviewDurationMs = 0
): {
  updatedSrs: TheorySRSData;
  reviewLog: AnkiReviewLog;
} {
  // Delegates scheduling directly to rateAnkiCardWithFsrs (scheduler cached internally)

  const syntheticCard: AnkiCard = {
    id: `theory::${theory.id}`,
    subjectId: theory.subjectId,
    theoryId: theory.id,
    deckName: `${SUBJECT_LABELS_JA[theory.subjectId]}::理論SRS::${theory.theoryNumber} ${theory.title}`,
    front: theory.title,
    back: '',
    tag: 'TheorySRS',
    cardType: prevSrs?.cardType || 'verbatim',
    fsrs: prevSrs?.fsrs,
    intervalDays: prevSrs?.intervalDays ?? 0,
    repetitions: prevSrs ? Math.max(1, prevSrs.level || 1) : 0,
    easeFactor: 2.5,
    learningStep: prevSrs ? 2 : 0,
    relearning: false,
    lapses: prevSrs?.lapseCount ?? 0,
    nextReviewDate: prevSrs?.nextDueDate || getJSTDateString(now),
    lastReviewedDate: prevSrs?.lastReviewedDate,
  };

  const { updatedCard, reviewLog } = rateAnkiCardWithFsrs(
    syntheticCard,
    rating,
    settings,
    now,
    reviewDurationMs
  );
  const nextSnap = updatedCard.fsrs!;
  const todayJst = getJSTDateString(now);

  // Theory SRS operates day-based inside DailyReviewQueue: ensure at least 1 day if graduated, else today for relearning retry or 1 day if Again on day-level theory
  const nextDays = nextSnap.state === State.Relearning || nextSnap.state === State.Learning
    ? 0
    : Math.max(1, Math.round(nextSnap.scheduledDays));
  const nextDueDate = nextDays === 0 ? todayJst : addDaysJST(todayJst, nextDays);

  const compatLevel =
    rating === 'again'
      ? 1
      : nextDays >= 30
      ? 4
      : nextDays >= 14
      ? 3
      : nextDays >= 7
      ? 2
      : 1;

  const updatedSrs: TheorySRSData = {
    theoryId: theory.id,
    intervalDays: Math.max(1, nextDays),
    level: compatLevel,
    lastReviewedDate: todayJst,
    nextDueDate,
    lapseCount: nextSnap.lapses,
    cardType: 'verbatim',
    fsrs: {
      ...nextSnap,
      dueJstDate: nextDueDate,
    },
    updatedAt: now.getTime(),
  };

  const theoryLog: AnkiReviewLog = {
    ...reviewLog,
    cardId: theory.id,
    itemKind: 'theory',
  };

  return { updatedSrs, reviewLog: theoryLog };
}

export function previewTheorySrsFsrs(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'title' | 'theoryNumber'>,
  prevSrs: TheorySRSData | undefined,
  settings: FsrsSettings,
  now: Date = new Date()
): Record<AnkiRating, { scheduledDays: number; dueIso: string; dueJstDate: string; nextState: string; retrievability: number }> {
  const subjectCfg = settings.perSubject[theory.subjectId] || getDefaultSubjectFsrsConfig(theory.subjectId);
  const scheduler = createFsrs7Scheduler(subjectCfg, true);
  const { weights } = sanitizeFsrsWeights(subjectCfg.weights);
  const todayJst = getJSTDateString(now);

  const syntheticCard: AnkiCard = {
    id: `theory::${theory.id}`,
    subjectId: theory.subjectId,
    theoryId: theory.id,
    deckName: '',
    front: theory.title,
    back: '',
    tag: 'TheorySRS',
    cardType: prevSrs?.cardType || 'verbatim',
    fsrs: prevSrs?.fsrs,
    intervalDays: prevSrs?.intervalDays ?? 0,
    repetitions: prevSrs ? Math.max(1, prevSrs.level || 1) : 0,
    easeFactor: 2.5,
    learningStep: prevSrs ? 2 : 0,
    relearning: false,
    lapses: prevSrs?.lapseCount ?? 0,
    nextReviewDate: prevSrs?.nextDueDate || todayJst,
    lastReviewedDate: prevSrs?.lastReviewedDate,
  };

  const inputCard = toTsFsrsCardInput(syntheticCard, now);
  const previewIter = scheduler.preview({ card: inputCard, now });
  const result = {} as Record<
    AnkiRating,
    { scheduledDays: number; dueIso: string; dueJstDate: string; nextState: string; retrievability: number }
  >;

  for (const item of previewIter) {
    const rating = gradeToRating(item.grade);
    const next = item.card;
    const isLearningOrRelearning = next.state === State.Relearning || next.state === State.Learning;
    const nextDays = isLearningOrRelearning ? 0 : Math.max(1, Math.round(next.scheduledDays));
    const scheduledDays = Math.max(1, nextDays);
    const dueJstDate = nextDays === 0 ? todayJst : addDaysJST(todayJst, nextDays);
    const retrievability =
      next.stability > 0
        ? clamp(
            fsrs7Curve(weights, 0, {
              stability: next.stability,
              stabilityFast: next.stabilityFast || next.stability,
              difficulty: clamp(next.difficulty || 5, FSRS7_MODEL_BOUNDS.dMin, FSRS7_MODEL_BOUNDS.dMax),
            }).retrievability,
            0,
            1
          )
        : 0.9;

    result[rating] = {
      scheduledDays,
      dueIso: next.dueAt.toISOString(),
      dueJstDate,
      nextState: String(next.state),
      retrievability,
    };
  }

  return result;
}

export function computeTheoryRetrievability(
  theory: Pick<TheoryItem, 'id' | 'subjectId' | 'title' | 'theoryNumber'>,
  prevSrs: TheorySRSData | undefined,
  settings: FsrsSettings,
  now: Date = new Date()
): number | null {
  if (!prevSrs?.fsrs) return null;
  const subjectCfg = settings.perSubject[theory.subjectId] || getDefaultSubjectFsrsConfig(theory.subjectId);
  const syntheticCard: AnkiCard = {
    id: `theory::${theory.id}`,
    subjectId: theory.subjectId,
    theoryId: theory.id,
    deckName: `${theory.title}`,
    front: theory.title,
    back: '',
    tag: 'TheorySRS',
    cardType: prevSrs.cardType || 'verbatim',
    fsrs: prevSrs.fsrs,
    intervalDays: prevSrs.intervalDays,
    repetitions: prevSrs.level || 1,
    easeFactor: 2.5,
    learningStep: 2,
    relearning: false,
    lapses: prevSrs.lapseCount,
    nextReviewDate: prevSrs.nextDueDate,
  };
  return computeCardRetrievability(syntheticCard, subjectCfg, now);
}

export function computeTheoryFsrsDashboardMetrics(params: {
  theories: TheoryItem[];
  srsMap: Record<string, TheorySRSData>;
  settings: FsrsSettings;
  reviewLogs: AnkiReviewLog[];
  now?: Date;
}) {
  const { theories, srsMap, settings, reviewLogs, now = new Date() } = params;
  const todayStr = getJSTDateString(now);
  let totalD = 0;
  let totalS = 0;
  let totalR = 0;
  let countWithFsrs = 0;
  let overdueCount = 0;
  let dueTodayCount = 0;
  let leechCount = 0;

  theories.forEach((th) => {
    const srs = srsMap[th.id];
    if (srs?.fsrs) {
      countWithFsrs++;
      totalD += srs.fsrs.difficulty || 5;
      totalS += srs.fsrs.stability || 1;
      const r = computeTheoryRetrievability(th, srs, settings, now);
      if (r !== null) totalR += r;
      if (srs.nextDueDate < todayStr) overdueCount++;
      else if (srs.nextDueDate === todayStr) dueTodayCount++;
      if ((srs.lapseCount || 0) >= 4 || ((srs.fsrs.difficulty || 0) >= 8.5 && (srs.lapseCount || 0) >= 2)) {
        leechCount++;
      }
    } else {
      if (!srs || srs.nextDueDate <= todayStr) dueTodayCount++;
    }
  });

  const theoryLogs = reviewLogs.filter((l) => l.itemKind === 'theory' && !l.isCram);
  const correctLogs = theoryLogs.filter((l) => l.rating === 'good' || l.rating === 'easy');
  const observedRecallRate = theoryLogs.length > 0 ? (correctLogs.length / theoryLogs.length) * 100 : null;

  return {
    totalTheories: theories.length,
    countWithFsrs,
    avgDifficulty: countWithFsrs > 0 ? totalD / countWithFsrs : 5.0,
    avgStability: countWithFsrs > 0 ? totalS / countWithFsrs : 1.0,
    avgRetrievability: countWithFsrs > 0 ? (totalR / countWithFsrs) * 100 : 90.0,
    overdueCount,
    dueTodayCount,
    leechCount,
    observedRecallRate,
    totalTheoryReviews: theoryLogs.length,
  };
}

export interface FsrsQueueBreakdown {
  queue: AnkiCard[];
  overdueCards: AnkiCard[];
  dueTodayCards: AnkiCard[];
  learningDueCards: AnkiCard[];
  learningWaitingCards: AnkiCard[];
  newIncludedCards: AnkiCard[];
  newPoolTotal: number;
  futureExcludedCount: number;
  todayNewUsedGlobal: number;
  todayNewRemainingGlobal: number;
  todayNewUsedBySubject: Record<SubjectId, number>;
  overloadWarning: {
    active: boolean;
    overdueCount: number;
    dueCount: number;
    message: string;
  } | null;
}

export function buildFsrsStudyQueue(params: {
  cards: AnkiCard[];
  settings: FsrsSettings;
  reviewLogs: AnkiReviewLog[];
  now?: Date;
  theoriesById?: Map<string, TheoryItem>;
}): FsrsQueueBreakdown {
  const { cards, settings, reviewLogs, now = new Date(), theoriesById } = params;
  const todayStr = getJSTDateString(now);
  const nowMs = now.getTime();

  const activeCards = cards.filter((c) => !c.isDeleted);

  const overdueCards: AnkiCard[] = [];
  const dueTodayCards: AnkiCard[] = [];
  const learningDueCards: AnkiCard[] = [];
  const learningWaitingCards: AnkiCard[] = [];
  const newPool: AnkiCard[] = [];
  let futureExcludedCount = 0;

  activeCards.forEach((card) => {
    const cls = classifyFsrsCardState(card);
    const dueJst = getCardDueJstDate(card);
    const dueMs = getCardDueEpochMs(card);

    if (cls === 'new') {
      newPool.push(card);
      return;
    }

    if (cls === 'learning' || cls === 'relearning') {
      if (dueJst < todayStr || dueMs <= nowMs) {
        learningDueCards.push(card);
      } else if (dueJst === todayStr) {
        learningWaitingCards.push(card);
      } else {
        futureExcludedCount += 1;
      }
      return;
    }

    // cls === 'review'
    if (dueJst < todayStr) {
      overdueCards.push(card);
    } else if (dueJst === todayStr) {
      dueTodayCards.push(card);
    } else {
      // Strictly exclude pre-due future review cards
      futureExcludedCount += 1;
    }
  });

  // Determine how many NEW cards were already introduced today (JST)
  const introducedTodayBySub: Record<SubjectId, Set<string>> = {
    resident: new Set(),
    liquor: new Set(),
    bookkeeping: new Set(),
    financial: new Set(),
  };
  const globalIntroducedToday = new Set<string>();

  reviewLogs.forEach((log) => {
    if (
      !log.isCram &&
      log.itemKind === 'anki' &&
      log.jstDate === todayStr &&
      log.beforeState.state === State.New
    ) {
      globalIntroducedToday.add(log.cardId);
      introducedTodayBySub[log.subjectId]?.add(log.cardId);
    }
  });

  // Fallback for pre-FSRS cards reviewed today for the first time without a revlog
  activeCards.forEach((c) => {
    if (
      c.lastReviewedDate === todayStr &&
      (c.repetitions || 0) <= 1 &&
      !c.fsrs &&
      !globalIntroducedToday.has(c.id)
    ) {
      globalIntroducedToday.add(c.id);
      introducedTodayBySub[c.subjectId]?.add(c.id);
    }
  });

  const todayNewUsedGlobal = globalIntroducedToday.size;
  const todayNewUsedBySubject: Record<SubjectId, number> = {
    resident: introducedTodayBySub.resident.size,
    liquor: introducedTodayBySub.liquor.size,
    bookkeeping: introducedTodayBySub.bookkeeping.size,
    financial: introducedTodayBySub.financial.size,
  };

  const hasSRankTag = (tag?: string): boolean => {
    if (!tag) return false;
    return tag
      .split(/[,、\s/]+/)
      .some((t) => t === 'S' || t === 'Sランク' || t === '最重要');
  };

  const getCurriculumOrderRank = (card: AnkiCard): number => {
    const id = card.id || '';
    // Resident TAC Vols 1..4: tac1-01.. -> 10001..
    const tacBasicMatch = /^tac([1-4])-(\d+)/.exec(id);
    if (tacBasicMatch) {
      const vol = parseInt(tacBasicMatch[1], 10);
      const qNum = parseInt(tacBasicMatch[2], 10);
      return vol * 10000 + qNum;
    }
    // Resident TAC Vol 5 (Past exams newest -> oldest: 76re -> 76 -> 75 -> 74 -> 73 -> 72 -> 71)
    const tac5Match = /^tac5-(\d+)-(re-)?(\d+)/.exec(id);
    if (tac5Match) {
      const examNum = parseInt(tac5Match[1], 10);
      const isRe = Boolean(tac5Match[2]);
      const qNum = parseInt(tac5Match[3], 10);
      const examDesc = (100 - examNum) * 2 + (isRe ? 0 : 1);
      return 50000 + examDesc * 100 + qNum;
    }
    // Resident TAC Vol 6 (Mock sets ①..⑩)
    const tac6Match = /^tac6-(\d+)-(\d+)/.exec(id);
    if (tac6Match) {
      const setNum = parseInt(tac6Match[1], 10);
      const qNum = parseInt(tac6Match[2], 10);
      return 60000 + setNum * 100 + qNum;
    }
    // Liquor past exams (newest current-law exams first, reform cross-cut before pre-reform)
    const liqMatch = /^liq-past-(76hon|76re|75|74|reform|73|71|70)-(\d+)/.exec(id);
    if (liqMatch) {
      const orderMap: Record<string, number> = {
        '76hon': 1,
        '76re': 2,
        '75': 3,
        '74': 4,
        reform: 5,
        '73': 6,
        '71': 7,
        '70': 8,
      };
      const examRank = orderMap[liqMatch[1]] ?? 99;
      const qNum = parseInt(liqMatch[2], 10);
      return 100000 + examRank * 100 + qNum;
    }
    return 900000;
  };

  const priorityById = new Map<string, number>();
  const getPriorityScore = (card: AnkiCard): number => {
    const cached = priorityById.get(card.id);
    if (cached !== undefined) return cached;
    const subRank = SUBJECT_PRIORITY_RANK[card.subjectId] ?? 9;
    const th = card.theoryId ? theoriesById?.get(card.theoryId) : undefined;
    const baseRankWeight =
      th?.priorityRank === 'S'
        ? 0
        : th?.priorityRank === 'A'
        ? 1
        : th?.priorityRank === 'B'
        ? 2
        : card.sourceExam?.includes('最重要') || hasSRankTag(card.tag)
        ? 0
        : 2;
    const chapterBias =
      card.subjectId === 'resident'
        ? isResidentCh3AnkiCard(card, th)
          ? -2
          : isResidentCh1AnkiCard(card, th)
          ? 4
          : 0
        : 0;
    const score = subRank * 10 + baseRankWeight + chapterBias;
    priorityById.set(card.id, score);
    return score;
  };

  // 1. Overdue cards: precompute overdueDays & priority once before sorting
  if (overdueCards.length > 1) {
    const overdueDaysById = new Map<string, number>();
    for (let i = 0; i < overdueCards.length; i++) {
      const c = overdueCards[i];
      overdueDaysById.set(c.id, Math.max(1, diffJstDays(getCardDueJstDate(c), todayStr)));
      getPriorityScore(c);
    }
    overdueCards.sort((a, b) => {
      const aOverdueDays = overdueDaysById.get(a.id) || 1;
      const bOverdueDays = overdueDaysById.get(b.id) || 1;
      const aScore = aOverdueDays * 4 - (priorityById.get(a.id) || 0);
      const bScore = bOverdueDays * 4 - (priorityById.get(b.id) || 0);
      if (bScore !== aScore) return bScore - aScore;
      if (aOverdueDays !== bOverdueDays) return bOverdueDays - aOverdueDays;
      return (b.lapses || 0) - (a.lapses || 0);
    });
  }

  // 2. Due today cards: subject priority + rank + higher lapses + curriculum order
  if (dueTodayCards.length > 1) {
    dueTodayCards.sort((a, b) => {
      const pDiff = getPriorityScore(a) - getPriorityScore(b);
      if (pDiff !== 0) return pDiff;
      const lapseDiff = (b.lapses || 0) - (a.lapses || 0);
      if (lapseDiff !== 0) return lapseDiff;
      const cDiff = getCurriculumOrderRank(a) - getCurriculumOrderRank(b);
      if (cDiff !== 0) return cDiff;
      const aId = a.id || '';
      const bId = b.id || '';
      return aId < bId ? -1 : aId > bId ? 1 : 0;
    });
  }

  // 3. Learning / Relearning due now: earliest dueAt first
  if (learningDueCards.length > 1) {
    learningDueCards.sort((a, b) => getCardDueEpochMs(a) - getCardDueEpochMs(b));
  }
  if (learningWaitingCards.length > 1) {
    learningWaitingCards.sort((a, b) => getCardDueEpochMs(a) - getCardDueEpochMs(b));
  }

  // 4. New cards capped by global + per-subject daily new quota
  if (newPool.length > 1) {
    newPool.sort((a, b) => {
      const pDiff = getPriorityScore(a) - getPriorityScore(b);
      if (pDiff !== 0) return pDiff;
      const cDiff = getCurriculumOrderRank(a) - getCurriculumOrderRank(b);
      if (cDiff !== 0) return cDiff;
      const aId = a.id || '';
      const bId = b.id || '';
      return aId < bId ? -1 : aId > bId ? 1 : 0;
    });
  }

  const baseGlobalRem = settings.pauseNewCards
    ? 0
    : Math.max(0, settings.globalDailyNewLimit - todayNewUsedGlobal);

  // Review priority mode suppresses new cards only when backlog exists, never hides overdue
  const backlogCount = overdueCards.length + dueTodayCards.length;
  const effectiveGlobalRem =
    settings.reviewPriorityMode && backlogCount >= 15 ? 0 : baseGlobalRem;

  const newIncludedCards: AnkiCard[] = [];
  const pickedBySub: Record<SubjectId, number> = {
    resident: 0,
    liquor: 0,
    bookkeeping: 0,
    financial: 0,
  };

  for (const card of newPool) {
    if (newIncludedCards.length >= effectiveGlobalRem) break;
    const subCfg = settings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
    const subUsed = todayNewUsedBySubject[card.subjectId] + pickedBySub[card.subjectId];
    if (subUsed >= subCfg.dailyNewLimit) continue;
    newIncludedCards.push(card);
    pickedBySub[card.subjectId] += 1;
  }

  // Strict ordering: 1. Overdue -> 2. Due today -> 3. Learning/Relearning -> 4. New cards
  const queue = [...overdueCards, ...dueTodayCards, ...learningDueCards, ...newIncludedCards];

  const overloadActive = overdueCards.length >= 20 || backlogCount >= 40;
  const overloadWarning = overloadActive
    ? {
        active: true,
        overdueCount: overdueCards.length,
        dueCount: backlogCount,
        message: `期限超過が ${overdueCards.length} 枚（復習合計 ${backlogCount} 枚）溜まっています。既存復習の消化を優先するため、新規カード追加の一時停止または上限引き下げを推奨します（期限超過カードは非表示にせず全て出題対象に含めています）。`,
      }
    : null;

  return {
    queue,
    overdueCards,
    dueTodayCards,
    learningDueCards,
    learningWaitingCards,
    newIncludedCards,
    newPoolTotal: newPool.length,
    futureExcludedCount,
    todayNewUsedGlobal,
    todayNewRemainingGlobal: effectiveGlobalRem,
    todayNewUsedBySubject,
    overloadWarning,
  };
}

export function estimateRetentionWorkloadMultiplier(fromRetention: number, toRetention: number): number {
  const safeFrom = clamp(fromRetention, FSRS_MIN_RETENTION, FSRS_MAX_RETENTION);
  const safeTo = clamp(toRetention, FSRS_MIN_RETENTION, FSRS_MAX_RETENTION);
  // Official FSRS inverse-interval scale: ln(R) ratio approximates review frequency change
  const invFrom = Math.abs(Math.log(safeFrom));
  const invTo = Math.abs(Math.log(safeTo));
  if (invTo <= 0) return 1;
  return Number((invFrom / invTo).toFixed(2));
}

export function rescheduleCardsWithFsrsBackupSafe(params: {
  cards: AnkiCard[];
  reviewLogs: AnkiReviewLog[];
  settings: FsrsSettings;
  now?: Date;
}): {
  updatedCards: AnkiCard[];
  replayedByLogsCount: number;
  prospectiveUpdatedCount: number;
  preservedNewCount: number;
} {
  const { cards, reviewLogs, settings, now = new Date() } = params;
  const todayJst = getJSTDateString(now);

  // Group non-cram Anki review logs by cardId ascending
  const logsByCard = new Map<string, AnkiReviewLog[]>();
  reviewLogs.forEach((log) => {
    if (log.isCram || log.itemKind !== 'anki') return;
    const arr = logsByCard.get(log.cardId) || [];
    arr.push(log);
    logsByCard.set(log.cardId, arr);
  });

  let replayedByLogsCount = 0;
  let prospectiveUpdatedCount = 0;
  let preservedNewCount = 0;

  const updatedCards = cards.map((card) => {
    if (card.isDeleted) return card;
    const cls = classifyFsrsCardState(card);
    if (cls === 'new') {
      preservedNewCount += 1;
      return card;
    }

    const subjectCfg = settings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
    const scheduler = createFsrs7Scheduler(subjectCfg, false);
    const cardLogs = (logsByCard.get(card.id) || []).sort((a, b) => a.reviewedAtMs - b.reviewedAtMs);

    if (cardLogs.length > 0) {
      const rescheduler = new Reschedule(scheduler);
      const history = cardLogs.map((l) => ({
        rating: l.ratingNum as Grade,
        reviewTime: new Date(l.reviewedAtMs),
      }));
      const res = rescheduler.reschedule({
        initialCard: scheduler.newCard({ cardId: card.id, now: new Date(cardLogs[0].reviewedAtMs) }),
        history,
      });
      const next = res.card;
      const isIntraday = next.state === State.Learning || next.state === State.Relearning;
      const roundedDays = isIntraday ? 0 : Math.max(1, Math.round(next.scheduledDays));
      const baseJst = getJSTDateString(next.lastReviewAt || now);
      const dueJstDate = isIntraday ? getJSTDateString(next.dueAt) : addDaysJST(baseJst, roundedDays);
      replayedByLogsCount += 1;

      return {
        ...card,
        fsrs: {
          model: 'FSRS-7' as const,
          state: next.state as FSRSStateNumber,
          stability: Number(next.stability.toFixed(6)),
          stabilityFast: Number(next.stabilityFast.toFixed(6)),
          difficulty: Number(next.difficulty.toFixed(6)),
          reps: next.reps,
          lapses: next.lapses,
          learningStep: next.learningStep,
          scheduledDays: Number(next.scheduledDays.toFixed(4)),
          dueIso: next.dueAt.toISOString(),
          dueJstDate,
          lastReviewIso: next.lastReviewAt ? next.lastReviewAt.toISOString() : null,
          desiredRetentionUsed: subjectCfg.desiredRetention,
          weightsVersion: subjectCfg.weightsSource === 'custom' ? 'fsrs-7-custom' : FSRS7_WEIGHTS_VERSION,
        },
        intervalDays: roundedDays,
        repetitions: next.reps,
        lapses: next.lapses,
        nextReviewDate: dueJstDate,
        dueAt: isIntraday ? next.dueAt.getTime() : 0,
        relearning: next.state === State.Relearning,
        learningStep: isIntraday ? Math.min(1, next.learningStep) : 2,
        updatedAt: now.getTime(),
      };
    }

    // Card has existing state (FSRS or legacy) without revlog history: compute new interval from S & D via FSRS7Algorithm
    const fsrsInput = toTsFsrsCardInput(card, now);
    if (fsrsInput.state === State.Review && fsrsInput.stability > 0) {
      const { weights } = sanitizeFsrsWeights(subjectCfg.weights);
      const algo = new FSRS7Algorithm(weights, FSRS7_MODEL_BOUNDS);
      const nextDaysRaw = algo.next_interval(
        {
          stability: fsrsInput.stability,
          stabilityFast: fsrsInput.stabilityFast || fsrsInput.stability,
          difficulty: clamp(fsrsInput.difficulty || 5, FSRS7_MODEL_BOUNDS.dMin, FSRS7_MODEL_BOUNDS.dMax),
        },
        subjectCfg.desiredRetention
      );
      const roundedDays = clamp(Math.round(nextDaysRaw), 1, subjectCfg.maximumInterval);
      const baseJst = card.lastReviewedDate || todayJst;
      const dueJstDate = addDaysJST(baseJst, roundedDays);
      const dueDateObj = parseJstDateToUtcDate(dueJstDate, 12);
      prospectiveUpdatedCount += 1;

      return {
        ...card,
        fsrs: {
          model: 'FSRS-7' as const,
          state: State.Review as FSRSStateNumber,
          stability: fsrsInput.stability,
          stabilityFast: fsrsInput.stabilityFast || fsrsInput.stability,
          difficulty: clamp(fsrsInput.difficulty || 5, FSRS7_MODEL_BOUNDS.dMin, FSRS7_MODEL_BOUNDS.dMax),
          reps: fsrsInput.reps,
          lapses: fsrsInput.lapses,
          learningStep: 0,
          scheduledDays: roundedDays,
          dueIso: dueDateObj.toISOString(),
          dueJstDate,
          lastReviewIso: fsrsInput.lastReviewAt ? fsrsInput.lastReviewAt.toISOString() : null,
          desiredRetentionUsed: subjectCfg.desiredRetention,
          weightsVersion: subjectCfg.weightsSource === 'custom' ? 'fsrs-7-custom' : FSRS7_WEIGHTS_VERSION,
        },
        intervalDays: roundedDays,
        nextReviewDate: dueJstDate,
        updatedAt: now.getTime(),
      };
    }

    return card;
  });

  return {
    updatedCards,
    replayedByLogsCount,
    prospectiveUpdatedCount,
    preservedNewCount,
  };
}

export interface FsrsDashboardMetrics {
  today: {
    overdue: number;
    dueToday: number;
    learningDue: number;
    learningWaiting: number;
    newAvailable: number;
    newUsedToday: number;
    completedToday: number;
    totalMinutesToday: number;
    futureExcluded: number;
  };
  overall: {
    totalActive: number;
    newCount: number;
    learningCount: number;
    reviewCount: number;
    relearningCount: number;
    avgDifficulty: number | null;
    avgStability: number | null;
    avgPredictedRetention: number | null; // FSRS R
    observedRecallRate: number | null; // Actual (Hard+Good+Easy)/Total
    observedLogCount: number;
    ratingDistribution: Record<AnkiRating, number>;
    difficultyHistogram: Array<{ label: string; count: number }>;
    intervalDistribution: Array<{ label: string; count: number }>;
    leeches: Array<{
      id: string;
      subjectId: SubjectId;
      deckName: string;
      front: string;
      lapses: number;
      difficulty: number | null;
      stability: number | null;
    }>;
  };
  bySubject: Record<
    SubjectId,
    {
      total: number;
      newCount: number;
      dueNow: number;
      avgDifficulty: number | null;
      avgStability: number | null;
      avgPredictedRetention: number | null;
      observedRecallRate: number | null;
      observedLogCount: number;
      leechCount: number;
    }
  >;
  forecast7Days: Array<{
    date: string;
    label: string;
    existingDue: number;
    projectedTotal: number;
    bySubject: Record<SubjectId, number>;
    estimatedMinutes: number;
  }>;
  forecast30Days: Array<{
    date: string;
    label: string;
    existingDue: number;
    projectedTotal: number;
    estimatedMinutes: number;
  }>;
  newCardLoadSimulations: Array<{
    newPerDay: number;
    avgDailyReviews30d: number;
    estimatedMinutesPerDay: number;
  }>;
}

export function computeFsrsDashboardMetrics(params: {
  cards: AnkiCard[];
  reviewLogs: AnkiReviewLog[];
  settings: FsrsSettings;
  queueBreakdown: FsrsQueueBreakdown;
  now?: Date;
}): FsrsDashboardMetrics {
  const { cards, reviewLogs, settings, queueBreakdown, now = new Date() } = params;
  const todayStr = getJSTDateString(now);
  const activeCards = cards.filter((c) => !c.isDeleted);
  const nonCramLogs = reviewLogs.filter((l) => !l.isCram);
  const todayLogs = nonCramLogs.filter((l) => l.jstDate === todayStr);

  const totalMinutesToday =
    Math.round((todayLogs.reduce((sum, l) => sum + (l.reviewDurationMs || 0), 0) / 60_000) * 10) / 10;

  let newCount = 0;
  let learningCount = 0;
  let reviewCount = 0;
  let relearningCount = 0;

  const diffs: number[] = [];
  const stabilities: number[] = [];
  const predictedRs: number[] = [];

  const diffBuckets = [0, 0, 0, 0, 0]; // [1-3, 3-5, 5-7, 7-8.5, 8.5-10]
  const ivlBuckets = [0, 0, 0, 0, 0, 0]; // [<1d, 1-3d, 4-7d, 8-21d, 22-60d, 61d+]
  const leeches: FsrsDashboardMetrics['overall']['leeches'] = [];

  const subjects: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
  const subStatsMap = {} as FsrsDashboardMetrics['bySubject'];
  const subAcc = new Map<
    SubjectId,
    { diffs: number[]; stabs: number[]; rs: number[]; leeches: number; total: number; newC: number; dueC: number }
  >();
  subjects.forEach((s) =>
    subAcc.set(s, { diffs: [], stabs: [], rs: [], leeches: 0, total: 0, newC: 0, dueC: 0 })
  );

  const queueIds = new Set(queueBreakdown.queue.map((c) => c.id));

  activeCards.forEach((card) => {
    const cls = classifyFsrsCardState(card);
    const subCfg = settings.perSubject[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
    const sa = subAcc.get(card.subjectId)!;
    sa.total += 1;
    if (queueIds.has(card.id)) sa.dueC += 1;

    if (cls === 'new') {
      newCount += 1;
      sa.newC += 1;
      return;
    }
    if (cls === 'learning') learningCount += 1;
    else if (cls === 'relearning') relearningCount += 1;
    else reviewCount += 1;

    const fsrsInput = toTsFsrsCardInput(card, now);
    const d = fsrsInput.difficulty > 0 ? fsrsInput.difficulty : null;
    const s = fsrsInput.stability > 0 ? fsrsInput.stability : null;
    const r = computeCardRetrievability(card, subCfg, now);

    if (d !== null) {
      diffs.push(d);
      sa.diffs.push(d);
      if (d < 3) diffBuckets[0] += 1;
      else if (d < 5) diffBuckets[1] += 1;
      else if (d < 7) diffBuckets[2] += 1;
      else if (d < 8.5) diffBuckets[3] += 1;
      else diffBuckets[4] += 1;
    }
    if (s !== null) {
      stabilities.push(s);
      sa.stabs.push(s);
    }
    if (r !== null) {
      predictedRs.push(r);
      sa.rs.push(r);
    }

    const ivl = cls === 'learning' || cls === 'relearning' ? 0 : Math.max(1, card.intervalDays || 1);
    if (ivl < 1) ivlBuckets[0] += 1;
    else if (ivl <= 3) ivlBuckets[1] += 1;
    else if (ivl <= 7) ivlBuckets[2] += 1;
    else if (ivl <= 21) ivlBuckets[3] += 1;
    else if (ivl <= 60) ivlBuckets[4] += 1;
    else ivlBuckets[5] += 1;

    const lapses = card.lapses || 0;
    if (lapses >= 4 || (d !== null && d >= 8.5 && lapses >= 2)) {
      sa.leeches += 1;
      leeches.push({
        id: card.id,
        subjectId: card.subjectId,
        deckName: card.deckName,
        front: card.front,
        lapses,
        difficulty: d !== null ? Number(d.toFixed(2)) : null,
        stability: s !== null ? Number(s.toFixed(1)) : null,
      });
    }
  });

  leeches.sort((a, b) => b.lapses - a.lapses || (b.difficulty || 0) - (a.difficulty || 0));

  const ratingDistribution: Record<AnkiRating, number> = {
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  };
  nonCramLogs.forEach((l) => {
    if (ratingDistribution[l.rating] !== undefined) {
      ratingDistribution[l.rating] += 1;
    }
  });

  const avg = (arr: number[]) =>
    arr.length > 0 ? Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3)) : null;

  const passCount = ratingDistribution.hard + ratingDistribution.good + ratingDistribution.easy;
  const observedRecallRate =
    nonCramLogs.length > 0 ? Number((passCount / nonCramLogs.length).toFixed(3)) : null;

  subjects.forEach((subId) => {
    const sa = subAcc.get(subId)!;
    const subLogs = nonCramLogs.filter((l) => l.subjectId === subId);
    const subPass = subLogs.filter((l) => l.rating !== 'again').length;
    subStatsMap[subId] = {
      total: sa.total,
      newCount: sa.newC,
      dueNow: sa.dueC,
      avgDifficulty: avg(sa.diffs),
      avgStability: avg(sa.stabs),
      avgPredictedRetention: avg(sa.rs),
      observedRecallRate: subLogs.length > 0 ? Number((subPass / subLogs.length).toFixed(3)) : null,
      observedLogCount: subLogs.length,
      leechCount: sa.leeches,
    };
  });

  // Average minutes/card from actual reviewDurationMs logs (fallback 0.65m/card if no logs)
  const loggedDurations = nonCramLogs.map((l) => l.reviewDurationMs).filter((ms) => ms > 500 && ms < 600_000);
  const avgSecPerCard =
    loggedDurations.length > 0
      ? loggedDurations.reduce((a, b) => a + b, 0) / loggedDurations.length / 1000
      : 35;

  // Build 30-day forward workload projection (existing due schedule + steady new-card carry-over estimate)
  const existingDueByDayAndSub = new Map<string, Record<SubjectId, number>>();
  for (let d = 0; d < 30; d++) {
    const ds = addDaysJST(todayStr, d);
    existingDueByDayAndSub.set(ds, { resident: 0, liquor: 0, bookkeeping: 0, financial: 0 });
  }

  activeCards.forEach((card) => {
    const cls = classifyFsrsCardState(card);
    if (cls === 'new') return;
    const dueJst = getCardDueJstDate(card);
    const targetDay = dueJst <= todayStr ? todayStr : dueJst;
    const bucket = existingDueByDayAndSub.get(targetDay);
    if (bucket) {
      bucket[card.subjectId] += 1;
    }
  });

  const simulateNewDailyCarryover = (dayOffset: number, dailyNew: number): number => {
    if (dailyNew <= 0 || dayOffset === 0) return 0;
    // Approximate FSRS-7 early review wave across 30 days (graduating ~4d, ~10d, ~22d + again retries)
    let extra = 0;
    if (dayOffset >= 1) extra += dailyNew * 0.25; // early learning/again follow-ups
    if (dayOffset >= 4) extra += dailyNew * 0.45; // 1st review wave
    if (dayOffset >= 11) extra += dailyNew * 0.35; // 2nd review wave
    if (dayOffset >= 24) extra += dailyNew * 0.25; // 3rd review wave
    return Math.round(extra);
  };

  const activeNewPerDay = settings.pauseNewCards
    ? 0
    : Math.min(queueBreakdown.newPoolTotal > 0 ? settings.globalDailyNewLimit : 0, settings.globalDailyNewLimit);

  const forecast30Days: FsrsDashboardMetrics['forecast30Days'] = [];
  const forecast7Days: FsrsDashboardMetrics['forecast7Days'] = [];

  for (let d = 0; d < 30; d++) {
    const ds = addDaysJST(todayStr, d);
    const bySub = existingDueByDayAndSub.get(ds) || {
      resident: 0,
      liquor: 0,
      bookkeeping: 0,
      financial: 0,
    };
    const existingDue = bySub.resident + bySub.liquor + bySub.bookkeeping + bySub.financial;
    const newPlannedToday = d === 0 ? queueBreakdown.newIncludedCards.length : Math.min(activeNewPerDay, Math.max(0, queueBreakdown.newPoolTotal - d * activeNewPerDay));
    const projectedTotal = existingDue + newPlannedToday + simulateNewDailyCarryover(d, activeNewPerDay);
    const estimatedMinutes = Math.round(((projectedTotal * avgSecPerCard) / 60) * 10) / 10;

    const label = d === 0 ? '今日' : `${ds.slice(5).replace('-', '/')}`;
    forecast30Days.push({
      date: ds,
      label,
      existingDue,
      projectedTotal,
      estimatedMinutes,
    });
    if (d < 7) {
      forecast7Days.push({
        date: ds,
        label,
        existingDue,
        projectedTotal,
        bySubject: bySub,
        estimatedMinutes,
      });
    }
  }

  const newCardLoadSimulations = [0, 15, 30].map((rate) => {
    let sum30 = 0;
    for (let d = 0; d < 30; d++) {
      const ds = addDaysJST(todayStr, d);
      const bySub = existingDueByDayAndSub.get(ds);
      const ex = bySub ? bySub.resident + bySub.liquor + bySub.bookkeeping + bySub.financial : 0;
      sum30 += ex + rate + simulateNewDailyCarryover(d, rate);
    }
    const avgDaily = Math.round(sum30 / 30);
    return {
      newPerDay: rate,
      avgDailyReviews30d: avgDaily,
      estimatedMinutesPerDay: Math.round(((avgDaily * avgSecPerCard) / 60) * 10) / 10,
    };
  });

  return {
    today: {
      overdue: queueBreakdown.overdueCards.length,
      dueToday: queueBreakdown.dueTodayCards.length,
      learningDue: queueBreakdown.learningDueCards.length,
      learningWaiting: queueBreakdown.learningWaitingCards.length,
      newAvailable: queueBreakdown.newIncludedCards.length,
      newUsedToday: queueBreakdown.todayNewUsedGlobal,
      completedToday: todayLogs.length,
      totalMinutesToday,
      futureExcluded: queueBreakdown.futureExcludedCount,
    },
    overall: {
      totalActive: activeCards.length,
      newCount,
      learningCount,
      reviewCount,
      relearningCount,
      avgDifficulty: avg(diffs),
      avgStability: avg(stabilities),
      avgPredictedRetention: avg(predictedRs),
      observedRecallRate,
      observedLogCount: nonCramLogs.length,
      ratingDistribution,
      difficultyHistogram: [
        { label: 'D 1-3 (易)', count: diffBuckets[0] },
        { label: 'D 3-5 (やや易)', count: diffBuckets[1] },
        { label: 'D 5-7 (標準)', count: diffBuckets[2] },
        { label: 'D 7-8.5 (難)', count: diffBuckets[3] },
        { label: 'D 8.5-10 (最難)', count: diffBuckets[4] },
      ],
      intervalDistribution: [
        { label: '<1日', count: ivlBuckets[0] },
        { label: '1〜3日', count: ivlBuckets[1] },
        { label: '4〜7日', count: ivlBuckets[2] },
        { label: '8〜21日', count: ivlBuckets[3] },
        { label: '22〜60日', count: ivlBuckets[4] },
        { label: '61日+', count: ivlBuckets[5] },
      ],
      leeches,
    },
    bySubject: subStatsMap,
    forecast7Days,
    forecast30Days,
    newCardLoadSimulations,
  };
}

export function exportReviewLogsToFsrsCsv(logs: AnkiReviewLog[]): string {
  const header = 'card_id,review_time,review_rating,review_state,review_duration';
  const rows = logs
    .filter((l) => !l.isCram)
    .sort((a, b) => a.reviewedAtMs - b.reviewedAtMs)
    .map((l) =>
      [
        `"${String(l.cardId).replace(/"/g, '""')}"`,
        l.reviewedAtMs,
        l.ratingNum,
        l.beforeState.state,
        Math.round(l.reviewDurationMs || 0),
      ].join(',')
    );
  return [header, ...rows].join('\n');
}

export interface CardQualityReport {
  isAtomicOk: boolean;
  warnings: Array<{
    code: 'multi_fact' | 'ambiguous_front' | 'duplicate_candidate';
    severity: 'warn' | 'info';
    title: string;
    detail: string;
  }>;
  splitSuggestions: Array<{ front: string; back: string }>;
  duplicateMatches: Array<{ id: string; deckName: string; front: string; similarity: number }>;
}

function normalizeForSimilarity(s: string): string {
  return String(s || '')
    .toLowerCase()
    .replace(/[\s　・、。,.!！?？「」『』（）()【】\[\]：:]/g, '')
    .trim();
}

function diceSimilarity(a: string, b: string): number {
  const na = normalizeForSimilarity(a);
  const nb = normalizeForSimilarity(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  if (na.length < 2 || nb.length < 2) return 0;
  const bigramsA = new Map<string, number>();
  for (let i = 0; i < na.length - 1; i++) {
    const bg = na.slice(i, i + 2);
    bigramsA.set(bg, (bigramsA.get(bg) || 0) + 1);
  }
  let intersection = 0;
  for (let i = 0; i < nb.length - 1; i++) {
    const bg = nb.slice(i, i + 2);
    const cnt = bigramsA.get(bg) || 0;
    if (cnt > 0) {
      intersection += 1;
      bigramsA.set(bg, cnt - 1);
    }
  }
  return (2 * intersection) / (na.length - 1 + (nb.length - 1));
}

export function analyzeCardQuality(params: {
  front: string;
  back: string;
  editingCardId?: string;
  existingCards: AnkiCard[];
}): CardQualityReport {
  const { front, back, editingCardId, existingCards } = params;
  const warnings: CardQualityReport['warnings'] = [];
  const splitSuggestions: CardQualityReport['splitSuggestions'] = [];

  const trimmedFront = (front || '').trim();
  const trimmedBack = (back || '').trim();
  const backLines = trimmedBack
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const bulletCount = (trimmedBack.match(/[①②③④⑤⑥⑦]|^[・\-*]\s/gm) || []).length;

  // 1. Single-fact atomicity check (does NOT delete or force split)
  if (trimmedBack.length >= 260 || bulletCount >= 3 || backLines.length >= 5) {
    warnings.push({
      code: 'multi_fact',
      severity: 'warn',
      title: '1カード1論点の原則（情報過多の検出）',
      detail: `裏面が ${trimmedBack.length}文字 / ${backLines.length}行 あります。記憶の干渉を防ぎ想起速度を上げるため、要件・例外・数値ごとに分割することをおすすめします。`,
    });

    const splitChunks = backLines.length >= 2 ? backLines : trimmedBack.split(/(?=[①②③④⑤])/).filter((x) => x.trim().length > 0);
    splitChunks.slice(0, 4).forEach((chunk, idx) => {
      splitSuggestions.push({
        front: `${trimmedFront}（論点 ${idx + 1}）`,
        back: chunk.trim(),
      });
    });
  }

  // 2. Ambiguous front check
  if (trimmedFront.length > 0 && trimmedFront.length < 12) {
    warnings.push({
      code: 'ambiguous_front',
      severity: 'warn',
      title: '問いが短く曖昧な可能性があります',
      detail: '「何が問われているか（要件 / 数値 / 趣旨 / 例外）」を問題文に明記すると、想起のブレを防げます。',
    });
  }

  // 3. Duplicate / near-duplicate detection
  const duplicateMatches: CardQualityReport['duplicateMatches'] = [];
  if (trimmedFront.length >= 4) {
    existingCards
      .filter((c) => !c.isDeleted && c.id !== editingCardId)
      .forEach((c) => {
        const sim = diceSimilarity(trimmedFront, c.front);
        if (sim >= 0.72) {
          duplicateMatches.push({
            id: c.id,
            deckName: c.deckName,
            front: c.front,
            similarity: Number(sim.toFixed(2)),
          });
        }
      });
    duplicateMatches.sort((a, b) => b.similarity - a.similarity);
    if (duplicateMatches.length > 0) {
      warnings.push({
        code: 'duplicate_candidate',
        severity: 'warn',
        title: `類似・重複カード候補が ${duplicateMatches.length} 件あります`,
        detail: `最も近い問題: 「${duplicateMatches[0].front.slice(0, 40)}」(${Math.round(
          duplicateMatches[0].similarity * 100
        )}%一致)`,
      });
    }
  }

  return {
    isAtomicOk: warnings.length === 0,
    warnings,
    splitSuggestions,
    duplicateMatches: duplicateMatches.slice(0, 3),
  };
}

export { Rating, State, FSRS7_DEFAULT_WEIGHTS, fsrs7Curve };
