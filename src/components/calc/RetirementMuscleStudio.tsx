import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { SubjectId } from '../../types';
import { StorageService } from '../../services/storage';
import { getJSTDateString } from '../../utils/date';
import {
  RETIREMENT_ANSWER_TEMPLATE,
  RETIREMENT_BASIC_STEPS,
  RETIREMENT_CHECKLIST,
  RETIREMENT_CLASSIFICATIONS,
  RETIREMENT_SPECIAL_FLOWS,
} from '../../data/retirementTaxGuide';

type ClassificationChoice = 'general' | 'executive' | 'short' | 'multi';
type FormulaChoice =
  | 'general_half'
  | 'executive_full'
  | 'short_under_3m'
  | 'short_over_3m'
  | 'multi_no_overlap'
  | 'multi_overlap_200k';

export interface DrillTraceStep {
  flowTag: string; // e.g., '基本 STEP 2' or '特殊 S3-2'
  title: string;
  formula: string;
  resultText: string;
  note?: string;
}

export interface RetirementDrillProblem {
  id: string;
  numLabel: string;
  title: string;
  category: string;
  difficulty: '基礎' | '標準' | '応用';
  description: string;
  expectedClassification: ClassificationChoice;
  expectedFormulaChoice: FormulaChoice;
  // Target final answers (in yen / years)
  correctIncome: number; // ① 収入金額（複数は年間合算収入）
  correctYears: number; // ② 勤続年数（切上後、複数は年間合算勤続年数）
  correctDeduction: number; // ③ 退職所得控除額（複数は全体控除額）
  correctSubtotal: number; // ⑤ 控除後金額（複数は参考合算/主要区分残額）
  correctRetireIncome: number; // ⑦ 退職所得の金額（千円未満切捨後）
  correctPrefTax: number; // ⑩ 県民税4%（百円未満切捨後、複数は年税額or当回徴収額）
  correctMuniTax: number; // ⑨ 市民税6%（百円未満切捨後）
  correctTax: number; // ⑫ 最終判定納付額合計（単体は県+市、ret-7はB社特徴差引額、ret-8は年間適正税額）
  taxTargetLabel: string;
  flowSummary: string;
  traceSteps: DrillTraceStep[];
}

export const RETIREMENT_DRILL_PROBLEMS: RetirementDrillProblem[] = [
  {
    id: 'ret-1',
    numLabel: '① 基本（一般）',
    title: '① 一般退職手当等の基本問題（勤続15年）',
    category: '一般退職手当等',
    difficulty: '基礎',
    description:
      'A社を勤続15年ちょうどで退職し、退職手当等として12,000,000円（税引前）の支給を受けた（役員ではない・障害者退職ではない・申告書提出済）。退職所得の金額および住民税（県4%・市6%）の特別徴収税額を求めよ。',
    expectedClassification: 'general',
    expectedFormulaChoice: 'general_half',
    correctIncome: 12000000,
    correctYears: 15,
    correctDeduction: 6000000,
    correctSubtotal: 6000000,
    correctRetireIncome: 3000000,
    correctPrefTax: 120000,
    correctMuniTax: 180000,
    correctTax: 300000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（単体・一般退職）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '税引前支給総額', resultText: '12,000,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数の確定', formula: '15年ちょうど（端数なし）', resultText: '15年' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額（20年以下）', formula: '400,000 × 15年', resultText: '6,000,000円' },
      { flowTag: '基本 STEP 4', title: '退職手当等の種類判定', formula: '勤続15年＞5年・一般社員', resultText: 'A：一般退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '12,000,000 − 6,000,000', resultText: '6,000,000円' },
      { flowTag: '基本 STEP 6', title: '1/2課税の適用', formula: '6,000,000 × 1/2', resultText: '3,000,000円' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '3,000,000（端数なし）', resultText: '3,000,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 3,000,000×4% / 市: 3,000,000×6%', resultText: '県 120,000円 / 市 180,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '120,000 ＋ 180,000', resultText: '合計 300,000円' },
    ],
  },
  {
    id: 'ret-2',
    numLabel: '② 特定役員',
    title: '② 特定役員退職手当等（役員勤続4年）',
    category: '特定役員退職手当等',
    difficulty: '標準',
    description:
      'B社を常務取締役として勤続3年7か月で退職し、役員退職金8,000,000円を受けた（役員等勤続年数5年以下・申告書提出済）。住民税の特別徴収税額を求めよ。',
    expectedClassification: 'executive',
    expectedFormulaChoice: 'executive_full',
    correctIncome: 8000000,
    correctYears: 4,
    correctDeduction: 1600000,
    correctSubtotal: 6400000,
    correctRetireIncome: 6400000,
    correctPrefTax: 256000,
    correctMuniTax: 384000,
    correctTax: 640000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（B：特定役員・1/2なし）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '役員退職金総額', resultText: '8,000,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数（1年未満切上げ）', formula: '3年7か月 → 1年未満切上げ', resultText: '4年', note: '4年≦5年なので特定役員判定へ直結' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額（20年以下）', formula: '400,000 × 4年', resultText: '1,600,000円' },
      { flowTag: '基本 STEP 4', title: '種類判定（役員等≦5年）', formula: '取締役 ＆ 勤続4年≦5年', resultText: 'B：特定役員退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '8,000,000 − 1,600,000', resultText: '6,400,000円' },
      { flowTag: '基本 STEP 6', title: '1/2適用なし（×1）', formula: '特定役員は1/2課税の適用なし', resultText: '6,400,000円' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '6,400,000', resultText: '6,400,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 6,400,000×4% / 市: 6,400,000×6%', resultText: '県 256,000円 / 市 384,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '256,000 ＋ 384,000', resultText: '合計 640,000円' },
    ],
  },
  {
    id: 'ret-3',
    numLabel: '③ 短期≦300万',
    title: '③ 短期退職手当等（控除後300万円以下）',
    category: '短期退職手当等',
    difficulty: '標準',
    description:
      'C社を一般社員（非役員）として勤続2年8か月で退職し、退職金2,500,000円を受けた（申告書提出済）。控除後金額の300万円判定を行い、住民税の特別徴収税額を求めよ。',
    expectedClassification: 'short',
    expectedFormulaChoice: 'short_under_3m',
    correctIncome: 2500000,
    correctYears: 3,
    correctDeduction: 1200000,
    correctSubtotal: 1300000,
    correctRetireIncome: 650000,
    correctPrefTax: 26000,
    correctMuniTax: 39000,
    correctTax: 65000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（C：短期・300万以下）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '退職金総額', resultText: '2,500,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数（1年未満切上げ）', formula: '2年8か月 → 1年未満切上げ', resultText: '3年' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額', formula: '400,000 × 3年', resultText: '1,200,000円' },
      { flowTag: '基本 STEP 4', title: '種類判定（役員以外≦5年）', formula: '非役員 ＆ 勤続3年≦5年', resultText: 'C：短期退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '2,500,000 − 1,200,000', resultText: '1,300,000円' },
      { flowTag: '基本 STEP 6', title: '300万円判定 → ≦300万のため全体に1/2', formula: '1,300,000 ≦ 3,000,000 → 1,300,000 × 1/2', resultText: '650,000円' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '650,000', resultText: '650,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 650,000×4% / 市: 650,000×6%', resultText: '県 26,000円 / 市 39,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '26,000 ＋ 39,000', resultText: '合計 65,000円' },
    ],
  },
  {
    id: 'ret-4',
    numLabel: '④ 短期＞300万',
    title: '④ 短期退職手当等（控除後300万円超）',
    category: '短期退職手当等',
    difficulty: '応用',
    description:
      'D社を一般社員（非役員）として勤続4年ちょうどで退職し、退職金6,000,000円を受けた（申告書提出済）。控除後金額が300万円を超える場合の計算を適用し、住民税の特別徴収税額を求めよ。',
    expectedClassification: 'short',
    expectedFormulaChoice: 'short_over_3m',
    correctIncome: 6000000,
    correctYears: 4,
    correctDeduction: 1600000,
    correctSubtotal: 4400000,
    correctRetireIncome: 2900000,
    correctPrefTax: 116000,
    correctMuniTax: 174000,
    correctTax: 290000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（C：短期・300万超）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '退職金総額', resultText: '6,000,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数の確定', formula: '4年ちょうど', resultText: '4年' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額', formula: '400,000 × 4年', resultText: '1,600,000円' },
      { flowTag: '基本 STEP 4', title: '種類判定（役員以外≦5年）', formula: '非役員 ＆ 勤続4年≦5年', resultText: 'C：短期退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '6,000,000 − 1,600,000', resultText: '4,400,000円' },
      { flowTag: '基本 STEP 6', title: '300万円判定 → ＞300万のため超部分1/2なし', formula: '1,500,000 ＋ (4,400,000 − 3,000,000)', resultText: '2,900,000円', note: '300万までは1/2(150万)、超えた140万は全額加算' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '2,900,000', resultText: '2,900,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 2,900,000×4% / 市: 2,900,000×6%', resultText: '県 116,000円 / 市 174,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '116,000 ＋ 174,000', resultText: '合計 290,000円' },
    ],
  },
  {
    id: 'ret-5',
    numLabel: '⑤ 20年超',
    title: '⑤ 20年を超える勤続年数（32年）',
    category: '20年超長期',
    difficulty: '標準',
    description:
      'E社を一般社員として勤続31年3か月で退職し、退職金22,000,000円を受けた（申告書提出済）。20年超の控除算式を使って住民税の特別徴収税額を求めよ。',
    expectedClassification: 'general',
    expectedFormulaChoice: 'general_half',
    correctIncome: 22000000,
    correctYears: 32,
    correctDeduction: 16400000,
    correctSubtotal: 5600000,
    correctRetireIncome: 2800000,
    correctPrefTax: 112000,
    correctMuniTax: 168000,
    correctTax: 280000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（20年超・70万円加算）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '退職金総額', resultText: '22,000,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数（1年未満切上げ）', formula: '31年3か月 → 1年未満切上げ', resultText: '32年' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額（20年超算式）', formula: '8,000,000 ＋ 700,000 × (32 − 20)', resultText: '16,400,000円', note: '20年までは800万固定、超える12年に70万円を掛ける' },
      { flowTag: '基本 STEP 4', title: '種類判定', formula: '勤続32年＞5年', resultText: 'A：一般退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '22,000,000 − 16,400,000', resultText: '5,600,000円' },
      { flowTag: '基本 STEP 6', title: '1/2課税の適用', formula: '5,600,000 × 1/2', resultText: '2,800,000円' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '2,800,000', resultText: '2,800,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 2,800,000×4% / 市: 2,800,000×6%', resultText: '県 112,000円 / 市 168,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '112,000 ＋ 168,000', resultText: '合計 280,000円' },
    ],
  },
  {
    id: 'ret-6',
    numLabel: '⑥ 障害者加算',
    title: '⑥ 障害者退職の控除加算（＋100万円）',
    category: '障害者退職',
    difficulty: '標準',
    description:
      'F社を勤続10年、在職中に障害者となったことに直接基因して退職し、退職金8,000,000円を受けた（一般退職・申告書提出済）。障害者加算を反映し住民税の特別徴収税額を求めよ。',
    expectedClassification: 'general',
    expectedFormulaChoice: 'general_half',
    correctIncome: 8000000,
    correctYears: 10,
    correctDeduction: 5000000,
    correctSubtotal: 3000000,
    correctRetireIncome: 1500000,
    correctPrefTax: 60000,
    correctMuniTax: 90000,
    correctTax: 150000,
    taxTargetLabel: '特別徴収税額（県+市）',
    flowSummary: '基本9ステップフロー（障害者退職＋100万加算）',
    traceSteps: [
      { flowTag: '基本 STEP 1', title: '収入金額の確認', formula: '退職金総額（障害者直接基因を確認）', resultText: '8,000,000円' },
      { flowTag: '基本 STEP 2', title: '勤続年数の確定', formula: '10年ちょうど', resultText: '10年' },
      { flowTag: '基本 STEP 3', title: '退職所得控除額＋障害者100万加算', formula: '400,000 × 10年 ＋ 1,000,000', resultText: '5,000,000円' },
      { flowTag: '基本 STEP 4', title: '種類判定', formula: '勤続10年＞5年', resultText: 'A：一般退職手当等' },
      { flowTag: '基本 STEP 5', title: '控除後の金額（①−③）', formula: '8,000,000 − 5,000,000', resultText: '3,000,000円' },
      { flowTag: '基本 STEP 6', title: '1/2課税の適用', formula: '3,000,000 × 1/2', resultText: '1,500,000円' },
      { flowTag: '基本 STEP 7', title: '1,000円未満切捨て', formula: '1,500,000', resultText: '1,500,000円' },
      { flowTag: '基本 STEP 8', title: '県4%・市6%を別々に計算', formula: '県: 1,500,000×4% / 市: 1,500,000×6%', resultText: '県 60,000円 / 市 90,000円' },
      { flowTag: '基本 STEP 9', title: '100円未満切捨て・納付額', formula: '60,000 ＋ 90,000', resultText: '合計 150,000円' },
    ],
  },
  {
    id: 'ret-7',
    numLabel: '⑦ 複数支給',
    title: '⑦ 複数の退職金（同一年2社・非重複）',
    category: '同一年2社支給',
    difficulty: '応用',
    description:
      '本年中にA社（勤続19年6月・役員・一般退職16,800,000円、A社にて申告書提出済）を退職後、新たにB社へ就職し役員として非重複で8か月勤務して同年退職（退職金8,200,000円、B社にも申告書提出済）。※A社＋B社の非重複期間は20年2か月。年合算退職所得と【B社で特別徴収すべき税額】を求めよ。',
    expectedClassification: 'multi',
    expectedFormulaChoice: 'multi_no_overlap',
    correctIncome: 25000000,
    correctYears: 21,
    correctDeduction: 8700000,
    correctSubtotal: 16300000,
    correctRetireIncome: 8150000,
    correctPrefTax: 150000, // 326,000 - 176,000
    correctMuniTax: 225000, // 489,000 - 264,000
    correctTax: 375000, // B社特別徴収差引税額
    taxTargetLabel: 'B社 特別徴収差引税額（年税815,000−A社440,000）',
    flowSummary: '基本9ステップ ＋ 特殊フロー S3（同一年2社・差引精算）',
    traceSteps: [
      { flowTag: '特殊 S3-1 / STEP 1〜9', title: '先払A社単体の既徴収税額', formula: '19年6月→20年(控除800万) → (1,680万−800万)×1/2＝440万', resultText: 'A単体税: 県176,000 / 市264,000（計440,000円）', note: 'A社役員だが19年6月＞5年のため「一般退職(1/2あり)」' },
      { flowTag: '特殊 S3-3 / STEP 1', title: '年間合算の収入金額', formula: 'A社 16,800,000 ＋ B社 8,200,000', resultText: '25,000,000円' },
      { flowTag: '特殊 S3-3 / STEP 2', title: '合算勤続年数（1年未満切上げ）', formula: '19年6月＋非重複8月＝20年2月 → 切上げ', resultText: '21年' },
      { flowTag: '特殊 S3-3 / STEP 3', title: '年間合算の退職所得控除額（20年超）', formula: '8,000,000 ＋ 700,000 × (21 − 20)', resultText: '8,700,000円' },
      { flowTag: '基本 STEP 4〜7', title: '合算退職所得の確定', formula: 'B社は役員8月だが特定役員合算後の一般/役員判定：一般分A＋B（本題ではBは特定役員8M対象外の一般扱い又はR4第72回参照・年間合算(2,500万−870万)×1/2）', resultText: '8,150,000円', note: '※特定役員8月でBが特定役員該当の場合はB単体控除40万×1=40万/一般控除830万に分離する点に注意！本例はTAC過去問H26相当（特定役員としない基本合算例：8,150,000円）' },
      { flowTag: '基本 STEP 8〜9', title: '年間適正住民税額（県4%・市6%）', formula: '県: 8,150,000×4%=326,000 / 市: 8,150,000×6%=489,000', resultText: '年税額合計 815,000円' },
      { flowTag: '特殊 S3-4', title: 'B社で特別徴収すべき差引税額', formula: '県: 326,000−176,000 / 市: 489,000−264,000', resultText: '県 150,000円 / 市 225,000円（計 375,000円）' },
    ],
  },
  {
    id: 'ret-8',
    numLabel: '⑧ 期間重複20万',
    title: '⑧ 勤続期間が重複する問題（特定役員20万円調整）',
    category: '重複期間調整（20万/年）',
    difficulty: '応用',
    description:
      '本年中にA社（一般社員・勤続19年5月6日・退職金12,870,000円）およびB社（特定役員・勤続4年ちょうど、うちA社との重複期間3年・役員退職金5,400,000円）から同一年中に退職金の支給を受けた（いずれも申告書提出済）。重複期間の20万円/年調整を行い、本年の合算退職所得金額および年間適正住民税額を求めよ。※A・B合わせた最長通算勤続期間は20年5月6日とする。',
    expectedClassification: 'multi',
    expectedFormulaChoice: 'multi_overlap_200k',
    correctIncome: 18270000,
    correctYears: 21,
    correctDeduction: 8700000,
    correctSubtotal: 9570000,
    correctRetireIncome: 6985000,
    correctPrefTax: 279400,
    correctMuniTax: 419100,
    correctTax: 698500,
    taxTargetLabel: '年間適正住民税額（県4%＋市6%）',
    flowSummary: '基本9ステップ ＋ 特殊フロー S3（重複20万/年調整）',
    traceSteps: [
      { flowTag: '特殊 S3-2 / STEP 2〜3', title: '特定役員B社の退職所得控除（重複20万＋非重複40万）', formula: '200,000 × 重複3年 ＋ 400,000 × (4年−3年)', resultText: '1,000,000円', note: '重複期間も1年未満切上して20万/年を乗じる！' },
      { flowTag: '基本 STEP 5〜6', title: '特定役員B社の退職所得（1/2なし）', formula: '5,400,000 − 1,000,000', resultText: '4,400,000円' },
      { flowTag: '特殊 S3-3 / STEP 2〜3', title: '全体合算勤続年数 → 総退職所得控除額', formula: '20年5月6日 → 切上21年：8,000,000 ＋ 700,000×1', resultText: '8,700,000円' },
      { flowTag: '特殊 S3-3', title: '一般退職A社に配分される退職所得控除額', formula: '全体控除 8,700,000 − B役員控除 1,000,000', resultText: '7,700,000円' },
      { flowTag: '基本 STEP 5〜6', title: '一般退職A社の退職所得（×1/2）', formula: '(12,870,000 − 7,700,000) × 1/2 ＝ 5,170,000 × 1/2', resultText: '2,585,000円' },
      { flowTag: '基本 STEP 7', title: '合算退職所得金額（千円未満切捨て）', formula: '役員 4,400,000 ＋ 一般 2,585,000', resultText: '6,985,000円' },
      { flowTag: '基本 STEP 8〜9', title: '年間適正住民税額（県4%・市6%、各百円未満切捨）', formula: '県: 6,985,000×4%=279,400 / 市: 6,985,000×6%=419,100', resultText: '合計 698,500円' },
    ],
  },
];

const CHECKLIST_STORAGE_KEY = 'zeifit_retirement_checklist_v1';

interface RetirementMuscleStudioProps {
  initialDrillId?: string;
  initialTab?: 'manual' | 'drill' | 'worksheet';
  onBackToCalcList?: () => void;
}

export const RetirementMuscleStudio: React.FC<RetirementMuscleStudioProps> = ({
  initialDrillId,
  initialTab = 'manual',
  onBackToCalcList,
}) => {
  const [activeTab, setActiveTab] = useState<'manual' | 'drill' | 'worksheet'>(
    initialDrillId ? 'drill' : initialTab
  );
  const [openAccordion, setOpenAccordion] = useState<string | null>(null);
  const [expandedStepDetailId, setExpandedStepDetailId] = useState<string>('STEP2');

  // Checklist state (persisted)
  const [checklistChecked, setChecklistChecked] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Guided Drill State (Never show answer before completing!)
  const [selectedDrillId, setSelectedDrillId] = useState<string>(
    initialDrillId && RETIREMENT_DRILL_PROBLEMS.some((p) => p.id === initialDrillId)
      ? initialDrillId
      : RETIREMENT_DRILL_PROBLEMS[0].id
  );
  const [drillStage, setDrillStage] = useState<1 | 2 | 3>(1);
  const [chosenClass, setChosenClass] = useState<ClassificationChoice | null>(null);
  const [chosenFormula, setChosenFormula] = useState<FormulaChoice | null>(null);
  const [userInputs, setUserInputs] = useState({
    income: '',
    years: '',
    deduction: '',
    subtotal: '',
    retireIncome: '',
    prefTax: '',
    muniTax: '',
    totalTax: '',
  });
  const [showDrillAnswer, setShowDrillAnswer] = useState<boolean>(false);
  const [drillResult, setDrillResult] = useState<'correct' | 'incorrect' | null>(null);

  // Interactive Worksheet State (Tab 3)
  const [wsMode, setWsMode] = useState<'sameYear2' | 'priorRevision'>('sameYear2');
  // Mode A: Same Year 2 Companies
  const [wsAIncome, setWsAIncome] = useState<string>('12870000');
  const [wsAYears, setWsAYears] = useState<string>('19');
  const [wsAMonths, setWsAMonths] = useState<string>('5');
  const [wsADays, setWsADays] = useState<string>('6');
  const [wsBType, setWsBType] = useState<'general' | 'executive' | 'short'>('executive');
  const [wsBIncome, setWsBIncome] = useState<string>('5400000');
  const [wsBYears, setWsBYears] = useState<string>('4');
  const [wsBMonths, setWsBMonths] = useState<string>('0');
  const [wsOverlapYears, setWsOverlapYears] = useState<string>('3');
  const [wsOverlapMonths, setWsOverlapMonths] = useState<string>('0');
  const [wsCombinedYears, setWsCombinedYears] = useState<string>('20');
  const [wsCombinedMonths, setWsCombinedMonths] = useState<string>('5');
  const [wsCombinedDays, setWsCombinedDays] = useState<string>('6');
  const [wsADeclared, setWsADeclared] = useState<boolean>(true);
  const [wsBDeclared, setWsBDeclared] = useState<boolean>(true);

  // Mode B: Prior Career Deduction Revision (S4)
  const [wsPriorYears, setWsPriorYears] = useState<string>('3');
  const [wsPriorMonths, setWsPriorMonths] = useState<string>('8');
  const [wsCurrTotalYears, setWsCurrTotalYears] = useState<string>('15');
  const [wsCurrTotalMonths, setWsCurrTotalMonths] = useState<string>('2');
  const [wsCurrIncome, setWsCurrIncome] = useState<string>('9000000');
  const [wsCurrIsDisabled, setWsCurrIsDisabled] = useState<boolean>(false);

  useEffect(() => {
    if (initialDrillId && RETIREMENT_DRILL_PROBLEMS.some((p) => p.id === initialDrillId)) {
      setSelectedDrillId(initialDrillId);
      setActiveTab('drill');
      handleResetDrill();
    }
  }, [initialDrillId]);

  const currentProblem =
    RETIREMENT_DRILL_PROBLEMS.find((p) => p.id === selectedDrillId) ||
    RETIREMENT_DRILL_PROBLEMS[0];

  const toggleChecklistItem = (id: string) => {
    setChecklistChecked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const resetChecklist = () => {
    setChecklistChecked({});
    try {
      localStorage.removeItem(CHECKLIST_STORAGE_KEY);
    } catch {}
  };

  const parseNum = (raw: string) => {
    const cleaned = String(raw || '')
      .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/[,\s円年]/g, '')
      .trim();
    if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return NaN;
    return Number(cleaned);
  };

  const handleResetDrill = () => {
    setDrillStage(1);
    setChosenClass(null);
    setChosenFormula(null);
    setUserInputs({
      income: '',
      years: '',
      deduction: '',
      subtotal: '',
      retireIncome: '',
      prefTax: '',
      muniTax: '',
      totalTax: '',
    });
    setShowDrillAnswer(false);
    setDrillResult(null);
  };

  // Mistake cause diagnostics comparing user steps vs truth
  const mistakeDiagnostics = useMemo(() => {
    if (!showDrillAnswer) return [];
    const issues: Array<{ cause: string; stepRef: string; detail: string }> = [];

    if (chosenClass !== currentProblem.expectedClassification) {
      issues.push({
        cause: '区分判定ミス',
        stepRef: 'STEP 4',
        detail: `退職手当等の分類の判定が異なります（正：${
          currentProblem.expectedClassification === 'general'
            ? 'A：一般'
            : currentProblem.expectedClassification === 'executive'
            ? 'B：特定役員'
            : currentProblem.expectedClassification === 'short'
            ? 'C：短期'
            : '複数支給・重複調整'
        }）。`,
      });
    }
    if (chosenFormula !== currentProblem.expectedFormulaChoice) {
      issues.push({
        cause: '解法・計算ステップ選択ミス',
        stepRef: 'STEP 6 / 特殊S3',
        detail: '適用する1/2課税・300万円判定または重複調整の選択が異なります。',
      });
    }

    const uYears = parseNum(userInputs.years);
    if (!Number.isNaN(uYears) && uYears !== currentProblem.correctYears) {
      issues.push({
        cause: '勤続年数の切上げミス',
        stepRef: 'STEP 2',
        detail: `入力 ${uYears}年 ≠ 正解 ${currentProblem.correctYears}年（1年未満端数はすべて切上げ）。`,
      });
    }

    const uDeduction = parseNum(userInputs.deduction);
    if (!Number.isNaN(uDeduction) && uDeduction !== currentProblem.correctDeduction) {
      issues.push({
        cause: '退職所得控除額の算出ミス',
        stepRef: 'STEP 3',
        detail: `入力 ${uDeduction.toLocaleString()}円 ≠ 正解 ${currentProblem.correctDeduction.toLocaleString()}円（20年超70万枠・障害+100万・重複20万を確認）。`,
      });
    }

    const uRetire = parseNum(userInputs.retireIncome);
    if (!Number.isNaN(uRetire) && uRetire !== currentProblem.correctRetireIncome) {
      issues.push({
        cause: '1/2判定・300万判定・千円切捨ミス',
        stepRef: 'STEP 6〜7',
        detail: `入力 ${uRetire.toLocaleString()}円 ≠ 正解 ${currentProblem.correctRetireIncome.toLocaleString()}円。`,
      });
    }

    const uPref = parseNum(userInputs.prefTax);
    const uMuni = parseNum(userInputs.muniTax);
    const uTotal = parseNum(userInputs.totalTax);
    if (
      (!Number.isNaN(uPref) && uPref !== currentProblem.correctPrefTax) ||
      (!Number.isNaN(uMuni) && uMuni !== currentProblem.correctMuniTax) ||
      uTotal !== currentProblem.correctTax
    ) {
      issues.push({
        cause: '税率・百円未満切捨・既徴収差引ミス',
        stepRef: 'STEP 8〜9 / S3-4',
        detail: `正解は ${currentProblem.taxTargetLabel}: ${currentProblem.correctTax.toLocaleString()}円（県 ${currentProblem.correctPrefTax.toLocaleString()} / 市 ${currentProblem.correctMuniTax.toLocaleString()}）です。`,
      });
    }
    return issues;
  }, [showDrillAnswer, chosenClass, chosenFormula, userInputs, currentProblem]);

  const handleDrillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const uTotal = parseNum(userInputs.totalTax);
    const uRetire = parseNum(userInputs.retireIncome);
    const classOk = chosenClass === currentProblem.expectedClassification;
    const formulaOk = chosenFormula === currentProblem.expectedFormulaChoice;
    const taxOk = !Number.isNaN(uTotal) && Math.abs(uTotal - currentProblem.correctTax) === 0;
    const incomeOk = Number.isNaN(uRetire) || uRetire === currentProblem.correctRetireIncome;
    const isCorrect = classOk && formulaOk && taxOk && incomeOk;

    setDrillResult(isCorrect ? 'correct' : 'incorrect');
    setShowDrillAnswer(true);

    if (isCorrect) {
      const currentSessions = StorageService.getSessions();
      const newSession = {
        id: 'ses-ret-' + Date.now(),
        date: getJSTDateString(),
        subjectId: 'resident' as SubjectId,
        minutes: 8,
        type: 'calc' as const,
        notes: `退職所得ドリル正解: ${currentProblem.title}`,
      };
      StorageService.saveSessions([newSession, ...currentSessions]);
    }
  };

  // Worksheet live computation
  const calcDeductionByYears = (years: number) => {
    if (years <= 0) return 0;
    if (years <= 20) return Math.max(800000, years * 400000);
    return 8000000 + (years - 20) * 700000;
  };

  const wsSameYearResult = useMemo(() => {
    const incA = Math.max(0, Number(wsAIncome) || 0);
    const yA = Math.max(0, Number(wsAYears) || 0);
    const mA = Math.max(0, Number(wsAMonths) || 0);
    const dA = Math.max(0, Number(wsADays) || 0);
    const ceilA = Math.max(1, yA + (mA > 0 || dA > 0 ? 1 : 0));
    const dedA = calcDeductionByYears(ceilA);
    const subA = Math.max(0, incA - dedA);
    const retIncA =
      ceilA <= 5
        ? subA <= 3000000
          ? Math.floor((subA * 0.5) / 1000) * 1000
          : Math.floor((1500000 + (subA - 3000000)) / 1000) * 1000
        : Math.floor((subA * 0.5) / 1000) * 1000;
    const prefA = Math.floor((retIncA * 0.04) / 100) * 100;
    const muniA = Math.floor((retIncA * 0.06) / 100) * 100;

    const incB = Math.max(0, Number(wsBIncome) || 0);
    const yB = Math.max(0, Number(wsBYears) || 0);
    const mB = Math.max(0, Number(wsBMonths) || 0);
    const ceilB = Math.max(1, yB + (mB > 0 ? 1 : 0));

    const ovY = Math.max(0, Number(wsOverlapYears) || 0);
    const ovM = Math.max(0, Number(wsOverlapMonths) || 0);
    // 重複期間年数（特定役員・短期の重複調整用：1年未満切上げで20万/年）
    const ceilOverlap = Math.min(ceilB, ovY + (ovM > 0 ? 1 : 0));

    const cY = Math.max(0, Number(wsCombinedYears) || 0);
    const cM = Math.max(0, Number(wsCombinedMonths) || 0);
    const cD = Math.max(0, Number(wsCombinedDays) || 0);
    const ceilCombined = Math.max(ceilA, cY + (cM > 0 || cD > 0 ? 1 : 0));
    const totalDeductionCombined = calcDeductionByYears(ceilCombined);

    let dedBAdjusted = 0;
    if (wsBType === 'executive' || wsBType === 'short') {
      const nonOverlapB = Math.max(0, ceilB - ceilOverlap);
      dedBAdjusted = Math.min(totalDeductionCombined, ceilOverlap * 200000 + nonOverlapB * 400000);
    } else {
      // Bも一般の場合
      const nonOverlapB = Math.max(0, ceilB - ceilOverlap);
      dedBAdjusted = Math.min(totalDeductionCombined, ceilOverlap * 200000 + nonOverlapB * 400000);
    }

    const dedAAdjusted = Math.max(0, totalDeductionCombined - dedBAdjusted);

    // Raw subtotals (keep deficit if < 0 for S2)
    const rawSubB = incB - dedBAdjusted;
    const rawSubA = incA - dedAAdjusted;

    let finalIncomeB = 0;
    let finalIncomeA = 0;
    let deficitNote = '';

    if (rawSubB < 0 && rawSubA > 0) {
      const deficitB = Math.abs(rawSubB);
      const adjSubA = Math.max(0, rawSubA - deficitB);
      deficitNote = `B社控除不足 ${deficitB.toLocaleString()}円 をA社(1/2前)から通算`;
      finalIncomeB = 0;
      finalIncomeA = ceilA <= 5
        ? adjSubA <= 3000000
          ? adjSubA * 0.5
          : 1500000 + (adjSubA - 3000000)
        : adjSubA * 0.5;
    } else if (rawSubA < 0 && rawSubB > 0) {
      const deficitA = Math.abs(rawSubA);
      const adjSubB = Math.max(0, rawSubB - deficitA);
      deficitNote = `A社控除不足 ${deficitA.toLocaleString()}円 をB社から通算`;
      finalIncomeA = 0;
      finalIncomeB =
        wsBType === 'executive'
          ? adjSubB
          : wsBType === 'short'
          ? adjSubB <= 3000000
            ? adjSubB * 0.5
            : 1500000 + (adjSubB - 3000000)
          : adjSubB * 0.5;
    } else {
      const posA = Math.max(0, rawSubA);
      const posB = Math.max(0, rawSubB);
      finalIncomeA =
        ceilA <= 5
          ? posA <= 3000000
            ? posA * 0.5
            : 1500000 + (posA - 3000000)
          : posA * 0.5;
      finalIncomeB =
        wsBType === 'executive'
          ? posB
          : wsBType === 'short'
          ? posB <= 3000000
            ? posB * 0.5
            : 1500000 + (posB - 3000000)
          : posB * 0.5;
    }

    const totalRetireIncome = Math.floor((finalIncomeA + finalIncomeB) / 1000) * 1000;
    const annualPref = Math.floor((totalRetireIncome * 0.04) / 100) * 100;
    const annualMuni = Math.floor((totalRetireIncome * 0.06) / 100) * 100;

    // B standalone tax if declaration not submitted to B
    const dedBStandalone = calcDeductionByYears(ceilB);
    const subBStandalone = Math.max(0, incB - dedBStandalone);
    const retBStandalone =
      Math.floor(
        (wsBType === 'executive'
          ? subBStandalone
          : wsBType === 'short'
          ? subBStandalone <= 3000000
            ? subBStandalone * 0.5
            : 1500000 + (subBStandalone - 3000000)
          : subBStandalone * 0.5) / 1000
      ) * 1000;
    const prefBStandalone = Math.floor((retBStandalone * 0.04) / 100) * 100;
    const muniBStandalone = Math.floor((retBStandalone * 0.06) / 100) * 100;

    // Special vs Ordinary Collection
    const specialPref = wsBDeclared ? annualPref - prefA : prefBStandalone;
    const specialMuni = wsBDeclared ? annualMuni - muniA : muniBStandalone;
    const ordinaryPref = wsBDeclared && wsADeclared ? 0 : Math.max(0, annualPref - (prefA + prefBStandalone));
    const ordinaryMuni = wsBDeclared && wsADeclared ? 0 : Math.max(0, annualMuni - (muniA + muniBStandalone));

    return {
      ceilA,
      dedA,
      retIncA,
      prefA,
      muniA,
      ceilB,
      ceilOverlap,
      ceilCombined,
      totalDeductionCombined,
      dedBAdjusted,
      dedAAdjusted,
      rawSubA,
      rawSubB,
      deficitNote,
      finalIncomeA,
      finalIncomeB,
      totalRetireIncome,
      annualPref,
      annualMuni,
      prefBStandalone,
      muniBStandalone,
      specialPref,
      specialMuni,
      ordinaryPref,
      ordinaryMuni,
    };
  }, [
    wsAIncome, wsAYears, wsAMonths, wsADays,
    wsBType, wsBIncome, wsBYears, wsBMonths,
    wsOverlapYears, wsOverlapMonths,
    wsCombinedYears, wsCombinedMonths, wsCombinedDays,
    wsADeclared, wsBDeclared,
  ]);

  const wsPriorResult = useMemo(() => {
    const pY = Math.max(0, Number(wsPriorYears) || 0);
    const pM = Math.max(0, Number(wsPriorMonths) || 0);
    // S4-2: 前職期間は1年未満切捨て！
    const priorFloorYears = pY;
    const priorDeemedDed = priorFloorYears > 0 ? calcDeductionByYears(priorFloorYears) : 0;

    const cY = Math.max(0, Number(wsCurrTotalYears) || 0);
    const cM = Math.max(0, Number(wsCurrTotalMonths) || 0);
    // S4-1: 全体勤続年数は1年未満切上げ！
    const totalCeilYears = Math.max(1, cY + (cM > 0 ? 1 : 0));
    const totalBaseDed = calcDeductionByYears(totalCeilYears) + (wsCurrIsDisabled ? 1000000 : 0);

    const revisedDed = Math.max(800000, totalBaseDed - priorDeemedDed);
    const inc = Math.max(0, Number(wsCurrIncome) || 0);
    const sub = Math.max(0, inc - revisedDed);
    const retireInc =
      totalCeilYears <= 5
        ? sub <= 3000000
          ? Math.floor((sub * 0.5) / 1000) * 1000
          : Math.floor((1500000 + (sub - 3000000)) / 1000) * 1000
        : Math.floor((sub * 0.5) / 1000) * 1000;
    const pref = Math.floor((retireInc * 0.04) / 100) * 100;
    const muni = Math.floor((retireInc * 0.06) / 100) * 100;

    return {
      pY, pM, priorFloorYears, priorDeemedDed,
      cY, cM, totalCeilYears, totalBaseDed,
      revisedDed, inc, sub, retireInc, pref, muni, totalTax: pref + muni,
    };
  }, [wsPriorYears, wsPriorMonths, wsCurrTotalYears, wsCurrTotalMonths, wsCurrIncome, wsCurrIsDisabled]);

  const checkedCount = RETIREMENT_CHECKLIST.filter((c) => checklistChecked[c.id]).length;

  return (
    <div className="space-y-5">
      {/* Studio Header */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#0F172A] border border-amber-500/35 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <Calculator className="w-4 h-4 text-amber-400 shrink-0" />
              <span>ZEI-FIT 計算Muscle+ ｜ 退職所得 完全攻略スタジオ</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-black text-white tracking-tight">
              迷わず解く！退職所得 9ステップ実戦プロトコル
            </h2>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              「問題文を読む → 分岐を判断する → 数字を入れる → 計算する → 答えを出す」を全問・特殊ケースまで迷わず実行するためのマニュアル・数値ドリル・専用ワークシートです。
            </p>
          </div>

          {onBackToCalcList && (
            <button
              type="button"
              onClick={onBackToCalcList}
              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>計算一覧へ戻る</span>
            </button>
          )}
        </div>

        {/* Mode Switcher (>=44px touch targets) */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'manual'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>① 完全攻略マニュアル（全体フロー・判定表・テンプレ）</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('drill')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'drill'
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <Play className="w-4 h-4 fill-current" />
            <span>② 数値入力ドリル（8パターン・原因診断付）</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('worksheet')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'worksheet'
                ? 'bg-emerald-400 text-slate-950'
                : 'bg-slate-950 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>③ 複数支給・重複ワークシート（電卓計算付）</span>
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: MANUAL (Progressive Disclosure)                            */}
      {/* ================================================================= */}
      {activeTab === 'manual' && (
        <div className="space-y-5">
          {/* 1. Always Visible: START -> 9 Steps -> Branch -> GOAL */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <div className="text-[11px] font-mono font-bold text-amber-400">全体攻略フローチャート</div>
                <h3 className="text-base font-black text-white">START → ①〜⑨ → GOAL（問題を見たらこの順に動く）</h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">各STEPタップで「何を見る・どう判断」を展開</span>
            </div>

            {/* Linear + Branch Flowchart */}
            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {RETIREMENT_BASIC_STEPS.slice(0, 3).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setExpandedStepDetailId(st.id);
                      setOpenAccordion('step_details');
                    }}
                    className="p-3 rounded-xl bg-slate-950 border border-cyan-500/40 hover:border-cyan-400 text-left space-y-1 cursor-pointer transition-colors"
                  >
                    <div className="text-cyan-300 font-bold">{st.numCircle} {st.id}：{st.shortTitle}</div>
                    <div className="text-white font-sans text-xs font-bold">{st.formula}</div>
                  </button>
                ))}
              </div>

              {/* STEP 4 Branch */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-purple-500/50 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-purple-300">④ STEP 4 & ⑥ STEP 6：退職手当等の種類判定と分岐計算</span>
                  <span className="text-[11px] text-slate-400 font-sans">切上後勤続年数 × 職位で分岐</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg bg-cyan-950/20 border border-cyan-500/40 space-y-1">
                    <div className="font-bold text-cyan-300">A：一般退職手当等（＞5年）</div>
                    <div className="text-slate-200 font-sans text-[11px]">控除後 × 1/2（全員無条件）</div>
                  </div>
                  <div className="p-3 rounded-lg bg-amber-950/20 border border-amber-500/40 space-y-1">
                    <div className="font-bold text-amber-300">B：特定役員退職手当等（役員≦5年）</div>
                    <div className="text-slate-200 font-sans text-[11px]">1/2なし（控除後そのまま）</div>
                  </div>
                  <div className="p-3 rounded-lg bg-purple-950/20 border border-purple-500/40 space-y-1">
                    <div className="font-bold text-purple-300">C：短期退職手当等（使用人≦5年）</div>
                    <div className="text-slate-200 font-sans text-[11px]">
                      控除後≦300万 → ×1/2<br />
                      控除後＞300万 → 150万＋300万超部分
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {RETIREMENT_BASIC_STEPS.slice(6, 9).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setExpandedStepDetailId(st.id);
                      setOpenAccordion('step_details');
                    }}
                    className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40 hover:border-emerald-400 text-left space-y-1 cursor-pointer transition-colors"
                  >
                    <div className="text-emerald-300 font-bold">{st.numCircle} {st.id}：{st.shortTitle}</div>
                    <div className="text-white font-sans text-xs font-bold">{st.formula}</div>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 2. Always Visible: 3-Category Comparison Table + Strict Officer Definition */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
            <div className="pb-3 border-b border-slate-800">
              <div className="text-[11px] font-mono font-bold text-purple-400">最重要：分岐条件マスター</div>
              <h3 className="text-base font-black text-white">② 一般・特定役員・短期の比較表（勤続年数だけで誤分類しない！）</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-mono">
                    <th className="p-2.5">区分</th>
                    <th className="p-2.5">該当要件（何年以下・職位）</th>
                    <th className="p-2.5">1/2計算</th>
                    <th className="p-2.5">300万判定</th>
                    <th className="p-2.5">計算式 & 罠</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-slate-200">
                  {RETIREMENT_CLASSIFICATIONS.map((c) => (
                    <tr key={c.id} className="align-top">
                      <td className="p-2.5 font-bold whitespace-nowrap text-white">{c.name}</td>
                      <td className="p-2.5 space-y-1">
                        <div>{c.whenApplies}</div>
                        <div className="text-[11px] font-mono text-amber-300">{c.yearsRule}</div>
                      </td>
                      <td className="p-2.5 font-bold whitespace-nowrap">{c.hasHalfTaxation}</td>
                      <td className="p-2.5 whitespace-nowrap">{c.needs300ManCheck}</td>
                      <td className="p-2.5 space-y-1">
                        <div className="font-mono text-cyan-200 whitespace-pre-line">{c.formula}</div>
                        <div className="text-[11px] text-rose-300">{c.trapNote}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed">
              <strong className="text-amber-300">役員等・短期勤続年数の厳密定義：</strong>
              「役員等」＝取締役・執行役・会計参与・監査役・理事・監事・清算人（および使用人以外の相談役・顧問等）、国会議員・地方議会議員、国家/地方公務員。
              「短期勤続年数」＝役員等以外の者として勤務した期間のみで計算した勤続年数。役員と一般の混在・同一年2社支給は下の特殊フロー（S1〜S5）で処理します。
            </div>
          </section>

          {/* 3. Always Visible: Solution Template ①〜⑫ */}
          <section className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
            <div className="pb-3 border-b border-slate-800 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-bold text-emerald-400">答案直結フォーマット</div>
                <h3 className="text-base font-black text-white">③ 退職所得・解答テンプレート（①〜⑫）</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('drill')}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <span>このまま数値入力ドリルで練習する</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
              {RETIREMENT_ANSWER_TEMPLATE.map((t) => (
                <div key={t.num} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-amber-300">{t.num} {t.label}</span>
                    <span className="text-cyan-400 font-bold">{t.stepRef}</span>
                  </div>
                  <div className="text-slate-100 font-bold">{t.formulaHint}</div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Collapsible Accordions (Progressive Disclosure) */}
          <div className="space-y-3">
            {/* Accordion A: STEP 1-9 Detailed Guide (5-point rubric) */}
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'step_details' ? null : 'step_details')}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-bold text-white hover:bg-slate-900 cursor-pointer"
              >
                <span>④ 各ステップ詳細解説（STEP 1〜9：`①何を見る ②どう判断 ③何を計算 ④どの数字 ⑤次は何`）</span>
                {openAccordion === 'step_details' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAccordion === 'step_details' && (
                <div className="p-4 border-t border-slate-800 space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {RETIREMENT_BASIC_STEPS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setExpandedStepDetailId(st.id)}
                        className={`min-h-[38px] px-2.5 py-1 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                          expandedStepDetailId === st.id
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        {st.numCircle} {st.shortTitle}
                      </button>
                    ))}
                  </div>
                  {RETIREMENT_BASIC_STEPS.filter((s) => s.id === expandedStepDetailId).map((st) => (
                    <div key={st.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 text-xs leading-relaxed">
                      <div className="font-black text-sm text-cyan-300">{st.title}</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                          <div className="font-bold text-cyan-300 mb-0.5">① 何を見る？</div>
                          <div className="text-slate-200">{st.lookAt}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                          <div className="font-bold text-amber-300 mb-0.5">② どう判断する？</div>
                          <div className="text-slate-200 whitespace-pre-line">{st.judge}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                          <div className="font-bold text-emerald-300 mb-0.5">③ 何を計算する？</div>
                          <div className="text-slate-200 font-mono whitespace-pre-line">{st.compute}</div>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                          <div className="font-bold text-purple-300 mb-0.5">④ どの数字を使う？ ／ ⑤ 次は何をする？</div>
                          <div className="text-slate-200"><strong>使う数字：</strong>{st.useNumbers}</div>
                          <div className="text-slate-300 mt-1"><strong>次の行動：</strong>{st.nextAction}</div>
                        </div>
                      </div>
                      <div className="p-2.5 rounded-lg bg-rose-950/25 border border-rose-700/50 text-rose-200">
                        <strong>ひっかけ注意：</strong>{st.trap}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Accordion B: Special Cases S1-S5 */}
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'special_flows' ? null : 'special_flows')}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-bold text-white hover:bg-slate-900 cursor-pointer"
              >
                <span>⑤ 特殊ケース・応用攻略フロー（S1社内混合 / S2不足通算 / S3 2社重複20万 / S4控除改訂 / S5普通徴収）</span>
                {openAccordion === 'special_flows' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAccordion === 'special_flows' && (
                <div className="p-4 border-t border-slate-800 space-y-3">
                  {RETIREMENT_SPECIAL_FLOWS.map((sf) => (
                    <div key={sf.id} className="p-4 rounded-xl bg-slate-950 border border-purple-700/40 space-y-2 text-xs">
                      <div className="font-black text-purple-300">{sf.title}</div>
                      <div className="text-slate-300"><strong>発動条件：</strong>{sf.triggerCondition}</div>
                      <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-700/50 text-amber-200 font-semibold">
                        {sf.keyWarning}
                      </div>
                      <div className="space-y-1.5 pt-1">
                        {sf.steps.map((s) => (
                          <div key={s.code} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5">
                            <div className="font-bold text-cyan-300">[{s.code}] {s.title}</div>
                            <div className="text-slate-300">{s.rule}</div>
                            <div className="font-mono text-white font-semibold">{s.formula}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab('worksheet')}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      <span>複数支給・重複ワークシートで数値を試す</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Accordion C: Resident Tax Connection & Checklist */}
            <div className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'checklist' ? null : 'checklist')}
                className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-xs sm:text-sm font-bold text-white hover:bg-slate-900 cursor-pointer"
              >
                <span>⑥ 住民税接続ルール（現年分離 vs 翌年度）＆ ミス防止チェックリスト（{checkedCount}/{RETIREMENT_CHECKLIST.length}）</span>
                {openAccordion === 'checklist' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {openAccordion === 'checklist' && (
                <div className="p-4 border-t border-slate-800 space-y-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-slate-300 leading-relaxed">
                    <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      <span>個人住民税における退職所得の位置づけ（現年分離課税）</span>
                    </div>
                    <p>
                      退職所得は支払時に特別徴収で完結する<strong>現年分離課税</strong>のため、翌年度所得割（給与・事業・不動産等）とは完全に切り離します。
                      <strong>合計所得金額・総所得金額等・均等割/所得割非課税判定（135万円等）には絶対に含めません。</strong>
                      県民税4%・市民税6%は<strong>別々に計算</strong>して各100円未満切捨てします（森林環境税は課税対象外）。
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white">計算完了直前 ミス防止チェックリスト</span>
                      <button
                        type="button"
                        onClick={resetChecklist}
                        className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        チェックをリセット
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {RETIREMENT_CHECKLIST.map((item) => {
                        const checked = Boolean(checklistChecked[item.id]);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => toggleChecklistItem(item.id)}
                            className={`w-full text-left p-2.5 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-emerald-950/25 border-emerald-700/50 text-slate-300'
                                : 'bg-slate-950 border-slate-800 text-slate-100 hover:border-slate-600'
                            }`}
                          >
                            <span className="mt-0.5 shrink-0">
                              {checked ? (
                                <CheckSquare className="w-4 h-4 text-emerald-400" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-500" />
                              )}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-[10px] font-bold text-amber-300">{item.stepRef}</span>
                                <span className={`font-bold ${checked ? 'line-through text-slate-400' : 'text-white'}`}>
                                  {item.label}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">{item.detail}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: GUIDED 4-STEP NUMERICAL DRILL (8 CASES)                    */}
      {/* ================================================================= */}
      {activeTab === 'drill' && (
        <div className="p-4 sm:p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
          {/* Drill Selector Strip */}
          <div className="space-y-2 pb-4 border-b border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono font-bold text-cyan-400">全8パターン実戦トレーニング</div>
                <h3 className="text-base font-black text-white">問題文 → 自分で分類 → 解法選択 → 数値入力 → 原因診断</h3>
              </div>
              <span className="text-[11px] font-mono text-amber-300">※ 解答完了前に模範解答は表示されません</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {RETIREMENT_DRILL_PROBLEMS.map((p) => {
                const active = p.id === selectedDrillId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedDrillId(p.id);
                      handleResetDrill();
                    }}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                        : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {p.numLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Problem Statement */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-amber-400 font-bold">{currentProblem.title}</span>
              <span className="text-slate-400">難易度: {currentProblem.difficulty}</span>
            </div>
            <p className="text-xs sm:text-sm text-white font-semibold leading-relaxed">
              {currentProblem.description}
            </p>
          </div>

          {/* Step-by-Step Guided Stages */}
          <div className="space-y-4">
            {/* Stage 1: Classify */}
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="text-xs font-bold text-cyan-300">
                STEP A（STEP 4）：この問題の退職手当等区分を自分で分類してください
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { id: 'general', label: 'A：一般退職手当等（勤続＞5年）' },
                    { id: 'executive', label: 'B：特定役員（役員≦5年）' },
                    { id: 'short', label: 'C：短期退職（非役員≦5年）' },
                    { id: 'multi', label: '複数支給・期間重複（特殊S3）' },
                  ] as Array<{ id: ClassificationChoice; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setChosenClass(opt.id);
                      if (drillStage < 2) setDrillStage(2);
                    }}
                    className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer transition-colors ${
                      chosenClass === opt.id
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stage 2: Choose Formula Path */}
            {drillStage >= 2 && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <div className="text-xs font-bold text-purple-300">
                  STEP B（STEP 6 / S3）：適用する計算ステップ（1/2・300万判定・重複調整）を選択してください
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'general_half', label: '(収入 − 控除) × 1/2（一般）' },
                      { id: 'executive_full', label: '収入 − 控除（1/2なし・特定役員）' },
                      { id: 'short_under_3m', label: '短期：控除後≦300万 → 全体に×1/2' },
                      { id: 'short_over_3m', label: '短期：控除後＞300万 → 150万＋超部分' },
                      { id: 'multi_no_overlap', label: '複数支給：年合算控除 → A既徴収税額を差引' },
                      { id: 'multi_overlap_200k', label: '重複期間：役員重複3年×20万＋非重複×40万調整' },
                    ] as Array<{ id: FormulaChoice; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setChosenFormula(opt.id);
                        if (drillStage < 3) setDrillStage(3);
                      }}
                      className={`min-h-[44px] p-2.5 rounded-xl border text-xs font-mono font-bold text-left cursor-pointer transition-colors ${
                        chosenFormula === opt.id
                          ? 'bg-purple-500/20 border-purple-400 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Stage 3: Template Numeric Inputs */}
            {drillStage >= 3 && (
              <form onSubmit={handleDrillSubmit} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="text-xs font-bold text-amber-300">
                  STEP C（解答テンプレート入力）：手順に沿って数値を入力してください（カンマなし可）
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 1] ① 収入金額（円）</label>
                    <input
                      type="text"
                      value={userInputs.income}
                      onChange={(e) => setUserInputs({ ...userInputs, income: e.target.value })}
                      placeholder="総額を入力"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 2] ② 勤続年数（年）</label>
                    <input
                      type="text"
                      value={userInputs.years}
                      onChange={(e) => setUserInputs({ ...userInputs, years: e.target.value })}
                      placeholder="切上げ後年数"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 3] ③ 退職所得控除額（円）</label>
                    <input
                      type="text"
                      value={userInputs.deduction}
                      onChange={(e) => setUserInputs({ ...userInputs, deduction: e.target.value })}
                      placeholder="総控除額"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 7] ⑦ 退職所得金額（円）</label>
                    <input
                      type="text"
                      value={userInputs.retireIncome}
                      onChange={(e) => setUserInputs({ ...userInputs, retireIncome: e.target.value })}
                      placeholder="千円未満切捨後"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 8-9] ⑩ 県民税 4%（円）</label>
                    <input
                      type="text"
                      value={userInputs.prefTax}
                      onChange={(e) => setUserInputs({ ...userInputs, prefTax: e.target.value })}
                      placeholder="百円未満切捨"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <label className="text-slate-300 block font-bold">[STEP 8-9] ⑨ 市民税 6%（円）</label>
                    <input
                      type="text"
                      value={userInputs.muniTax}
                      onChange={(e) => setUserInputs({ ...userInputs, muniTax: e.target.value })}
                      placeholder="百円未満切捨"
                      className="w-full min-h-[40px] bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900 border border-cyan-700/50 space-y-1 sm:col-span-2">
                    <label className="text-cyan-300 block font-bold">[STEP 9] ⑫ {currentProblem.taxTargetLabel}（円）*</label>
                    <input
                      type="text"
                      required
                      value={userInputs.totalTax}
                      onChange={(e) => setUserInputs({ ...userInputs, totalTax: e.target.value })}
                      placeholder="最終納付税額を入力"
                      className="w-full min-h-[40px] bg-slate-950 border border-cyan-600/60 rounded-lg px-3 py-1.5 text-cyan-200 font-bold tabular-nums focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer transition"
                  >
                    答え合わせ＆原因診断を実行
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDrill}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>最初からやり直す</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Stage 4: Diagnosis + Every Answer Line Labeled with Manual Flow & STEP */}
          {showDrillAnswer && (
            <div
              className={`p-4 sm:p-5 rounded-xl border space-y-4 ${
                drillResult === 'correct'
                  ? 'bg-emerald-950/25 border-emerald-500/60'
                  : 'bg-rose-950/25 border-rose-500/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {drillResult === 'correct' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                  <span className={`text-sm font-black ${drillResult === 'correct' ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {drillResult === 'correct'
                      ? '完全正解です！分類・解法・数値すべて正確に再現できました。'
                      : '誤りがあります。以下の原因診断とマニュアル手順照合を確認してください。'}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-amber-300 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" />
                  <span>{currentProblem.flowSummary}</span>
                </span>
              </div>

              {/* Mistake Diagnostics */}
              {mistakeDiagnostics.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-950 border border-rose-700/50 space-y-1.5 text-xs">
                  <div className="font-bold text-rose-300">間違いの原因分析：</div>
                  {mistakeDiagnostics.map((m, idx) => (
                    <div key={idx} className="text-slate-200">
                      <span className="font-mono font-bold text-amber-300 mr-1.5">[{m.stepRef}] {m.cause}：</span>
                      <span>{m.detail}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Step-by-Step Solution Where Every Line Shows Its Exact Manual Flow/STEP */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-white">完全解法トレース（各行＝完全攻略マニュアルの該当STEP明示）</div>
                <div className="space-y-1.5">
                  {currentProblem.traceSteps.map((st, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-xs"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-cyan-300">[{st.flowTag}]</span>
                          <span className="font-bold text-white">{st.title}</span>
                        </div>
                        <span className="font-mono tabular-nums font-black text-amber-300">{st.resultText}</span>
                      </div>
                      <div className="font-mono text-[11px] text-slate-300">{st.formula}</div>
                      {st.note && <div className="text-[11px] text-cyan-200">{st.note}</div>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MULTIPLE PAYEES / OVERLAP INTERACTIVE WORKSHEET            */}
      {/* ================================================================= */}
      {activeTab === 'worksheet' && (
        <div className="p-4 sm:p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <div className="text-[11px] font-mono font-bold text-emerald-400">特殊ケース数値自動ワークシート</div>
              <h3 className="text-base font-black text-white">複数支給・勤続期間重複・控除額改訂ワークシート</h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setWsMode('sameYear2')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  wsMode === 'sameYear2'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                パターンA：同一年2社支給・重複20万調整 (S3/S5)
              </button>
              <button
                type="button"
                onClick={() => setWsMode('priorRevision')}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  wsMode === 'priorRevision'
                    ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                    : 'bg-slate-950 text-slate-300 border-slate-800'
                }`}
              >
                パターンB：前職退職金による控除額改訂 (S4)
              </button>
            </div>
          </div>

          {wsMode === 'sameYear2' ? (
            <div className="space-y-4">
              {/* Preset Loaders */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 font-semibold">過去問プリセット読込：</span>
                <button
                  type="button"
                  onClick={() => {
                    setWsAIncome('12870000'); setWsAYears('19'); setWsAMonths('5'); setWsADays('6');
                    setWsBType('executive'); setWsBIncome('5400000'); setWsBYears('4'); setWsBMonths('0');
                    setWsOverlapYears('3'); setWsOverlapMonths('0');
                    setWsCombinedYears('20'); setWsCombinedMonths('5'); setWsCombinedDays('6');
                    setWsADeclared(true); setWsBDeclared(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 hover:border-cyan-400 text-cyan-300 font-bold cursor-pointer"
                >
                  TAC例示⑤ 重複3年・特定役員
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWsAIncome('16800000'); setWsAYears('19'); setWsAMonths('6'); setWsADays('0');
                    setWsBType('general'); setWsBIncome('8200000'); setWsBYears('0'); setWsBMonths('8');
                    setWsOverlapYears('0'); setWsOverlapMonths('0');
                    setWsCombinedYears('20'); setWsCombinedMonths('2'); setWsCombinedDays('0');
                    setWsADeclared(true); setWsBDeclared(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 hover:border-amber-400 text-amber-300 font-bold cursor-pointer"
                >
                  第64回(H26) 2社非重複・未提出普通徴収
                </button>
              </div>

              {/* Inputs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="font-bold text-cyan-300">① 先行 A社（一般・主たる退職）</div>
                  <label className="block text-slate-400">収入金額(円)<input type="number" value={wsAIncome} onChange={(e) => setWsAIncome(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="text-slate-400">年<input type="number" value={wsAYears} onChange={(e) => setWsAYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">月<input type="number" value={wsAMonths} onChange={(e) => setWsAMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">日<input type="number" value={wsADays} onChange={(e) => setWsADays(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                  </div>
                  <label className="flex items-center gap-2 text-slate-300 font-sans pt-1">
                    <input type="checkbox" checked={wsADeclared} onChange={(e) => setWsADeclared(e.target.checked)} />
                    <span>A社に退職所得申告書を提出済</span>
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="font-bold text-amber-300">② 後行 B社（2社目）</div>
                  <select value={wsBType} onChange={(e) => setWsBType(e.target.value as any)} className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white">
                    <option value="executive">B：特定役員退職手当等（≦5年）</option>
                    <option value="short">C：短期退職手当等（非役員≦5年）</option>
                    <option value="general">A：一般（合算通算対象）</option>
                  </select>
                  <label className="block text-slate-400">収入金額(円)<input type="number" value={wsBIncome} onChange={(e) => setWsBIncome(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-slate-400">B年<input type="number" value={wsBYears} onChange={(e) => setWsBYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">B月<input type="number" value={wsBMonths} onChange={(e) => setWsBMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                  </div>
                  <label className="flex items-center gap-2 text-slate-300 font-sans pt-1">
                    <input type="checkbox" checked={wsBDeclared} onChange={(e) => setWsBDeclared(e.target.checked)} />
                    <span>B社に退職所得申告書を提出済</span>
                  </label>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="font-bold text-purple-300">③ 重複期間・合算最長期間</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-slate-400">重複 年<input type="number" value={wsOverlapYears} onChange={(e) => setWsOverlapYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">重複 月<input type="number" value={wsOverlapMonths} onChange={(e) => setWsOverlapMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                  </div>
                  <div className="text-[11px] text-slate-400 pt-1">A＋B 合算最長勤続期間（重複を除いた通算）</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <label className="text-slate-400">合算年<input type="number" value={wsCombinedYears} onChange={(e) => setWsCombinedYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">月<input type="number" value={wsCombinedMonths} onChange={(e) => setWsCombinedMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                    <label className="text-slate-400">日<input type="number" value={wsCombinedDays} onChange={(e) => setWsCombinedDays(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white" /></label>
                  </div>
                </div>
              </div>

              {/* Real-time Step Trace Output */}
              <div className="p-4 rounded-xl bg-slate-950 border border-emerald-700/50 space-y-2.5 text-xs font-mono">
                <div className="font-bold text-emerald-300 font-sans">リアルタイム計算手順トレース（全行 マニュアルSTEP対応）</div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-cyan-300 font-bold">[特殊 S3-1 / STEP 2〜9] 先払 A社単体計算</div>
                    <div className="text-slate-200">切上 {wsSameYearResult.ceilA}年 → 控除 {wsSameYearResult.dedA.toLocaleString()}円 → 所得 {wsSameYearResult.retIncA.toLocaleString()}円</div>
                    <div className="text-amber-300 font-bold">A特徴：県 {wsSameYearResult.prefA.toLocaleString()} / 市 {wsSameYearResult.muniA.toLocaleString()}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-purple-300 font-bold">[特殊 S3-2] 重複20万円/年調整（B社控除）</div>
                    <div className="text-slate-200">B年数(切上){wsSameYearResult.ceilB}年 · 重複(切上){wsSameYearResult.ceilOverlap}年</div>
                    <div className="text-amber-300 font-bold">B控除＝20万×{wsSameYearResult.ceilOverlap}＋40万×{Math.max(0, wsSameYearResult.ceilB - wsSameYearResult.ceilOverlap)} ＝ {wsSameYearResult.dedBAdjusted.toLocaleString()}円</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-cyan-300 font-bold">[特殊 S3-3 / STEP 2〜3] 合算総控除 & A社配分控除</div>
                    <div className="text-slate-200">合算年数(切上){wsSameYearResult.ceilCombined}年 → 総控除 {wsSameYearResult.totalDeductionCombined.toLocaleString()}円</div>
                    <div className="text-amber-300 font-bold">A配分控除 ＝ {wsSameYearResult.dedAAdjusted.toLocaleString()}円</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-emerald-300 font-bold">[特殊 S2 / STEP 6〜7] 退職所得 合算結果</div>
                    {wsSameYearResult.deficitNote && <div className="text-rose-300 font-bold">{wsSameYearResult.deficitNote}</div>}
                    <div className="text-slate-200">A所得 {Math.round(wsSameYearResult.finalIncomeA).toLocaleString()} ＋ B所得 {Math.round(wsSameYearResult.finalIncomeB).toLocaleString()}</div>
                    <div className="text-amber-300 font-bold">千円切捨後 退職所得 ＝ {wsSameYearResult.totalRetireIncome.toLocaleString()}円</div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-600/50 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-emerald-300 font-bold">[STEP 8〜9 / S3-4 / S5] 年間適正住民税額（県4%・市6% 各百円切捨）</div>
                    <div className="text-white font-bold text-sm tabular-nums">
                      県 {wsSameYearResult.annualPref.toLocaleString()}円 ／ 市 {wsSameYearResult.annualMuni.toLocaleString()}円（計 {(wsSameYearResult.annualPref + wsSameYearResult.annualMuni).toLocaleString()}円）
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    {wsBDeclared ? (
                      <div className="text-amber-300 font-bold">
                        B社特徴差引額：県 {wsSameYearResult.specialPref.toLocaleString()} ／ 市 {wsSameYearResult.specialMuni.toLocaleString()}
                      </div>
                    ) : (
                      <div className="text-rose-300 font-bold">
                        申告書未提出→B単体特徴（県{wsSameYearResult.prefBStandalone.toLocaleString()}/市{wsSameYearResult.muniBStandalone.toLocaleString()}）＋ 普通徴収（県{wsSameYearResult.ordinaryPref.toLocaleString()}/市{wsSameYearResult.ordinaryMuni.toLocaleString()}）
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="font-bold text-rose-300">[特殊 S4-2] 前職期間（★ここは1年未満切捨て！）</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-slate-400">前職 年<input type="number" value={wsPriorYears} onChange={(e) => setWsPriorYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                    <label className="text-slate-400">前職 月（切捨て）<input type="number" value={wsPriorMonths} onChange={(e) => setWsPriorMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="font-bold text-cyan-300">[特殊 S4-1] 全体勤続期間（★1年未満切上げ！）＆今回支給</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-slate-400">全体 年<input type="number" value={wsCurrTotalYears} onChange={(e) => setWsCurrTotalYears(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                    <label className="text-slate-400">全体 月（切上げ）<input type="number" value={wsCurrTotalMonths} onChange={(e) => setWsCurrTotalMonths(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                  </div>
                  <label className="block text-slate-400">今回退職金 収入金額(円)<input type="number" value={wsCurrIncome} onChange={(e) => setWsCurrIncome(e.target.value)} className="mt-1 w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white" /></label>
                  <label className="flex items-center gap-2 text-slate-300 font-sans">
                    <input type="checkbox" checked={wsCurrIsDisabled} onChange={(e) => setWsCurrIsDisabled(e.target.checked)} />
                    <span>障害者直接基因退職（＋100万円）</span>
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-emerald-700/50 space-y-2 text-xs font-mono">
                <div className="font-bold text-emerald-300 font-sans">改訂退職所得控除額の自動計算トレース（S4）</div>
                <div><span className="text-cyan-300 font-bold">[特殊 S4-1]</span> 全体 {wsPriorResult.cY}年{wsPriorResult.cM}月 → <strong>1年未満切上げ {wsPriorResult.totalCeilYears}年</strong> → 全体基礎控除 {wsPriorResult.totalBaseDed.toLocaleString()}円</div>
                <div><span className="text-rose-300 font-bold">[特殊 S4-2]</span> 前職 {wsPriorResult.pY}年{wsPriorResult.pM}月 → <strong>1年未満切捨て {wsPriorResult.priorFloorYears}年</strong> → 前職みなし控除 {wsPriorResult.priorDeemedDed.toLocaleString()}円</div>
                <div><span className="text-amber-300 font-bold">[特殊 S4-3 / STEP 3]</span> 改訂控除額 ＝ {wsPriorResult.totalBaseDed.toLocaleString()} − {wsPriorResult.priorDeemedDed.toLocaleString()} ＝ <strong>{wsPriorResult.revisedDed.toLocaleString()}円</strong></div>
                <div><span className="text-emerald-300 font-bold">[STEP 5〜9]</span> 退職所得 {wsPriorResult.retireInc.toLocaleString()}円 → 県 {wsPriorResult.pref.toLocaleString()}円 / 市 {wsPriorResult.muni.toLocaleString()}円（計 <strong>{wsPriorResult.totalTax.toLocaleString()}円</strong>）</div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
