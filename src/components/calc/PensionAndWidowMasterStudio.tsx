import React, { useState } from 'react';
import {
  X,
  Calculator,
  ShieldCheck,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Sparkles,
  AlertTriangle,
  ArrowDown,
} from 'lucide-react';

interface PensionAndWidowMasterStudioProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToAnki?: () => void;
}

type OtherIncomeBracket = '10m_under' | '10m_20m' | '20m_over';
type MaritalStatus = 'never' | 'divorce' | 'bereaved' | 'unknown' | 'married';

export const PensionAndWidowMasterStudio: React.FC<PensionAndWidowMasterStudioProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'widow_single' | 'pension'>('widow_single');

  // Pension calculator state
  const [pensionAge65, setPensionAge65] = useState<boolean>(false);
  const [otherIncomeBracket, setOtherIncomeBracket] = useState<OtherIncomeBracket>('10m_under');
  const [pensionIncomeInput, setPensionIncomeInput] = useState<string>('2000000');

  // Widow / Single parent interactive tester state
  const [taxpayerIncome, setTaxpayerIncome] = useState<number>(400); // 万円
  const [isFemale, setIsFemale] = useState<boolean>(true);
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>('never');
  const [isDeFacto, setIsDeFacto] = useState<boolean>(false);
  const [hasChild, setHasChild] = useState<boolean>(true);
  const [childIncome, setChildIncome] = useState<number>(50); // 万円（R9: 総所得金額等 62万円以下）
  const [childIsOtherDependent, setChildIsOtherDependent] = useState<boolean>(false);
  const [hasOtherDependent, setHasOtherDependent] = useState<boolean>(false);

  if (!isOpen) return null;

  // =========================================================================
  // 1. 公的年金等控除・雑所得 計算ロジック（完全検算済み）
  //    控除額 ＝ 左列（他所得1,000万以下）の式 － 減額（0 / 10万 / 20万）
  // =========================================================================
  const pA = Math.max(0, Number(pensionIncomeInput) || 0);
  const otherPenalty =
    otherIncomeBracket === '10m_under' ? 0 : otherIncomeBracket === '10m_20m' ? 100000 : 200000;
  const penaltyLabel =
    otherIncomeBracket === '10m_under'
      ? ''
      : otherIncomeBracket === '10m_20m'
      ? ' − 10万円'
      : ' − 20万円';

  let baseDeduction = 0;
  let baseFormulaDesc = '';
  let miscFormulaDesc = '';

  if (!pensionAge65 && pA <= 1300000) {
    baseDeduction = 600000;
    baseFormulaDesc = `60万円${penaltyLabel}`;
    miscFormulaDesc =
      otherPenalty === 0
        ? 'max(0, A − 60万円)'
        : `max(0, A − ${60 - otherPenalty / 10000}万円)`;
  } else if (pensionAge65 && pA <= 3300000) {
    baseDeduction = 1100000;
    baseFormulaDesc = `110万円${penaltyLabel}`;
    miscFormulaDesc =
      otherPenalty === 0
        ? 'max(0, A − 110万円)'
        : `max(0, A − ${110 - otherPenalty / 10000}万円)`;
  } else if (pA < 4100000) {
    baseDeduction = pA * 0.25 + 275000;
    const adjConst = (275000 - otherPenalty) / 10000;
    baseFormulaDesc = `(A) × 25% ＋ ${adjConst}万円`;
    miscFormulaDesc = `(A) × 75% − ${adjConst}万円`;
  } else if (pA < 7700000) {
    baseDeduction = pA * 0.15 + 685000;
    const adjConst = (685000 - otherPenalty) / 10000;
    baseFormulaDesc = `(A) × 15% ＋ ${adjConst}万円`;
    miscFormulaDesc = `(A) × 85% − ${adjConst}万円`;
  } else if (pA <= 10000000) {
    baseDeduction = pA * 0.05 + 1455000;
    const adjConst = (1455000 - otherPenalty) / 10000;
    baseFormulaDesc = `(A) × 5% ＋ ${adjConst}万円`;
    miscFormulaDesc = `(A) × 95% − ${adjConst}万円`;
  } else {
    baseDeduction = 1955000;
    const adjMax = (1955000 - otherPenalty) / 10000;
    baseFormulaDesc = `上限 ${adjMax}万円（1,000万円超）`;
    miscFormulaDesc = `(A) − ${adjMax}万円`;
  }

  const computedPensionDeduction =
    pA === 0 ? 0 : Math.floor(Math.max(0, baseDeduction - otherPenalty));
  const computedMiscIncome = Math.floor(Math.max(0, pA - computedPensionDeduction));

  // =========================================================================
  // 2. 寡婦・ひとり親 判定ロジック（R9改正 62万円要件・未婚OK・事実婚NG対応）
  // =========================================================================
  const hasEligibleChild = hasChild && childIncome <= 62 && !childIsOtherDependent;
  const step1Passed = maritalStatus !== 'married' && !isDeFacto && taxpayerIncome <= 500;

  let determinedKind: 'single_parent' | 'widow' | 'none' = 'none';
  let determinedDeduction = '適用なし（0円）';
  let determinedDiffText = '人的控除の差：0円';
  let determinationReason = '';
  let badgeStyle = 'bg-slate-800 text-slate-300 border-slate-700';

  if (maritalStatus === 'married') {
    determinationReason =
      '関門①で脱落：現に法律上の婚姻をしている（配偶者がいる）ため、ひとり親・寡婦ともに適用されません。';
  } else if (isDeFacto) {
    determinationReason =
      '関門①で脱落：住民票に「未届の夫・妻」等の事実婚の記載があるため、ひとり親・寡婦ともに適用されません。';
  } else if (taxpayerIncome > 500) {
    determinationReason =
      '関門①で脱落：本人の合計所得金額が500万円を超えるため、ひとり親・寡婦ともに適用されません。';
  } else if (hasEligibleChild) {
    determinedKind = 'single_parent';
    determinedDeduction = 'ひとり親控除（住民税 30万円）';
    determinedDiffText = '所得税35万円との人的控除の差：5万円';
    determinationReason =
      '関門②で即決！生計同一の子（総所得等62万円以下・他人の配/扶でない）がいるため、性別や婚姻歴（未婚・離婚・死別）を問わず「ひとり親控除（30万円）」が適用されます（寡婦とは重複しません）。';
    badgeStyle = 'bg-indigo-950 text-indigo-200 border-indigo-500 font-black';
  } else if (!isFemale) {
    determinationReason =
      '関門③で終了：要件を満たす子がおらず男性であるため、適用なしです（寡婦控除は女性限定）。';
  } else if (maritalStatus === 'bereaved' || maritalStatus === 'unknown') {
    determinedKind = 'widow';
    determinedDeduction = '寡婦控除（住民税 26万円）';
    determinedDiffText = '所得税27万円との人的控除の差：1万円';
    determinationReason =
      '関門③で該当：要件内の子はいませんが、女性で「死別・生死不明」のため子以外の扶養親族がいなくても「寡婦控除（26万円）」が適用されます。';
    badgeStyle = 'bg-amber-950 text-amber-200 border-amber-500 font-black';
  } else if (maritalStatus === 'divorce' && hasOtherDependent) {
    determinedKind = 'widow';
    determinedDeduction = '寡婦控除（住民税 26万円）';
    determinedDiffText = '所得税27万円との人的控除の差：1万円';
    determinationReason =
      '関門③で該当：要件内の子はいませんが、女性＋離婚＋「子以外の扶養親族（親・孫など）」がいるため「寡婦控除（26万円）」が適用されます。';
    badgeStyle = 'bg-amber-950 text-amber-200 border-amber-500 font-black';
  } else {
    determinationReason =
      maritalStatus === 'never'
        ? '関門③で終了：未婚で要件内の子がいないため、寡婦控除にも該当しません。'
        : hasChild && childIncome > 62
        ? '関門③で終了：子の総所得金額等が62万円超のためひとり親になれず、子以外の扶養親族もいないため寡婦控除も適用なしです。'
        : hasChild && childIsOtherDependent
        ? '関門③で終了：子が他の人の配偶者/扶養親族になっており、子以外の扶養親族もいないため適用なしです。'
        : '関門③で終了：離婚で子もおらず、子以外の扶養親族もいないため寡婦控除の要件を満たしません。';
  }

  const isPersonalTaxExempt = determinedKind !== 'none' && taxpayerIncome <= 135;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-[#0D131F] border border-slate-700 rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white">
                苦手完全克服：公的年金 ＆ 寡婦・ひとり親マスター道場（R9改正対応）
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                複雑だった旧資料を「超シンプル3関門」＆「境目4つの速算術」にアップデート
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 py-2.5 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('widow_single')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'widow_single'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>👑 寡婦・ひとり親（超シンプル3関門）</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pension')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'pension'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
            }`}
          >
            <Calculator className="w-4 h-4" />
            <span>💰 公的年金等控除・雑所得（速算術＆シミュレーター）</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-200">
          {activeTab === 'widow_single' ? (
            <div className="space-y-5">
              {/* R9 Update Alert + Ultra Simple Flow */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-950/70 via-slate-950 to-amber-950/30 border border-indigo-500/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-black text-amber-300 text-sm flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    <span>これだけ覚えればOK！迷わない「3関門フロー」（R9最新）</span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold text-[11px]">
                    旧資料48万 → R9は「62万円以下」に更新！
                  </span>
                </div>

                <p className="text-slate-300 leading-relaxed">
                  旧来の表は「寡婦」と「ひとり親」を並べて書くから混乱します。試験では
                  <strong className="text-white">「上から順に3つのYES/NOで切るだけ」</strong>
                  にすれば1秒で決まります。
                </p>

                {/* 3-Step Visual Decision Flow */}
                <div className="space-y-2 pt-1">
                  {/* Gate 1 */}
                  <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-black text-cyan-300">
                        関門①｜入場券チェック（全員共通）
                      </div>
                      <div className="text-slate-200">
                        ① 本人の合計所得 <strong>≦ 500万円</strong>　＋　② <strong>法律婚なし</strong>　＋　③ <strong>事実婚（未届）なし</strong>
                      </div>
                    </div>
                    <div className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-rose-300 font-bold">
                      1つでも× → 即「適用なし」
                    </div>
                  </div>

                  <div className="flex justify-center">
                    <ArrowDown className="w-4 h-4 text-slate-500" />
                  </div>

                  {/* Gate 2 */}
                  <div className="p-3 rounded-xl bg-indigo-950/60 border border-indigo-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-black text-indigo-300">
                        関門②｜生計同一の「子」がいる？（男女・未婚・離死別 すべて不問！）
                      </div>
                      <div className="text-slate-200">
                        子の<strong>総所得金額等 ≦ 62万円</strong>（R9給与136万以下・他人の配/扶でない）
                      </div>
                    </div>
                    <div className="shrink-0 px-3 py-1.5 rounded-lg bg-indigo-500 text-white font-black shadow">
                      YES → 【ひとり親 30万】確定！
                    </div>
                  </div>

                  <div className="flex justify-center items-center gap-2 text-[11px] text-slate-400">
                    <ArrowDown className="w-4 h-4 text-slate-500" />
                    <span>NO（要件内の子がいない）のときだけ関門③へ</span>
                  </div>

                  {/* Gate 3 */}
                  <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-black text-amber-300">
                        関門③｜「女性」の救済チェック（男性・未婚女性はここで終了＝0円）
                      </div>
                      <div className="text-slate-200">
                        <strong>(A) 夫と死別・生死不明</strong>（扶養不要） ／{' '}
                        <strong>(B) 離婚＋子以外の扶養親族あり</strong>（親・孫など合計62万以下）
                      </div>
                    </div>
                    <div className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black shadow">
                      該当 → 【寡婦 26万】！
                    </div>
                  </div>
                </div>
              </div>

              {/* "1つの控除で終わらない" 3連動カード */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/35 space-y-2">
                <div className="font-black text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>手書きメモ「1つの控除で終わらない！」＝ 住民税3点セット</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="font-bold text-slate-400">① 所得控除額（住民税）</div>
                    <div className="font-black text-white mt-0.5">
                      ひとり親：30万円 ／ 寡婦：26万円
                    </div>
                    <div className="text-slate-400 mt-0.5">※所得税は 35万 / 27万</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="font-bold text-slate-400">② 調整控除（人的控除の差）</div>
                    <div className="font-black text-amber-300 mt-0.5">
                      ひとり親：5万円 ／ 寡婦：1万円
                    </div>
                    <div className="text-slate-400 mt-0.5">※旧「特別の寡婦」は廃止</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="font-bold text-slate-400">③ 人的非課税判定</div>
                    <div className="font-black text-emerald-300 mt-0.5">
                      該当 ＋ 合計 ≦ 135万円で非課税！
                    </div>
                    <div className="text-slate-400 mt-0.5">※R9給与収入 209万円以下</div>
                  </div>
                </div>
              </div>

              {/* Interactive Simulator */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="font-extrabold text-white text-sm flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-cyan-400" />
                  <span>インタラクティブ一発判定チェッカー（ひっかけパターンも試せる！）</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-400">本人の合計所得金額（万円）</label>
                    <input
                      type="number"
                      value={taxpayerIncome}
                      onChange={(e) => setTaxpayerIncome(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono font-bold"
                    />
                    <span className="text-[10px] text-slate-400">
                      ※ 500万以下で対象、135万以下なら人的非課税
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-400">性別</label>
                    <select
                      value={isFemale ? 'female' : 'male'}
                      onChange={(e) => setIsFemale(e.target.value === 'female')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    >
                      <option value="female">女性</option>
                      <option value="male">男性（ひとり親のみ可）</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-400">婚姻状況（法律婚）</label>
                    <select
                      value={maritalStatus}
                      onChange={(e) => setMaritalStatus(e.target.value as MaritalStatus)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    >
                      <option value="never">未婚（一度も法律婚なし）</option>
                      <option value="divorce">離婚（現在婚姻なし）</option>
                      <option value="bereaved">死別（現在婚姻なし）</option>
                      <option value="unknown">配偶者の生死不明</option>
                      <option value="married">現に婚姻中（配偶者あり）</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-400">生計同一の子の有無</label>
                    <select
                      value={hasChild ? 'yes' : 'no'}
                      onChange={(e) => setHasChild(e.target.value === 'yes')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    >
                      <option value="yes">子がいる</option>
                      <option value="no">子はいない</option>
                    </select>
                  </div>

                  {hasChild && (
                    <div className="space-y-1">
                      <label className="block text-slate-400">子の総所得金額等（万円）</label>
                      <input
                        type="number"
                        value={childIncome}
                        onChange={(e) => setChildIncome(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono font-bold"
                      />
                      <span className="text-[10px] text-amber-300">
                        ※ R9要件：62万円以下（給与のみなら136万円以下）
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5 flex flex-col justify-center pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                      <input
                        type="checkbox"
                        checked={isDeFacto}
                        onChange={(e) => setIsDeFacto(e.target.checked)}
                        className="rounded border-slate-600 bg-slate-900 text-rose-500"
                      />
                      <span>事実婚（住民票に「未届の夫・妻」）あり</span>
                    </label>

                    {hasChild && (
                      <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                        <input
                          type="checkbox"
                          checked={childIsOtherDependent}
                          onChange={(e) => setChildIsOtherDependent(e.target.checked)}
                          className="rounded border-slate-600 bg-slate-900 text-amber-500"
                        />
                        <span>子が他人の同一生計配偶者・扶養親族</span>
                      </label>
                    )}

                    {(!hasChild || !hasEligibleChild) &&
                      isFemale &&
                      maritalStatus === 'divorce' && (
                        <label className="flex items-center gap-2 cursor-pointer text-amber-200 font-bold">
                          <input
                            type="checkbox"
                            checked={hasOtherDependent}
                            onChange={(e) => setHasOtherDependent(e.target.checked)}
                            className="rounded border-slate-600 bg-slate-900 text-amber-500"
                          />
                          <span>子以外の扶養親族（親・孫など62万以下）がいる</span>
                        </label>
                      )}
                  </div>
                </div>

                {/* Result Box */}
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] text-slate-400 font-bold flex items-center gap-1.5">
                        {step1Passed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5 text-rose-400" />
                        )}
                        <span>判定結果（住民税）</span>
                      </div>
                      <div className={`inline-block px-3 py-1 rounded-lg border text-sm ${badgeStyle}`}>
                        {determinedDeduction}
                      </div>
                      <div className="text-[11px] text-amber-300 font-bold">
                        {determinedDiffText}
                      </div>
                    </div>
                    <div className="text-xs text-slate-200 max-w-md leading-relaxed">
                      {determinationReason}
                    </div>
                  </div>

                  {isPersonalTaxExempt && (
                    <div className="p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 font-bold flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0 text-emerald-400" />
                      <span>
                        人的非課税ライン（合計所得 ≦ 135万円）該当！この人は均等割・所得割ともに非課税（0円）になります。
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Ultra-compact Comparison Matrix */}
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-slate-300 border-b border-slate-800">
                      <th className="p-2.5">項目</th>
                      <th className="p-2.5 text-indigo-300 font-black">ひとり親控除（最優先）</th>
                      <th className="p-2.5 text-amber-300 font-black">寡婦控除（ひとり親以外）</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950">
                    <tr>
                      <td className="p-2.5 font-bold text-slate-400">控除額（住民税 / 所得税）</td>
                      <td className="p-2.5 font-black text-white">30万円 / 35万円（人的差 5万円）</td>
                      <td className="p-2.5 font-black text-white">26万円 / 27万円（人的差 1万円）</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold text-slate-400">性別</td>
                      <td className="p-2.5 text-indigo-200 font-bold">男女とも OK</td>
                      <td className="p-2.5 text-rose-300 font-bold">女性のみ（男性 ×）</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold text-slate-400">未婚（婚姻歴なし）</td>
                      <td className="p-2.5 text-emerald-300 font-bold">OK（未婚の父・母とも可）</td>
                      <td className="p-2.5 text-rose-300 font-bold">NG（死別 or 離婚が必須）</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold text-slate-400">扶養・子の要件（R9）</td>
                      <td className="p-2.5">
                        生計一の子（<strong>総所得等 ≦ 62万円</strong>・他人の配/扶×）
                      </td>
                      <td className="p-2.5">
                        <strong>死別・生死不明：</strong>扶養不要
                        <br />
                        <strong>離婚：</strong>子以外の扶養親族（<strong>合計 ≦ 62万円</strong>）必須
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold text-slate-400">共通NG条件</td>
                      <td colSpan={2} className="p-2.5 text-rose-200">
                        ① 本人合計所得 ＞ 500万円　② 現に法律婚あり　③ 事実婚（住民票「未届の夫・妻」）あり
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Ultra-simple memorization guide */}
              <div className="p-4 rounded-xl bg-gradient-to-br from-cyan-950/60 via-slate-950 to-indigo-950/40 border border-cyan-500/40 space-y-2.5">
                <div className="font-black text-cyan-300 text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>30マス丸暗記は不要！「4本ライン＋右は−10万/−20万」だけでOK</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-black text-amber-300">① 65歳未満と以上の違いは1段目だけ！</div>
                    <div className="text-slate-300">
                      未満：〜130万 → <strong>60万</strong>
                      <br />
                      以上：〜330万 → <strong>110万</strong>
                      <br />
                      <span className="text-slate-400">（※超えたら下3段は完全共通！）</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-black text-emerald-300">② 境目は「410・770・1000」＋「25・15・5%」</div>
                    <div className="text-slate-300">
                      〜410万未満：<strong>25% ＋ 27.5万</strong>
                      <br />
                      〜770万未満：<strong>15% ＋ 68.5万</strong>
                      <br />
                      〜1000万以下：<strong>5% ＋ 145.5万</strong>（上限195.5万）
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-black text-rose-300">③ 他所得の列は一律引き算だけ！</div>
                    <div className="text-slate-300">
                      1,000万超〜2,000万：<strong>一律 −10万円</strong>
                      <br />
                      2,000万超：<strong>一律 −20万円</strong>
                      <br />
                      <span className="text-rose-200">※分離譲渡（特控前）も他所得に含む！</span>
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-slate-300 bg-slate-900/70 px-3 py-2 rounded-lg border border-slate-800">
                  <strong>ド忘れ検算ワザ：</strong>境界（130万/410万/770万/1000万）で上下の式が必ず同じ額になります！
                  例：410万×25%＋27.5万＝130万 ⇔ 410万×15%(61.5万)＋<strong>68.5万</strong>＝130万！
                </div>
              </div>

              {/* Pension Calculator */}
              <div className="p-4 rounded-xl bg-slate-950 border border-amber-500/35 space-y-4">
                <div className="font-black text-amber-300 text-sm flex items-center gap-2">
                  <Calculator className="w-4 h-4" />
                  <span>公的年金等控除額 ＆ 雑所得 シミュレーター（R9年度住民税・S37.1.1判定）</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="block text-slate-400">受給者の年齢（前年12月31日時点）</label>
                    <select
                      value={pensionAge65 ? 'over65' : 'under65'}
                      onChange={(e) => setPensionAge65(e.target.value === 'over65')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    >
                      <option value="under65">65歳未満（S37.1.2以後生まれ）</option>
                      <option value="over65">65歳以上（昭和37年1月1日以前生まれ）</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-400">年金以外の前年合計所得金額</label>
                    <select
                      value={otherIncomeBracket}
                      onChange={(e) => setOtherIncomeBracket(e.target.value as OtherIncomeBracket)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-bold"
                    >
                      <option value="10m_under">1,000万円以下</option>
                      <option value="10m_20m">1,000万円超 2,000万円以下（−10万）</option>
                      <option value="20m_over">2,000万円超（−20万）</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-slate-400">公的年金等の収入金額 (A) 円</label>
                    <input
                      type="number"
                      step="10000"
                      min="0"
                      value={pensionIncomeInput}
                      onChange={(e) => setPensionIncomeInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Calculation Result: BOTH Deduction AND Misc Income */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-4 rounded-xl bg-slate-900 border border-slate-700 space-y-1">
                    <div className="text-[11px] text-slate-400 font-bold">公的年金等控除額（差し引く額）</div>
                    <div className="text-xl font-mono font-black text-amber-300 tabular-nums">
                      {computedPensionDeduction.toLocaleString()} 円
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono">
                      算式：<strong>{baseFormulaDesc}</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900 border border-emerald-500/40 space-y-1">
                    <div className="text-[11px] text-emerald-300 font-bold">
                      公的年金等に係る雑所得の金額（収入 − 控除）
                    </div>
                    <div className="text-xl font-mono font-black text-emerald-400 tabular-nums">
                      {computedMiscIncome.toLocaleString()} 円
                    </div>
                    <div className="text-[11px] text-slate-300 font-mono">
                      直計算：<strong>{miscFormulaDesc}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    注意：<strong>「控除額」は ＋27.5万 / ＋68.5万 / ＋145.5万</strong>、
                    <strong>「雑所得」は −27.5万 / −68.5万 / −145.5万</strong> です（符号逆転に注意！）。
                    なお障害年金・遺族年金は非課税のため(A)に含めません。
                  </span>
                </div>
              </div>

              {/* Clean Unified Summary Table */}
              <div className="space-y-2">
                <div className="font-bold text-slate-300">
                  公的年金等控除額 ＆ 雑所得 速算表（他所得 1,000万円以下の基準列）
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-slate-300 border-b border-slate-800">
                        <th className="p-2.5">年齢区分</th>
                        <th className="p-2.5">公的年金等の収入金額 (A)</th>
                        <th className="p-2.5 text-amber-300">公的年金等控除額</th>
                        <th className="p-2.5 text-emerald-300">雑所得金額（収入 − 控除）</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 font-mono bg-slate-950">
                      <tr>
                        <td className="p-2.5 font-sans font-bold text-cyan-300">65歳未満</td>
                        <td className="p-2.5">130万円以下</td>
                        <td className="p-2.5 text-amber-300">60万円</td>
                        <td className="p-2.5 text-emerald-300">max(0, A − 60万円)</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-bold text-cyan-300">65歳未満</td>
                        <td className="p-2.5">130万円超 410万円未満</td>
                        <td className="p-2.5 text-amber-300">(A) × 25% ＋ 27.5万円</td>
                        <td className="p-2.5 text-emerald-300">(A) × 75% − 27.5万円</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-bold text-indigo-300">65歳以上</td>
                        <td className="p-2.5">330万円以下</td>
                        <td className="p-2.5 text-amber-300">110万円</td>
                        <td className="p-2.5 text-emerald-300">max(0, A − 110万円)</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-bold text-indigo-300">65歳以上</td>
                        <td className="p-2.5">330万円超 410万円未満</td>
                        <td className="p-2.5 text-amber-300">(A) × 25% ＋ 27.5万円</td>
                        <td className="p-2.5 text-emerald-300">(A) × 75% − 27.5万円</td>
                      </tr>
                      <tr className="bg-slate-900/40">
                        <td className="p-2.5 font-sans font-bold text-slate-300">年齢共通</td>
                        <td className="p-2.5">410万円以上 770万円未満</td>
                        <td className="p-2.5 text-amber-300">(A) × 15% ＋ 68.5万円</td>
                        <td className="p-2.5 text-emerald-300">(A) × 85% − 68.5万円</td>
                      </tr>
                      <tr className="bg-slate-900/40">
                        <td className="p-2.5 font-sans font-bold text-slate-300">年齢共通</td>
                        <td className="p-2.5">770万円以上 1,000万円以下</td>
                        <td className="p-2.5 text-amber-300">(A) × 5% ＋ 145.5万円</td>
                        <td className="p-2.5 text-emerald-300">(A) × 95% − 145.5万円</td>
                      </tr>
                      <tr className="bg-slate-900/40">
                        <td className="p-2.5 font-sans font-bold text-slate-300">年齢共通</td>
                        <td className="p-2.5">1,000万円超</td>
                        <td className="p-2.5 text-amber-300">195.5万円（上限）</td>
                        <td className="p-2.5 text-emerald-300">(A) − 195.5万円</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-400">
                  ※他所得1,000万超〜2,000万以下は上記「控除額」から一律−10万円（雑所得は＋10万円）、2,000万超は控除額から一律−20万円（雑所得は＋20万円）。
                  <br />
                  ※給与と公的年金の両方がある場合は「所得金額調整控除（併給特例・上限10万円）」の適用も忘れずにチェック！
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            令和9年度住民税（令和8年分所得）基準 · 速算式・人的控除差・非課税ライン準拠
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition cursor-pointer"
            >
              閉じる
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
