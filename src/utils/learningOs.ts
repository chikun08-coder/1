import {
  CalculationItem,
  CalculationLog,
  CalcSpeedPhase,
  CalcSpeedProgressionState,
  DailyPriorityActionItem,
  MistakeCauseId,
  MistakeLinkedTarget,
  MistakeNoteRecord,
  MistakeNoteSourceKind,
  ResidentPastExamDetail,
  SubjectId,
  TheoryDiffResult,
  TheoryDiffSegment,
  TheoryFiveStageId,
  TheoryFiveStageProgress,
  TheoryFiveStageRecord,
  TheoryItem,
  ThreeDayRetentionSchedule,
  ThreeDaySlotId,
  ThreeDaySlotRecord,
  UserExamReflection,
} from '../types';
export type { DailyPriorityActionItem } from '../types';
import { addDaysJST, diffDaysBetweenJST, getJSTDateString } from './date';
import { MISTAKE_CAUSE_META } from './adventureOs';
import { getPersonTimeBudgetMap, normalizeTaxpayerName } from '../data/residentPastExams';
import {
  isResidentCh1MaintenanceTheory,
  isResidentCh3MainTheory,
} from './theoryPriority';

// ============================================================================
// ■1. 理論の5段階暗記管理
// ============================================================================

export interface TheoryStageMeta {
  id: TheoryFiveStageId;
  stepNum: number;
  shortLabel: string;
  label: string;
  criteriaDesc: string;
}

export const THEORY_FIVE_STAGE_META: TheoryStageMeta[] = [
  {
    id: 'understanding',
    stepNum: 1,
    shortLabel: '①趣旨理解',
    label: '① 趣旨・制度の理解',
    criteriaDesc: 'AI理解チェック合格または趣旨・制度確認テストで理解を確認',
  },
  {
    id: 'pillar',
    stepNum: 2,
    shortLabel: '②柱暗記',
    label: '② 柱単位の暗記',
    criteriaDesc: '全ての柱で自己想起チェック（◎習得済）または柱構成テスト合格',
  },
  {
    id: 'cumulative',
    stepNum: 3,
    shortLabel: '③累積暗記',
    label: '③ 前の柱に戻りながら累積暗記',
    criteriaDesc: '累積トレーニング（柱1→1・2→…全柱）で80%以上再現して完走',
  },
  {
    id: 'blank_recall',
    stepNum: 4,
    shortLabel: '④白紙想起',
    label: '④ テキストなしでの白紙想起',
    criteriaDesc: '原文非表示で音声/入力/AI採点Lv.4以上（80%超）を達成',
  },
  {
    id: 'application',
    stepNum: 5,
    shortLabel: '⑤事例適用',
    label: '⑤ 事例への適用・答案再現',
    criteriaDesc: 'Lv.5制限時間答案または計算⇔理論の処理根拠チェックを合格',
  },
];

function createEmptyStageRecord(): TheoryFiveStageRecord {
  return {
    completed: false,
    attempts: 0,
  };
}

export function createInitialFiveStageProgress(theoryId: string): TheoryFiveStageProgress {
  return {
    theoryId,
    stages: {
      understanding: createEmptyStageRecord(),
      pillar: createEmptyStageRecord(),
      cumulative: createEmptyStageRecord(),
      blank_recall: createEmptyStageRecord(),
      application: createEmptyStageRecord(),
    },
    cumulativeMaxPillarIndex: 0,
    updatedAt: 0,
  };
}

/**
 * Resolves effective 5-stage progress strictly from ACTIVE recall/test records.
 * Passive viewing NEVER marks any stage complete.
 */
export function resolveTheoryFiveStageProgress(
  theory: TheoryItem,
  stored?: TheoryFiveStageProgress | null,
  vault?: Record<string, any>
): TheoryFiveStageProgress {
  const base = createInitialFiveStageProgress(theory.id);
  const srcStages = stored?.stages || base.stages;

  const mergedStages: Record<TheoryFiveStageId, TheoryFiveStageRecord> = {
    understanding: { ...createEmptyStageRecord(), ...(srcStages.understanding || {}) },
    pillar: { ...createEmptyStageRecord(), ...(srcStages.pillar || {}) },
    cumulative: { ...createEmptyStageRecord(), ...(srcStages.cumulative || {}) },
    blank_recall: { ...createEmptyStageRecord(), ...(srcStages.blank_recall || {}) },
    application: { ...createEmptyStageRecord(), ...(srcStages.application || {}) },
  };

  // Active evidence from existing pillar locks (only explicit user actions count!)
  const subs = extractTheoryPillars(theory);
  if (subs.length > 0 && !mergedStages.pillar.completed) {
    let masteredUserPillars = 0;
    subs.forEach((p) => {
      const pStat = theory.pillarStatuses?.[p.heading];
      const vEntry = vault?.[`${theory.id}::${p.heading}`];
      const chosen =
        vEntry && vEntry.isUserAction && (!pStat?.isUserAction || (vEntry.updatedAt || 0) >= (pStat.updatedAt || 0))
          ? vEntry
          : pStat;
      if (chosen?.isUserAction === true && chosen?.status === 'mastered') {
        masteredUserPillars++;
      }
    });
    if (masteredUserPillars === subs.length) {
      mergedStages.pillar = {
        ...mergedStages.pillar,
        completed: true,
        method: mergedStages.pillar.method || '全柱◎想起確認',
        attempts: Math.max(1, mergedStages.pillar.attempts),
      };
    }
  }

  // Active evidence from existing Lv.4 / Lv.5 practice logs (>= 80 score/reproductionRate)
  const logs = Array.isArray(theory.history) ? theory.history : [];
  const lv4Pass = logs.find(
    (l) => l.level >= 4 && Math.max(l.score || 0, l.reproductionRate || 0) >= 80
  );
  if (lv4Pass && !mergedStages.blank_recall.completed) {
    mergedStages.blank_recall = {
      ...mergedStages.blank_recall,
      completed: true,
      completedAt: lv4Pass.date,
      score: Math.max(lv4Pass.score || 0, lv4Pass.reproductionRate || 0),
      method: lv4Pass.source === 'ai' ? 'AI白紙採点' : '白紙想起テスト',
      attempts: Math.max(1, mergedStages.blank_recall.attempts),
    };
  }

  const lv5Pass = logs.find(
    (l) => l.level >= 5 && Math.max(l.score || 0, l.reproductionRate || 0) >= 80
  );
  if (lv5Pass && !mergedStages.application.completed) {
    mergedStages.application = {
      ...mergedStages.application,
      completed: true,
      completedAt: lv5Pass.date,
      score: Math.max(lv5Pass.score || 0, lv5Pass.reproductionRate || 0),
      method: 'Lv.5答案再現',
      attempts: Math.max(1, mergedStages.application.attempts),
    };
  }

  return {
    theoryId: theory.id,
    stages: mergedStages,
    cumulativeMaxPillarIndex: stored?.cumulativeMaxPillarIndex || 0,
    updatedAt: stored?.updatedAt || 0,
  };
}

export function countCompletedStages(progress: TheoryFiveStageProgress): number {
  return THEORY_FIVE_STAGE_META.filter((m) => progress.stages[m.id]?.completed).length;
}

export function recordTheoryStageAttempt(
  current: TheoryFiveStageProgress,
  stageId: TheoryFiveStageId,
  params: {
    passed: boolean;
    score?: number;
    method: string;
    cumulativeMaxPillarIndex?: number;
  }
): TheoryFiveStageProgress {
  const prev = current.stages[stageId] || createEmptyStageRecord();
  const nowIso = new Date().toISOString();
  const nextStage: TheoryFiveStageRecord = {
    ...prev,
    attempts: (prev.attempts || 0) + 1,
    lastAttemptAt: nowIso,
    score:
      typeof params.score === 'number'
        ? Math.max(prev.score || 0, Math.round(params.score))
        : prev.score,
    method: params.method || prev.method,
    completed: prev.completed || params.passed,
    completedAt: prev.completed ? prev.completedAt : params.passed ? nowIso : undefined,
  };

  return {
    ...current,
    stages: {
      ...current.stages,
      [stageId]: nextStage,
    },
    cumulativeMaxPillarIndex: Math.max(
      current.cumulativeMaxPillarIndex || 0,
      params.cumulativeMaxPillarIndex || 0
    ),
    updatedAt: Date.now(),
  };
}

// ============================================================================
// ■2. 柱抽出 ＆ 累積暗記ターゲット構築
// ============================================================================

export interface ExtractedTheoryPillar {
  index: number;
  num: string;
  heading: string;
  essence?: string;
  body: string;
  keyPoints: string[];
}

export function extractTheoryPillars(theory: TheoryItem): ExtractedTheoryPillar[] {
  const rawSubs = theory.parentSections
    ? theory.parentSections.flatMap((p) =>
        p.subSections.map((s) => ({
          ...s,
          parentHeading: p.heading,
        }))
      )
    : (theory.structuredSubSections || []).map((s) => ({ ...s, parentHeading: '' }));

  if (rawSubs.length > 0) {
    return rawSubs.map((s, idx) => ({
      index: idx,
      num: s.num || `(${idx + 1})`,
      heading: s.heading || `柱 ${idx + 1}`,
      essence: s.essence,
      body: s.body || '',
      keyPoints: Array.isArray(s.keyPoints) ? s.keyPoints : [],
    }));
  }

  if (Array.isArray(theory.lv2Outline) && theory.lv2Outline.length > 0) {
    return theory.lv2Outline.map((heading, idx) => ({
      index: idx,
      num: `(${idx + 1})`,
      heading,
      body: idx === 0 ? theory.lv4FullText || '' : '',
      keyPoints: idx === 0 ? theory.lv3KeyRequirements || [] : [],
    }));
  }

  return [
    {
      index: 0,
      num: '(1)',
      heading: theory.title,
      body: theory.lv4FullText || '',
      keyPoints: theory.lv3KeyRequirements || [],
    },
  ];
}

export type CumulativeLayerMode = 'title' | 'purpose' | 'pillars' | 'requirements' | 'full';

export function buildCumulativeTargetText(
  theory: TheoryItem,
  pillars: ExtractedTheoryPillar[],
  upToIndex: number,
  layer: CumulativeLayerMode
): string {
  const slice = pillars.slice(0, Math.min(pillars.length, upToIndex + 1));
  if (layer === 'title') {
    return `${theory.theoryNumber} ${theory.title}`;
  }
  if (layer === 'purpose') {
    const firstPurpose = slice.find(
      (p) => p.heading.includes('趣旨') || p.num.includes('趣旨')
    );
    if (firstPurpose) return `${firstPurpose.heading}\n${firstPurpose.body}`;
    return theory.lv1Hint || slice[0]?.essence || slice[0]?.body || theory.title;
  }
  if (layer === 'pillars') {
    return slice.map((p) => `${p.num} ${p.heading}`).join('\n');
  }
  if (layer === 'requirements') {
    const reqs = slice.flatMap((p) =>
      p.keyPoints.length > 0 ? p.keyPoints : [p.heading]
    );
    if (reqs.length > 0) return reqs.join('\n');
    return (theory.lv3KeyRequirements || []).join('\n') || slice.map((p) => p.heading).join('\n');
  }
  // 'full': 柱見出し＋本文（原文そのまま）
  return slice
    .map((p) => `${p.num} ${p.heading}\n${p.body}`)
    .join('\n\n')
    .trim();
}

// ============================================================================
// ■3. 3日間の定着管理（朝・夜 × 3日、未実施残し、3日経過だけの自動習得禁止）
// ============================================================================

export const THREE_DAY_SLOT_DEFINITIONS: Array<{
  slotId: ThreeDaySlotId;
  dayNumber: 1 | 2 | 3;
  meridiem: 'am' | 'pm';
  dayOffset: 0 | 1 | 2;
  label: string;
  shortLabel: string;
}> = [
  { slotId: 'day1_am', dayNumber: 1, meridiem: 'am', dayOffset: 0, label: '1日目・朝', shortLabel: '1朝' },
  { slotId: 'day1_pm', dayNumber: 1, meridiem: 'pm', dayOffset: 0, label: '1日目・夜', shortLabel: '1夜' },
  { slotId: 'day2_am', dayNumber: 2, meridiem: 'am', dayOffset: 1, label: '2日目・朝', shortLabel: '2朝' },
  { slotId: 'day2_pm', dayNumber: 2, meridiem: 'pm', dayOffset: 1, label: '2日目・夜', shortLabel: '2夜' },
  { slotId: 'day3_am', dayNumber: 3, meridiem: 'am', dayOffset: 2, label: '3日目・朝', shortLabel: '3朝' },
  { slotId: 'day3_pm', dayNumber: 3, meridiem: 'pm', dayOffset: 2, label: '3日目・夜', shortLabel: '3夜' },
];

export function getJSTHour(date: Date = new Date()): number {
  const ms = date.getTime();
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return new Date(safeMs + 9 * 60 * 60 * 1000).getUTCHours();
}

export function createThreeDaySchedule(
  theoryId: string,
  startDateStr: string = getJSTDateString()
): ThreeDayRetentionSchedule {
  const slots = {} as Record<ThreeDaySlotId, ThreeDaySlotRecord>;
  THREE_DAY_SLOT_DEFINITIONS.forEach((def) => {
    slots[def.slotId] = {
      slotId: def.slotId,
      dayNumber: def.dayNumber,
      meridiem: def.meridiem,
      scheduledDate: addDaysJST(startDateStr, def.dayOffset),
      completed: false,
    };
  });
  return {
    theoryId,
    startedDate: startDateStr,
    slots,
    status: 'active',
    updatedAt: Date.now(),
  };
}

export type ThreeDaySlotTimingState = 'completed' | 'missed' | 'due_now' | 'upcoming';

export function getThreeDaySlotTimingState(
  slot: ThreeDaySlotRecord,
  now: Date = new Date()
): ThreeDaySlotTimingState {
  if (slot.completed) return 'completed';
  const todayJst = getJSTDateString(now);
  const hourJst = getJSTHour(now);
  const dayDiff = diffDaysBetweenJST(slot.scheduledDate, todayJst);
  // dayDiff > 0 means today is AFTER scheduledDate
  if (dayDiff > 0) return 'missed';
  if (dayDiff === 0) {
    if (slot.meridiem === 'am' && hourJst >= 14) return 'missed';
    if (slot.meridiem === 'am') return 'due_now';
    if (slot.meridiem === 'pm' && hourJst >= 12) return 'due_now';
    return 'upcoming';
  }
  return 'upcoming';
}

/**
 * Strict retention evaluation:
 * NEVER auto-graduates solely because 3 days elapsed!
 * Requires >= 5 completed recall sessions (including at least one Day 3 recall)
 * AND average recall score >= 80% with Day 3 latest completed score >= 80%.
 */
export function evaluateThreeDayScheduleStatus(
  schedule: ThreeDayRetentionSchedule,
  now: Date = new Date()
): {
  status: ThreeDayRetentionSchedule['status'];
  completedCount: number;
  missedCount: number;
  dueNowCount: number;
  avgRecallScore: number | null;
  retentionRatePercent: number;
  summaryMessage: string;
} {
  const list = THREE_DAY_SLOT_DEFINITIONS.map((d) => schedule.slots[d.slotId]);
  let completedCount = 0;
  let missedCount = 0;
  let dueNowCount = 0;
  const scores: number[] = [];

  list.forEach((slot) => {
    const state = getThreeDaySlotTimingState(slot, now);
    if (state === 'completed') {
      completedCount++;
      if (typeof slot.recallScore === 'number') scores.push(slot.recallScore);
    } else if (state === 'missed') {
      missedCount++;
    } else if (state === 'due_now') {
      dueNowCount++;
    }
  });

  const avgRecallScore =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const day3Completed =
    (schedule.slots.day3_am.completed && (schedule.slots.day3_am.recallScore ?? 0) >= 80) ||
    (schedule.slots.day3_pm.completed && (schedule.slots.day3_pm.recallScore ?? 0) >= 80);

  const highScoreCount = list.filter(
    (s) => s.completed && (s.recallScore ?? 0) >= 80
  ).length;
  const retentionRatePercent = Math.round((highScoreCount / 6) * 100);

  const todayJst = getJSTDateString(now);
  const daysElapsed = diffDaysBetweenJST(schedule.startedDate, todayJst);

  let status: ThreeDayRetentionSchedule['status'] = 'active';
  let summaryMessage = `実施 ${completedCount}/6枠`;

  if (completedCount >= 5 && day3Completed && (avgRecallScore ?? 0) >= 80) {
    status = 'retained';
    summaryMessage = `3日間定着クリア（精度 ${avgRecallScore}%）`;
  } else if (missedCount > 0 || (daysElapsed >= 2 && (avgRecallScore ?? 100) < 80)) {
    status = 'needs_reinforcement';
    summaryMessage =
      missedCount > 0
        ? `未実施枠 ${missedCount}件（未完了として維持中・自動習得なし）`
        : `想起精度不足（平均${avgRecallScore ?? 0}%・要再想起）`;
  } else if (daysElapsed >= 3 && !day3Completed) {
    status = 'needs_reinforcement';
    summaryMessage = '3日経過も想起精度/3日目達成が未達のため未習得維持';
  }

  return {
    status,
    completedCount,
    missedCount,
    dueNowCount,
    avgRecallScore,
    retentionRatePercent,
    summaryMessage,
  };
}

export function recordThreeDaySlotRecall(
  schedule: ThreeDayRetentionSchedule,
  slotId: ThreeDaySlotId,
  recallScore: number,
  note?: string
): ThreeDayRetentionSchedule {
  const clamped = Math.max(0, Math.min(100, Math.round(recallScore)));
  const updatedSlots: Record<ThreeDaySlotId, ThreeDaySlotRecord> = {
    ...schedule.slots,
    [slotId]: {
      ...schedule.slots[slotId],
      completed: true,
      completedAt: new Date().toISOString(),
      recallScore: clamped,
      note: note?.trim() || schedule.slots[slotId]?.note,
    },
  };
  const nextSchedule: ThreeDayRetentionSchedule = {
    ...schedule,
    slots: updatedSlots,
    updatedAt: Date.now(),
  };
  const evalRes = evaluateThreeDayScheduleStatus(nextSchedule);
  return {
    ...nextSchedule,
    status: evalRes.status,
  };
}

// ============================================================================
// ■4. 理論音声入力・原文比較 Diff ＆ STT誤認識と暗記ミスの分離
// ============================================================================

/**
 * Common tax-law Japanese speech recognition homophone / kanji conversion pairs.
 * Used strictly for classification hints—NEVER modifies the stored original text.
 */
const TAX_STT_HOMOPHONE_GROUPS: string[][] = [
  ['所得', '書得', 'しょとく'],
  ['課税', '風', 'かぜい'],
  ['非課税', '日課税', 'ひかぜい'],
  ['控除', '工場', '公所', 'こうじょ'],
  ['徴収', '聴取', '長寿', 'ちょうしゅう'],
  ['特別徴収', '特別聴取'],
  ['普通徴収', '普通聴取'],
  ['納税', '濃税', '脳税', 'のうぜい'],
  ['申告', '進行', '新国', 'しんこく'],
  ['更正', '構成', '公正', '厚生', 'こうせい'],
  ['決定', '結定', 'けってい'],
  ['扶養', '不要', '富裕', 'ふよう'],
  ['寡婦', '下府', '華府', 'かふ'],
  ['ひとり親', '一人親', '独り親', 'ひとりおや'],
  ['配偶者', '配遇者', 'はいぐうしゃ'],
  ['雑損', '雑音', 'ざっそん'],
  ['雑所得', '雑書得'],
  ['損益通算', '損益通産', 'そんえきつうさん'],
  ['均等割', '均等割り', 'きんとうわり'],
  ['所得割', '所得割り', 'しょとくわり'],
  ['総所得金額', '総書得金額'],
  ['基礎控除', '基礎工場'],
  ['人的控除', '人的工場'],
  ['税額控除', '税額工場'],
  ['調整控除', '調整工場'],
  ['寄附金', '寄付金', 'きふきん'],
  ['酒税', '主税', 'しゅぜい'],
  ['移出', '遺失', '異質', 'いしゅつ'],
  ['製造場', '製造所', 'せいぞうじょう'],
  ['保税地域', '保税ちいき'],
  ['賦課', '付加', 'ふか'],
  ['条例', '条令', 'じょうれい'],
  ['減免', '言免', 'げんめん'],
  ['配当', '廃等', 'はいとう'],
  ['前年', '全念', 'ぜんねん'],
  ['現況', '原況', 'げんきょう'],
  ['市町村', '市町損', 'しちょうそん'],
  ['道府県', '道不県', 'どうふけん'],
  ['生計を一', '生計を1', 'せいけいをいつ'],
  ['居住', '挙住', 'きょじゅう'],
  ['住所', 'じゅうしょ'],
  ['要件', '様件', 'ようけん'],
  ['納税義務者', '濃税義務者'],
  ['特定', 'とくてい'],
  ['納付', '脳府', 'のうふ'],
  ['期限', 'きげん'],
  ['未納', 'みのう'],
  ['還付', '還附', 'かんぷ'],
  ['充当', '重当', 'じゅうとう'],
  ['延滞金', '演隊金', 'えんたいきん'],
  ['加算金', '火産金', 'かさんきん'],
  ['不申告', '不進行'],
  ['修正申告', '修正進行'],
  ['算入', '参入', 'さんにゅう'],
];

const KANJI_NUM_MAP: Record<string, string> = {
  '〇': '0', '一': '1', '二': '2', '三': '3', '四': '4',
  '五': '5', '六': '6', '七': '7', '八': '8', '九': '9',
};

function normalizeBaseText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/[「」『』（）()【】〔〕\[\]、。.,・：:；;　\s]+/g, '')
    .replace(/％/g, '%')
    .replace(/円/g, '円')
    .trim();
}

function normalizeForHomophoneCheck(input: string): string {
  let out = normalizeBaseText(input);
  // Normalize single kanji digits for voice reading equivalence (e.g., 一月一日 vs 1月1日)
  out = out.replace(/[〇一二三四五六七八九]/g, (m) => KANJI_NUM_MAP[m] || m);
  // Map all STT homophone variants to canonical token index
  TAX_STT_HOMOPHONE_GROUPS.forEach((group, idx) => {
    const token = `§H${idx}§`;
    group.forEach((variant) => {
      if (variant.length >= 2) {
        out = out.split(variant).join(token);
      }
    });
  });
  return out;
}

function splitClauses(text: string): string[] {
  return text
    .split(/[\n。]+/)
    .flatMap((line) => line.split(/(?<=、)/))
    .map((s) => s.replace(/[、。\s]+$/g, '').trim())
    .filter((s) => s.length >= 2);
}

function diceCoefficient(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const bigrams = new Map<string, number>();
  for (let i = 0; i < a.length - 1; i++) {
    const bg = a.slice(i, i + 2);
    bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
  }
  let hits = 0;
  for (let i = 0; i < b.length - 1; i++) {
    const bg = b.slice(i, i + 2);
    const cnt = bigrams.get(bg) || 0;
    if (cnt > 0) {
      bigrams.set(bg, cnt - 1);
      hits++;
    }
  }
  return (2 * hits) / (a.length - 1 + b.length - 1);
}

export function diffTheoryRecall(expectedRaw: string, actualRaw: string): TheoryDiffResult {
  const expectedClauses = splitClauses(expectedRaw);
  const actualClauses = splitClauses(actualRaw);

  if (expectedClauses.length === 0) {
    return {
      accuracyPercent: 0,
      verbatimAccuracyPercent: 0,
      matchedCount: 0,
      missingCount: 0,
      wrongCount: 0,
      orderMismatchCount: 0,
      sttHomophoneCount: 0,
      segments: [],
      missingPhrases: [],
      sttSuspectedPhrases: [],
    };
  }

  const usedActualIndices = new Set<number>();
  const matchedOrderPairs: Array<{ expIdx: number; actIdx: number }> = [];
  const segments: TheoryDiffSegment[] = [];
  const missingPhrases: string[] = [];
  const sttSuspectedPhrases: Array<{ expected: string; actual: string }> = [];

  let matchedCount = 0;
  let missingCount = 0;
  let wrongCount = 0;
  let orderMismatchCount = 0;
  let sttHomophoneCount = 0;

  expectedClauses.forEach((expClause, expIdx) => {
    const expNorm = normalizeBaseText(expClause);
    const expHomo = normalizeForHomophoneCheck(expClause);

    let bestIdx = -1;
    let bestExactSim = 0;
    let bestHomoSim = 0;

    actualClauses.forEach((actClause, actIdx) => {
      if (usedActualIndices.has(actIdx)) return;
      const actNorm = normalizeBaseText(actClause);
      const actHomo = normalizeForHomophoneCheck(actClause);
      const exactSim = diceCoefficient(expNorm, actNorm);
      const homoSim = diceCoefficient(expHomo, actHomo);
      if (homoSim > bestHomoSim || (homoSim === bestHomoSim && exactSim > bestExactSim)) {
        bestIdx = actIdx;
        bestExactSim = exactSim;
        bestHomoSim = homoSim;
      }
    });

    if (bestIdx === -1 || bestHomoSim < 0.42) {
      missingCount++;
      missingPhrases.push(expClause);
      segments.push({
        kind: 'missing',
        expected: expClause,
        actual: '',
        note: '抜け・未想起',
      });
      return;
    }

    usedActualIndices.add(bestIdx);
    const actClause = actualClauses[bestIdx];
    const hasOutOfOrder = matchedOrderPairs.some((p) => p.actIdx > bestIdx);
    matchedOrderPairs.push({ expIdx, actIdx: bestIdx });

    if (bestExactSim >= 0.88) {
      if (hasOutOfOrder) {
        orderMismatchCount++;
        segments.push({
          kind: 'order_mismatch',
          expected: expClause,
          actual: actClause,
          note: '内容一致だが順序が前後',
        });
      } else {
        matchedCount++;
        segments.push({
          kind: 'match',
          expected: expClause,
          actual: actClause,
        });
      }
      return;
    }

    // Check if homophone normalization accounts for the gap (STT conversion error vs recall error)
    if (bestHomoSim >= 0.82 && bestHomoSim - bestExactSim >= 0.08) {
      sttHomophoneCount++;
      sttSuspectedPhrases.push({ expected: expClause, actual: actClause });
      segments.push({
        kind: 'stt_likely',
        expected: expClause,
        actual: actClause,
        note: '音声変換(同音異義語)の可能性大・暗記自体は概ね一致',
      });
      return;
    }

    if (hasOutOfOrder) {
      orderMismatchCount++;
      segments.push({
        kind: 'order_mismatch',
        expected: expClause,
        actual: actClause,
        note: '順序違い・一部表現ズレ',
      });
    } else {
      wrongCount++;
      segments.push({
        kind: 'wrong',
        expected: expClause,
        actual: actClause,
        note: 'キーワード・要件・語尾の誤り',
      });
    }
  });

  const total = expectedClauses.length;
  const verbatimAccuracyPercent = Math.round(
    ((matchedCount + orderMismatchCount * 0.5) / total) * 100
  );
  // Recall-adjusted accuracy treats STT homophone conversion glitches as 0.9 credit so recall score stays fair
  const accuracyPercent = Math.round(
    ((matchedCount + sttHomophoneCount * 0.9 + orderMismatchCount * 0.65) / total) * 100
  );

  return {
    accuracyPercent,
    verbatimAccuracyPercent,
    matchedCount,
    missingCount,
    wrongCount,
    orderMismatchCount,
    sttHomophoneCount,
    segments,
    missingPhrases,
    sttSuspectedPhrases,
  };
}

// ============================================================================
// ■5・■6. 計算問題のミス7分類 ＆ 復習アドバイス ＆ ミスノート管理
// ============================================================================

export interface CalcMistakeCausePrescription {
  id: MistakeCauseId;
  label: string;
  shortDesc: string;
  reviewMethod: string;
  chipClass: string;
}

export const CALC_MISTAKE_CAUSES_7: CalcMistakeCausePrescription[] = [
  {
    id: 'lack_of_knowledge',
    label: '知識不足',
    shortDesc: '控除額・判定基準・税制改正ラインが曖昧だった',
    reviewMethod: '該当理論・要件表を3分で再確認し、明日3日定着またはAnkiで数値・要件だけ即答復習する。',
    chipClass: 'bg-rose-950/70 text-rose-300 border-rose-700/70',
  },
  {
    id: 'judgment_miss',
    label: '判断ミス',
    shortDesc: '適用可否・有利選択・区分判定を取り違えた',
    reviewMethod: '問題文の「どの事実からその判定をしたか」を1行で言語化し、ミスノートで誤判断 vs 正判断を対比する。',
    chipClass: 'bg-amber-950/70 text-amber-300 border-amber-700/70',
  },
  {
    id: 'structure_gap',
    label: '計算構造の理解不足',
    shortDesc: '損益通算・控除順序・税額控除のつながりが整理できていない',
    reviewMethod: '数字を置かずに「第1段階→第2段階→第3段階」の全体フローだけを口頭で説明してから再度部分計算する。',
    chipClass: 'bg-orange-950/70 text-orange-300 border-orange-700/70',
  },
  {
    id: 'speed_shortage',
    label: '処理速度不足',
    shortDesc: '解法は分かるが目標時間内に処理が終わらない',
    reviewMethod: '効率想起レビューで算式組み立てだけを高速反復した後、苦手工程のみストップウォッチ計測で短縮する。',
    chipClass: 'bg-sky-950/70 text-sky-300 border-sky-700/70',
  },
  {
    id: 'execution_miss',
    label: 'ケアレスミス',
    shortDesc: '電卓叩き間違い・端数処理（百円/千円）・転記誤り',
    reviewMethod: '端数切捨てタイミングと集計印の付け方を固定ルール化し、同系統の再計算時だけ指差し確認する。',
    chipClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-700/70',
  },
  {
    id: 'observation_miss',
    label: '問題文の読み落とし',
    shortDesc: '年齢・日付・同居区分・注記の但し書きを見落とした',
    reviewMethod: '読み取りフェーズで「年月日・金額単位・生計一・注記」に必ず線を引くルールを確認ポイントへ登録する。',
    chipClass: 'bg-violet-950/70 text-violet-300 border-violet-700/70',
  },
  {
    id: 'time_allocation_miss',
    label: '時間配分ミス',
    shortDesc: '難問や1納税者に固執して後半の取れる箇所を落とした',
    reviewMethod: '「5分詰まったら飛ばす」見切り基準を決め、次回は開始30秒で得点期待値の高いブロック順に着手する。',
    chipClass: 'bg-slate-800 text-slate-200 border-slate-600',
  },
];

export function getCalcMistakePrescription(causeId: MistakeCauseId): CalcMistakeCausePrescription {
  const found = CALC_MISTAKE_CAUSES_7.find((c) => c.id === causeId);
  if (found) return found;
  const fallbackMeta = MISTAKE_CAUSE_META[causeId];
  return {
    id: causeId,
    label: fallbackMeta?.shortLabel || '知識不足',
    shortDesc: fallbackMeta?.desc || '',
    reviewMethod: '誤った判断と正しい判断をミスノートへ切り出し、次回確認ポイントを1行で固定しよう。',
    chipClass: fallbackMeta?.chipClass || 'bg-slate-800 text-slate-200 border-slate-600',
  };
}

export function computeMistakeNotePriority(note: Pick<MistakeNoteRecord, 'status' | 'relapseCount' | 'cause' | 'updatedAt'>): number {
  if (note.status === 'overcome') return 0;
  const causeBonus =
    note.cause === 'structure_gap' || note.cause === 'judgment_miss' || note.cause === 'lack_of_knowledge'
      ? 15
      : 8;
  return 50 + (note.relapseCount || 0) * 30 + causeBonus;
}

export function createMistakeNoteRecord(params: {
  subjectId: SubjectId;
  sourceKind: MistakeNoteSourceKind;
  sourceId?: string;
  topic: string;
  wrongJudgment: string;
  correctJudgment: string;
  cause: MistakeCauseId;
  nextCheckPoint: string;
  linkedTargets?: MistakeLinkedTarget[];
}): MistakeNoteRecord {
  const now = Date.now();
  const base: MistakeNoteRecord = {
    id: `mn-${now}-${Math.random().toString(36).slice(2, 7)}`,
    subjectId: params.subjectId,
    sourceKind: params.sourceKind,
    sourceId: params.sourceId,
    topic: params.topic.trim(),
    wrongJudgment: params.wrongJudgment.trim(),
    correctJudgment: params.correctJudgment.trim(),
    cause: params.cause,
    nextCheckPoint: params.nextCheckPoint.trim(),
    ...(params.linkedTargets && params.linkedTargets.length > 0
      ? { linkedTargets: params.linkedTargets }
      : {}),
    relapseCount: 0,
    priorityScore: 0,
    status: 'active',
    retestHistory: [],
    createdAt: now,
    updatedAt: now,
  };
  return {
    ...base,
    priorityScore: computeMistakeNotePriority(base),
  };
}

export function applyMistakeNoteRetest(
  note: MistakeNoteRecord,
  passed: boolean,
  memo?: string
): MistakeNoteRecord {
  const nowIso = new Date().toISOString();
  const nextRelapse = passed ? note.relapseCount : (note.relapseCount || 0) + 1;
  const nextStatus: MistakeNoteRecord['status'] = passed ? 'overcome' : 'active';
  const nextNote: MistakeNoteRecord = {
    ...note,
    relapseCount: nextRelapse,
    status: nextStatus,
    overcomeAt: passed ? nowIso : undefined,
    retestHistory: [
      ...(note.retestHistory || []),
      {
        id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: nowIso,
        passed,
        note: memo?.trim() || undefined,
      },
    ],
    updatedAt: Date.now(),
  };
  return {
    ...nextNote,
    priorityScore: computeMistakeNotePriority(nextNote),
  };
}

// ============================================================================
// ■8. 理論と計算の連携マッチング
// ============================================================================

const TOPIC_LINK_RULES: Array<{
  calcKeywords: string[];
  theoryMatchNumbers: string[];
  theoryKeywords: string[];
  rationaleFocus: string;
}> = [
  {
    calcKeywords: ['扶養', '配偶者', 'ひとり親', '寡婦', '基礎控除', '障害者', '勤労学生', '人的控除', '特定親族'],
    theoryMatchNumbers: ['3-4A', '3-4B', '3-4(配)', '3-4'],
    theoryKeywords: ['扶養', '配偶者', 'ひとり親', '寡婦', '基礎控除', '特定親族'],
    rationaleFocus: '各人的控除の適用要件（合計所得金額基準・生計一・現況判定時点）が根拠。',
  },
  {
    calcKeywords: ['雑損', '医療費', '社会保険', '小規模', '生命保険', '地震保険', '物的控除', '所得控除'],
    theoryMatchNumbers: ['3-3', '3-4'],
    theoryKeywords: ['雑損控除', '所得控除', '控除順序'],
    rationaleFocus: '災害等による損失計算と総所得金額等10%・災害関連支出5万円超の大きい方が控除限度となる根拠。',
  },
  {
    calcKeywords: ['調整控除', '人的控除の差'],
    theoryMatchNumbers: ['3-5(調)', '3-5'],
    theoryKeywords: ['調整控除'],
    rationaleFocus: '所得税と住民税の人的控除額の差に基づく税負担調整（200万円基準と5%配分）が根拠。',
  },
  {
    calcKeywords: ['配当控除', '配当所得'],
    theoryMatchNumbers: ['3-5(配)', '4-2', '3-5'],
    theoryKeywords: ['配当控除', '配当所得'],
    rationaleFocus: '総合課税を選択した配当所得に対する二重課税排除の税額控除率（1,000万円超の区分含む）が根拠。',
  },
  {
    calcKeywords: ['住宅', '住宅ローン'],
    theoryMatchNumbers: ['3-5(住)', '3-5'],
    theoryKeywords: ['住宅借入金', '住宅ローン'],
    rationaleFocus: '所得税から控除しきれなかった住宅借入金等特別税額控除を住民税所得割から控除する限度額規定が根拠。',
  },
  {
    calcKeywords: ['寄附金', 'ふるさと納税', '特例控除'],
    theoryMatchNumbers: ['3-5(寄)', '3-5'],
    theoryKeywords: ['寄附金税額控除'],
    rationaleFocus: '基本控除額（2千円超×10%）＋特例控除額（所得割2割限度）の算定根拠。',
  },
  {
    calcKeywords: ['外国税額'],
    theoryMatchNumbers: ['3-5(外)', '3-5'],
    theoryKeywords: ['外国税額控除'],
    rationaleFocus: '国際的二重課税排除のための国税控除限度額超過分の住民税（道府県12%/市町村18%）控除順序が根拠。',
  },
  {
    calcKeywords: ['均等割', '非課税', '生活保護', '障がい者', '未成年'],
    theoryMatchNumbers: ['2-1', '1-1'],
    theoryKeywords: ['非課税', '均等割', '所得割'],
    rationaleFocus: '均等割・所得割の非課税判定（生活保護・障害者等の50万円基準と扶養人数基準）が根拠。',
  },
  {
    calcKeywords: ['総所得', '利子', '株式', '譲渡', '分離課税', '金融', '総合'],
    theoryMatchNumbers: ['4-1', '4-2', '4-4', '4-6', '3-1'],
    theoryKeywords: ['課税標準', '総所得', '利子', '配当', '株式'],
    rationaleFocus: '各種所得の計算・損益通算・繰越控除及び総合課税と分離課税の区分根拠。',
  },
  {
    calcKeywords: ['特別徴収', '給与特徴', '年金特徴', '普通徴収', '徴収方法'],
    theoryMatchNumbers: ['6-3', '6-5', '5-1'],
    theoryKeywords: ['特別徴収', '普通徴収', '申告'],
    rationaleFocus: '給与所得者・公的年金受給者に係る特別徴収の義務・月割額・徴収期限の規定が根拠。',
  },
  {
    calcKeywords: ['酒税', '課税標準', '税率', '免税', '戻入れ'],
    theoryMatchNumbers: [],
    theoryKeywords: ['酒税', '納税義務', '税率', '未納税', '輸出免税', '戻入れ'],
    rationaleFocus: '酒類の種類・品目判定と製造場からの移出時点・税率規定が根拠。',
  },
];

export interface LinkedTheoryMatch {
  theory: TheoryItem;
  matchReason: string;
  rationaleFocus: string;
}

export function findLinkedTheoriesForCalculation(
  calcItem: CalculationItem,
  theories: TheoryItem[],
  limit = 4
): LinkedTheoryMatch[] {
  const haystack = `${calcItem.title} ${calcItem.category}`.toLowerCase();
  const sameSubjectTheories = theories.filter((t) => t.subjectId === calcItem.subjectId);
  const scored = new Map<string, { theory: TheoryItem; score: number; reason: string; focus: string }>();

  sameSubjectTheories.forEach((t) => {
    let score = 0;
    let reason = '';
    let focus = t.lv1Hint || `${t.title}の要件・規定を処理根拠として確認`;

    TOPIC_LINK_RULES.forEach((rule) => {
      const calcHit = rule.calcKeywords.some((kw) => haystack.includes(kw.toLowerCase()));
      if (!calcHit) return;
      const numHit = rule.theoryMatchNumbers.some((n) => t.theoryNumber.includes(n));
      const thHaystack = `${t.theoryNumber} ${t.title} ${t.category} ${t.subCategory || ''}`.toLowerCase();
      const thKwHit = rule.theoryKeywords.some((kw) => thHaystack.includes(kw.toLowerCase()));
      if (numHit || thKwHit) {
        score += numHit ? 10 : 6;
        reason = numHit ? `理論${t.theoryNumber}と直結` : `論点キーワード一致`;
        focus = rule.rationaleFocus;
      }
    });

    // Direct title/category overlap fallback
    const tokens = calcItem.title
      .split(/[・\s（）()／/]+/)
      .filter((w) => w.length >= 2);
    tokens.forEach((tok) => {
      if (t.title.includes(tok) || t.category.includes(tok)) {
        score += 4;
        if (!reason) reason = `「${tok}」一致`;
      }
    });

    // Comprehensive resident exam fallback includes key core theories (non-taxation / deductions / tax credits)
    if (
      score === 0 &&
      calcItem.subjectId === 'resident' &&
      (haystack.includes('総合') || haystack.includes('過去問') || haystack.includes('住民税'))
    ) {
      if (['2-1', '3-4', '3-5', '1-1'].some((n) => t.theoryNumber.includes(n))) {
        score = 3;
        reason = '総合問題頻出の根拠規定';
      }
    }

    if (score > 0) {
      scored.set(t.id, { theory: t, score, reason, focus });
    }
  });

  return Array.from(scored.values())
    .sort((a, b) => b.score - a.score || a.theory.priorityOrder - b.theory.priorityOrder)
    .slice(0, limit)
    .map((x) => ({
      theory: x.theory,
      matchReason: x.reason,
      rationaleFocus: x.focus,
    }));
}

// ============================================================================
// ■11. 学習優先順位の自動提案エンジン
// ============================================================================

export function generateDailyPriorityMenu(params: {
  theories: TheoryItem[];
  calculations: CalculationItem[];
  fiveStageMap: Record<string, TheoryFiveStageProgress>;
  threeDayMap: Record<string, ThreeDayRetentionSchedule>;
  mistakeNotes: MistakeNoteRecord[];
  vault?: Record<string, any>;
  maxItems?: number;
  now?: Date;
}): DailyPriorityActionItem[] {
  const {
    theories,
    calculations,
    fiveStageMap,
    threeDayMap,
    mistakeNotes,
    vault,
    maxItems = 6,
    now = new Date(),
  } = params;

  const todayJst = getJSTDateString(now);
  const candidates: DailyPriorityActionItem[] = [];

  // 1. 3日間定着（朝・夜の未実施または本日該当枠）
  Object.values(threeDayMap || {}).forEach((sched) => {
    const theory = theories.find((t) => t.id === sched.theoryId);
    if (!theory) return;
    const evalRes = evaluateThreeDayScheduleStatus(sched, now);
    if (evalRes.status === 'retained') return;

    const dueOrMissedDef = THREE_DAY_SLOT_DEFINITIONS.find((def) => {
      const st = getThreeDaySlotTimingState(sched.slots[def.slotId], now);
      return st === 'due_now' || st === 'missed';
    });
    if (!dueOrMissedDef) return;

    const state = getThreeDaySlotTimingState(sched.slots[dueOrMissedDef.slotId], now);
    candidates.push({
      id: `prio-3day-${theory.id}-${dueOrMissedDef.slotId}`,
      kind: 'three_day',
      badge: '3日定着',
      subjectId: theory.subjectId,
      title: `${theory.theoryNumber} ${theory.title}（${dueOrMissedDef.label}）`,
      reason:
        state === 'missed'
          ? `未実施枠あり（放置せず想起精度を確認）`
          : `本日${dueOrMissedDef.meridiem === 'am' ? '朝' : '夜'}の定着チェック枠`,
      estimatedMinutes: 10,
      urgencyScore: state === 'missed' ? 98 : 92,
      targetTheoryId: theory.id,
      targetThreeDaySlot: dueOrMissedDef.slotId,
      recommendedMode: 'voice_recall',
    });
  });

  // 2. 再発回数の多い・未克服ミスノート
  mistakeNotes
    .filter((n) => n.status === 'active')
    .sort((a, b) => (b.priorityScore || 0) - (a.priorityScore || 0))
    .slice(0, 4)
    .forEach((note) => {
      const rx = getCalcMistakePrescription(note.cause);
      candidates.push({
        id: `prio-mn-${note.id}`,
        kind: 'mistake_note',
        badge: '弱点克服',
        subjectId: note.subjectId,
        title: `ミス克服: ${note.topic}`,
        reason:
          note.relapseCount > 0
            ? `再発${note.relapseCount}回（${rx.label}）— 再テストで克服確認`
            : `未克服（${rx.label}）— 確認ポイント再検証`,
        estimatedMinutes: 10,
        urgencyScore: Math.min(97, 76 + note.relapseCount * 10),
        targetCalcId: note.sourceKind === 'calc' ? note.sourceId : undefined,
        targetTheoryId: note.sourceKind === 'theory' ? note.sourceId : undefined,
        targetMistakeNoteId: note.id,
        recommendedMode: 'mistake_retest',
      });
    });

  // 3. 直近の想起失敗理論（score < 80）＆未習得の優先S/Aランク理論
  theories
    .filter((t) => t.priorityRank !== 'D')
    .forEach((theory) => {
      const stageProg = resolveTheoryFiveStageProgress(theory, fiveStageMap[theory.id], vault);
      const doneStages = countCompletedStages(stageProg);
      if (doneStages >= 5) return;

      const latestLog = theory.history && theory.history.length > 0
        ? theory.history[theory.history.length - 1]
        : null;
      const failedRecent =
        latestLog && Math.max(latestLog.score || 0, latestLog.reproductionRate || 0) < 80;

      const daysSince = theory.lastPracticed
        ? diffDaysBetweenJST(theory.lastPracticed, todayJst)
        : 999;

      const isNew = doneStages === 0 && !latestLog;
      const isCh1Maint = isResidentCh1MaintenanceTheory(theory);
      const isCh3Main = isResidentCh3MainTheory(theory);
      const rankBonus =
        (theory.priorityRank === 'S' ? 20 : theory.priorityRank === 'A' ? 12 : 4) +
        (isCh3Main ? 12 : 0) -
        (isCh1Maint ? 10 : 0);

      if (failedRecent) {
        candidates.push({
          id: `prio-th-fail-${theory.id}`,
          kind: 'theory_stage',
          badge: isCh1Maint ? '維持復習' : '復習',
          subjectId: theory.subjectId,
          title: `${theory.theoryNumber} ${theory.title}`,
          reason: `${isCh3Main ? '【第3章メイン】' : ''}直近想起${Math.max(latestLog!.score || 0, latestLog!.reproductionRate || 0)}%で未達 — 累積/白紙でリベンジ`,
          estimatedMinutes: 15,
          urgencyScore: (isCh1Maint ? 74 : 84) + rankBonus / 2,
          targetTheoryId: theory.id,
          recommendedMode: doneStages < 3 ? 'cumulative' : 'voice_recall',
        });
      } else if (
        daysSince >= (isCh1Maint ? 14 : 7) &&
        ((isCh1Maint && doneStages > 0) || (doneStages > 0 && doneStages < 5))
      ) {
        candidates.push({
          id: `prio-th-stale-${theory.id}`,
          kind: 'theory_stale',
          badge: isCh1Maint ? '維持復習' : '復習',
          subjectId: theory.subjectId,
          title: `${theory.theoryNumber} ${theory.title}`,
          reason: isCh1Maint
            ? `${daysSince}日間未復習（1系・既習維持サイクル）— 記憶保持チェック`
            : `${isCh3Main ? '【第3章メイン】' : ''}${daysSince}日間未復習（5段階 ${doneStages}/5）— 忘却前に再想起`,
          estimatedMinutes: isCh1Maint ? 8 : 12,
          urgencyScore: isCh1Maint
            ? Math.min(72, 52 + Math.min(14, Math.floor(daysSince / 2)))
            : Math.min(92, 64 + Math.min(18, daysSince) + rankBonus / 3),
          targetTheoryId: theory.id,
          recommendedMode: doneStages < 2 ? 'cumulative' : 'voice_recall',
        });
      } else if (isNew && !isCh1Maint && (theory.priorityRank === 'S' || theory.priorityRank === 'A')) {
        candidates.push({
          id: `prio-th-new-${theory.id}`,
          kind: 'theory_stage',
          badge: '新規',
          subjectId: theory.subjectId,
          title: `${theory.theoryNumber} ${theory.title}`,
          reason: `${isCh3Main ? '【第3章メイン】' : ''}優先度${theory.priorityRank}ランク未着手 — AI趣旨理解＆3日間定着スタート`,
          estimatedMinutes: 15,
          urgencyScore: 62 + rankBonus,
          targetTheoryId: theory.id,
          recommendedMode: 'ai_support',
        });
      }
    });

  // 4. 計算問題の直近ミス・長期間未復習（効率想起レビュー推奨）
  calculations.forEach((calc) => {
    const logs = Array.isArray(calc.logs) ? calc.logs : [];
    const latest = logs.length > 0 ? logs[logs.length - 1] : null;
    if (!latest) return;
    const daysSince = latest.date ? diffDaysBetweenJST(latest.date, todayJst) : 0;
    if (!latest.isCorrect || daysSince >= 10) {
      candidates.push({
        id: `prio-calc-${calc.id}`,
        kind: 'calc_review',
        badge: '復習',
        subjectId: calc.subjectId,
        title: `${calc.title}`,
        reason: !latest.isCorrect
          ? `前回誤答 — 効率想起レビューまたは根拠チェックで確認`
          : `${daysSince}日未演習 — 解法・算式の想起チェック推奨`,
        estimatedMinutes: Math.min(15, calc.targetMinutes || 10),
        urgencyScore: !latest.isCorrect ? 82 : 66,
        targetCalcId: calc.id,
        recommendedMode: 'efficiency_calc',
      });
    }
  });

  // Deduplicate by targetTheoryId / targetCalcId and balance 新規 vs 復習 (never overload!)
  const sorted = candidates.sort((a, b) => b.urgencyScore - a.urgencyScore);
  const picked: DailyPriorityActionItem[] = [];
  const seenTargets = new Set<string>();
  let newCount = 0;

  for (const item of sorted) {
    if (picked.length >= maxItems) break;
    const dedupKey = item.targetMistakeNoteId
      ? `mn:${item.targetMistakeNoteId}`
      : item.targetTheoryId
      ? `th:${item.targetTheoryId}`
      : item.targetCalcId
      ? `ca:${item.targetCalcId}`
      : item.id;
    if (seenTargets.has(dedupKey)) continue;
    if (item.badge === '新規' && newCount >= 2 && picked.length >= 2) continue;

    seenTargets.add(dedupKey);
    if (item.badge === '新規') newCount++;
    picked.push(item);
  }

  return picked;
}

export interface LearningOsDashboardMetrics {
  totalTheories: number;
  stageCompletionCounts: Record<TheoryFiveStageId, number>;
  allFiveStagesMasteredCount: number;
  fiveStageAchievementRate: number;
  titleRecallRate: number | null;
  pillarRecallRate: number | null;
  verbatimRecallRate: number | null;
  threeDayEnrolledCount: number;
  threeDayRetainedCount: number;
  threeDayRetentionRate: number | null;
  threeDayDueOrMissedSlots: number;
  calcTotalAttempts: number;
  calcAccuracyRate: number | null;
  calcOnTimeRatePercent: number | null;
  calcOnTimeCount: number;
  calcShortenedCount: number;
  calcTotalSavedMinutes: number;
  calcRetryPassedCount: number;
  totalMistakeNotes: number;
  activeMistakeNotes: number;
  overcomeMistakeNotes: number;
  mistakeRelapseRate: number | null;
  subjectBreakdown: Array<{
    subjectId: SubjectId;
    theoryCount: number;
    fiveStageCompletedCount: number;
    fiveStageRate: number;
    calcAccuracyRate: number | null;
    activeMistakeCount: number;
  }>;
}

export function computeLearningOsDashboardMetrics(params: {
  theories: TheoryItem[];
  calculations: CalculationItem[];
  fiveStageMap: Record<string, TheoryFiveStageProgress>;
  threeDayMap: Record<string, ThreeDayRetentionSchedule>;
  mistakeNotes: MistakeNoteRecord[];
  vault?: Record<string, any>;
  now?: Date;
}): LearningOsDashboardMetrics {
  const {
    theories,
    calculations,
    fiveStageMap,
    threeDayMap,
    mistakeNotes,
    vault,
    now = new Date(),
  } = params;

  const stageCompletionCounts: Record<TheoryFiveStageId, number> = {
    understanding: 0,
    pillar: 0,
    cumulative: 0,
    blank_recall: 0,
    application: 0,
  };

  let allFiveStagesMasteredCount = 0;
  let totalStageSlotsCompleted = 0;

  let titleHit = 0;
  let titleDenom = 0;
  let pillarMasteredSum = 0;
  let pillarTotalSum = 0;
  let verbatimHit = 0;
  let verbatimDenom = 0;

  const subjectIds: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
  const subjectStatMap: Record<
    SubjectId,
    {
      theoryCount: number;
      fiveStageSum: number;
      fiveStageFull: number;
      calcCorrect: number;
      calcTotal: number;
      activeMistakeCount: number;
    }
  > = {
    resident: { theoryCount: 0, fiveStageSum: 0, fiveStageFull: 0, calcCorrect: 0, calcTotal: 0, activeMistakeCount: 0 },
    liquor: { theoryCount: 0, fiveStageSum: 0, fiveStageFull: 0, calcCorrect: 0, calcTotal: 0, activeMistakeCount: 0 },
    bookkeeping: { theoryCount: 0, fiveStageSum: 0, fiveStageFull: 0, calcCorrect: 0, calcTotal: 0, activeMistakeCount: 0 },
    financial: { theoryCount: 0, fiveStageSum: 0, fiveStageFull: 0, calcCorrect: 0, calcTotal: 0, activeMistakeCount: 0 },
  };

  theories.forEach((t) => {
    const prog = resolveTheoryFiveStageProgress(t, fiveStageMap[t.id], vault);
    let doneForTheory = 0;
    THEORY_FIVE_STAGE_META.forEach((m) => {
      if (prog.stages[m.id]?.completed) {
        stageCompletionCounts[m.id]++;
        doneForTheory++;
      }
    });
    if (doneForTheory === 5) {
      allFiveStagesMasteredCount++;
    }
    totalStageSlotsCompleted += doneForTheory;

    const sub = subjectStatMap[t.subjectId];
    if (sub) {
      sub.theoryCount++;
      sub.fiveStageSum += doneForTheory;
      if (doneForTheory === 5) sub.fiveStageFull++;
    }

    const pillars = extractTheoryPillars(t);
    pillars.forEach((p) => {
      pillarTotalSum++;
      const ps = t.pillarStatuses?.[p.heading];
      const vEntry = vault?.[`${t.id}::${p.heading}`];
      const status = vEntry?.isUserAction ? vEntry.status : ps?.status || 'weak';
      if (status === 'mastered') pillarMasteredSum++;
    });

    (t.history || []).forEach((log) => {
      if (log.recallChecks) {
        titleDenom++;
        if (log.recallChecks.title) titleHit++;
        verbatimDenom++;
        if (log.recallChecks.verbatim) verbatimHit++;
      } else if (log.level >= 4) {
        verbatimDenom++;
        if ((log.reproductionRate || log.score || 0) >= 80) verbatimHit++;
      }
    });
  });

  let threeDayEnrolledCount = 0;
  let threeDayRetainedCount = 0;
  let threeDayDueOrMissedSlots = 0;

  Object.values(threeDayMap || {}).forEach((sched) => {
    threeDayEnrolledCount++;
    const ev = evaluateThreeDayScheduleStatus(sched, now);
    if (ev.status === 'retained') threeDayRetainedCount++;
    THREE_DAY_SLOT_DEFINITIONS.forEach((def) => {
      const st = getThreeDaySlotTimingState(sched.slots[def.slotId], now);
      if (st === 'due_now' || st === 'missed') threeDayDueOrMissedSlots++;
    });
  });

  let calcTotalAttempts = 0;
  let calcCorrectAttempts = 0;
  let calcTimedAttempts = 0;
  let calcOnTimeCount = 0;
  let calcShortenedCount = 0;
  let calcTotalSavedMinutes = 0;
  let calcRetryPassedCount = 0;

  calculations.forEach((c) => {
    const sub = subjectStatMap[c.subjectId];
    const gate = evaluateCalcSpeedGate(c);
    if (gate.phase === 'speed_shortening' && gate.savedMinutesPerSolve > 0) {
      calcShortenedCount++;
      calcTotalSavedMinutes += gate.savedMinutesPerSolve;
    }

    (c.logs || []).forEach((log) => {
      calcTotalAttempts++;
      if (log.isCorrect) calcCorrectAttempts++;
      if (log.retryPassed) calcRetryPassedCount++;
      if (log.practiceMode !== 'recall_first' && log.practiceMode !== 'rationale' && (log.timeSeconds || 0) > 0) {
        calcTimedAttempts++;
        if (log.isCorrect && isCalcLogCompletedInTime(log, c.targetMinutes || 10)) {
          calcOnTimeCount++;
        }
      }
      if (sub) {
        sub.calcTotal++;
        if (log.isCorrect) sub.calcCorrect++;
      }
    });
  });

  let activeMistakeNotes = 0;
  let overcomeMistakeNotes = 0;
  let relapsedNotesCount = 0;

  mistakeNotes.forEach((n) => {
    if (n.status === 'overcome') {
      overcomeMistakeNotes++;
    } else {
      activeMistakeNotes++;
      const sub = subjectStatMap[n.subjectId];
      if (sub) sub.activeMistakeCount++;
    }
    if ((n.relapseCount || 0) > 0) relapsedNotesCount++;
  });

  const totalTheories = theories.length;
  const totalMistakeNotes = mistakeNotes.length;

  return {
    totalTheories,
    stageCompletionCounts,
    allFiveStagesMasteredCount,
    fiveStageAchievementRate:
      totalTheories > 0 ? Math.round((totalStageSlotsCompleted / (totalTheories * 5)) * 100) : 0,
    titleRecallRate: titleDenom > 0 ? Math.round((titleHit / titleDenom) * 100) : null,
    pillarRecallRate: pillarTotalSum > 0 ? Math.round((pillarMasteredSum / pillarTotalSum) * 100) : null,
    verbatimRecallRate: verbatimDenom > 0 ? Math.round((verbatimHit / verbatimDenom) * 100) : null,
    threeDayEnrolledCount,
    threeDayRetainedCount,
    threeDayRetentionRate:
      threeDayEnrolledCount > 0 ? Math.round((threeDayRetainedCount / threeDayEnrolledCount) * 100) : null,
    threeDayDueOrMissedSlots,
    calcTotalAttempts,
    calcAccuracyRate: calcTotalAttempts > 0 ? Math.round((calcCorrectAttempts / calcTotalAttempts) * 100) : null,
    calcOnTimeRatePercent:
      calcTimedAttempts > 0 ? Math.round((calcOnTimeCount / calcTimedAttempts) * 100) : null,
    calcOnTimeCount,
    calcShortenedCount,
    calcTotalSavedMinutes,
    calcRetryPassedCount,
    totalMistakeNotes,
    activeMistakeNotes,
    overcomeMistakeNotes,
    mistakeRelapseRate:
      totalMistakeNotes > 0 ? Math.round((relapsedNotesCount / totalMistakeNotes) * 100) : null,
    subjectBreakdown: subjectIds.map((subjectId) => {
      const s = subjectStatMap[subjectId];
      return {
        subjectId,
        theoryCount: s.theoryCount,
        fiveStageCompletedCount: s.fiveStageFull,
        fiveStageRate:
          s.theoryCount > 0 ? Math.round((s.fiveStageSum / (s.theoryCount * 5)) * 100) : 0,
        calcAccuracyRate: s.calcTotal > 0 ? Math.round((s.calcCorrect / s.calcTotal) * 100) : null,
        activeMistakeCount: s.activeMistakeCount,
      };
    }),
  };
}

// ============================================================================
// ■ 計算の時短ゲート（正確性固定 → 連続2回合格で時短モード自動推奨）
// ============================================================================

export interface CalcSpeedGateEvaluation {
  phase: CalcSpeedPhase;
  standardTargetMinutes: number;
  currentTargetMinutes: number;
  minFloorMinutes: number;
  nextShortenedTargetMinutes: number;
  shorteningLevel: number;
  savedMinutesPerSolve: number;
  accurateStreak: number;
  shortenedOnTimeStreak: number;
  fullSolveCount: number;
  shouldRecommendShortening: boolean;
  recommendReason: string;
  canShortenFurther: boolean;
  shouldSuggestRevert: boolean;
  revertReason: string;
}

export function isCalcFullSolveLog(log: CalculationLog): boolean {
  return (
    log.solveScope !== 'person' &&
    log.practiceMode !== 'recall_first' &&
    log.practiceMode !== 'rationale'
  );
}

export function isCalcPersonSolveLog(log: CalculationLog, personName: string): boolean {
  const normTarget = normalizeTaxpayerName(personName);
  if (!normTarget) return false;
  return (
    log.solveScope === 'person' &&
    normalizeTaxpayerName(log.personName || '') === normTarget &&
    log.practiceMode !== 'recall_first' &&
    log.practiceMode !== 'rationale'
  );
}

export function isCalcLogCompletedInTime(
  log: CalculationLog,
  fallbackTargetMinutes: number
): boolean {
  if (typeof log.isCompletedInTime === 'boolean') return log.isCompletedInTime;
  const targetMin = Math.max(1, log.targetMinutesUsed || fallbackTargetMinutes || 10);
  return (log.timeSeconds || 0) > 0 && log.timeSeconds <= targetMin * 60;
}

function resolveTargetMinutesFromState(
  standardTargetMinutes: number,
  st?: CalcSpeedProgressionState
): number {
  const standard = Math.max(1, Math.round(standardTargetMinutes || 10));
  if (
    st?.phase === 'speed_shortening' &&
    typeof st.shortenedTargetMinutes === 'number' &&
    st.shortenedTargetMinutes > 0
  ) {
    return Math.min(standard, Math.max(1, Math.round(st.shortenedTargetMinutes)));
  }
  return standard;
}

export function getEffectiveCalcTargetMinutes(calc?: CalculationItem | null): number {
  if (!calc) return 10;
  return resolveTargetMinutesFromState(calc.targetMinutes || 10, calc.speedState);
}

export function getEffectiveCalcPersonTargetMinutes(
  calc: CalculationItem | null | undefined,
  personName: string,
  standardPersonMinutes: number
): number {
  const norm = normalizeTaxpayerName(personName);
  const st = norm ? calc?.personSpeedStates?.[norm] : undefined;
  return resolveTargetMinutesFromState(standardPersonMinutes, st);
}

export function getMinShortenedTargetMinutes(standardMinutes: number): number {
  const std = Math.max(1, Math.round(standardMinutes || 10));
  if (std <= 1) return 1;
  if (std <= 2) return 1;
  return Math.max(2, Math.round(std * 0.6));
}

export function computeNextShortenedTargetMinutes(
  standardMinutes: number,
  currentTargetMinutes: number
): number {
  const floor = getMinShortenedTargetMinutes(standardMinutes);
  const step = Math.max(1, Math.round(currentTargetMinutes * 0.1));
  return Math.max(floor, currentTargetMinutes - step);
}

export function computeSpeedGateFromLogs(
  scopedLogs: CalculationLog[],
  standardTargetMinutesInput: number,
  speedState?: CalcSpeedProgressionState,
  scopeLabel?: string
): CalcSpeedGateEvaluation {
  const standardTargetMinutes = Math.max(1, Math.round(standardTargetMinutesInput || 10));
  const phase: CalcSpeedPhase =
    speedState?.phase === 'speed_shortening' &&
    typeof speedState.shortenedTargetMinutes === 'number' &&
    speedState.shortenedTargetMinutes < standardTargetMinutes
      ? 'speed_shortening'
      : 'accuracy_fix';
  const currentTargetMinutes = resolveTargetMinutesFromState(standardTargetMinutes, speedState);
  const minFloorMinutes = getMinShortenedTargetMinutes(standardTargetMinutes);
  const nextShortenedTargetMinutes = computeNextShortenedTargetMinutes(
    standardTargetMinutes,
    currentTargetMinutes
  );
  const shorteningLevel = phase === 'speed_shortening' ? speedState?.shorteningLevel || 1 : 0;
  const savedMinutesPerSolve = Math.max(0, standardTargetMinutes - currentTargetMinutes);

  let accurateStreak = 0;
  for (const log of scopedLogs) {
    if (log.isCorrect) {
      accurateStreak++;
    } else {
      break;
    }
  }

  let shortenedOnTimeStreak = 0;
  if (phase === 'speed_shortening') {
    for (const log of scopedLogs) {
      const usedTargetOk =
        log.targetMinutesUsed == null || log.targetMinutesUsed <= currentTargetMinutes;
      if (log.isCorrect && usedTargetOk && isCalcLogCompletedInTime(log, currentTargetMinutes)) {
        shortenedOnTimeStreak++;
      } else {
        break;
      }
    }
  }

  const canShortenFurther = nextShortenedTargetMinutes < currentTargetMinutes;
  const dismissedAtStreak = speedState?.dismissedAtStreak;
  const prefix = scopeLabel ? `「${scopeLabel}」の` : '';

  let shouldRecommendShortening = false;
  let recommendReason = '';
  if (phase === 'accuracy_fix') {
    if (canShortenFurther && accurateStreak >= 2 && dismissedAtStreak !== accurateStreak) {
      shouldRecommendShortening = true;
      recommendReason = `${prefix}手順・正確性が連続${accurateStreak}回合格で安定しました。目標時間を${currentTargetMinutes}分→${nextShortenedTargetMinutes}分へ短縮できます。`;
    }
  } else {
    if (
      canShortenFurther &&
      shortenedOnTimeStreak >= 2 &&
      dismissedAtStreak !== shortenedOnTimeStreak
    ) {
      shouldRecommendShortening = true;
      recommendReason = `${prefix}時短目標(${currentTargetMinutes}分)を連続${shortenedOnTimeStreak}回・時間内完答で達成！次は${nextShortenedTargetMinutes}分へ引き上げ可能です。`;
    }
  }

  const latestLog = scopedLogs[0];
  const shouldSuggestRevert = Boolean(
    phase === 'speed_shortening' &&
      currentTargetMinutes < standardTargetMinutes &&
      latestLog &&
      !latestLog.isCorrect
  );
  const revertReason = shouldSuggestRevert
    ? `${prefix}時短モード中に誤答が発生しました。いったん標準目安（${standardTargetMinutes}分）へ戻して計算手順の正確性を再固定できます。`
    : '';

  return {
    phase,
    standardTargetMinutes,
    currentTargetMinutes,
    minFloorMinutes,
    nextShortenedTargetMinutes,
    shorteningLevel,
    savedMinutesPerSolve,
    accurateStreak,
    shortenedOnTimeStreak,
    fullSolveCount: scopedLogs.length,
    shouldRecommendShortening,
    recommendReason,
    canShortenFurther,
    shouldSuggestRevert,
    revertReason,
  };
}

export function evaluateCalcSpeedGate(calc: CalculationItem): CalcSpeedGateEvaluation {
  const fullLogs = (calc.logs || []).filter(isCalcFullSolveLog);
  return computeSpeedGateFromLogs(fullLogs, calc.targetMinutes || 10, calc.speedState);
}

export function evaluateCalcPersonSpeedGate(
  calc: CalculationItem,
  personName: string,
  standardPersonMinutes: number
): CalcSpeedGateEvaluation {
  const norm = normalizeTaxpayerName(personName);
  const personLogs = (calc.logs || []).filter((l) => isCalcPersonSolveLog(l, norm));
  const st = norm ? calc.personSpeedStates?.[norm] : undefined;
  return computeSpeedGateFromLogs(personLogs, standardPersonMinutes, st, norm || undefined);
}

export function acceptCalcSpeedShortening(
  calc: CalculationItem,
  nowMs: number = Date.now()
): CalculationItem {
  const gate = evaluateCalcSpeedGate(calc);
  if (!gate.canShortenFurther) return calc;
  const nextSpeedState: CalcSpeedProgressionState = {
    phase: 'speed_shortening',
    shortenedTargetMinutes: gate.nextShortenedTargetMinutes,
    shorteningLevel: gate.shorteningLevel + 1,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    speedState: nextSpeedState,
    updatedAt: nowMs,
  };
}

export function acceptCalcPersonSpeedShortening(
  calc: CalculationItem,
  personName: string,
  standardPersonMinutes: number,
  nowMs: number = Date.now()
): CalculationItem {
  const norm = normalizeTaxpayerName(personName);
  if (!norm) return calc;
  const gate = evaluateCalcPersonSpeedGate(calc, norm, standardPersonMinutes);
  if (!gate.canShortenFurther) return calc;
  const nextPersonState: CalcSpeedProgressionState = {
    phase: 'speed_shortening',
    shortenedTargetMinutes: gate.nextShortenedTargetMinutes,
    shorteningLevel: gate.shorteningLevel + 1,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    personSpeedStates: {
      ...(calc.personSpeedStates || {}),
      [norm]: nextPersonState,
    },
    updatedAt: nowMs,
  };
}

export function dismissCalcSpeedShortening(
  calc: CalculationItem,
  nowMs: number = Date.now()
): CalculationItem {
  const gate = evaluateCalcSpeedGate(calc);
  const streakMark =
    gate.phase === 'accuracy_fix' ? gate.accurateStreak : gate.shortenedOnTimeStreak;
  const nextSpeedState: CalcSpeedProgressionState = {
    phase: gate.phase,
    ...(gate.phase === 'speed_shortening'
      ? { shortenedTargetMinutes: gate.currentTargetMinutes }
      : {}),
    shorteningLevel: gate.shorteningLevel,
    dismissedAtStreak: streakMark,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    speedState: nextSpeedState,
    updatedAt: nowMs,
  };
}

export function dismissCalcPersonSpeedShortening(
  calc: CalculationItem,
  personName: string,
  standardPersonMinutes: number,
  nowMs: number = Date.now()
): CalculationItem {
  const norm = normalizeTaxpayerName(personName);
  if (!norm) return calc;
  const gate = evaluateCalcPersonSpeedGate(calc, norm, standardPersonMinutes);
  const streakMark =
    gate.phase === 'accuracy_fix' ? gate.accurateStreak : gate.shortenedOnTimeStreak;
  const nextPersonState: CalcSpeedProgressionState = {
    phase: gate.phase,
    ...(gate.phase === 'speed_shortening'
      ? { shortenedTargetMinutes: gate.currentTargetMinutes }
      : {}),
    shorteningLevel: gate.shorteningLevel,
    dismissedAtStreak: streakMark,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    personSpeedStates: {
      ...(calc.personSpeedStates || {}),
      [norm]: nextPersonState,
    },
    updatedAt: nowMs,
  };
}

export function revertCalcToAccuracyPhase(
  calc: CalculationItem,
  nowMs: number = Date.now()
): CalculationItem {
  const nextSpeedState: CalcSpeedProgressionState = {
    phase: 'accuracy_fix',
    shorteningLevel: 0,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    speedState: nextSpeedState,
    updatedAt: nowMs,
  };
}

export function revertCalcPersonToAccuracyPhase(
  calc: CalculationItem,
  personName: string,
  nowMs: number = Date.now()
): CalculationItem {
  const norm = normalizeTaxpayerName(personName);
  if (!norm) return calc;
  const nextPersonState: CalcSpeedProgressionState = {
    phase: 'accuracy_fix',
    shorteningLevel: 0,
    updatedAt: nowMs,
  };
  return {
    ...calc,
    personSpeedStates: {
      ...(calc.personSpeedStates || {}),
      [norm]: nextPersonState,
    },
    updatedAt: nowMs,
  };
}

// ============================================================================
// ■ 通し × 納税者別 個別演習の進捗・タイム管理・要再演習判定
// ============================================================================

export type CalcScopeMasteryStatus =
  | 'unattempted'
  | 'needs_retry'
  | 'practiced_slow'
  | 'solid';

export interface CalcPersonMasterySummary {
  personName: string;
  standardMinutes: number;
  effectiveTargetMinutes: number;
  speedGate: CalcSpeedGateEvaluation;
  attemptCount: number;
  correctCount: number;
  accuracyPercent: number | null;
  bestTimeSeconds: number;
  latestLog: CalculationLog | null;
  overTimeCount: number;
  latestIsOverTime: boolean;
  latestOvertimeSeconds: number;
  historicalWrongCount: number;
  hasActiveReflectionMismatch: boolean;
  mistakeTags: string[];
  totalMistakeEvents: number;
  status: CalcScopeMasteryStatus;
  isRetryRecommended: boolean;
  retryPriorityScore: number;
  retryReasons: string[];
}

export interface CalcFullExamMasterySummary {
  attemptCount: number;
  correctCount: number;
  accuracyPercent: number | null;
  bestTimeSeconds: number;
  latestLog: CalculationLog | null;
  overTimeCount: number;
  latestIsOverTime: boolean;
  status: CalcScopeMasteryStatus;
  speedGate: CalcSpeedGateEvaluation;
}

export interface CalcExamScopeSummary {
  fullExam: CalcFullExamMasterySummary;
  latestOverallLog: CalculationLog | null;
  persons: CalcPersonMasterySummary[];
  personMap: Record<string, CalcPersonMasterySummary>;
  totalPersons: number;
  attemptedPersonsCount: number;
  unattemptedPersonsCount: number;
  solidPersonsCount: number;
  retryPersonsCount: number;
  mistakeRetryCount: number;
  overtimeRetryCount: number;
  topRetryPerson: CalcPersonMasterySummary | null;
  retryPersons: CalcPersonMasterySummary[];
  nextUnattemptedPerson: CalcPersonMasterySummary | null;
}

function parseTaxInputSimple(raw: string | undefined): number | null {
  const normalized = String(raw || '')
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[,\s円]/g, '')
    .trim();
  if (!normalized || !/^-?\d+$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function formatDurationJapaneseCompact(seconds: number): string {
  const abs = Math.max(0, Math.round(seconds));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  if (m === 0) return `${s}秒`;
  if (s === 0) return `${m}分`;
  return `${m}分${String(s).padStart(2, '0')}秒`;
}

export function evaluateCalcExamScopeSummary(
  calc: CalculationItem,
  examDetail?: ResidentPastExamDetail,
  reflection?: UserExamReflection
): CalcExamScopeSummary {
  const allLogs = calc.logs || [];
  const fullLogs = allLogs.filter(isCalcFullSolveLog);
  const fullGate = evaluateCalcSpeedGate(calc);
  const fullCorrectTimes = fullLogs
    .filter((l) => l.isCorrect && l.timeSeconds > 0)
    .map((l) => l.timeSeconds);
  const fullBestSeconds =
    calc.bestTimeSeconds > 0
      ? calc.bestTimeSeconds
      : fullCorrectTimes.length > 0
      ? Math.min(...fullCorrectTimes)
      : 0;
  const fullCorrectCount = fullLogs.filter((l) => l.isCorrect).length;
  const fullLatest = fullLogs[0] || null;
  const fullOverTimeCount = fullLogs.filter(
    (l) => l.timeSeconds > (l.targetMinutesUsed || fullGate.currentTargetMinutes) * 60
  ).length;
  const fullLatestOverTime = Boolean(
    fullLatest &&
      fullLatest.timeSeconds > (fullLatest.targetMinutesUsed || fullGate.currentTargetMinutes) * 60
  );

  let fullStatus: CalcScopeMasteryStatus = 'unattempted';
  if (fullLogs.length > 0) {
    if (fullLatest && !fullLatest.isCorrect) {
      fullStatus = 'needs_retry';
    } else if (fullLatestOverTime) {
      fullStatus = 'practiced_slow';
    } else {
      fullStatus = 'solid';
    }
  }

  const fullExam: CalcFullExamMasterySummary = {
    attemptCount: fullLogs.length,
    correctCount: fullCorrectCount,
    accuracyPercent:
      fullLogs.length > 0 ? Math.round((fullCorrectCount / fullLogs.length) * 100) : null,
    bestTimeSeconds: fullBestSeconds,
    latestLog: fullLatest,
    overTimeCount: fullOverTimeCount,
    latestIsOverTime: fullLatestOverTime,
    status: fullStatus,
    speedGate: fullGate,
  };

  // Discover ordered taxpayers
  const orderedNames: string[] = [];
  const seenNames = new Set<string>();
  const pushName = (raw?: string) => {
    const norm = normalizeTaxpayerName(raw || '');
    if (!norm || seenNames.has(norm)) return;
    seenNames.add(norm);
    orderedNames.push(norm);
  };

  (examDetail?.processBlocks || []).forEach((b) => pushName(b.personName));
  (examDetail?.answerSummary || []).forEach((a) => pushName(a.name));
  allLogs.forEach((l) => {
    if (l.solveScope === 'person' && l.personName) pushName(l.personName);
  });

  const budgetMap = examDetail ? getPersonTimeBudgetMap(examDetail) : {};

  // Build deduplicated historical wrong events per normalized taxpayer
  const wrongSignaturesByPerson = new Map<string, Set<string>>();
  const addWrongEvent = (rawName: string, sig: string) => {
    const norm = normalizeTaxpayerName(rawName);
    if (!norm) return;
    let set = wrongSignaturesByPerson.get(norm);
    if (!set) {
      set = new Set<string>();
      wrongSignaturesByPerson.set(norm, set);
    }
    set.add(sig);
  };

  (reflection?.history || []).forEach((h) => {
    const sig = `${h.date}::${h.solveScope}::${h.timeSeconds ?? ''}`;
    (h.wrongPersons || []).forEach((wp) => addWrongEvent(wp.name, sig));
  });
  allLogs.forEach((l) => {
    if (!Array.isArray(l.wrongPersons) || l.wrongPersons.length === 0) return;
    const sig = `${l.date}::${l.solveScope || 'all'}::${l.timeSeconds ?? ''}`;
    l.wrongPersons.forEach((wp) => addWrongEvent(wp.name, sig));
  });

  const persons: CalcPersonMasterySummary[] = orderedNames.map((personName) => {
    const standardMinutes = budgetMap[personName] ?? 2;
    const personGate = evaluateCalcPersonSpeedGate(calc, personName, standardMinutes);
    const effectiveTargetMinutes = personGate.currentTargetMinutes;
    const personLogs = allLogs.filter((l) => isCalcPersonSolveLog(l, personName));
    const correctCount = personLogs.filter((l) => l.isCorrect).length;
    const correctTimes = personLogs
      .filter((l) => l.isCorrect && l.timeSeconds > 0)
      .map((l) => l.timeSeconds);
    const bestTimeSeconds = correctTimes.length > 0 ? Math.min(...correctTimes) : 0;
    const latestLog = personLogs[0] || null;
    const overTimeCount = personLogs.filter(
      (l) => l.timeSeconds > (l.targetMinutesUsed || effectiveTargetMinutes) * 60
    ).length;
    const latestBudgetSec = (latestLog?.targetMinutesUsed || effectiveTargetMinutes) * 60;
    const latestOvertimeSeconds = latestLog ? latestLog.timeSeconds - latestBudgetSec : 0;
    const latestIsOverTime = Boolean(latestLog && latestOvertimeSeconds > 0);

    // Active unsaved reflection mismatch
    let hasActiveReflectionMismatch = false;
    if (examDetail && reflection?.userAnswers) {
      const ans = examDetail.answerSummary.find(
        (a) => normalizeTaxpayerName(a.name) === personName
      );
      if (ans) {
        const entry =
          reflection.userAnswers[personName] ||
          reflection.userAnswers[ans.name] ||
          Object.entries(reflection.userAnswers).find(
            ([k]) => normalizeTaxpayerName(k) === personName
          )?.[1];
        if (entry) {
          const prefNum = parseTaxInputSimple(entry.pref);
          const muniNum = parseTaxInputSimple(entry.muni);
          if (prefNum !== null || muniNum !== null) {
            const pOk = prefNum !== null && prefNum === ans.prefTotal;
            const mOk = muniNum !== null && muniNum === ans.muniTotal;
            if (!pOk || !mOk) {
              hasActiveReflectionMismatch = true;
            }
          }
        }
      }
    }

    // Mistake tags for this taxpayer
    const tagSet = new Set<string>();
    if (reflection?.mistakeTags) {
      Object.entries(reflection.mistakeTags).forEach(([rawKey, tags]) => {
        if (normalizeTaxpayerName(rawKey) === personName && Array.isArray(tags)) {
          tags.forEach((t) => {
            if (t) tagSet.add(t);
          });
        }
      });
    }
    const mistakeTags = Array.from(tagSet);

    const historicalWrongCount = wrongSignaturesByPerson.get(personName)?.size || 0;
    const individualWrongCount = personLogs.filter((l) => !l.isCorrect).length;
    const totalMistakeEvents = historicalWrongCount + individualWrongCount;
    const latestPersonIsWrong = Boolean(latestLog && !latestLog.isCorrect);

    const retryReasons: string[] = [];
    let retryPriorityScore = 0;

    if (latestPersonIsWrong) {
      retryPriorityScore += 50;
      retryReasons.push('直近個別が不正解×');
    }
    if (hasActiveReflectionMismatch) {
      retryPriorityScore += 45;
      retryReasons.push('答え合わせ数値不一致');
    }
    if (latestIsOverTime) {
      retryPriorityScore += 30 + Math.min(15, Math.round(latestOvertimeSeconds / 30));
      retryReasons.push(`制限超過 +${formatDurationJapaneseCompact(latestOvertimeSeconds)}`);
    }
    if (
      !latestPersonIsWrong &&
      totalMistakeEvents > 0 &&
      (personLogs.length === 0 || personGate.accurateStreak < 2)
    ) {
      retryPriorityScore += Math.min(35, 16 + totalMistakeEvents * 8);
      retryReasons.push(
        personLogs.length === 0
          ? `通し答え合わせ誤答${historicalWrongCount}回（個別未演習）`
          : `誤答履歴${totalMistakeEvents}回（定着あと${Math.max(1, 2 - personGate.accurateStreak)}回○）`
      );
    }
    if (
      mistakeTags.length > 0 &&
      !latestPersonIsWrong &&
      !hasActiveReflectionMismatch &&
      personGate.accurateStreak < 2
    ) {
      retryPriorityScore += 10;
      retryReasons.push(`ミスタグ: ${mistakeTags[0]}`);
    }

    let status: CalcScopeMasteryStatus = 'unattempted';
    if (
      latestPersonIsWrong ||
      hasActiveReflectionMismatch ||
      (totalMistakeEvents > 0 && (personLogs.length === 0 || personGate.accurateStreak < 2)) ||
      (mistakeTags.length > 0 && personLogs.length === 0)
    ) {
      status = 'needs_retry';
    } else if (latestIsOverTime) {
      status = 'practiced_slow';
    } else if (personLogs.length > 0) {
      status = 'solid';
    }

    const isRetryRecommended = status === 'needs_retry' || status === 'practiced_slow';

    return {
      personName,
      standardMinutes,
      effectiveTargetMinutes,
      speedGate: personGate,
      attemptCount: personLogs.length,
      correctCount,
      accuracyPercent:
        personLogs.length > 0 ? Math.round((correctCount / personLogs.length) * 100) : null,
      bestTimeSeconds,
      latestLog,
      overTimeCount,
      latestIsOverTime,
      latestOvertimeSeconds,
      historicalWrongCount,
      hasActiveReflectionMismatch,
      mistakeTags,
      totalMistakeEvents,
      status,
      isRetryRecommended,
      retryPriorityScore,
      retryReasons,
    };
  });

  const personMap: Record<string, CalcPersonMasterySummary> = {};
  persons.forEach((p) => {
    personMap[p.personName] = p;
  });

  const retryPersons = persons
    .filter((p) => p.isRetryRecommended)
    .sort((a, b) => b.retryPriorityScore - a.retryPriorityScore);

  const attemptedPersonsCount = persons.filter((p) => p.attemptCount > 0).length;
  const unattemptedPersonsCount = persons.filter((p) => p.status === 'unattempted').length;
  const solidPersonsCount = persons.filter((p) => p.status === 'solid').length;
  const mistakeRetryCount = persons.filter((p) => p.status === 'needs_retry').length;
  const overtimeRetryCount = persons.filter(
    (p) => p.status === 'practiced_slow' || (p.status === 'needs_retry' && p.latestIsOverTime)
  ).length;
  const nextUnattemptedPerson = persons.find((p) => p.status === 'unattempted') || null;

  return {
    fullExam,
    latestOverallLog: allLogs[0] || null,
    persons,
    personMap,
    totalPersons: persons.length,
    attemptedPersonsCount,
    unattemptedPersonsCount,
    solidPersonsCount,
    retryPersonsCount: retryPersons.length,
    mistakeRetryCount,
    overtimeRetryCount,
    topRetryPerson: retryPersons[0] || null,
    retryPersons,
    nextUnattemptedPerson,
  };
}


