import {
  AbilityScoreItem,
  AdventureAbilityId,
  AdventureOsSnapshot,
  AdventureWeakTopicItem,
  AnkiCard,
  AnkiMistakeLog,
  AnkiReviewLog,
  CalculationItem,
  FsrsSettings,
  GrowthKpiComparison,
  MistakeCauseId,
  SubjectId,
  TheoryItem,
} from '../types';
import {
  computeCardRetrievability,
  getDefaultSubjectFsrsConfig,
  SUBJECT_LABELS_JA,
} from './fsrsEngine';
import { formatSeconds } from './confetti';
import {
  isResidentCh1MaintenanceTheory,
  isResidentCh3MainTheory,
} from './theoryPriority';

export interface MistakeCauseMeta {
  id: MistakeCauseId;
  code: string;
  shortLabel: string;
  label: string;
  abilityId: AdventureAbilityId;
  barColor: string;
  chipClass: string;
  desc: string;
}

export const MISTAKE_CAUSE_LIST: MistakeCauseMeta[] = [
  {
    id: 'lack_of_knowledge',
    code: '①',
    shortLabel: '知識不足',
    label: '① 知識不足',
    abilityId: 'retrieval',
    barColor: '#F43F5E',
    chipClass: 'bg-rose-950/70 text-rose-300 border-rose-700/70',
    desc: '条文・要件・算式・R9改正ラインを未習得/誤認',
  },
  {
    id: 'recall_failure',
    code: '②',
    shortLabel: '想起不足',
    label: '② 想起不足',
    abilityId: 'retrieval',
    barColor: '#FB7185',
    chipClass: 'bg-pink-950/70 text-pink-300 border-pink-700/70',
    desc: '覚えたはずだが時間内に瞬時に出てこない',
  },
  {
    id: 'identification_miss',
    code: '③',
    shortLabel: '識別ミス',
    label: '③ 識別ミス',
    abilityId: 'identification',
    barColor: '#A855F7',
    chipClass: 'bg-purple-950/70 text-purple-300 border-purple-700/70',
    desc: '問われている論点・柱・適用規定の取り違え',
  },
  {
    id: 'observation_miss',
    code: '④',
    shortLabel: '観察ミス',
    label: '④ 観察ミス',
    abilityId: 'observation',
    barColor: '#8B5CF6',
    chipClass: 'bg-violet-950/70 text-violet-300 border-violet-700/70',
    desc: '問題文の条件・注記・金額・年齢・日付の見落とし',
  },
  {
    id: 'judgment_miss',
    code: '⑤',
    shortLabel: '判断ミス',
    label: '⑤ 判断ミス',
    abilityId: 'judgment',
    barColor: '#F59E0B',
    chipClass: 'bg-amber-950/70 text-amber-300 border-amber-700/70',
    desc: '適用可否・有利選択・工程手順の判断誤り',
  },
  {
    id: 'structure_gap',
    code: '⑤b',
    shortLabel: '計算構造の理解不足',
    label: '計算構造の理解不足',
    abilityId: 'judgment',
    barColor: '#EA580C',
    chipClass: 'bg-orange-950/70 text-orange-300 border-orange-700/70',
    desc: '控除順序・損益通算・課税標準や税額控除の連動構造が未整理',
  },
  {
    id: 'execution_miss',
    code: '⑥',
    shortLabel: '処理ミス',
    label: '⑥ 処理ミス',
    abilityId: 'execution',
    barColor: '#22D3EE',
    chipClass: 'bg-cyan-950/70 text-cyan-300 border-cyan-700/70',
    desc: '電卓打ち間違い・端数処理（百円/千円）・転記誤り',
  },
  {
    id: 'speed_shortage',
    code: '⑦',
    shortLabel: '速度不足',
    label: '⑦ 速度不足',
    abilityId: 'execution',
    barColor: '#38BDF8',
    chipClass: 'bg-sky-950/70 text-sky-300 border-sky-700/70',
    desc: '正答・再現は可能だが処理スピードが目標未達',
  },
  {
    id: 'time_allocation_miss',
    code: '⑧',
    shortLabel: '時間配分ミス',
    label: '⑧ 時間配分ミス',
    abilityId: 'judgment',
    barColor: '#94A3B8',
    chipClass: 'bg-slate-800 text-slate-200 border-slate-600',
    desc: '難問への固執・解く順番・残り時間管理の誤り',
  },
];

export const MISTAKE_CAUSE_META: Record<MistakeCauseId, MistakeCauseMeta> = MISTAKE_CAUSE_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<MistakeCauseId, MistakeCauseMeta>
);

export function normalizeMistakeCause(raw: string | undefined | null): MistakeCauseId | null {
  if (!raw || raw === 'none') return null;
  if (raw === 'procedure_stalled') return 'judgment_miss';
  if (raw === 'calc_mistake') return 'execution_miss';
  if (raw === 'misread') return 'observation_miss';
  if (raw in MISTAKE_CAUSE_META) return raw as MistakeCauseId;
  return null;
}

export function extractMistakeCauses(
  rawPrimary?: string | null,
  rawList?: string[] | null
): MistakeCauseId[] {
  const out = new Set<MistakeCauseId>();
  if (Array.isArray(rawList)) {
    rawList.forEach((r) => {
      const n = normalizeMistakeCause(r);
      if (n) out.add(n);
    });
  }
  const p = normalizeMistakeCause(rawPrimary);
  if (p) out.add(p);
  return Array.from(out);
}

export const ABILITY_META: Record<
  AdventureAbilityId,
  { label: string; subLabel: string; hint: string; accentColor: string }
> = {
  observation: {
    label: '観察力',
    subLabel: '手掛かり・注記発見',
    hint: '問題文の条件・日付・数値・注記を見落とさない力',
    accentColor: '#8B5CF6',
  },
  identification: {
    label: '識別力',
    subLabel: '論点・雑音排除',
    hint: '何を問われ、どの規定/柱を使うかを切り分ける力',
    accentColor: '#A855F7',
  },
  retrieval: {
    label: '検索力',
    subLabel: '知識・条文即時想起',
    hint: '必要な条文・要件・計算式を迷わず引き出す力',
    accentColor: '#F43F5E',
  },
  judgment: {
    label: '判断力',
    subLabel: '手順・時間配分最適化',
    hint: '適用可否や解法順序・攻め所を誤らない力',
    accentColor: '#F59E0B',
  },
  execution: {
    label: '実行力',
    subLabel: '正確・迅速な答案完成',
    hint: '端数処理や転記ミスなく制限時間内に完答する力',
    accentColor: '#22D3EE',
  },
};

function createEmptyCauseCounts(): Record<MistakeCauseId, number> {
  return {
    lack_of_knowledge: 0,
    recall_failure: 0,
    identification_miss: 0,
    observation_miss: 0,
    judgment_miss: 0,
    structure_gap: 0,
    execution_miss: 0,
    speed_shortage: 0,
    time_allocation_miss: 0,
  };
}

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

function computeRelapseFromBoolSeries(chronologicalSuccesses: boolean[]): {
  attempts: number;
  relapses: number;
  opportunities: number;
} {
  let seenSuccess = false;
  let opportunities = 0;
  let relapses = 0;
  for (const ok of chronologicalSuccesses) {
    if (seenSuccess) {
      opportunities += 1;
      if (!ok) relapses += 1;
    }
    if (ok) seenSuccess = true;
  }
  return {
    attempts: chronologicalSuccesses.length,
    relapses,
    opportunities,
  };
}

export function computeAdventureOsSnapshot(params: {
  theories: TheoryItem[];
  calculations: CalculationItem[];
  ankiCards: AnkiCard[];
  reviewLogs: AnkiReviewLog[];
  ankiMistakeLogs?: Record<string, AnkiMistakeLog>;
  fsrsSettings?: FsrsSettings;
  now?: Date;
}): AdventureOsSnapshot {
  const {
    theories,
    calculations,
    ankiCards,
    reviewLogs,
    ankiMistakeLogs = {},
    fsrsSettings,
    now = new Date(),
  } = params;

  const causeCounts = createEmptyCauseCounts();
  let totalMistakeEvents = 0;

  const addCauses = (causes: MistakeCauseId[], weight = 1) => {
    if (causes.length === 0) return;
    totalMistakeEvents += weight;
    causes.forEach((c) => {
      causeCounts[c] = (causeCounts[c] || 0) + weight;
    });
  };

  // 1. Collect Review Logs (Anki & Theory FSRS) chronologically
  const nonCramLogs = (reviewLogs || [])
    .filter((l) => l && !l.isCram)
    .slice()
    .sort((a, b) => (a.reviewedAtMs || 0) - (b.reviewedAtMs || 0));

  const ankiCardLogsByCard = new Map<string, AnkiReviewLog[]>();
  const theorySrsLogsByTheory = new Map<string, AnkiReviewLog[]>();

  let ankiDurationTotalSec = 0;
  let ankiDurationCount = 0;
  let ankiOnTimeCount = 0;
  let ankiTimeBudgetCount = 0;

  const ankiCardById = new Map<string, AnkiCard>();
  (ankiCards || []).forEach((c) => {
    if (c && !c.isDeleted) ankiCardById.set(c.id, c);
  });

  const loggedMistakeCardIds = new Set<string>();

  nonCramLogs.forEach((log) => {
    const causes = extractMistakeCauses(undefined, log.mistakeCauses);
    if (causes.length > 0) {
      addCauses(causes, 1);
      if (log.itemKind === 'anki') loggedMistakeCardIds.add(log.cardId);
    }

    if (log.itemKind === 'anki') {
      const arr = ankiCardLogsByCard.get(log.cardId) || [];
      arr.push(log);
      ankiCardLogsByCard.set(log.cardId, arr);

      if ((log.reviewDurationMs || 0) >= 500 && (log.reviewDurationMs || 0) <= 1_800_000) {
        const sec = log.reviewDurationMs / 1000;
        ankiDurationTotalSec += sec;
        ankiDurationCount += 1;
        const card = ankiCardById.get(log.cardId);
        const estSec = log.estimatedSeconds || (card?.estimatedMinutes ? card.estimatedMinutes * 60 : 0);
        if (estSec > 0) {
          ankiTimeBudgetCount += 1;
          if (sec <= estSec && log.rating !== 'again') {
            ankiOnTimeCount += 1;
          }
        }
      }
    } else if (log.itemKind === 'theory') {
      const arr = theorySrsLogsByTheory.get(log.cardId) || [];
      arr.push(log);
      theorySrsLogsByTheory.set(log.cardId, arr);
    }
  });

  // Fallback legacy/card-level mistake logs if not already captured on reviewLogs
  Object.values(ankiMistakeLogs || {}).forEach((m) => {
    if (!m?.cardId) return;
    if (loggedMistakeCardIds.has(m.cardId)) return;
    const causes = extractMistakeCauses(m.lastCategory, m.causes);
    if (causes.length > 0) {
      addCauses(causes, Math.max(1, m.count || 1));
    }
  });

  // 2. Collect Theory logs & 4-layer recall checks
  const allTheoryLogsChrono: Array<{
    theoryId: string;
    subjectId: SubjectId;
    score: number;
    repro: number;
    timeSeconds: number;
    recallChecks?: TheoryItem['history'][number]['recallChecks'];
    causes: MistakeCauseId[];
    sortTs: number;
  }> = [];

  let recallSamples = 0;
  let titleHits = 0;
  let headingsHits = 0;
  let reqHits = 0;
  let verbatimHits = 0;
  let recallSecSum = 0;
  let recallSecCount = 0;

  let theoryRelapseOpp = 0;
  let theoryRelapseCount = 0;
  const theoryRelapseByTheory = new Map<string, { relapses: number; opportunities: number }>();

  (theories || []).forEach((th) => {
    const hist = [...(th.history || [])];
    const srsLogs = theorySrsLogsByTheory.get(th.id) || [];

    const boolSeries: boolean[] = [];
    hist.forEach((h, idx) => {
      const causes = extractMistakeCauses(undefined, h.mistakeCauses);
      if (causes.length > 0) addCauses(causes, 1);

      const ok = (h.score || 0) >= 80;
      boolSeries.push(ok);

      if (h.recallChecks) {
        recallSamples += 1;
        if (h.recallChecks.title) titleHits += 1;
        if (h.recallChecks.headings) headingsHits += 1;
        if (h.recallChecks.requirements) reqHits += 1;
        if (h.recallChecks.verbatim) verbatimHits += 1;
      }
      if ((h.timeSeconds || 0) > 0) {
        recallSecSum += h.timeSeconds;
        recallSecCount += 1;
      }

      const sortTs = Date.parse(`${h.date || '2026-11-01'}T00:00:00Z`) + idx;
      allTheoryLogsChrono.push({
        theoryId: th.id,
        subjectId: th.subjectId,
        score: h.score || 0,
        repro: h.reproductionRate || h.score || 0,
        timeSeconds: h.timeSeconds || 0,
        recallChecks: h.recallChecks,
        causes,
        sortTs,
      });
    });

    srsLogs.forEach((sl) => {
      if (sl.recallChecks) {
        recallSamples += 1;
        if (sl.recallChecks.title) titleHits += 1;
        if (sl.recallChecks.headings) headingsHits += 1;
        if (sl.recallChecks.requirements) reqHits += 1;
        if (sl.recallChecks.verbatim) verbatimHits += 1;
      }
      if ((sl.reviewDurationMs || 0) > 500 && (sl.reviewDurationMs || 0) < 1_800_000) {
        recallSecSum += sl.reviewDurationMs / 1000;
        recallSecCount += 1;
      }
      boolSeries.push(sl.rating === 'good' || sl.rating === 'easy');
    });

    const rel = computeRelapseFromBoolSeries(boolSeries);
    theoryRelapseOpp += rel.opportunities;
    theoryRelapseCount += rel.relapses;
    theoryRelapseByTheory.set(th.id, { relapses: rel.relapses, opportunities: rel.opportunities });
  });

  allTheoryLogsChrono.sort((a, b) => a.sortTs - b.sortTs);

  // 3. Collect Calculation logs chronologically
  const allCalcLogsChrono: Array<{
    calcId: string;
    subjectId: SubjectId;
    isCorrect: boolean;
    isCompletedInTime: boolean;
    timeSeconds: number;
    targetSeconds: number;
    causes: MistakeCauseId[];
    sortTs: number;
  }> = [];

  const calcRelapseById = new Map<string, { relapses: number; opportunities: number }>();

  (calculations || []).forEach((calc) => {
    const logsAsc = [...(calc.logs || [])].reverse(); // calc.logs is newest-first
    const targetSec = (calc.targetMinutes || 8) * 60;
    const boolSeries: boolean[] = [];

    logsAsc.forEach((l, idx) => {
      const causes = extractMistakeCauses(l.errorCategory, l.mistakeCauses);
      if (!l.isCorrect && causes.length > 0) {
        addCauses(causes, 1);
      }
      boolSeries.push(Boolean(l.isCorrect));

      const logTargetSec = (l.targetMinutesUsed || calc.targetMinutes || 8) * 60;
      const inTime =
        typeof l.isCompletedInTime === 'boolean'
          ? l.isCompletedInTime
          : Boolean(l.isCorrect) && (l.timeSeconds || 0) > 0 && l.timeSeconds <= logTargetSec;

      const sortTs = Date.parse(`${l.date || '2026-11-01'}T00:00:00Z`) + idx;
      allCalcLogsChrono.push({
        calcId: calc.id,
        subjectId: calc.subjectId,
        isCorrect: Boolean(l.isCorrect),
        isCompletedInTime: inTime,
        timeSeconds: l.timeSeconds || 0,
        targetSeconds: logTargetSec || targetSec,
        causes,
        sortTs,
      });
    });

    const rel = computeRelapseFromBoolSeries(boolSeries);
    calcRelapseById.set(calc.id, { relapses: rel.relapses, opportunities: rel.opportunities });
  });

  allCalcLogsChrono.sort((a, b) => a.sortTs - b.sortTs);

  // 4. Overall Relapse Rate across Anki + Theory + Calc
  let totalRelapses = theoryRelapseCount;
  let totalRelapseOpp = theoryRelapseOpp;
  calcRelapseById.forEach((v) => {
    totalRelapses += v.relapses;
    totalRelapseOpp += v.opportunities;
  });

  const ankiRelapseByCard = new Map<string, { relapses: number; opportunities: number }>();
  ankiCardLogsByCard.forEach((logs, cardId) => {
    const rel = computeRelapseFromBoolSeries(logs.map((l) => l.rating !== 'again'));
    ankiRelapseByCard.set(cardId, { relapses: rel.relapses, opportunities: rel.opportunities });
    totalRelapses += rel.relapses;
    totalRelapseOpp += rel.opportunities;
  });

  // 5. Top Causes Sorted
  const topCauses = MISTAKE_CAUSE_LIST.map((m) => {
    const count = causeCounts[m.id] || 0;
    const percent = totalMistakeEvents > 0 ? Math.round((count / totalMistakeEvents) * 100) : 0;
    return { id: m.id, count, percent };
  })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);

  // 6. 5 Abilities Score Calculation (only when meaningful signals exist; else null)
  const ankiTotalReviews = nonCramLogs.filter((l) => l.itemKind === 'anki').length;
  const ankiPositiveReviews = nonCramLogs.filter(
    (l) => l.itemKind === 'anki' && l.rating !== 'again'
  ).length;
  const ankiAccuracyPct =
    ankiTotalReviews > 0 ? Math.round((ankiPositiveReviews / ankiTotalReviews) * 100) : null;

  const calcTotal = allCalcLogsChrono.length;
  const calcCorrect = allCalcLogsChrono.filter((l) => l.isCorrect).length;
  const calcAccuracyPct = calcTotal > 0 ? Math.round((calcCorrect / calcTotal) * 100) : null;
  const calcInTimeCount = allCalcLogsChrono.filter((l) => l.isCompletedInTime).length;
  const calcInTimePct = calcTotal > 0 ? Math.round((calcInTimeCount / calcTotal) * 100) : null;

  const totalActionSamples = ankiTotalReviews + calcTotal + allTheoryLogsChrono.length;

  const buildAbility = (
    id: AdventureAbilityId,
    weakCauses: MistakeCauseId[],
    basePct: number | null,
    sampleCount: number
  ): AbilityScoreItem => {
    const meta = ABILITY_META[id];
    const weakCauseCount = weakCauses.reduce((s, c) => s + (causeCounts[c] || 0), 0);
    if (sampleCount === 0 && weakCauseCount === 0) {
      return {
        id,
        label: meta.label,
        subLabel: meta.subLabel,
        score: null,
        sampleCount: 0,
        weakCauseCount: 0,
        hint: meta.hint,
      };
    }
    const base = basePct ?? 75;
    const penalty =
      totalActionSamples > 0
        ? Math.min(45, (weakCauseCount / Math.max(3, totalActionSamples)) * 110)
        : Math.min(45, weakCauseCount * 10);
    return {
      id,
      label: meta.label,
      subLabel: meta.subLabel,
      score: clampScore(base - penalty),
      sampleCount,
      weakCauseCount,
      hint: meta.hint,
    };
  };

  const avgTheoryReproPct =
    allTheoryLogsChrono.length > 0
      ? Math.round(
          allTheoryLogsChrono.reduce((s, t) => s + t.repro, 0) / allTheoryLogsChrono.length
        )
      : null;

  const avgAccuracyCombined =
    ankiAccuracyPct !== null && calcAccuracyPct !== null
      ? Math.round((ankiAccuracyPct + calcAccuracyPct) / 2)
      : calcAccuracyPct ?? ankiAccuracyPct ?? avgTheoryReproPct;

  const retrievalBase =
    recallSamples > 0
      ? Math.round(
          ((titleHits + headingsHits + reqHits + verbatimHits) / (recallSamples * 4)) * 100
        )
      : ankiAccuracyPct ?? avgTheoryReproPct;

  const executionBase =
    calcInTimePct !== null && calcAccuracyPct !== null
      ? Math.round(calcAccuracyPct * 0.6 + calcInTimePct * 0.4)
      : calcAccuracyPct ?? ankiAccuracyPct;

  const abilities: AbilityScoreItem[] = [
    buildAbility('observation', ['observation_miss'], avgAccuracyCombined, calcTotal + ankiTotalReviews),
    buildAbility('identification', ['identification_miss'], avgAccuracyCombined, totalActionSamples),
    buildAbility('retrieval', ['lack_of_knowledge', 'recall_failure'], retrievalBase, recallSamples + ankiTotalReviews + allTheoryLogsChrono.length),
    buildAbility('judgment', ['judgment_miss', 'time_allocation_miss'], calcAccuracyPct ?? avgAccuracyCombined, calcTotal + allTheoryLogsChrono.length),
    buildAbility('execution', ['execution_miss', 'speed_shortage'], executionBase, calcTotal + ankiTotalReviews),
  ];

  // 7. Muscle+ 7 KPI Comparisons (Earliest window vs Latest window — NO guessing!)
  const splitBaselineAndLatest = <T,>(items: T[]) => {
    if (items.length < 2) return null;
    const win = Math.max(1, Math.min(5, Math.floor(items.length / 2)));
    return {
      baseline: items.slice(0, win),
      latest: items.slice(items.length - win),
    };
  };

  // 7-1 正答率 (Anki + Calc combined chronological)
  const accuracyChrono = [
    ...nonCramLogs
      .filter((l) => l.itemKind === 'anki')
      .map((l) => ({ ts: l.reviewedAtMs || 0, ok: l.rating !== 'again' })),
    ...allCalcLogsChrono.map((l) => ({ ts: l.sortTs, ok: l.isCorrect })),
  ].sort((a, b) => a.ts - b.ts);

  const accSplit = splitBaselineAndLatest(accuracyChrono);
  const accBasePct = accSplit
    ? Math.round((accSplit.baseline.filter((x) => x.ok).length / accSplit.baseline.length) * 100)
    : null;
  const accLatestPct = accSplit
    ? Math.round((accSplit.latest.filter((x) => x.ok).length / accSplit.latest.length) * 100)
    : accuracyChrono.length === 1
    ? accuracyChrono[0].ok
      ? 100
      : 0
    : null;

  // 7-2 想起率 (Anki Good/Easy rate + FSRS logs)
  const recallChrono = nonCramLogs.map((l) => ({
    ts: l.reviewedAtMs || 0,
    ok: l.rating === 'good' || l.rating === 'easy',
  }));
  const recallSplit = splitBaselineAndLatest(recallChrono);
  const recallBasePct = recallSplit
    ? Math.round((recallSplit.baseline.filter((x) => x.ok).length / recallSplit.baseline.length) * 100)
    : null;
  const recallLatestPct = recallSplit
    ? Math.round((recallSplit.latest.filter((x) => x.ok).length / recallSplit.latest.length) * 100)
    : recallChrono.length === 1
    ? recallChrono[0].ok
      ? 100
      : 0
    : null;

  // 7-3 理論再現率
  const thSplit = splitBaselineAndLatest(allTheoryLogsChrono);
  const thBasePct = thSplit
    ? Math.round(thSplit.baseline.reduce((s, x) => s + x.repro, 0) / thSplit.baseline.length)
    : null;
  const thLatestPct = thSplit
    ? Math.round(thSplit.latest.reduce((s, x) => s + x.repro, 0) / thSplit.latest.length)
    : allTheoryLogsChrono.length === 1
    ? Math.round(allTheoryLogsChrono[0].repro)
    : null;

  // 7-4 平均処理時間 (Calc logs with timeSeconds > 0, fallback Anki durations)
  const timeLogsCalc = allCalcLogsChrono.filter((l) => l.timeSeconds > 0);
  const timeSplit = splitBaselineAndLatest(timeLogsCalc);
  const timeBaseSec = timeSplit
    ? Math.round(timeSplit.baseline.reduce((s, x) => s + x.timeSeconds, 0) / timeSplit.baseline.length)
    : null;
  const timeLatestSec = timeSplit
    ? Math.round(timeSplit.latest.reduce((s, x) => s + x.timeSeconds, 0) / timeSplit.latest.length)
    : timeLogsCalc.length === 1
    ? timeLogsCalc[0].timeSeconds
    : ankiDurationCount > 0
    ? Math.round(ankiDurationTotalSec / ankiDurationCount)
    : null;

  // 7-5 ミス率 (100 - 正答率)
  const missBasePct = accBasePct !== null ? 100 - accBasePct : null;
  const missLatestPct = accLatestPct !== null ? 100 - accLatestPct : null;

  // 7-6 再発率 (Relapse rate)
  const relapsePct =
    totalRelapseOpp > 0 ? Math.round((totalRelapses / totalRelapseOpp) * 100) : null;

  // 7-7 制限時間内完答率 (Calc inTime + Anki in-budget if available)
  const inTimeSeries = [
    ...allCalcLogsChrono.filter((l) => l.timeSeconds > 0).map((l) => ({ ts: l.sortTs, ok: l.isCompletedInTime })),
  ];
  const inTimeSplit = splitBaselineAndLatest(inTimeSeries);
  const inTimeBasePct = inTimeSplit
    ? Math.round((inTimeSplit.baseline.filter((x) => x.ok).length / inTimeSplit.baseline.length) * 100)
    : null;
  const inTimeLatestPct = inTimeSplit
    ? Math.round((inTimeSplit.latest.filter((x) => x.ok).length / inTimeSplit.latest.length) * 100)
    : inTimeSeries.length === 1
    ? inTimeSeries[0].ok
      ? 100
      : 0
    : ankiTimeBudgetCount > 0
    ? Math.round((ankiOnTimeCount / ankiTimeBudgetCount) * 100)
    : null;

  const makePctDelta = (base: number | null, latest: number | null, higherIsBetter: boolean) => {
    if (base === null || latest === null) return { deltaText: '初回比較待ち', isImproved: null };
    const diff = latest - base;
    const sign = diff > 0 ? '+' : '';
    return {
      deltaText: `${sign}${diff}%`,
      isImproved: diff === 0 ? null : higherIsBetter ? diff > 0 : diff < 0,
    };
  };

  const kpis: GrowthKpiComparison[] = [
    {
      id: 'accuracy',
      label: '正答率',
      baselineLabel: '初期記録',
      baselineText: accBasePct !== null ? `${accBasePct}%` : '記録待ち',
      latestLabel: '直近',
      latestText: accLatestPct !== null ? `${accLatestPct}%` : '未計測',
      ...makePctDelta(accBasePct, accLatestPct, true),
      sampleCount: accuracyChrono.length,
    },
    {
      id: 'recall',
      label: '即時想起率',
      baselineLabel: '初期記録',
      baselineText: recallBasePct !== null ? `${recallBasePct}%` : '記録待ち',
      latestLabel: '直近',
      latestText: recallLatestPct !== null ? `${recallLatestPct}%` : '未計測',
      ...makePctDelta(recallBasePct, recallLatestPct, true),
      sampleCount: recallChrono.length,
    },
    {
      id: 'theory_repro',
      label: '理論再現率',
      baselineLabel: '初期記録',
      baselineText: thBasePct !== null ? `${thBasePct}%` : '記録待ち',
      latestLabel: '直近',
      latestText: thLatestPct !== null ? `${thLatestPct}%` : '未計測',
      ...makePctDelta(thBasePct, thLatestPct, true),
      sampleCount: allTheoryLogsChrono.length,
    },
    {
      id: 'avg_time',
      label: '平均処理時間',
      baselineLabel: '初期記録',
      baselineText: timeBaseSec !== null ? formatSeconds(timeBaseSec) : '記録待ち',
      latestLabel: '直近',
      latestText: timeLatestSec !== null ? formatSeconds(timeLatestSec) : '未計測',
      deltaText:
        timeBaseSec !== null && timeLatestSec !== null
          ? `${timeLatestSec - timeBaseSec > 0 ? '+' : ''}${timeLatestSec - timeBaseSec}秒`
          : '初回比較待ち',
      isImproved:
        timeBaseSec !== null && timeLatestSec !== null
          ? timeLatestSec === timeBaseSec
            ? null
            : timeLatestSec < timeBaseSec
          : null,
      sampleCount: timeLogsCalc.length || ankiDurationCount,
    },
    {
      id: 'mistake_rate',
      label: 'ミス率',
      baselineLabel: '初期記録',
      baselineText: missBasePct !== null ? `${missBasePct}%` : '記録待ち',
      latestLabel: '直近',
      latestText: missLatestPct !== null ? `${missLatestPct}%` : '未計測',
      ...makePctDelta(missBasePct, missLatestPct, false),
      sampleCount: accuracyChrono.length,
    },
    {
      id: 'relapse_rate',
      label: '再発率（忘却戻り）',
      baselineLabel: '再テスト数',
      baselineText: totalRelapseOpp > 0 ? `${totalRelapseOpp}回` : '集計待ち',
      latestLabel: '再発率',
      latestText: relapsePct !== null ? `${relapsePct}%` : '未計測',
      deltaText: totalRelapseOpp > 0 ? `再発 ${totalRelapses}回` : '2周目以降で算出',
      isImproved: relapsePct !== null ? relapsePct <= 15 : null,
      sampleCount: totalRelapseOpp,
    },
    {
      id: 'in_time_completion',
      label: '制限時間内完答率',
      baselineLabel: '初期記録',
      baselineText: inTimeBasePct !== null ? `${inTimeBasePct}%` : '記録待ち',
      latestLabel: '直近',
      latestText: inTimeLatestPct !== null ? `${inTimeLatestPct}%` : '未計測',
      ...makePctDelta(inTimeBasePct, inTimeLatestPct, true),
      sampleCount: inTimeSeries.length || ankiTimeBudgetCount,
    },
  ];

  // 8. Auto-Extract Weak Topics Across All 4 Subjects
  const weakTopics: AdventureWeakTopicItem[] = [];

  // 8a. Theory weak extraction
  (theories || []).forEach((th) => {
    if (th.priorityRank === 'D') return;
    const hist = th.history || [];
    const srsLogs = theorySrsLogsByTheory.get(th.id) || [];
    const rel = theoryRelapseByTheory.get(th.id) || { relapses: 0, opportunities: 0 };
    const latestHist = hist[hist.length - 1];
    const latestSrs = srsLogs[srsLogs.length - 1];

    const attempts = hist.length + srsLogs.length;
    const passCount =
      hist.filter((h) => h.score >= 80).length +
      srsLogs.filter((l) => l.rating === 'good' || l.rating === 'easy').length;
    const acc = attempts > 0 ? Math.round((passCount / attempts) * 100) : null;
    const relapseRate =
      rel.opportunities > 0 ? Math.round((rel.relapses / rel.opportunities) * 100) : null;

    // Missing recall layers on latest check
    const latestRecall = latestHist?.recallChecks || latestSrs?.recallChecks;
    const missingLayers: string[] = [];
    if (latestRecall) {
      if (!latestRecall.title) missingLayers.push('タイトル');
      if (!latestRecall.headings) missingLayers.push('見出し');
      if (!latestRecall.requirements) missingLayers.push('要件');
      if (!latestRecall.verbatim) missingLayers.push('原文');
    }

    const causeFreq = new Map<MistakeCauseId, number>();
    hist.forEach((h) =>
      extractMistakeCauses(undefined, h.mistakeCauses).forEach((c) =>
        causeFreq.set(c, (causeFreq.get(c) || 0) + 1)
      )
    );
    srsLogs.forEach((l) =>
      extractMistakeCauses(undefined, l.mistakeCauses).forEach((c) =>
        causeFreq.set(c, (causeFreq.get(c) || 0) + 1)
      )
    );
    const topCauses = Array.from(causeFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([c]) => c)
      .slice(0, 2);

    const isCh1Maint = isResidentCh1MaintenanceTheory(th);
    const isCh3Main = isResidentCh3MainTheory(th);
    const priorityBonus =
      (th.subjectId === 'resident' ? 14 : th.subjectId === 'liquor' ? 10 : 4) +
      (isCh3Main ? 10 : 0) -
      (isCh1Maint ? 12 : 0);
    const rankBonus = th.priorityRank === 'S' ? 14 : th.priorityRank === 'A' ? 8 : 2;
    let score = 0;
    const badges: string[] = [];

    if (rel.relapses > 0) {
      score += 35 + (relapseRate || 0) * 0.4;
      badges.push(`再発${rel.relapses}回 (${relapseRate}%)`);
    }
    if (acc !== null && acc < 80) {
      score += (80 - acc) * 0.8;
      badges.push(`定着 ${acc}%`);
    }
    if (latestHist && latestHist.score < 80) {
      score += 20;
      badges.push(`直近 ${latestHist.score}点`);
    }
    if (latestSrs && latestSrs.rating === 'again') {
      score += 26;
      badges.push('直近Again');
    }
    if (missingLayers.length > 0) {
      score += missingLayers.length * 10;
      badges.push(`想起欠落: ${missingLayers.join('・')}`);
    }
    if (th.priorityRank === 'S' && !isCh1Maint && (th.currentStage || 1) === 1 && attempts === 0) {
      score += 18;
      badges.push(isCh3Main ? '第3章メイン未着手' : 'Sランク未着手');
    }

    if (score >= 18) {
      weakTopics.push({
        id: `weak-th-${th.id}`,
        kind: 'theory',
        subjectId: th.subjectId,
        targetId: th.id,
        title: `${th.theoryNumber} ${th.title}`,
        priorityScore: Math.round(score + priorityBonus + rankBonus),
        accuracyPercent: acc,
        relapseRatePercent: relapseRate,
        avgSeconds:
          latestHist?.timeSeconds && latestHist.timeSeconds > 0 ? latestHist.timeSeconds : null,
        targetSeconds: th.standardMinutes ? th.standardMinutes * 60 : null,
        retrievabilityPercent: null,
        lapses: rel.relapses,
        topCauses,
        reasonBadges: badges.slice(0, 3),
        recommendedAction:
          missingLayers.length > 0
            ? `${missingLayers.join('・')}に絞ってLv.${Math.min(4, (th.currentStage || 1) + 1)}再出力`
            : '白紙想起テストで80点以上へ引き上げ',
      });
    }
  });

  // 8b. Calculation weak extraction (all 4 subjects)
  (calculations || []).forEach((calc) => {
    const logs = calc.logs || [];
    const attempts = logs.length;
    const targetSec = (calc.targetMinutes || 8) * 60;
    const rel = calcRelapseById.get(calc.id) || { relapses: 0, opportunities: 0 };

    if (attempts === 0) {
      // Surface unattempted liquor / bookkeeping / financial / core resident drills modestly
      const isCore = calc.subjectId === 'liquor' || calc.subjectId === 'bookkeeping' || calc.subjectId === 'financial';
      if (isCore) {
        weakTopics.push({
          id: `weak-calc-${calc.id}`,
          kind: 'calc',
          subjectId: calc.subjectId,
          targetId: calc.id,
          title: calc.title,
          priorityScore: calc.subjectId === 'liquor' ? 28 : 24,
          accuracyPercent: null,
          relapseRatePercent: null,
          avgSeconds: null,
          targetSeconds: targetSec,
          retrievabilityPercent: null,
          lapses: 0,
          topCauses: [],
          reasonBadges: ['未計測（ベースライン測定）'],
          recommendedAction: `目標${calc.targetMinutes}分で初回タイム測定`,
        });
      }
      return;
    }

    const correctCount = logs.filter((l) => l.isCorrect).length;
    const acc = Math.round((correctCount / attempts) * 100);
    const inTimeCount = logs.filter((l) =>
      typeof l.isCompletedInTime === 'boolean'
        ? l.isCompletedInTime
        : l.isCorrect && l.timeSeconds > 0 && l.timeSeconds <= targetSec
    ).length;
    const inTimePct = Math.round((inTimeCount / attempts) * 100);
    const avgSec = Math.round(logs.reduce((s, l) => s + (l.timeSeconds || 0), 0) / attempts);
    const latest = logs[0];
    const relapseRate =
      rel.opportunities > 0 ? Math.round((rel.relapses / rel.opportunities) * 100) : null;

    const causeFreq = new Map<MistakeCauseId, number>();
    logs.forEach((l) => {
      if (l.isCorrect) return;
      extractMistakeCauses(l.errorCategory, l.mistakeCauses).forEach((c) =>
        causeFreq.set(c, (causeFreq.get(c) || 0) + 1)
      );
    });
    const topCauses = Array.from(causeFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([c]) => c)
      .slice(0, 2);

    let score = 0;
    const badges: string[] = [];
    if (acc < 80) {
      score += (80 - acc) * 0.9;
      badges.push(`正答率 ${acc}%`);
    }
    if (rel.relapses > 0) {
      score += 28 + (relapseRate || 0) * 0.35;
      badges.push(`再発${rel.relapses}回`);
    }
    if (latest && !latest.isCorrect) {
      score += 22;
      badges.push('直近×');
    }
    if (avgSec > targetSec) {
      const over = avgSec - targetSec;
      score += Math.min(35, Math.round(over / 8));
      badges.push(`目標+${formatSeconds(over)}超過`);
    } else if (inTimePct < 70) {
      score += 16;
      badges.push(`時間内完答 ${inTimePct}%`);
    }

    if (score >= 16) {
      weakTopics.push({
        id: `weak-calc-${calc.id}`,
        kind: 'calc',
        subjectId: calc.subjectId,
        targetId: calc.id,
        title: calc.title,
        priorityScore: Math.round(score + (calc.subjectId === 'resident' ? 10 : 5)),
        accuracyPercent: acc,
        relapseRatePercent: relapseRate,
        avgSeconds: avgSec,
        targetSeconds: targetSec,
        retrievabilityPercent: null,
        lapses: rel.relapses,
        topCauses,
        reasonBadges: badges.slice(0, 3),
        recommendedAction:
          avgSec > targetSec
            ? `処理工程を削り目標${calc.targetMinutes}分以内で再計測`
            : `${topCauses[0] ? MISTAKE_CAUSE_META[topCauses[0]].shortLabel : '誤答'}対策として再演習`,
      });
    }
  });

  // 8c. Anki weak cards extraction (high lapses / low R / relapse / mistake log)
  (ankiCards || []).forEach((card) => {
    if (card.isDeleted) return;
    const subCfg =
      fsrsSettings?.perSubject?.[card.subjectId] || getDefaultSubjectFsrsConfig(card.subjectId);
    const r = computeCardRetrievability(card, subCfg, now);
    const rPct = r !== null ? Math.round(r * 100) : null;
    const lapses = card.lapses || 0;
    const rel = ankiRelapseByCard.get(card.id) || { relapses: 0, opportunities: 0 };
    const logs = ankiCardLogsByCard.get(card.id) || [];
    const mistake = ankiMistakeLogs[card.id];

    const causeFreq = new Map<MistakeCauseId, number>();
    logs.forEach((l) =>
      extractMistakeCauses(undefined, l.mistakeCauses).forEach((c) =>
        causeFreq.set(c, (causeFreq.get(c) || 0) + 1)
      )
    );
    if (mistake) {
      extractMistakeCauses(mistake.lastCategory, mistake.causes).forEach((c) =>
        causeFreq.set(c, (causeFreq.get(c) || 0) + Math.max(1, mistake.count || 1))
      );
    }
    const topCauses = Array.from(causeFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([c]) => c)
      .slice(0, 2);

    const attempts = logs.length;
    const acc =
      attempts > 0
        ? Math.round((logs.filter((l) => l.rating !== 'again').length / attempts) * 100)
        : null;
    const relapseRate =
      rel.opportunities > 0 ? Math.round((rel.relapses / rel.opportunities) * 100) : null;

    let score = 0;
    const badges: string[] = [];
    if (lapses >= 1) {
      score += lapses * 14;
      badges.push(`忘却 ${lapses}回`);
    }
    if (rel.relapses > 0) {
      score += rel.relapses * 18;
      badges.push(`再発 ${rel.relapses}回`);
    }
    if (rPct !== null && rPct < 85) {
      score += (85 - rPct) * 0.9;
      badges.push(`想起確率 R:${rPct}%`);
    }
    if (mistake?.count) {
      score += Math.min(24, mistake.count * 8);
    }

    if (score >= 18) {
      const titleLine =
        card.sourceExam ||
        card.front
          .split('\n')
          .map((l) => l.trim())
          .find(Boolean) ||
        'Ankiカード';
      weakTopics.push({
        id: `weak-anki-${card.id}`,
        kind: 'anki',
        subjectId: card.subjectId,
        targetId: card.id,
        title: titleLine,
        priorityScore: Math.round(score + (card.subjectId === 'resident' ? 8 : 4)),
        accuracyPercent: acc,
        relapseRatePercent: relapseRate,
        avgSeconds:
          logs.length > 0
            ? Math.round(logs.reduce((s, l) => s + (l.reviewDurationMs || 0), 0) / logs.length / 1000)
            : null,
        targetSeconds: card.estimatedMinutes ? card.estimatedMinutes * 60 : null,
        retrievabilityPercent: rPct,
        lapses,
        topCauses,
        reasonBadges: badges.slice(0, 3),
        recommendedAction: 'Ankiで即想起チェック＆暗記シートで全体構造確認',
      });
    }
  });

  weakTopics.sort((a, b) => b.priorityScore - a.priorityScore);

  // 9. Per-Subject Summaries (all 4 subjects)
  const subjectIds: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
  const subjectSummaries = subjectIds.map((subId) => {
    const subCalcs = allCalcLogsChrono.filter((l) => l.subjectId === subId);
    const subAnki = nonCramLogs.filter((l) => l.itemKind === 'anki' && l.subjectId === subId);
    const subTotal = subCalcs.length + subAnki.length;
    const subCorrect =
      subCalcs.filter((l) => l.isCorrect).length +
      subAnki.filter((l) => l.rating !== 'again').length;
    const acc = subTotal > 0 ? Math.round((subCorrect / subTotal) * 100) : null;

    const inTimePct =
      subCalcs.length > 0
        ? Math.round(
            (subCalcs.filter((l) => l.isCompletedInTime).length / subCalcs.length) * 100
          )
        : null;

    let subRelapses = 0;
    let subOpp = 0;
    (theories || [])
      .filter((t) => t.subjectId === subId)
      .forEach((t) => {
        const r = theoryRelapseByTheory.get(t.id);
        if (r) {
          subRelapses += r.relapses;
          subOpp += r.opportunities;
        }
      });
    (calculations || [])
      .filter((c) => c.subjectId === subId)
      .forEach((c) => {
        const r = calcRelapseById.get(c.id);
        if (r) {
          subRelapses += r.relapses;
          subOpp += r.opportunities;
        }
      });
    (ankiCards || [])
      .filter((c) => !c.isDeleted && c.subjectId === subId)
      .forEach((c) => {
        const r = ankiRelapseByCard.get(c.id);
        if (r) {
          subRelapses += r.relapses;
          subOpp += r.opportunities;
        }
      });

    const subMistakes =
      subCalcs.filter((l) => !l.isCorrect).length +
      subAnki.filter((l) => l.rating === 'again').length;

    return {
      subjectId: subId,
      accuracyPercent: acc,
      relapseRatePercent: subOpp > 0 ? Math.round((subRelapses / subOpp) * 100) : null,
      inTimeCompletionPercent: inTimePct,
      weakCount: weakTopics.filter((w) => w.subjectId === subId).length,
      mistakeCount: subMistakes,
    };
  });

  return {
    totalMistakeEvents,
    causeCounts,
    topCauses,
    abilities,
    kpis,
    theoryRecallSummary: {
      sampleCount: recallSamples,
      titleRate: recallSamples > 0 ? Math.round((titleHits / recallSamples) * 100) : null,
      headingsRate: recallSamples > 0 ? Math.round((headingsHits / recallSamples) * 100) : null,
      requirementsRate: recallSamples > 0 ? Math.round((reqHits / recallSamples) * 100) : null,
      verbatimRate: recallSamples > 0 ? Math.round((verbatimHits / recallSamples) * 100) : null,
      avgRecallSeconds: recallSecCount > 0 ? Math.round(recallSecSum / recallSecCount) : null,
      relapseRate:
        theoryRelapseOpp > 0 ? Math.round((theoryRelapseCount / theoryRelapseOpp) * 100) : null,
    },
    subjectSummaries,
    weakTopics: weakTopics.slice(0, 12),
  };
}

export function getSubjectShortLabel(subjectId: SubjectId): string {
  return SUBJECT_LABELS_JA[subjectId] || subjectId;
}
