import {
  SubjectInfo,
  SubjectId,
  TheoryItem,
  CalculationItem,
  CalculationLog,
  CalcStageBottleneck,
  CalcStageId,
  StudySession,
  MonthlyMilestone,
  WeakCalcDiagnosis,
  AchievementBadge,
  PersonalRecordItem,
  PassRankInfo,
} from '../types';
import { StorageService } from '../services/storage';
import { getJSTDateString, addDaysJST, normalizePillarKey } from './date';
import {
  evaluateCalcSpeedGate,
  getEffectiveCalcTargetMinutes,
  isCalcLogCompletedInTime,
} from './learningOs';
import {
  isResidentCh1MaintenanceTheory,
  isResidentCh3MainTheory,
} from './theoryPriority';

export const SUBJECT_NAMES: Record<SubjectId, string> = {
  resident: '住民税',
  liquor: '酒税法',
  bookkeeping: '簿記論',
  financial: '財務諸表論',
};

export const SUBJECT_COLORS: Record<SubjectId, string> = {
  resident: '#F59E0B',
  liquor: '#EC4899',
  bookkeeping: '#3B82F6',
  financial: '#10B981',
};

export const ERROR_CATEGORY_LABELS: Record<CalculationLog['errorCategory'], string> = {
  none: 'ミスなし',
  lack_of_knowledge: '① 知識不足',
  recall_failure: '② 想起不足',
  identification_miss: '③ 識別ミス',
  observation_miss: '④ 観察ミス',
  judgment_miss: '⑤ 判断ミス',
  structure_gap: '⑤b 計算構造の理解不足',
  execution_miss: '⑥ 処理ミス',
  speed_shortage: '⑦ 速度不足',
  time_allocation_miss: '⑧ 時間配分ミス',
  procedure_stalled: '⑤ 解法手順不発（旧）',
  calc_mistake: '⑥ 計算・転記ミス（旧）',
  misread: '④ 問題文読み違い（旧）',
};

export interface MasteryStarMeta {
  level: number;
  label: string;
  shortLabel: string;
  starClass: string;
  textClass: string;
  borderClass: string;
  bgClass: string;
}

export function getMasteryStarMeta(stage: number = 1): MasteryStarMeta {
  const level = Math.min(Math.max(Math.round(stage || 1), 1), 5);
  switch (level) {
    case 5:
      return {
        level: 5,
        label: 'Lv.5 本試験完成',
        shortLabel: 'Lv.5',
        starClass: 'text-lime-400 fill-lime-400',
        textClass: 'text-lime-300',
        borderClass: 'border-lime-500/40',
        bgClass: 'bg-lime-950/30',
      };
    case 4:
      return {
        level: 4,
        label: 'Lv.4 白紙再現',
        shortLabel: 'Lv.4',
        starClass: 'text-cyan-400 fill-cyan-400',
        textClass: 'text-cyan-300',
        borderClass: 'border-cyan-500/40',
        bgClass: 'bg-cyan-950/30',
      };
    case 3:
      return {
        level: 3,
        label: 'Lv.3 規範要件',
        shortLabel: 'Lv.3',
        starClass: 'text-amber-400 fill-amber-400',
        textClass: 'text-amber-300',
        borderClass: 'border-amber-500/40',
        bgClass: 'bg-amber-950/30',
      };
    case 2:
      return {
        level: 2,
        label: 'Lv.2 柱完成',
        shortLabel: 'Lv.2',
        starClass: 'text-violet-400 fill-violet-400',
        textClass: 'text-violet-300',
        borderClass: 'border-violet-500/40',
        bgClass: 'bg-violet-950/30',
      };
    case 1:
    default:
      return {
        level: 1,
        label: 'Lv.1 未学習・始動',
        shortLabel: 'Lv.1',
        starClass: 'text-rose-400 fill-rose-400',
        textClass: 'text-rose-300',
        borderClass: 'border-rose-500/40',
        bgClass: 'bg-rose-950/30',
      };
  }
}

export function resolveTheoryPillarsList(theory: TheoryItem): Array<{
  parentHeading: string;
  num: string;
  heading: string;
  defaultStatus?: 'mastered' | 'learning' | 'weak';
  mnemonic?: string;
}> {
  if (theory.parentSections && theory.parentSections.length > 0) {
    return theory.parentSections.flatMap((p) =>
      (p.subSections || []).map((s) => ({
        parentHeading: `${p.num} ${p.heading}`,
        num: s.num,
        heading: s.heading,
        defaultStatus: s.status,
        mnemonic: s.mnemonic,
      }))
    );
  }
  if (theory.structuredSubSections && theory.structuredSubSections.length > 0) {
    return theory.structuredSubSections.map((s) => ({
      parentHeading: '主要柱構成',
      num: s.num,
      heading: s.heading,
      defaultStatus: s.status,
      mnemonic: s.mnemonic,
    }));
  }
  return (theory.lv2Outline || []).map((line, i) => ({
    parentHeading: '答案構成',
    num: `[${i + 1}]`,
    heading: line,
    defaultStatus: 'weak',
  }));
}

export function resolvePillarStatus(
  theory: TheoryItem,
  pillarHeading: string,
  initialStatus?: 'mastered' | 'learning' | 'weak',
  vaultOverride?: Record<string, any>
): { status: 'mastered' | 'learning' | 'weak'; lockCount: number } {
  const vault = vaultOverride ?? StorageService.getPillarVault();
  const normH = normalizePillarKey(pillarHeading);
  const vEntry = vault[`${theory.id}::${pillarHeading}`] || vault[`${theory.id}::${normH}`];
  const pStat = theory.pillarStatuses?.[pillarHeading] || theory.pillarStatuses?.[normH];

  if (vEntry && vEntry.isUserAction) {
    if (pStat && pStat.isUserAction === true && (pStat.updatedAt || 0) >= (vEntry.updatedAt || 0)) {
      return { status: pStat.status, lockCount: pStat.lockCount ?? 0 };
    }
    return { status: vEntry.status, lockCount: vEntry.lockCount ?? 0 };
  }
  if (pStat && pStat.isUserAction === true) {
    return { status: pStat.status, lockCount: pStat.lockCount ?? 0 };
  }
  if (pStat) {
    return { status: pStat.status, lockCount: pStat.lockCount ?? 0 };
  }
  const fallback = initialStatus || 'weak';
  return {
    status: fallback,
    lockCount: fallback === 'mastered' ? 2 : fallback === 'learning' ? 1 : 0,
  };
}

export function getTheoryPillarCounts(theory: TheoryItem, vaultOverride?: Record<string, any>) {
  const vault = vaultOverride ?? StorageService.getPillarVault();
  const pillars = resolveTheoryPillarsList(theory);
  let mastered = 0;
  let learning = 0;
  let weak = 0;
  const weakHeadings: string[] = [];

  pillars.forEach((p) => {
    const resolved = resolvePillarStatus(theory, p.heading, p.defaultStatus, vault);
    if (resolved.status === 'mastered') mastered++;
    else if (resolved.status === 'learning') learning++;
    else {
      weak++;
      weakHeadings.push(p.heading);
    }
  });

  const total = pillars.length;
  const completionRate = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return { total, mastered, learning, weak, weakHeadings, completionRate };
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  totalMinutes: number;
  bySubject: Record<SubjectId, number>;
  byType: { theory: number; calc: number; anki: number; lecture: number };
  avgTheoryScore: number | null;
}

export interface MonthlySeriesPoint {
  monthKey: string;
  label: string;
  totalHours: number;
  bySubjectHours: Record<SubjectId, number>;
}

export function computeStudySeriesAndComparisons(
  sessions: StudySession[],
  theories: TheoryItem[],
  calculations: CalculationItem[]
) {
  const todayStr = getJSTDateString();
  const realSessions = sessions.filter((s) => s.minutes > 0 && s.date);

  // Build 14-day window (past 7 days vs prior 7 days)
  const dayMap = new Map<string, DailySeriesPoint>();
  for (let i = 13; i >= 0; i--) {
    const dStr = addDaysJST(todayStr, -i);
    const [, m, d] = dStr.split('-');
    dayMap.set(dStr, {
      date: dStr,
      label: `${Number(m)}/${Number(d)}`,
      totalMinutes: 0,
      bySubject: { resident: 0, liquor: 0, bookkeeping: 0, financial: 0 },
      byType: { theory: 0, calc: 0, anki: 0, lecture: 0 },
      avgTheoryScore: null,
    });
  }

  realSessions.forEach((s) => {
    const point = dayMap.get(s.date);
    if (!point) return;
    point.totalMinutes += s.minutes;
    if (point.bySubject[s.subjectId] !== undefined) {
      point.bySubject[s.subjectId] += s.minutes;
    }
    const tKey = s.type in point.byType ? s.type : 'theory';
    point.byType[tKey] += s.minutes;
  });

  // Map daily average theory practice scores
  const dayScores = new Map<string, number[]>();
  theories.forEach((t) => {
    (t.history || []).forEach((h) => {
      if (h.date && typeof h.score === 'number') {
        const list = dayScores.get(h.date) || [];
        list.push(h.score);
        dayScores.set(h.date, list);
      }
    });
  });
  dayScores.forEach((scores, date) => {
    const point = dayMap.get(date);
    if (point && scores.length > 0) {
      point.avgTheoryScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    }
  });

  const last14Days = Array.from(dayMap.values());
  const thisWeekDays = last14Days.slice(7); // rolling 7 days including today
  const prevWeekDays = last14Days.slice(0, 7);

  const todayMinutes = last14Days[last14Days.length - 1]?.totalMinutes || 0;
  const thisWeekMinutes = thisWeekDays.reduce((sum, d) => sum + d.totalMinutes, 0);
  const prevWeekMinutes = prevWeekDays.reduce((sum, d) => sum + d.totalMinutes, 0);
  const weekDeltaMinutes = thisWeekMinutes - prevWeekMinutes;

  // Monthly series (last 6 months ending at current JST month)
  const [curYear, curMonth] = todayStr.split('-').map(Number);
  const monthlyPoints: MonthlySeriesPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(curYear, curMonth - 1 - offset, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth() + 1;
    const mk = `${y}-${String(m).padStart(2, '0')}`;
    const bySubMins: Record<SubjectId, number> = { resident: 0, liquor: 0, bookkeeping: 0, financial: 0 };
    realSessions.forEach((s) => {
      if (s.date.startsWith(mk) && bySubMins[s.subjectId] !== undefined) {
        bySubMins[s.subjectId] += s.minutes;
      }
    });
    const totalMins = Object.values(bySubMins).reduce((a, b) => a + b, 0);
    monthlyPoints.push({
      monthKey: mk,
      label: `${m}月`,
      totalHours: Math.round((totalMins / 60) * 10) / 10,
      bySubjectHours: {
        resident: Math.round((bySubMins.resident / 60) * 10) / 10,
        liquor: Math.round((bySubMins.liquor / 60) * 10) / 10,
        bookkeeping: Math.round((bySubMins.bookkeeping / 60) * 10) / 10,
        financial: Math.round((bySubMins.financial / 60) * 10) / 10,
      },
    });
  }

  // Past-self comparison: theory reproduction trend (latest vs earliest recorded attempts)
  const allTheoryLogs = theories.flatMap((t) =>
    (t.history || []).map((h) => ({ ...h, theoryId: t.id }))
  );
  let theoryScoreDelta: number | null = null;
  let latestAvgTheoryScore: number | null = null;
  if (allTheoryLogs.length >= 2) {
    const sorted = [...allTheoryLogs].sort((a, b) => a.date.localeCompare(b.date));
    const split = Math.max(1, Math.floor(sorted.length / 2));
    const earlier = sorted.slice(0, split);
    const recent = sorted.slice(split);
    const earlierAvg = earlier.reduce((s, l) => s + l.score, 0) / earlier.length;
    const recentAvg = recent.reduce((s, l) => s + l.score, 0) / recent.length;
    latestAvgTheoryScore = Math.round(recentAvg);
    theoryScoreDelta = Math.round(recentAvg - earlierAvg);
  } else if (allTheoryLogs.length === 1) {
    latestAvgTheoryScore = allTheoryLogs[0].score;
  }

  // Calculation past-self speedup comparison (first attempt vs best PR across measured drills)
  let totalSavedSeconds = 0;
  let measuredCalcCount = 0;
  calculations.forEach((c) => {
    if (c.logs.length > 0 && c.bestTimeSeconds > 0) {
      const oldestLog = c.logs[c.logs.length - 1];
      if (oldestLog && oldestLog.timeSeconds >= c.bestTimeSeconds) {
        totalSavedSeconds += oldestLog.timeSeconds - c.bestTimeSeconds;
        measuredCalcCount++;
      }
    }
  });
  const avgSpeedupSeconds = measuredCalcCount > 0 ? Math.round(totalSavedSeconds / measuredCalcCount) : 0;

  return {
    todayMinutes,
    thisWeekDays,
    last14Days,
    monthlyPoints,
    thisWeekHours: Math.round((thisWeekMinutes / 60) * 10) / 10,
    prevWeekHours: Math.round((prevWeekMinutes / 60) * 10) / 10,
    weekDeltaHours: Math.round((weekDeltaMinutes / 60) * 10) / 10,
    theoryScoreDelta,
    latestAvgTheoryScore,
    avgSpeedupSeconds,
    measuredCalcCount,
  };
}

export function computeCalculationDiagnostics(calculations: CalculationItem[]) {
  let totalAttempts = 0;
  let totalCorrect = 0;
  let timedAttempts = 0;
  let onTimeCount = 0;
  let shortenedCalcCount = 0;
  let totalDurationSec = 0;
  let targetComparisons = 0;
  let totalTargetGapSec = 0; // negative means beating target!
  let prCount = 0;

  const errorBreakdown: Record<Exclude<CalculationLog['errorCategory'], 'none'>, number> = {
    lack_of_knowledge: 0,
    recall_failure: 0,
    identification_miss: 0,
    observation_miss: 0,
    judgment_miss: 0,
    structure_gap: 0,
    execution_miss: 0,
    speed_shortage: 0,
    time_allocation_miss: 0,
    procedure_stalled: 0,
    calc_mistake: 0,
    misread: 0,
  };

  const weakItems: WeakCalcDiagnosis[] = [];
  const calcTrendPoints: Array<{ label: string; timeSeconds: number; targetSeconds: number; isCorrect: boolean; title: string }> = [];

  calculations.forEach((calc) => {
    const activeTargetMin = getEffectiveCalcTargetMinutes(calc);
    const targetSec = activeTargetMin * 60;
    const gate = evaluateCalcSpeedGate(calc);
    if (gate.phase === 'speed_shortening' && gate.savedMinutesPerSolve > 0) {
      shortenedCalcCount++;
    }
    const logs = calc.logs || [];
    let itemCorrect = 0;
    const itemErrors: Record<CalculationLog['errorCategory'], number> = {
      none: 0,
      lack_of_knowledge: 0,
      recall_failure: 0,
      identification_miss: 0,
      observation_miss: 0,
      judgment_miss: 0,
      structure_gap: 0,
      execution_miss: 0,
      speed_shortage: 0,
      time_allocation_miss: 0,
      procedure_stalled: 0,
      calc_mistake: 0,
      misread: 0,
    };

    logs.forEach((l) => {
      totalAttempts++;
      totalDurationSec += l.timeSeconds || 0;
      if (l.isCorrect) {
        totalCorrect++;
        itemCorrect++;
      } else {
        const list =
          Array.isArray(l.mistakeCauses) && l.mistakeCauses.length > 0
            ? l.mistakeCauses
            : l.errorCategory && l.errorCategory !== 'none'
            ? [l.errorCategory]
            : [];
        list.forEach((cat) => {
          errorBreakdown[cat] = (errorBreakdown[cat] || 0) + 1;
          itemErrors[cat] = (itemErrors[cat] || 0) + 1;
        });
      }
      if (
        l.practiceMode !== 'recall_first' &&
        l.practiceMode !== 'rationale' &&
        (l.timeSeconds || 0) > 0
      ) {
        timedAttempts++;
        if (l.isCorrect && isCalcLogCompletedInTime(l, calc.targetMinutes || 10)) {
          onTimeCount++;
        }
      }
      if (l.isPersonalBest) prCount++;

      calcTrendPoints.push({
        label: l.date.slice(5),
        timeSeconds: l.timeSeconds,
        targetSeconds: targetSec,
        isCorrect: l.isCorrect,
        title: calc.title,
      });
    });

    const refTime = calc.bestTimeSeconds > 0 ? calc.bestTimeSeconds : logs[0]?.timeSeconds || 0;
    if (refTime > 0) {
      targetComparisons++;
      totalTargetGapSec += refTime - targetSec;
    }

    const attempts = logs.length;
    const accuracyPercent = attempts > 0 ? Math.round((itemCorrect / attempts) * 100) : 0;
    const latestLog = logs[0];
    const latestSeconds = latestLog?.timeSeconds || 0;
    const gap = refTime > 0 ? refTime - targetSec : 0;

    let topErr: CalculationLog['errorCategory'] = 'none';
    let topErrCount = 0;
    (Object.keys(itemErrors) as Array<CalculationLog['errorCategory']>).forEach((k) => {
      if (k !== 'none' && itemErrors[k] > topErrCount) {
        topErrCount = itemErrors[k];
        topErr = k;
      }
    });

    // Weak extraction criteria: unattempted bookkeeping/resident items OR low accuracy OR latest wrong OR exceeds target time
    let weakScore = 0;
    const reasons: string[] = [];
    if (attempts === 0) {
      weakScore += 35;
      reasons.push('未演習');
    } else {
      if (accuracyPercent < 75) {
        weakScore += 100 - accuracyPercent;
        reasons.push(`正答率${accuracyPercent}%`);
      }
      if (latestLog && !latestLog.isCorrect) {
        weakScore += 30;
        reasons.push('直近ミス');
      }
      if (gap > 0) {
        weakScore += Math.min(40, Math.round(gap / 10));
        reasons.push(`目標+${gap}秒超過`);
      }
      if (calc.consecutiveCorrect === 0 && attempts > 0) {
        weakScore += 15;
      }
    }

    if (weakScore > 0) {
      weakItems.push({
        calcId: calc.id,
        subjectId: calc.subjectId,
        title: calc.title,
        category: calc.category,
        attempts,
        accuracyPercent,
        targetSeconds: targetSec,
        bestSeconds: calc.bestTimeSeconds,
        latestSeconds,
        targetGapSeconds: gap,
        topErrorCategory: topErr,
        weakScore,
        reasonLabel: reasons.join(' · ') || '要反復チェック',
      });
    }
  });

  const stageAgg = new Map<
    CalcStageId,
    { label: string; samples: number; sumActual: number; sumTarget: number }
  >();

  calculations.forEach((calc) => {
    (calc.logs || []).forEach((l) => {
      if (Array.isArray(l.stageLaps)) {
        l.stageLaps.forEach((lap) => {
          if (!lap?.stageId) return;
          const prev = stageAgg.get(lap.stageId) || {
            label: lap.label || lap.stageId,
            samples: 0,
            sumActual: 0,
            sumTarget: 0,
          };
          prev.samples += 1;
          prev.sumActual += Number(lap.actualSeconds) || 0;
          prev.sumTarget += Number(lap.targetSeconds) || 0;
          stageAgg.set(lap.stageId, prev);
        });
      }
    });
  });

  const stageBottlenecks: CalcStageBottleneck[] = Array.from(stageAgg.entries())
    .map(([stageId, v]) => {
      const avgActualSeconds = Math.round(v.sumActual / v.samples);
      const avgTargetSeconds = Math.round(v.sumTarget / v.samples);
      const avgDeltaSeconds = avgActualSeconds - avgTargetSeconds;
      const ratioPercent =
        avgTargetSeconds > 0 ? Math.round((avgActualSeconds / avgTargetSeconds) * 100) : 100;
      return {
        stageId,
        label: v.label,
        samples: v.samples,
        avgActualSeconds,
        avgTargetSeconds,
        avgDeltaSeconds,
        ratioPercent,
      };
    })
    .sort((a, b) => b.ratioPercent - a.ratioPercent);

  weakItems.sort((a, b) => b.weakScore - a.weakScore);

  const accuracyPercent = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const onTimeRatePercent =
    timedAttempts > 0 ? Math.round((onTimeCount / timedAttempts) * 100) : null;
  const avgSolveSeconds = totalAttempts > 0 ? Math.round(totalDurationSec / totalAttempts) : 0;
  const avgTargetGapSeconds = targetComparisons > 0 ? Math.round(totalTargetGapSec / targetComparisons) : 0;

  return {
    totalAttempts,
    totalCorrect,
    timedAttempts,
    onTimeCount,
    onTimeRatePercent,
    shortenedCalcCount,
    accuracyPercent,
    avgSolveSeconds,
    avgTargetGapSeconds,
    prCount,
    errorBreakdown,
    weakItems: weakItems.slice(0, 8),
    recentTrend: calcTrendPoints.slice(0, 12).reverse(),
    stageBottlenecks,
  };
}

export function computeGamification(
  subjects: SubjectInfo[],
  sessions: StudySession[],
  theories: TheoryItem[],
  calculations: CalculationItem[],
  streakDays: number
): {
  achievements: AchievementBadge[];
  personalRecords: PersonalRecordItem[];
  passRank: PassRankInfo;
} {
  const vault = StorageService.getPillarVault();
  const realSessions = sessions.filter((s) => s.minutes > 0);
  const sessionHours = realSessions.reduce((sum, s) => sum + s.minutes, 0) / 60;
  const subjectHours = subjects.reduce((sum, s) => sum + (s.currentHours || 0), 0);
  const totalHours = Math.round(Math.max(sessionHours, subjectHours) * 10) / 10;

  // Daily max minutes
  const minsByDay = new Map<string, number>();
  realSessions.forEach((s) => {
    minsByDay.set(s.date, (minsByDay.get(s.date) || 0) + s.minutes);
  });
  const bestDayMinutes = Array.from(minsByDay.values()).reduce((m, v) => Math.max(m, v), 0);

  // Theory totals across ALL subjects
  let totalPillars = 0;
  let masteredPillars = 0;
  let lv5Theories = 0;
  let bestTheoryScore = 0;
  theories.forEach((t) => {
    const counts = getTheoryPillarCounts(t, vault);
    totalPillars += counts.total;
    masteredPillars += counts.mastered;
    if ((t.currentStage || 1) >= 5) lv5Theories++;
    if ((t.bestScore || 0) > bestTheoryScore) bestTheoryScore = t.bestScore;
  });

  // Calculation totals
  let calcPrTotal = 0;
  let maxCalcStreak = 0;
  calculations.forEach((c) => {
    calcPrTotal += c.logs.filter((l) => l.isPersonalBest).length;
    if ((c.consecutiveCorrect || 0) > maxCalcStreak) {
      maxCalcStreak = c.consecutiveCorrect;
    }
  });

  const achievements: AchievementBadge[] = [
    {
      id: 'ach-streak-7',
      title: '7日連続トレーニング',
      description: '7日連続で学習セッションを記録',
      category: 'streak',
      unlocked: streakDays >= 7,
      progressText: `${Math.min(streakDays, 7)}/7日`,
      progressPercent: Math.min(100, Math.round((streakDays / 7) * 100)),
      accentColor: '#A3E635',
    },
    {
      id: 'ach-streak-30',
      title: '30日継続の鉄人',
      description: '30日連続で継続学習を達成',
      category: 'streak',
      unlocked: streakDays >= 30,
      progressText: `${Math.min(streakDays, 30)}/30日`,
      progressPercent: Math.min(100, Math.round((streakDays / 30) * 100)),
      accentColor: '#F59E0B',
    },
    {
      id: 'ach-calc-pr-1',
      title: '自己ベスト更新 (PR)',
      description: '計算タイムアタックで最速記録を達成',
      category: 'calc',
      unlocked: calcPrTotal >= 1,
      progressText: `${Math.min(calcPrTotal, 1)}/1回`,
      progressPercent: calcPrTotal >= 1 ? 100 : 0,
      accentColor: '#22D3EE',
    },
    {
      id: 'ach-calc-streak-5',
      title: '反射神経・5連続正解',
      description: '同一計算問題で5回連続正解を達成',
      category: 'calc',
      unlocked: maxCalcStreak >= 5,
      progressText: `${Math.min(maxCalcStreak, 5)}/5連続`,
      progressPercent: Math.min(100, Math.round((maxCalcStreak / 5) * 100)),
      accentColor: '#3B82F6',
    },
    {
      id: 'ach-theory-pillars-20',
      title: '理論20柱 完全◎突破',
      description: '20本以上の理論の柱を◎状態に仕上げる',
      category: 'theory',
      unlocked: masteredPillars >= 20,
      progressText: `${Math.min(masteredPillars, 20)}/20柱`,
      progressPercent: Math.min(100, Math.round((masteredPillars / 20) * 100)),
      accentColor: '#10B981',
    },
    {
      id: 'ach-theory-lv5',
      title: '白紙完全再現 (Lv.5)',
      description: '理論論点1つ以上をLv.5本試験完成へ到達',
      category: 'theory',
      unlocked: lv5Theories >= 1,
      progressText: `${lv5Theories}論点達成`,
      progressPercent: lv5Theories >= 1 ? 100 : 0,
      accentColor: '#8B5CF6',
    },
    {
      id: 'ach-hours-100',
      title: '累計100時間突破',
      description: '4科目合計100時間の学習を積み上げる',
      category: 'hours',
      unlocked: totalHours >= 100,
      progressText: `${Math.min(totalHours, 100)}/100h`,
      progressPercent: Math.min(100, Math.round((totalHours / 100) * 100)),
      accentColor: '#EC4899',
    },
    {
      id: 'ach-hours-300',
      title: '累計300時間 マイルストーン',
      description: '合格圏に向けた300時間の大台を突破',
      category: 'hours',
      unlocked: totalHours >= 300,
      progressText: `${Math.min(totalHours, 300)}/300h`,
      progressPercent: Math.min(100, Math.round((totalHours / 300) * 100)),
      accentColor: '#A3E635',
    },
  ];

  const personalRecords: PersonalRecordItem[] = [
    {
      id: 'pr-day',
      label: '1日最長集中記録',
      valueText: bestDayMinutes > 0 ? `${Math.floor(bestDayMinutes / 60)}h ${bestDayMinutes % 60}m` : '未記録',
      subText: bestDayMinutes > 0 ? `計 ${bestDayMinutes}分` : '演習で自動計測',
      accentColor: '#A3E635',
    },
    {
      id: 'pr-theory',
      label: '理論最高再現スコア',
      valueText: bestTheoryScore > 0 ? `${bestTheoryScore}点` : '未計測',
      subText: `Lv.5完成 ${lv5Theories}論点`,
      accentColor: '#8B5CF6',
    },
    {
      id: 'pr-calc',
      label: '計算PR更新回数',
      valueText: `${calcPrTotal}回`,
      subText: `最長連勝 ${maxCalcStreak}連続`,
      accentColor: '#22D3EE',
    },
    {
      id: 'pr-streak',
      label: '現在連続学習日数',
      valueText: `${streakDays}日`,
      subText: `◎暗記柱 ${masteredPillars}/${totalPillars}本`,
      accentColor: '#F59E0B',
    },
  ];

  // Pass Rank computed strictly from real study hours (max 50%) + ◎ mastery ratio (max 35%) + calc PR/streak (max 15%)
  const hourScore = Math.min(50, (totalHours / 900) * 50);
  const pillarRatio = totalPillars > 0 ? masteredPillars / totalPillars : 0;
  const theoryScore = Math.min(35, pillarRatio * 35);
  const calcAndStreakScore = Math.min(15, calcPrTotal * 1.5 + Math.min(streakDays, 14) * 0.5);
  const composite = Math.round(hourScore + theoryScore + calcAndStreakScore);

  let passRank: PassRankInfo;
  if (composite >= 80) {
    passRank = {
      rank: 'A',
      title: 'Rank A · 本試験合格圏',
      nextTitle: '最高位到達（本番で勝ち切る維持期）',
      xpPercent: composite,
      summary: `累計${totalHours}h・理論◎${Math.round(pillarRatio * 100)}%到達。仕上げの維持フェーズ。`,
    };
  } else if (composite >= 55) {
    passRank = {
      rank: 'B',
      title: 'Rank B · 本試験標準クラス',
      nextTitle: 'Rank A (80%) で合格圏突破',
      xpPercent: composite,
      summary: '主要論点と計算型の土台が完成。白紙Lv.5と時間短縮でAランクへ。',
    };
  } else if (composite >= 30) {
    passRank = {
      rank: 'C',
      title: 'Rank C · 実戦鍛錬期',
      nextTitle: 'Rank B (55%) で本試験標準へ',
      xpPercent: composite,
      summary: '習慣化と柱の定着が進行中。未学習Lv.1論点と計算ミス原因を潰そう。',
    };
  } else if (composite >= 12) {
    passRank = {
      rank: 'D',
      title: 'Rank D · 基礎構築フェーズ',
      nextTitle: 'Rank C (30%) で実戦鍛錬期へ',
      xpPercent: composite,
      summary: '基礎固めがスタート。住民税の柱と毎日計算タイムアタックを積み上げよう。',
    };
  } else {
    passRank = {
      rank: 'E',
      title: 'Rank E · 始動チャレンジャー',
      nextTitle: 'Rank D (12%) へ昇格',
      xpPercent: Math.max(2, composite),
      summary: 'まずは未学習論点のタイトル・柱暗記と最初のタイム計測を記録しよう。',
    };
  }

  return { achievements, personalRecords, passRank };
}

export function buildCompactAIAnalysisPayload(
  subjects: SubjectInfo[],
  sessions: StudySession[],
  theories: TheoryItem[],
  calculations: CalculationItem[],
  milestones: MonthlyMilestone[],
  streakDays: number
) {
  const vault = StorageService.getPillarVault();
  const series = computeStudySeriesAndComparisons(sessions, theories, calculations);
  const calcDiag = computeCalculationDiagnostics(calculations);

  // Resident weak pillars
  const residentWeakPillars: Array<{ theoryId: string; title: string; weakCount: number; samplePillars: string[] }> = [];
  const liquorUnmemorized: Array<{ theoryId: string; title: string; stage: number; priorityRank: string }> = [];

  theories.forEach((t) => {
    const counts = getTheoryPillarCounts(t, vault);
    if (t.subjectId === 'resident' && counts.weak > 0 && t.priorityRank !== 'D') {
      residentWeakPillars.push({
        theoryId: t.id,
        title: `${t.theoryNumber} ${t.title}`,
        weakCount: counts.weak,
        samplePillars: counts.weakHeadings.slice(0, 3),
      });
    }
    if (t.subjectId === 'liquor' && (t.currentStage || 1) <= 2 && t.priorityRank !== 'D') {
      liquorUnmemorized.push({
        theoryId: t.id,
        title: `${t.theoryNumber} ${t.title}`,
        stage: t.currentStage || 1,
        priorityRank: t.priorityRank,
      });
    }
  });

  const theoryById = new Map(theories.map((t) => [t.id, t]));
  residentWeakPillars.sort((a, b) => {
    const ta = theoryById.get(a.theoryId);
    const tb = theoryById.get(b.theoryId);
    const aTier = isResidentCh3MainTheory(ta) ? 0 : isResidentCh1MaintenanceTheory(ta) ? 2 : 1;
    const bTier = isResidentCh3MainTheory(tb) ? 0 : isResidentCh1MaintenanceTheory(tb) ? 2 : 1;
    if (aTier !== bTier) return aTier - bTier;
    return b.weakCount - a.weakCount;
  });

  const bookkeepingCalcs = calculations.filter((c) => c.subjectId === 'bookkeeping');
  const financialCalcs = calculations.filter((c) => c.subjectId === 'financial');
  const bkAttempts = bookkeepingCalcs.reduce((s, c) => s + c.logs.length, 0);
  const finAttempts = financialCalcs.reduce((s, c) => s + c.logs.length, 0);

  const bkHours = subjects.find((s) => s.id === 'bookkeeping')?.currentHours || 0;
  const finHours = subjects.find((s) => s.id === 'financial')?.currentHours || 0;
  const resHours = subjects.find((s) => s.id === 'resident')?.currentHours || 0;
  const liqHours = subjects.find((s) => s.id === 'liquor')?.currentHours || 0;

  return {
    todayDate: getJSTDateString(),
    streakDays,
    subjectHours: { resident: resHours, liquor: liqHours, bookkeeping: bkHours, financial: finHours },
    thisWeekHours: series.thisWeekHours,
    prevWeekHours: series.prevWeekHours,
    weekDeltaHours: series.weekDeltaHours,
    residentWeakPillars: residentWeakPillars.slice(0, 8),
    liquorUnmemorized: liquorUnmemorized.slice(0, 8),
    bookkeepingCalcStats: { problemsCount: bookkeepingCalcs.length, totalAttempts: bkAttempts },
    financialCalcStats: { problemsCount: financialCalcs.length, totalAttempts: finAttempts },
    calcAccuracyPercent: calcDiag.accuracyPercent,
    errorBreakdown: calcDiag.errorBreakdown,
    weakCalcProblems: calcDiag.weakItems.slice(0, 5).map((w) => ({
      calcId: w.calcId,
      subjectId: w.subjectId,
      title: w.title,
      reason: w.reasonLabel,
    })),
    currentMilestone: milestones[0] || null,
  };
}
