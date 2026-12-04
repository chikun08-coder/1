import {
  CalcStageDefinition,
  CalcStageId,
  CalculationItem,
  ResidentPastExamDetail,
} from '../types';
import { EXAM_76_RE } from './pastExams/exam76Re';
import { EXAM_76_HON } from './pastExams/exam76Hon';
import { EXAM_75 } from './pastExams/exam75';
import { EXAM_74 } from './pastExams/exam74';
import { EXAM_73 } from './pastExams/exam73';
import { EXAM_72 } from './pastExams/exam72';
import { EXAM_71 } from './pastExams/exam71';
import { SIM_01 } from './pastExams/sim01';
import { SIM_02 } from './pastExams/sim02';
import { SIM_03 } from './pastExams/sim03';
import { SIM_04 } from './pastExams/sim04';
import { SIM_05 } from './pastExams/sim05';
import { SIM_06 } from './pastExams/sim06';
import { SIM_07 } from './pastExams/sim07';
import { SIM_08 } from './pastExams/sim08';
import { SIM_09 } from './pastExams/sim09';
import { SIM_10 } from './pastExams/sim10';

export const CALC_STAGES: CalcStageDefinition[] = [
  {
    id: 'read',
    shortLabel: '①読解・設計',
    label: '① 読解・前提設計',
    ratio: 0.1,
    guide: '前提条件・家族関係・扶養/R9改正境界ライン（62万・89万・123万）を先にマーキング',
  },
  {
    id: 'income',
    shortLabel: '②所得集計',
    label: '② 各種所得集計',
    ratio: 0.25,
    guide: '給与（最低74万）・年金・事業・配当・譲渡・退職・一時・雑を電卓で即集計',
  },
  {
    id: 'deduction',
    shortLabel: '③控除・非課税',
    label: '③ 所得控除・非課税',
    ratio: 0.2,
    guide: '物的控除・人的控除（扶養62万/特定親族/勤労学生89万）・非課税限度額判定',
  },
  {
    id: 'tax_credit',
    shortLabel: '④税額計算',
    label: '④ 税額計算・税額控除',
    ratio: 0.25,
    guide: '算出所得割・調整控除・配当/住宅/寄附（R8 IT基礎考慮）・配当株割・均等割',
  },
  {
    id: 'write_verify',
    shortLabel: '⑤記述・転記',
    label: '⑤ 過程記述・転記検算',
    ratio: 0.2,
    guide: 'TAC標準（△省略ルール活用）で計算過程を書き切り、解答欄へ端数処理転記',
  },
];

export function buildStageTargets(targetMinutes: number): Array<{
  stageId: CalcStageId;
  label: string;
  shortLabel: string;
  targetSeconds: number;
}> {
  const totalSec = Math.max(60, Math.round(targetMinutes * 60));
  let assigned = 0;
  return CALC_STAGES.map((stage, idx) => {
    const isLast = idx === CALC_STAGES.length - 1;
    const sec = isLast ? Math.max(5, totalSec - assigned) : Math.max(5, Math.round(totalSec * stage.ratio));
    assigned += sec;
    return {
      stageId: stage.id,
      label: stage.label,
      shortLabel: stage.shortLabel,
      targetSeconds: sec,
    };
  });
}

export const R9_UNIFIED_PRECONDITIONS = [
  '1　X県及びY市の条例においては、所得割及び均等割とも標準税率を採用しているものとする。',
  '2　Y市の条例では、個人の市民税均等割の非課税に係る基準について地方税法施行令第47条の3の規定に基づき、基本額を35万円、加算額を21万円と規定しており、均等割の軽減措置については規定されていないものとする。',
  '3　Y市は政令市に該当しないものとする。',
  '4　森林環境税については考慮しないものとする。',
];

export const RESIDENT_PAST_EXAM_DETAILS: ResidentPastExamDetail[] = [
  EXAM_76_RE,
  EXAM_76_HON,
  EXAM_75,
  EXAM_74,
  EXAM_73,
  EXAM_72,
  EXAM_71,
];

export const RESIDENT_SIM_EXAM_DETAILS: ResidentPastExamDetail[] = [
  SIM_01,
  SIM_02,
  SIM_03,
  SIM_04,
  SIM_05,
  SIM_06,
  SIM_07,
  SIM_08,
  SIM_09,
  SIM_10,
];

export const RESIDENT_PAST_EXAM_CALC_ITEMS: CalculationItem[] = RESIDENT_PAST_EXAM_DETAILS.map((exam) => ({
  id: exam.id,
  subjectId: 'resident',
  title: exam.label,
  category: `本試験過去問 · ${exam.examNo}`,
  targetMinutes: exam.targetMinutes,
  bestTimeSeconds: 0,
  consecutiveCorrect: 0,
  logs: [],
}));

export const RESIDENT_SIM_EXAM_CALC_ITEMS: CalculationItem[] = RESIDENT_SIM_EXAM_DETAILS.map((exam) => ({
  id: exam.id,
  subjectId: 'resident',
  title: exam.label,
  category: `予想類題 · ${exam.examNo}`,
  targetMinutes: exam.targetMinutes,
  bestTimeSeconds: 0,
  consecutiveCorrect: 0,
  logs: [],
}));

export const RESIDENT_PAST_EXAM_MAP: Record<string, ResidentPastExamDetail> = Object.fromEntries(
  [...RESIDENT_PAST_EXAM_DETAILS, ...RESIDENT_SIM_EXAM_DETAILS].map((exam) => [exam.id, exam])
);

export function getPastExamDetail(calcId: string | undefined): ResidentPastExamDetail | undefined {
  if (!calcId) return undefined;
  return RESIDENT_PAST_EXAM_MAP[calcId];
}

export function normalizeTaxpayerName(rawName: string): string {
  return String(rawName || '')
    .replace(/^[（(]\d+[）)]\s*/, '')
    .trim();
}

export function getPersonTimeBudgetMap(exam: ResidentPastExamDetail): Record<string, number> {
  const result: Record<string, number> = {};
  const blocks = exam.processBlocks || [];
  if (blocks.length === 0) return result;

  const totalTarget = Math.max(blocks.length, Math.round(exam.targetMinutes || 55));

  // Pre-seed explicit budgets if provided; otherwise compute proportional complexity weight
  let remainingBudget = totalTarget;
  const autoBlocks: Array<{ name: string; weight: number; minFloor: number }> = [];

  for (const block of blocks) {
    const name = normalizeTaxpayerName(block.personName);
    if (typeof block.timeBudgetMinutes === 'number' && block.timeBudgetMinutes > 0) {
      const explicit = Math.round(block.timeBudgetMinutes);
      result[name] = explicit;
      remainingBudget = Math.max(0, remainingBudget - explicit);
      continue;
    }

    const summary = exam.answerSummary.find(
      (a) => normalizeTaxpayerName(a.name) === name
    );
    const isExemptOrMinimal = Boolean(summary?.isExempt) || block.steps.length <= 3;
    const stepPoints = block.steps.reduce((acc, s) => acc + (s.points || 0), 0);
    const formulaLines = block.steps.reduce(
      (acc, s) => acc + (s.formula ? s.formula.split('\n').length : 0),
      0
    );

    const weight = isExemptOrMinimal
      ? Math.max(1.2, block.steps.length * 0.7)
      : block.steps.length * 1.4 + stepPoints * 0.35 + formulaLines * 0.28;

    autoBlocks.push({
      name,
      weight,
      minFloor: isExemptOrMinimal && block.steps.length <= 2 ? 1 : 2,
    });
  }

  if (autoBlocks.length === 0) return result;

  const totalWeight = autoBlocks.reduce((s, b) => s + b.weight, 0) || autoBlocks.length;
  const allocated = autoBlocks.map((b) => {
    const exact = (remainingBudget * b.weight) / totalWeight;
    const floorVal = Math.max(b.minFloor, Math.floor(exact));
    return {
      name: b.name,
      exact,
      mins: floorVal,
      frac: exact - Math.floor(exact),
    };
  });

  let sumMins = allocated.reduce((s, a) => s + a.mins, 0);

  // Balance exact total to match remainingBudget using largest remainder / trim from largest non-exempt
  if (sumMins < remainingBudget) {
    const byFrac = [...allocated].sort((a, b) => b.frac - a.frac);
    let idx = 0;
    while (sumMins < remainingBudget) {
      byFrac[idx % byFrac.length].mins += 1;
      sumMins += 1;
      idx += 1;
    }
  } else if (sumMins > remainingBudget) {
    const byLargest = [...allocated].sort((a, b) => b.mins - a.mins);
    let guard = 0;
    while (sumMins > remainingBudget && guard < 100) {
      const target = byLargest.find((item) => item.mins > 2) || byLargest.find((item) => item.mins > 1);
      if (!target) break;
      target.mins -= 1;
      sumMins -= 1;
      byLargest.sort((a, b) => b.mins - a.mins);
      guard += 1;
    }
  }

  for (const item of allocated) {
    result[item.name] = item.mins;
  }

  return result;
}

export function getPersonTimeBudgetMinutes(
  exam: ResidentPastExamDetail | undefined,
  rawName: string
): number {
  if (!exam) return 10;
  const norm = normalizeTaxpayerName(rawName);
  const map = getPersonTimeBudgetMap(exam);
  if (typeof map[norm] === 'number') return map[norm];
  return 1;
}
