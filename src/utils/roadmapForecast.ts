import {
  AnkiCard,
  CalculationItem,
  MonthlyMilestone,
  StudySession,
  SubjectId,
  SubjectInfo,
  TheoryItem,
} from '../types';
import { StorageService } from '../services/storage';
import { getTheoryPillarCounts, SUBJECT_COLORS, SUBJECT_NAMES } from './analytics';
import { addDaysJST, getJSTDateString } from './date';
import {
  evaluateCalcSpeedGate,
  getEffectiveCalcTargetMinutes,
  isCalcLogCompletedInTime,
} from './learningOs';

export const EXAM_DATE_JST = '2027-08-04';
export const TARGET_TOTAL_HOURS = 900;

export type ForecastScenarioMode = 'composite' | 'actual14d' | 'plan' | 'strict_mastery';

export type ForecastHealthStatus =
  | 'completed'
  | 'ahead'
  | 'on_track'
  | 'behind'
  | 'no_recent_data';

export type SubjectBottleneckKind = 'none' | 'hours' | 'theory' | 'calc';

export interface ForecastTrajectoryPoint {
  key: string;
  label: string;
  dateStr: string;
  isPastOrToday: boolean;
  actualHours: number | null;
  projectedHours: number | null;
  planHours: number | null;
}

export interface SubjectPassForecast {
  subjectId: SubjectId;
  subjectName: string;
  color: string;
  targetHours: number;
  currentHours: number;
  remainingHours: number;
  hoursProgressPct: number;
  actual14dDailyHours: number;
  planDailyHours: number;
  scenarioDailyHours: number;
  hoursForecastDate: string | null;
  // Theory & Anki readiness
  hasTheoryTrack: boolean;
  theoryTotalCount: number;
  theoryLv4PlusCount: number;
  theoryPillarsMastered: number;
  theoryPillarsTotal: number;
  theoryMasteredPct: number | null;
  theoryAvgStage: number | null;
  ankiTotalCount: number;
  ankiRetainedCount: number;
  theoryReadinessPct: number | null;
  // Calculation readiness
  hasCalcTrack: boolean;
  calcTotalCount: number;
  calcAttemptedCount: number;
  calcStrictMasteredCount: number;
  calcAccuracyPct: number | null;
  calcInTimePct: number | null;
  calcReadinessPct: number | null;
  // Unified Pass-Readiness Output
  overallReadinessPct: number;
  passForecastDate: string | null;
  examMarginDays: number | null; // positive = finishes before 2027-08-04, negative = after exam
  status: ForecastHealthStatus;
  bottleneck: SubjectBottleneckKind;
  bottleneckDetail: string;
  recommendedActionLabel: string;
  recommendedTargetId?: string;
}

export interface Overall900hForecast {
  todayStr: string;
  examDateStr: string;
  daysUntilExam: number;
  targetTotalHours: number;
  currentTotalHours: number;
  remainingHours: number;
  progressPct: number;
  actual14dTotalHours: number;
  actual14dDailyHours: number;
  planDailyHours: number;
  requiredDailyToExam: number;
  scenarioDailyHours: number;
  dailyPaceGapToRequired: number;
  hasRecentActualData: boolean;
  predictedDate: string | null;
  examMarginDays: number | null; // positive = before exam, negative = overdue
  status: ForecastHealthStatus;
  currentMonthPlannedHours: number;
  currentMonthPlanGapHours: number;
  trajectoryPoints: ForecastTrajectoryPoint[];
  // Strict mastery (zero-hour) forecast fields
  unitLabel: 'h' | '%';
  strictReadinessPct: number;
  strictReadySubjectCount: number;
  strictTheoryRemainingPillars: number;
  strictTheoryBelowLv4Count: number;
  strictCalcMasteredCount: number;
  strictCalcTotalCount: number;
  strict30dVelocityPctPerDay: number;
  hasRecentMasteryData: boolean;
}

export interface PassRoadmapForecastResult {
  scenario: ForecastScenarioMode;
  overall: Overall900hForecast;
  subjects: SubjectPassForecast[];
}

export interface ComputeForecastInput {
  subjects: SubjectInfo[];
  sessions: StudySession[];
  theories: TheoryItem[];
  calculations: CalculationItem[];
  ankiCards?: AnkiCard[];
  milestones: MonthlyMilestone[];
  scenario?: ForecastScenarioMode;
  todayStr?: string;
  vaultOverride?: Record<string, any>;
}

const MS_PER_DAY = 86400000;

function parseJstDateUtcMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return Date.UTC(y || 2026, (m || 1) - 1, d || 1);
}

export function diffDaysJST(fromDateStr: string, toDateStr: string): number {
  const fromMs = parseJstDateUtcMs(fromDateStr);
  const toMs = parseJstDateUtcMs(toDateStr);
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function formatForecastDateJa(dateStr: string | null): string {
  if (!dateStr) return '計測待ち';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${y}/${m}/${d}`;
}

export function formatMarginDaysJa(marginDays: number | null): string {
  if (marginDays === null) return '--';
  if (marginDays > 0) return `試験${marginDays}日前倒し`;
  if (marginDays === 0) return '試験日当日着地';
  return `試験+${Math.abs(marginDays)}日超過`;
}

function getMonthEndDateStr(monthKey: string): string {
  if (monthKey === '2027-08') return EXAM_DATE_JST;
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return EXAM_DATE_JST;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
}

function resolveHealthStatus(
  isCompleted: boolean,
  hasDataOrPlan: boolean,
  marginDays: number | null
): ForecastHealthStatus {
  if (isCompleted) return 'completed';
  if (!hasDataOrPlan || marginDays === null) return 'no_recent_data';
  if (marginDays >= 14) return 'ahead';
  if (marginDays >= 0) return 'on_track';
  return 'behind';
}

function computePlanDailyPace(
  currentTotalHours: number,
  remainingHours: number,
  daysUntilExam: number,
  sortedMilestones: MonthlyMilestone[],
  todayStr: string
): { planDailyHours: number; currentMonthPlannedHours: number } {
  const currentMonthKey = todayStr.slice(0, 7);
  const currentMs =
    sortedMilestones.find((m) => m.monthKey === currentMonthKey) ||
    sortedMilestones.find((m) => m.monthKey >= currentMonthKey) ||
    sortedMilestones[sortedMilestones.length - 1];

  const currentMonthPlannedHours = currentMs?.targetTotalHours ?? TARGET_TOTAL_HOURS;

  if (remainingHours <= 0 || daysUntilExam <= 0) {
    return { planDailyHours: 0, currentMonthPlannedHours };
  }

  // Base full-roadmap daily requirement to hit 900h by 2027-08-04
  const fullRemainingDaily = remainingHours / daysUntilExam;

  // Near-term milestone slope (reacts immediately when user edits upcoming monthly targets)
  const futureMilestones = sortedMilestones.filter((m) => m.monthKey >= currentMonthKey);
  if (futureMilestones.length === 0) {
    return {
      planDailyHours: Math.round(fullRemainingDaily * 100) / 100,
      currentMonthPlannedHours,
    };
  }

  // Pick a near-term horizon milestone (~1 to 2 months out) to capture edited milestone intensity
  const horizonMs = futureMilestones[Math.min(1, futureMilestones.length - 1)];
  const horizonDate = getMonthEndDateStr(horizonMs.monthKey);
  const daysToHorizon = Math.max(14, diffDaysJST(todayStr, horizonDate));
  const nearTermDelta = Math.max(0, horizonMs.targetTotalHours - currentTotalHours);
  const nearTermDaily = nearTermDelta / daysToHorizon;

  // 65% full schedule + 35% edited near-term milestone schedule so plan reflects both 900h deadline and monthly edits
  const blendedPlan = fullRemainingDaily * 0.65 + nearTermDaily * 0.35;
  return {
    planDailyHours: Math.round(Math.max(0.1, blendedPlan) * 100) / 100,
    currentMonthPlannedHours,
  };
}

function pickScenarioDailyPace(
  scenario: ForecastScenarioMode,
  actual14dDaily: number,
  planDaily: number,
  hasAnyActual14d: boolean
): number {
  if (scenario === 'plan') return planDaily;
  if (scenario === 'actual14d') return actual14dDaily;
  // Composite: 60% trailing 14-day actual + 40% monthly milestone plan
  // When there is zero actual data in the past 14 days, expose planDaily as provisional reference
  // while keeping hasRecentActualData=false so UI clearly distinguishes reference vs measured pace.
  if (!hasAnyActual14d) return planDaily;
  return Math.round((actual14dDaily * 0.6 + planDaily * 0.4) * 100) / 100;
}

export function computePassRoadmapForecast({
  subjects,
  sessions,
  theories,
  calculations,
  ankiCards = [],
  milestones,
  scenario = 'composite',
  todayStr = getJSTDateString(),
  vaultOverride,
}: ComputeForecastInput): PassRoadmapForecastResult {
  const vault = vaultOverride ?? StorageService.getPillarVault();
  const realSessions = sessions.filter((s) => s.minutes > 0 && s.date);
  const sortedMilestones = [...milestones].sort((a, b) => a.monthKey.localeCompare(b.monthKey));

  // 1. Overall & Subject Hours
  const totalSessionMins = realSessions.reduce((sum, s) => sum + s.minutes, 0);
  const sessionTotalHours = Math.round((totalSessionMins / 60) * 10) / 10;
  const subjectCurrentTotalHours =
    Math.round(subjects.reduce((sum, s) => sum + (s.currentHours || 0), 0) * 10) / 10;
  const currentTotalHours = Math.max(sessionTotalHours, subjectCurrentTotalHours);
  const remainingHours = Math.max(0, Math.round((TARGET_TOTAL_HOURS - currentTotalHours) * 10) / 10);
  const progressPct = Math.min(100, Math.round((currentTotalHours / TARGET_TOTAL_HOURS) * 100));
  const daysUntilExam = Math.max(0, diffDaysJST(todayStr, EXAM_DATE_JST));
  const requiredDailyToExam =
    daysUntilExam > 0 ? Math.round((remainingHours / daysUntilExam) * 100) / 100 : remainingHours;

  // 2. Trailing 14-Day Window Actuals (inclusive: today-13 .. today)
  const windowStartStr = addDaysJST(todayStr, -13);
  let actual14dTotalMinutes = 0;
  const actual14dMinsBySubject: Record<SubjectId, number> = {
    resident: 0,
    liquor: 0,
    bookkeeping: 0,
    financial: 0,
  };
  const sessionMinsBySubject: Record<SubjectId, number> = {
    resident: 0,
    liquor: 0,
    bookkeeping: 0,
    financial: 0,
  };

  realSessions.forEach((s) => {
    if (sessionMinsBySubject[s.subjectId] !== undefined) {
      sessionMinsBySubject[s.subjectId] += s.minutes;
    }
    if (s.date >= windowStartStr && s.date <= todayStr) {
      actual14dTotalMinutes += s.minutes;
      if (actual14dMinsBySubject[s.subjectId] !== undefined) {
        actual14dMinsBySubject[s.subjectId] += s.minutes;
      }
    }
  });

  const actual14dTotalHours = Math.round((actual14dTotalMinutes / 60) * 10) / 10;
  const actual14dDailyHours = Math.round((actual14dTotalMinutes / 60 / 14) * 100) / 100;
  const hasRecentActualData = actual14dTotalMinutes > 0;

  // 3. Plan Daily Pace & Overall 900h Forecast
  const { planDailyHours, currentMonthPlannedHours } = computePlanDailyPace(
    currentTotalHours,
    remainingHours,
    daysUntilExam,
    sortedMilestones,
    todayStr
  );

  const scenarioDailyHours = pickScenarioDailyPace(
    scenario,
    actual14dDailyHours,
    planDailyHours,
    hasRecentActualData
  );

  let overallPredictedDate: string | null = null;
  let overallExamMarginDays: number | null = null;

  if (remainingHours <= 0) {
    overallPredictedDate = todayStr;
    overallExamMarginDays = daysUntilExam;
  } else if (scenarioDailyHours > 0 && (scenario === 'plan' || hasRecentActualData || scenario === 'composite')) {
    // Note: in actual14d with 0 recent minutes, scenarioDailyHours is 0 so predictedDate stays null
    const rawDaysNeeded = Math.ceil(remainingHours / scenarioDailyHours);
    // Guard against runaway dates > 10 years when pace is near zero
    const boundedDaysNeeded = Math.min(3650, Math.max(1, rawDaysNeeded));
    overallPredictedDate = addDaysJST(todayStr, boundedDaysNeeded);
    overallExamMarginDays = diffDaysJST(overallPredictedDate, EXAM_DATE_JST);
  }

  const overallStatus = resolveHealthStatus(
    remainingHours <= 0,
    scenario === 'plan' || hasRecentActualData,
    overallExamMarginDays
  );

  // 4. Trajectory Points (Today + Monthly Milestones up to 2027-08)
  const currentMonthKey = todayStr.slice(0, 7);
  const trajectoryPoints: ForecastTrajectoryPoint[] = [];

  // Past/current anchor: Today
  trajectoryPoints.push({
    key: 'today',
    label: '現在',
    dateStr: todayStr,
    isPastOrToday: true,
    actualHours: currentTotalHours,
    projectedHours: currentTotalHours,
    planHours:
      sortedMilestones.find((m) => m.monthKey === currentMonthKey)?.targetTotalHours ??
      currentTotalHours,
  });

  sortedMilestones.forEach((ms) => {
    if (ms.monthKey < currentMonthKey) return;
    const msEndDate = getMonthEndDateStr(ms.monthKey);
    const daysAhead = Math.max(0, diffDaysJST(todayStr, msEndDate));
    const projected =
      scenarioDailyHours > 0
        ? Math.min(
            TARGET_TOTAL_HOURS,
            Math.round((currentTotalHours + scenarioDailyHours * daysAhead) * 10) / 10
          )
        : currentTotalHours;

    const [, mStr] = ms.monthKey.split('-');
    trajectoryPoints.push({
      key: ms.monthKey,
      label: `${ms.monthKey === '2027-08' ? '8月試験' : `${Number(mStr)}月`}`,
      dateStr: msEndDate,
      isPastOrToday: false,
      actualHours: null,
      projectedHours: projected,
      planHours: ms.targetTotalHours,
    });
  });

  // 5. Per-Subject Pass-Readiness Forecast (+ Strict Mastery Tracking)
  const isStrictMode = scenario === 'strict_mastery';
  const window30StartStr = addDaysJST(todayStr, -29);

  const totalRemainingAcrossSubjects = subjects.reduce((sum, sub) => {
    const sesH = Math.round(((sessionMinsBySubject[sub.id] || 0) / 60) * 10) / 10;
    const curH = Math.max(sub.currentHours || 0, sesH);
    return sum + Math.max(0, sub.targetHours - curH);
  }, 0);

  let strictTheoryRemainingPillarsSum = 0;
  let strictTheoryBelowLv4Sum = 0;
  let strictCalcMasteredSum = 0;
  let strictCalcTotalSum = 0;
  let strictTotalRemainingUnits = 0;
  let strictTotalAchievedUnits30d = 0;

  const subjectForecasts: SubjectPassForecast[] = subjects.map((sub) => {
    const sesHours = Math.round(((sessionMinsBySubject[sub.id] || 0) / 60) * 10) / 10;
    const currentHours = Math.max(sub.currentHours || 0, sesHours);
    const remainingSubHours = Math.max(0, Math.round((sub.targetHours - currentHours) * 10) / 10);
    const hoursProgressPct = Math.min(100, Math.round((currentHours / Math.max(1, sub.targetHours)) * 100));

    const actual14dDailySub =
      Math.round(((actual14dMinsBySubject[sub.id] || 0) / 60 / 14) * 100) / 100;

    // Proportional share of planned pace weighted 60% by remaining subject hours & 40% by target ratio
    const remShare =
      totalRemainingAcrossSubjects > 0
        ? remainingSubHours / totalRemainingAcrossSubjects
        : sub.targetHours / TARGET_TOTAL_HOURS;
    const targetShare = sub.targetHours / TARGET_TOTAL_HOURS;
    const blendedShare = remShare * 0.6 + targetShare * 0.4;
    const planDailySub =
      remainingSubHours <= 0
        ? 0
        : Math.round(Math.max(0.15, planDailyHours * blendedShare) * 100) / 100;

    let scenarioDailySub = 0;
    if (remainingSubHours > 0 && !isStrictMode) {
      if (scenario === 'plan') {
        scenarioDailySub = planDailySub;
      } else if (scenario === 'actual14d') {
        scenarioDailySub = actual14dDailySub;
      } else {
        scenarioDailySub = hasRecentActualData
          ? Math.round((actual14dDailySub * 0.6 + planDailySub * 0.4) * 100) / 100
          : planDailySub;
      }
    }

    const hoursDaysNeeded = isStrictMode
      ? null
      : remainingSubHours <= 0
      ? 0
      : scenarioDailySub > 0
      ? Math.min(3650, Math.ceil(remainingSubHours / scenarioDailySub))
      : null;
    const hoursForecastDate =
      hoursDaysNeeded === null
        ? null
        : hoursDaysNeeded === 0
        ? todayStr
        : addDaysJST(todayStr, hoursDaysNeeded);

    // --- Theory & Anki Readiness ---
    const allSubTheories = theories.filter((t) => t.subjectId === sub.id);
    const activeSubTheories = allSubTheories.filter((t) => t.priorityRank !== 'D');
    const evalTheories = activeSubTheories.length > 0 ? activeSubTheories : allSubTheories;

    let theoryPillarsMastered = 0;
    let theoryPillarsLearning = 0;
    let theoryPillarsTotal = 0;
    let theoryLv4PlusCount = 0;
    let stageSum = 0;
    let strictStageSum = 0;
    let recentMasteredPillars30d = 0;
    let recentPassingTheoryHistory30d = 0;
    let weakestTheoryId: string | undefined;
    let weakestTheoryScore = Infinity;

    evalTheories.forEach((t) => {
      const counts = getTheoryPillarCounts(t, vault);
      theoryPillarsMastered += counts.mastered;
      theoryPillarsLearning += counts.learning;
      theoryPillarsTotal += counts.total;
      const st = Math.min(5, Math.max(1, t.currentStage || 1));
      stageSum += st;
      if (st >= 4) theoryLv4PlusCount++;
      // Strict stage credit: Lv.1-2 (read/browsing) = 0; Lv.3 = 0.33; Lv.4 = 0.67; Lv.5 = 1.0
      strictStageSum += Math.max(0, Math.min(1, (st - 2) / 3));

      Object.keys(vault || {}).forEach((vKey) => {
        if (!vKey.startsWith(`${t.id}::`)) return;
        const vEntry = vault[vKey];
        if (vEntry?.isUserAction && vEntry?.status === 'mastered' && typeof vEntry.updatedAt === 'number' && vEntry.updatedAt > 0) {
          const vDateStr = getJSTDateString(new Date(vEntry.updatedAt));
          if (vDateStr >= window30StartStr && vDateStr <= todayStr) {
            recentMasteredPillars30d++;
          }
        }
      });

      (t.history || []).forEach((h) => {
        if (!h.date || h.date < window30StartStr || h.date > todayStr) return;
        const effScore = Math.max(h.score || 0, h.reproductionRate || 0);
        if (effScore >= 80) {
          recentPassingTheoryHistory30d += 1;
        } else if (effScore >= 60) {
          recentPassingTheoryHistory30d += 0.4;
        }
      });

      const tStrength = isStrictMode
        ? (counts.total > 0 ? (counts.mastered / counts.total) * 100 : 0) + Math.max(0, st - 2) * 15
        : counts.completionRate + st * 10;
      if (tStrength < weakestTheoryScore && (counts.weak > 0 || counts.learning > 0 || st < 5)) {
        weakestTheoryScore = tStrength;
        weakestTheoryId = t.id;
      }
    });

    const subAnkiCards = ankiCards.filter((c) => !c.isDeleted && c.subjectId === sub.id);
    const ankiTotalCount = subAnkiCards.length;
    const standardAnkiRetainedCount = subAnkiCards.filter((c) => {
      const state = c.fsrs?.state;
      const stab = c.fsrs?.stability ?? c.intervalDays ?? 0;
      const reps = c.fsrs?.reps ?? c.repetitions ?? 0;
      return (state === 2 && stab >= 7) || (reps >= 2 && c.intervalDays >= 5);
    }).length;
    const strictAnkiRetainedCount = subAnkiCards.filter((c) => {
      const state = c.fsrs?.state;
      const stab = c.fsrs?.stability ?? c.intervalDays ?? 0;
      const reps = c.fsrs?.reps ?? c.repetitions ?? 0;
      return (state === 2 && stab >= 14) || (reps >= 3 && c.intervalDays >= 14);
    }).length;
    const ankiRetainedCount = isStrictMode ? strictAnkiRetainedCount : standardAnkiRetainedCount;

    const recentRetainedAnki30d = subAnkiCards.filter((c) => {
      const d = c.lastReviewedDate;
      if (!d || d < window30StartStr || d > todayStr) return false;
      const state = c.fsrs?.state;
      const stab = c.fsrs?.stability ?? c.intervalDays ?? 0;
      return (state === 2 && stab >= 14) || (c.intervalDays ?? 0) >= 14;
    }).length;

    const hasTheoryTrack = evalTheories.length > 0 || ankiTotalCount > 0;
    const theoryTotalCount = evalTheories.length;
    const theoryMasteredPct =
      theoryPillarsTotal > 0 ? Math.round((theoryPillarsMastered / theoryPillarsTotal) * 100) : null;
    const theoryAvgStage =
      evalTheories.length > 0
        ? Math.round((stageSum / evalTheories.length) * 10) / 10
        : null;

    let theoryReadinessPct: number | null = null;
    let theoryDeficitDays = 0;

    // Strict theory unit gaps (used by strict_mastery overall & subject predictions)
    const strictUnmasteredPillars = Math.max(0, theoryPillarsTotal - theoryPillarsMastered);
    const strictBelowLv4Theories = evalTheories.filter((t) => (t.currentStage || 1) < 4).length;
    const strictTheoryUnitsLeft = hasTheoryTrack
      ? strictUnmasteredPillars * 1.0 +
        evalTheories.reduce(
          (sum, t) =>
            sum +
            Math.max(0, 4 - (t.currentStage || 1)) * 1.2 +
            ((t.currentStage || 1) < 5 ? 0.5 : 0),
          0
        ) +
        Math.max(0, ankiTotalCount - strictAnkiRetainedCount) * 0.15
      : 0;
    const strictTheoryAchieved30d =
      Math.max(recentMasteredPillars30d, recentPassingTheoryHistory30d) +
      recentRetainedAnki30d * 0.15;

    strictTheoryRemainingPillarsSum += strictUnmasteredPillars;
    strictTheoryBelowLv4Sum += strictBelowLv4Theories;

    if (hasTheoryTrack) {
      if (isStrictMode) {
        const strictPillarScore =
          theoryPillarsTotal > 0 ? theoryPillarsMastered / theoryPillarsTotal : 0;
        const strictStageScore =
          evalTheories.length > 0 ? strictStageSum / evalTheories.length : 0;
        const strictAnkiScore =
          ankiTotalCount > 0 ? strictAnkiRetainedCount / ankiTotalCount : 0;

        if (evalTheories.length > 0 && ankiTotalCount > 0) {
          theoryReadinessPct = Math.round(
            (strictPillarScore * 0.65 + strictStageScore * 0.25 + strictAnkiScore * 0.1) * 100
          );
        } else if (evalTheories.length > 0) {
          theoryReadinessPct = Math.round(
            (strictPillarScore * 0.7 + strictStageScore * 0.3) * 100
          );
        } else {
          theoryReadinessPct = Math.round(strictAnkiScore * 100);
        }
      } else {
        const pillarScore =
          theoryPillarsTotal > 0
            ? (theoryPillarsMastered + theoryPillarsLearning * 0.45) / theoryPillarsTotal
            : 0;
        const stageScore =
          evalTheories.length > 0
            ? evalTheories.reduce((sum, t) => sum + Math.min(1, ((t.currentStage || 1) - 1) / 4), 0) /
              evalTheories.length
            : 0;
        const ankiScore = ankiTotalCount > 0 ? standardAnkiRetainedCount / ankiTotalCount : 0;

        if (evalTheories.length > 0 && ankiTotalCount > 0) {
          theoryReadinessPct = Math.round((pillarScore * 0.6 + stageScore * 0.25 + ankiScore * 0.15) * 100);
        } else if (evalTheories.length > 0) {
          theoryReadinessPct = Math.round((pillarScore * 0.72 + stageScore * 0.28) * 100);
        } else {
          theoryReadinessPct = Math.round(ankiScore * 100);
        }

        if (theoryReadinessPct < 90) {
          const paceDenominator = Math.max(0.35, (scenarioDailySub || planDailySub || 0.5) * 0.9);
          const pillarGap = Math.max(
            0,
            theoryPillarsTotal - theoryPillarsMastered - theoryPillarsLearning * 0.4
          );
          const ankiGap = Math.max(0, ankiTotalCount * 0.85 - standardAnkiRetainedCount) * 0.08;
          const stageGap =
            evalTheories.length > 0
              ? evalTheories.reduce((sum, t) => sum + Math.max(0, 4 - (t.currentStage || 1)), 0) * 0.9
              : 0;
          theoryDeficitDays = Math.ceil((pillarGap * 1.1 + stageGap + ankiGap) / paceDenominator);
        }
      }
    }

    // --- Calculation Readiness (Accuracy + Speed within Target Time) ---
    const subCalcs = calculations.filter((c) => c.subjectId === sub.id);
    const hasCalcTrack = subCalcs.length > 0;
    const calcTotalCount = subCalcs.length;
    let calcAttemptedCount = 0;
    let calcStrictMasteredCount = 0;
    let calcStreakOneInTimeCount = 0;
    let totalCalcLogs = 0;
    let correctCalcLogs = 0;
    let inTimePassedItems = 0;
    let unpassedCalcCount = 0;
    let strictCalcUnitsLeft = 0;
    let strictCalcAchieved30d = 0;
    let weakestCalcId: string | undefined;
    let weakestCalcPriority = -1;

    subCalcs.forEach((c) => {
      const logs = c.logs || [];
      const activeTargetMin = getEffectiveCalcTargetMinutes(c);
      const targetSec = activeTargetMin * 60;
      const gate = evaluateCalcSpeedGate(c);
      const timedLogs = logs.filter(
        (l) => l.practiceMode !== 'recall_first' && l.practiceMode !== 'rationale' && (l.timeSeconds || 0) > 0
      );
      const latestTimed = timedLogs[0];

      logs.forEach((l) => {
        if (l.date && l.date >= window30StartStr && l.date <= todayStr && l.isCorrect) {
          const isFullInTime =
            l.practiceMode !== 'recall_first' &&
            l.practiceMode !== 'rationale' &&
            isCalcLogCompletedInTime(l, c.targetMinutes || 10);
          strictCalcAchieved30d += isFullInTime ? 1.0 : 0.4;
        }
      });

      if (logs.length > 0) {
        calcAttemptedCount++;
        let itemCorrect = 0;
        logs.forEach((l) => {
          totalCalcLogs++;
          if (l.isCorrect) {
            correctCalcLogs++;
            itemCorrect++;
          }
        });
        const itemAcc = itemCorrect / logs.length;
        const refSec = c.bestTimeSeconds > 0 ? c.bestTimeSeconds : logs[0]?.timeSeconds || 0;
        const inTime = refSec > 0 && refSec <= targetSec;
        const latestOk = logs[0]?.isCorrect ?? false;
        if (inTime) inTimePassedItems++;

        const latestTimedOkAndInTime = Boolean(
          latestTimed && latestTimed.isCorrect && latestTimed.timeSeconds <= targetSec
        );
        const isStrictMastered =
          gate.accurateStreak >= 2 && (latestTimedOkAndInTime || (inTime && latestOk));
        if (isStrictMastered) {
          calcStrictMasteredCount++;
        } else if (gate.accurateStreak >= 1 && (latestTimedOkAndInTime || inTime)) {
          calcStreakOneInTimeCount++;
          strictCalcUnitsLeft += 1.0;
        } else {
          strictCalcUnitsLeft += 2.0;
        }

        const isPassReady = isStrictMode
          ? isStrictMastered
          : inTime && itemAcc >= 0.75 && latestOk;
        if (!isPassReady) {
          unpassedCalcCount++;
          const priority =
            (latestOk ? 0 : 40) +
            (inTime ? 0 : 30) +
            (isStrictMode && gate.accurateStreak < 2 ? 20 : 0) +
            Math.round((1 - itemAcc) * 30);
          if (priority > weakestCalcPriority) {
            weakestCalcPriority = priority;
            weakestCalcId = c.id;
          }
        }
      } else {
        unpassedCalcCount++;
        strictCalcUnitsLeft += 2.5;
        if (weakestCalcPriority < 50) {
          weakestCalcPriority = 50;
          weakestCalcId = c.id;
        }
      }
    });

    strictCalcMasteredSum += calcStrictMasteredCount;
    strictCalcTotalSum += calcTotalCount;

    const calcAccuracyPct =
      totalCalcLogs > 0 ? Math.round((correctCalcLogs / totalCalcLogs) * 100) : null;
    const calcInTimePct =
      calcAttemptedCount > 0 ? Math.round((inTimePassedItems / calcAttemptedCount) * 100) : null;

    let calcReadinessPct: number | null = null;
    let calcDeficitDays = 0;

    if (hasCalcTrack) {
      if (isStrictMode) {
        if (calcTotalCount > 0 && calcAttemptedCount > 0) {
          const masteredRatio = calcStrictMasteredCount / calcTotalCount;
          const partialStreakRatio =
            (calcStrictMasteredCount + calcStreakOneInTimeCount) / calcTotalCount;
          calcReadinessPct = Math.round((masteredRatio * 0.8 + partialStreakRatio * 0.2) * 100);
        } else {
          calcReadinessPct = 0;
        }
      } else {
        const coverageRatio = calcTotalCount > 0 ? calcAttemptedCount / calcTotalCount : 0;
        const accRatio = calcAccuracyPct !== null ? calcAccuracyPct / 100 : 0;
        const speedRatio =
          calcTotalCount > 0 ? inTimePassedItems / calcTotalCount : 0;

        calcReadinessPct =
          calcAttemptedCount === 0
            ? 0
            : Math.round((coverageRatio * 0.3 + accRatio * 0.4 + speedRatio * 0.3) * 100);

        if (calcReadinessPct < 85 && unpassedCalcCount > 0) {
          const paceDenominator = Math.max(0.4, (scenarioDailySub || planDailySub || 0.5) * 1.1);
          const unattempted = calcTotalCount - calcAttemptedCount;
          const attemptedButWeak = Math.max(0, unpassedCalcCount - unattempted);
          calcDeficitDays = Math.ceil((unattempted * 2.5 + attemptedButWeak * 1.8) / paceDenominator);
        }
      }
    }

    // --- Unified Overall Readiness & Critical-Path Forecast Date ---
    let overallReadinessPct = 0;
    let isSubjectFullyReady = false;
    let passForecastDate: string | null = null;
    let examMarginDays: number | null = null;

    const subStrictRemainingUnits = strictTheoryUnitsLeft + strictCalcUnitsLeft;
    const subStrictAchieved30d = strictTheoryAchieved30d + strictCalcAchieved30d;
    strictTotalRemainingUnits += subStrictRemainingUnits;
    strictTotalAchievedUnits30d += subStrictAchieved30d;

    if (isStrictMode) {
      const strictComps: number[] = [];
      if (theoryReadinessPct !== null) strictComps.push(theoryReadinessPct);
      if (calcReadinessPct !== null) strictComps.push(calcReadinessPct);
      overallReadinessPct =
        strictComps.length > 0
          ? Math.round(strictComps.reduce((a, b) => a + b, 0) / strictComps.length)
          : 0;

      // Hours completely ignored! Strict mastery thresholds: Theory >= 95%, Calc >= 90%
      isSubjectFullyReady =
        (theoryReadinessPct === null || theoryReadinessPct >= 95) &&
        (calcReadinessPct === null || calcReadinessPct >= 90);

      if (isSubjectFullyReady) {
        passForecastDate = todayStr;
        examMarginDays = daysUntilExam;
      } else if (subStrictAchieved30d > 0) {
        const subUnitsPerDay = subStrictAchieved30d / 30;
        const neededDays = Math.min(3650, Math.max(1, Math.ceil(subStrictRemainingUnits / subUnitsPerDay)));
        passForecastDate = addDaysJST(todayStr, neededDays);
        examMarginDays = diffDaysJST(passForecastDate, EXAM_DATE_JST);
      } else {
        passForecastDate = null;
        examMarginDays = null;
      }
    } else {
      const components: number[] = [hoursProgressPct];
      if (theoryReadinessPct !== null) components.push(theoryReadinessPct);
      if (calcReadinessPct !== null) components.push(calcReadinessPct);
      overallReadinessPct = Math.round(
        components.reduce((a, b) => a + b, 0) / Math.max(1, components.length)
      );

      isSubjectFullyReady =
        remainingSubHours <= 0 &&
        (theoryReadinessPct === null || theoryReadinessPct >= 90) &&
        (calcReadinessPct === null || calcReadinessPct >= 85);

      if (isSubjectFullyReady) {
        passForecastDate = todayStr;
        examMarginDays = daysUntilExam;
      } else if (scenario === 'actual14d' && actual14dDailySub <= 0) {
        passForecastDate = null;
        examMarginDays = null;
      } else if (hoursDaysNeeded !== null || theoryDeficitDays > 0 || calcDeficitDays > 0) {
        const criticalDays = Math.min(
          3650,
          Math.max(hoursDaysNeeded ?? 0, theoryDeficitDays, calcDeficitDays)
        );
        passForecastDate = addDaysJST(todayStr, criticalDays);
        examMarginDays = diffDaysJST(passForecastDate, EXAM_DATE_JST);
      }
    }

    // Determine primary bottleneck and action jump
    let bottleneck: SubjectBottleneckKind = 'none';
    let bottleneckDetail = '合格水準到達済 · 維持反復';
    let recommendedActionLabel = '維持演習';
    let recommendedTargetId: string | undefined;

    if (!isSubjectFullyReady) {
      if (isStrictMode) {
        const thScore = theoryReadinessPct ?? 100;
        const caScore = calcReadinessPct ?? 100;
        if (hasTheoryTrack && thScore < 95 && (!hasCalcTrack || caScore >= 90 || thScore <= caScore)) {
          bottleneck = 'theory';
          if (evalTheories.length > 0) {
            bottleneckDetail = `理論厳格 ◎${theoryMasteredPct ?? 0}% · Lv.4+ ${theoryLv4PlusCount}/${theoryTotalCount}題`;
            recommendedActionLabel = '白紙再現を鍛える';
            recommendedTargetId = weakestTheoryId;
          } else {
            bottleneckDetail = `長期定着 ${strictAnkiRetainedCount}/${ankiTotalCount}枚 (14日+)`;
            recommendedActionLabel = 'Anki定着へ';
          }
        } else {
          bottleneck = 'calc';
          bottleneckDetail =
            calcAttemptedCount === 0
              ? `未演習 ${calcTotalCount}題（時間内2連続○必須）`
              : `厳格合格 ${calcStrictMasteredCount}/${calcTotalCount}題 (2連続時間内○)`;
          recommendedActionLabel = '時間内2連続へ';
          recommendedTargetId = weakestCalcId;
        }
      } else {
        const hDays = hoursDaysNeeded ?? 9999;
        if (theoryDeficitDays >= calcDeficitDays && theoryDeficitDays > hDays * 0.9 && hasTheoryTrack) {
          bottleneck = 'theory';
          if (evalTheories.length > 0) {
            bottleneckDetail = `理論◎ ${theoryMasteredPct ?? 0}% · 平均Lv.${theoryAvgStage ?? 1}`;
            recommendedActionLabel = '理論を鍛える';
            recommendedTargetId = weakestTheoryId;
          } else {
            bottleneckDetail = `Anki定着 ${ankiRetainedCount}/${ankiTotalCount}枚`;
            recommendedActionLabel = 'Anki復習';
          }
        } else if (calcDeficitDays > hDays * 0.85 && hasCalcTrack) {
          bottleneck = 'calc';
          bottleneckDetail =
            calcAttemptedCount === 0
              ? `計算未演習 ${calcTotalCount}題`
              : `正答率 ${calcAccuracyPct ?? 0}% · 目標時間内 ${calcInTimePct ?? 0}%`;
          recommendedActionLabel = '計算アタック';
          recommendedTargetId = weakestCalcId;
        } else {
          bottleneck = 'hours';
          if (scenario === 'actual14d' && actual14dDailySub <= 0) {
            bottleneckDetail = '直近14日実績 0h（ペース記録待ち）';
          } else {
            bottleneckDetail = `残 ${remainingSubHours}h · ペース ${scenarioDailySub}h/日`;
          }
          if (hasTheoryTrack && (theoryReadinessPct ?? 100) < 85) {
            recommendedActionLabel = evalTheories.length > 0 ? '理論演習へ' : 'Ankiへ';
            recommendedTargetId = weakestTheoryId;
          } else if (hasCalcTrack) {
            recommendedActionLabel = '計算演習へ';
            recommendedTargetId = weakestCalcId;
          }
        }
      }
    }

    const status = isStrictMode
      ? resolveHealthStatus(isSubjectFullyReady, subStrictAchieved30d > 0, examMarginDays)
      : resolveHealthStatus(
          isSubjectFullyReady,
          scenario !== 'actual14d' || actual14dDailySub > 0,
          examMarginDays
        );

    return {
      subjectId: sub.id,
      subjectName: SUBJECT_NAMES[sub.id] || sub.name,
      color: SUBJECT_COLORS[sub.id] || sub.color,
      targetHours: sub.targetHours,
      currentHours,
      remainingHours: remainingSubHours,
      hoursProgressPct,
      actual14dDailyHours: actual14dDailySub,
      planDailyHours: planDailySub,
      scenarioDailyHours: scenarioDailySub,
      hoursForecastDate,
      hasTheoryTrack,
      theoryTotalCount,
      theoryLv4PlusCount,
      theoryPillarsMastered,
      theoryPillarsTotal,
      theoryMasteredPct,
      theoryAvgStage,
      ankiTotalCount,
      ankiRetainedCount,
      theoryReadinessPct,
      hasCalcTrack,
      calcTotalCount,
      calcAttemptedCount,
      calcStrictMasteredCount,
      calcAccuracyPct,
      calcInTimePct,
      calcReadinessPct,
      overallReadinessPct,
      passForecastDate,
      examMarginDays,
      status,
      bottleneck,
      bottleneckDetail,
      recommendedActionLabel,
      recommendedTargetId,
    };
  });

  // Strict overall metrics across all 4 subjects
  const strictReadinessPct =
    subjectForecasts.length > 0
      ? Math.round(
          subjectForecasts.reduce((s, sf) => s + sf.overallReadinessPct, 0) /
            subjectForecasts.length
        )
      : 0;
  const strictReadySubjectCount = subjectForecasts.filter((sf) => sf.status === 'completed').length;
  const hasRecentMasteryData = strictTotalAchievedUnits30d > 0;
  const strictRemainingPct = Math.max(0, 100 - strictReadinessPct);

  const strictRequiredDailyPct =
    daysUntilExam > 0
      ? Math.round((strictRemainingPct / daysUntilExam) * 100) / 100
      : strictRemainingPct;

  let strict30dVelocityPctPerDay = 0;
  let strict30dRawVelocityPctPerDay = 0;
  let strictPredictedDate: string | null = null;
  let strictExamMarginDays: number | null = null;

  if (strictReadySubjectCount === subjectForecasts.length && subjectForecasts.length > 0) {
    strictPredictedDate = todayStr;
    strictExamMarginDays = daysUntilExam;
  } else if (hasRecentMasteryData && strictTotalRemainingUnits > 0) {
    const unitsPerDay = strictTotalAchievedUnits30d / 30;
    const rawDays = Math.ceil(strictTotalRemainingUnits / unitsPerDay);
    const boundedDays = Math.min(3650, Math.max(1, rawDays));
    strictPredictedDate = addDaysJST(todayStr, boundedDays);
    strictExamMarginDays = diffDaysJST(strictPredictedDate, EXAM_DATE_JST);
    strict30dRawVelocityPctPerDay = strictRemainingPct / Math.max(1, rawDays);
    strict30dVelocityPctPerDay = Math.round(strict30dRawVelocityPctPerDay * 100) / 100;
  } else if (strictTotalRemainingUnits <= 0 && strictReadySubjectCount === subjectForecasts.length) {
    strictPredictedDate = todayStr;
    strictExamMarginDays = daysUntilExam;
  }

  // Override trajectory & overall headline cleanly when strict_mastery is selected
  if (isStrictMode) {
    const strictOverallStatus = resolveHealthStatus(
      strictReadySubjectCount === subjectForecasts.length && subjectForecasts.length > 0,
      hasRecentMasteryData,
      strictExamMarginDays
    );
    const strictTrajectory: ForecastTrajectoryPoint[] = [];
    strictTrajectory.push({
      key: 'today',
      label: '現在',
      dateStr: todayStr,
      isPastOrToday: true,
      actualHours: strictReadinessPct,
      projectedHours: strictReadinessPct,
      planHours: strictReadinessPct,
    });

    const totalDaysWindow = Math.max(1, daysUntilExam);
    sortedMilestones.forEach((ms) => {
      if (ms.monthKey < currentMonthKey) return;
      const msEndDate = getMonthEndDateStr(ms.monthKey);
      const daysAhead = Math.max(0, diffDaysJST(todayStr, msEndDate));
      const linearPlanPct = Math.min(
        100,
        Math.round(strictReadinessPct + (strictRemainingPct * daysAhead) / totalDaysWindow)
      );
      const projPct =
        hasRecentMasteryData && strict30dRawVelocityPctPerDay > 0
          ? Math.min(
              100,
              Math.round(strictReadinessPct + strict30dRawVelocityPctPerDay * daysAhead)
            )
          : strictReadinessPct;
      const [, mStr] = ms.monthKey.split('-');
      strictTrajectory.push({
        key: ms.monthKey,
        label: `${ms.monthKey === '2027-08' ? '8月試験' : `${Number(mStr)}月`}`,
        dateStr: msEndDate,
        isPastOrToday: false,
        actualHours: null,
        projectedHours: projPct,
        planHours: linearPlanPct,
      });
    });

    return {
      scenario,
      overall: {
        todayStr,
        examDateStr: EXAM_DATE_JST,
        daysUntilExam,
        targetTotalHours: 100,
        currentTotalHours: strictReadinessPct,
        remainingHours: strictRemainingPct,
        progressPct: strictReadinessPct,
        actual14dTotalHours,
        actual14dDailyHours,
        planDailyHours,
        requiredDailyToExam: strictRequiredDailyPct,
        scenarioDailyHours: strict30dVelocityPctPerDay,
        dailyPaceGapToRequired:
          Math.round((strict30dVelocityPctPerDay - strictRequiredDailyPct) * 100) / 100,
        hasRecentActualData: hasRecentMasteryData,
        predictedDate: strictPredictedDate,
        examMarginDays: strictExamMarginDays,
        status: strictOverallStatus,
        currentMonthPlannedHours,
        currentMonthPlanGapHours: 0,
        trajectoryPoints: strictTrajectory,
        unitLabel: '%',
        strictReadinessPct,
        strictReadySubjectCount,
        strictTheoryRemainingPillars: strictTheoryRemainingPillarsSum,
        strictTheoryBelowLv4Count: strictTheoryBelowLv4Sum,
        strictCalcMasteredCount: strictCalcMasteredSum,
        strictCalcTotalCount: strictCalcTotalSum,
        strict30dVelocityPctPerDay,
        hasRecentMasteryData,
      },
      subjects: subjectForecasts,
    };
  }

  return {
    scenario,
    overall: {
      todayStr,
      examDateStr: EXAM_DATE_JST,
      daysUntilExam,
      targetTotalHours: TARGET_TOTAL_HOURS,
      currentTotalHours,
      remainingHours,
      progressPct,
      actual14dTotalHours,
      actual14dDailyHours,
      planDailyHours,
      requiredDailyToExam,
      scenarioDailyHours,
      dailyPaceGapToRequired:
        Math.round((scenarioDailyHours - requiredDailyToExam) * 100) / 100,
      hasRecentActualData,
      predictedDate: overallPredictedDate,
      examMarginDays: overallExamMarginDays,
      status: overallStatus,
      currentMonthPlannedHours,
      currentMonthPlanGapHours:
        Math.round((currentTotalHours - currentMonthPlannedHours) * 10) / 10,
      trajectoryPoints,
      unitLabel: 'h',
      strictReadinessPct,
      strictReadySubjectCount,
      strictTheoryRemainingPillars: strictTheoryRemainingPillarsSum,
      strictTheoryBelowLv4Count: strictTheoryBelowLv4Sum,
      strictCalcMasteredCount: strictCalcMasteredSum,
      strictCalcTotalCount: strictCalcTotalSum,
      strict30dVelocityPctPerDay,
      hasRecentMasteryData,
    },
    subjects: subjectForecasts,
  };
}
