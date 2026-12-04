import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ExternalLink,
  Layers,
  Scale,
  Timer,
} from 'lucide-react';
import {
  LIQUOR_76_NORMAL_VS_REEXAM,
  LIQUOR_CALC_PATTERNS,
  LIQUOR_HAPPOSHU_CROSS_YEAR,
  LIQUOR_PAST_EXAMS,
  LIQUOR_STANDARD_6_STEPS,
  LIQUOR_STUDY_PRIORITIES,
  LIQUOR_THEORY_FREQUENCY,
  LiquorPastExamRecord,
} from '../../data/liquorPastExams';
import { CheatSheetAnkiJumpTarget } from './ResidentCalcCheatSheet';

interface LiquorPastExamAnalysisViewProps {
  onJumpToAnki?: (target: CheatSheetAnkiJumpTarget) => void;
  onJumpToTheory?: (theoryId?: string) => void;
  onJumpToCalc?: (calcId: string) => void;
}

type AnalysisSubTab = 'years' | 'frequency' | 'reform_form';

const PRIORITY_TEXT_STYLE: Record<'S' | 'A' | 'B' | 'C', string> = {
  S: 'text-rose-400',
  A: 'text-amber-300',
  B: 'text-cyan-300',
  C: 'text-slate-400',
};

const TIER_TEXT_STYLE: Record<string, string> = {
  頻出: 'text-rose-300',
  準頻出: 'text-amber-300',
  単発: 'text-slate-400',
  毎年の基本パターン: 'text-emerald-300',
  変化しやすい論点: 'text-amber-300',
  近年の重点: 'text-cyan-300',
};

export const LiquorPastExamAnalysisView: React.FC<LiquorPastExamAnalysisViewProps> = React.memo(({
  onJumpToAnki,
  onJumpToTheory,
  onJumpToCalc,
}) => {
  const [subTab, setSubTab] = useState<AnalysisSubTab>('years');
  const [selectedExamId, setSelectedExamId] = useState<string>(LIQUOR_PAST_EXAMS[0].id);

  // Interactive quick Liquor Tax sandbox for Step III〜VI
  const [sandboxMl, setSandboxMl] = useState<string>('25193000');
  const [sandboxRate, setSandboxRate] = useState<string>('181000');
  const [sandboxReliefPct, setSandboxReliefPct] = useState<string>('3.75');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  const selectedExam: LiquorPastExamRecord = useMemo(
    () => LIQUOR_PAST_EXAMS.find((e) => e.id === selectedExamId) || LIQUOR_PAST_EXAMS[0],
    [selectedExamId]
  );

  const sandboxResult = useMemo(() => {
    const ml = Math.max(0, Number(sandboxMl) || 0);
    const rate = Math.max(0, Number(sandboxRate) || 0);
    const pct = Math.max(0, Math.min(100, Number(sandboxReliefPct) || 0));
    const honzoku = Math.floor((ml * rate) / 1_000_000);
    const relief = Math.floor((honzoku * pct) / 100);
    const afterRelief = honzoku - relief;
    const net100Floor = Math.floor(afterRelief / 100) * 100;
    return { honzoku, relief, afterRelief, net100Floor };
  }, [sandboxMl, sandboxRate, sandboxReliefPct]);

  const toggleChecklist = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-5">
      {/* Header Summary Band */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
              酒税法 本試験10年分析・攻略センター（第67回〜第76回 通常／熊本再試験）
            </h2>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              対象：平成29〜令和8年度（全11試験） · 読取完了 7試験 · 出題ポイントのみ確認 2試験（69・72回画像PDF） · WARP 403未取得 2試験（67・68回）
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onJumpToAnki && (
              <button
                type="button"
                onClick={() =>
                  onJumpToAnki({
                    deckPath: '酒税法::本試験過去問::発泡酒・法改正横断対策',
                    queueScope: 'all',
                    workspaceTab: 'study',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Anki 横断カード演習</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setSubTab('years')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'years'
                ? 'bg-pink-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            ① 年度別一覧・過去問詳細 (67〜76回)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('frequency')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'frequency'
                ? 'bg-pink-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            ② 頻出分析・通常vs再試験・優先順位(S/A/B/C)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('reform_form')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'reform_form'
                ? 'bg-pink-600 text-white'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            ③ 発泡酒・法改正横断＆6段階計算フォーム
          </button>
        </div>
      </div>

      {/* ================================================================= */}
      {/* TAB 1: 年度別一覧・詳細 */}
      {/* ================================================================= */}
      {subTab === 'years' && (
        <div className="space-y-4">
          {/* Exam Selector Strip */}
          <div className="p-3 rounded-2xl bg-[#0F172A] border border-slate-800">
            <div className="text-[11px] font-bold text-slate-400 mb-2">
              年度・試験回を選択（第76回 通常と熊本再試験を明確に分離）
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LIQUOR_PAST_EXAMS.map((ex) => {
                const active = ex.id === selectedExam.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedExamId(ex.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      active
                        ? 'bg-pink-600 text-white border-pink-500'
                        : ex.availability === 'readable'
                        ? 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {ex.examNo}
                    {ex.availability === 'scanned_pdf_points_only' ? ' (ポイントのみ)' : ''}
                    {ex.availability === 'warp_403_unavailable' ? ' (WARP不可)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Exam Header & Official NTA Links */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base sm:text-lg font-extrabold text-white">
                    {selectedExam.examNo}（{selectedExam.eraLabel}）
                  </h3>
                  {selectedExam.isKumamotoReexam && (
                    <span className="text-xs font-bold text-amber-300">
                      · 熊本再試験（通常試験と別セット）
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  法令基準日：{selectedExam.lawReferenceDate} ｜ 第一問配点：{selectedExam.q1.pointsAllocated} ｜ 第二問配点：{selectedExam.q2.pointsAllocated}
                </p>
                <p className="text-xs text-slate-300">{selectedExam.availabilityNote}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {selectedExam.ankiDeckPath && onJumpToAnki && (
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToAnki({
                        deckPath: selectedExam.ankiDeckPath,
                        queueScope: 'all',
                        workspaceTab: 'study',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>この回のAnkiカードを解く</span>
                  </button>
                )}
                {selectedExam.calcId && onJumpToCalc && (
                  <button
                    type="button"
                    onClick={() => onJumpToCalc(selectedExam.calcId!)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Timer className="w-3.5 h-3.5 text-amber-400" />
                    <span>タイム計測へ</span>
                  </button>
                )}
              </div>
            </div>

            {/* Official NTA Anchor Links */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs border-t border-slate-800 pt-3">
              <span className="text-slate-400 font-semibold">国税庁公式資料：</span>
              <a
                href={selectedExam.ntaUrls.mondai}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
              >
                <span>試験問題</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={selectedExam.ntaUrls.touan}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
              >
                <span>答案用紙</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={selectedExam.ntaUrls.point}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
              >
                <span>出題のポイント（非解答例）</span>
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={selectedExam.ntaUrls.portal}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline underline-offset-2"
              >
                <span>掲載ページ</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* Amendment Warnings */}
            {selectedExam.amendmentWarnings.length > 0 && (
              <div className="border-l-2 border-amber-500 pl-3 py-1 space-y-1 bg-amber-950/15 rounded-r-lg">
                {selectedExam.amendmentWarnings.map((warn, idx) => (
                  <div key={idx} className="text-xs text-amber-200 leading-relaxed flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>{warn}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 第一問（理論）分析 */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>第一問（理論）分析 ｜ 答案用紙：{selectedExam.q1.touanPages}</span>
              </h4>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{selectedExam.q1.summary}</p>

            {selectedExam.q1.parts.length > 0 ? (
              <div className="divide-y divide-slate-800 border-t border-slate-800">
                {selectedExam.q1.parts.map((part, idx) => (
                  <div key={idx} className="py-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-[240px]">
                      <div className="text-xs font-bold text-slate-100">
                        {part.label}：{part.theme}
                      </div>
                      <div className="text-xs text-slate-400">
                        根拠条文：{part.statutes} · 要求回答形式：{part.answerStyle} · 出典：{part.pointsSourceRef}
                      </div>
                    </div>
                    {part.mappedTheoryId && onJumpToTheory && (
                      <button
                        type="button"
                        onClick={() => onJumpToTheory(part.mappedTheoryId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>{part.mappedTheoryLabel || '対応理論へ'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic pt-1">
                資料から確認できない
              </div>
            )}
          </div>

          {/* 第二問（計算）詳細 */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>第二問（計算）品目判定・税額明細</span>
              </h4>
              <p className="text-xs text-slate-400">
                解答欄：{selectedExam.q2.touanSummary}
              </p>
            </div>

            {selectedExam.q2.products.length > 0 ? (
              <>
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-200 font-semibold">
                    課税月：{selectedExam.q2.taxMonthLabel} ｜ 前年度実績：{selectedExam.q2.priorFySummary}
                  </div>
                  <div className="text-emerald-300">{selectedExam.q2.art87Status}</div>
                </div>

                {/* Product Table */}
                <div className="overflow-x-auto border border-slate-800 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                        <th className="py-2.5 px-3 font-bold whitespace-nowrap">記号</th>
                        <th className="py-2.5 px-3 font-bold whitespace-nowrap">品目</th>
                        <th className="py-2.5 px-3 font-bold min-w-[260px]">原料・製法 / 判定理由・資料</th>
                        <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">適用税率 (円/kl)</th>
                        <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">課税標準 (ml)</th>
                        <th className="py-2.5 px-3 font-bold text-right whitespace-nowrap">本則税額 (円)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {selectedExam.q2.products.map((prod) => (
                        <tr key={prod.productId} className="hover:bg-slate-900/50 align-top">
                          <td className="py-2.5 px-3 font-extrabold text-white whitespace-nowrap">
                            {prod.productId}
                            {prod.isPreAmendment && (
                              <span className="block text-[10px] font-semibold text-amber-400 mt-0.5">
                                改正注意
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-cyan-200 whitespace-nowrap">
                            {prod.itemName}
                          </td>
                          <td className="py-2.5 px-3 space-y-1 text-slate-300 leading-relaxed">
                            <div className="text-slate-400">{prod.rawSummary}</div>
                            <div>{prod.keyBasis}</div>
                            {prod.specialNotes && (
                              <div className="text-amber-300/90 text-[11px]">{prod.specialNotes}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                            {prod.appliedRatePerKl !== null ? prod.appliedRatePerKl.toLocaleString('ja-JP') : '確認不可'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-200 whitespace-nowrap">
                            {prod.taxableMl !== null ? prod.taxableMl.toLocaleString('ja-JP') : '確認不可'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-white whitespace-nowrap">
                            {prod.honzokuTaxYen !== null ? prod.honzokuTaxYen.toLocaleString('ja-JP') : '確認不可'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Tax Aggregation & Credits Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="font-bold text-slate-200 border-b border-slate-800 pb-1.5">
                      戻入控除・原料使用控除（法30条）
                    </div>
                    {selectedExam.q2.credits.length > 0 ? (
                      <div className="space-y-2">
                        {selectedExam.q2.credits.map((c, idx) => (
                          <div key={idx} className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <div className="font-semibold text-slate-200">{c.label}</div>
                              <div className="text-[11px] text-slate-400">{c.basis}</div>
                              {c.note && <div className="text-[11px] text-amber-300">{c.note}</div>}
                            </div>
                            <div className="font-mono tabular-nums font-bold text-emerald-300 whitespace-nowrap">
                              ▲{c.creditYen.toLocaleString('ja-JP')}円
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-slate-400">控除項目なし</div>
                    )}
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                    <div className="font-bold text-slate-200 border-b border-slate-800 pb-1.5">
                      税額集計（検証計算値）
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">本則酒税額 合計</span>
                      <span className="font-mono tabular-nums text-white font-semibold">
                        {selectedExam.q2.totalHonzokuYen?.toLocaleString('ja-JP')}円
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">措法87条 軽減額</span>
                      <span className="font-mono tabular-nums text-emerald-300">
                        ▲{(selectedExam.q2.art87ReliefYen || 0).toLocaleString('ja-JP')}円
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">軽減後 酒税額</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {selectedExam.q2.taxAfterReliefYen?.toLocaleString('ja-JP')}円
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">戻入・移入等 控除計</span>
                      <span className="font-mono tabular-nums text-emerald-300">
                        ▲{(selectedExam.q2.totalCreditYen || 0).toLocaleString('ja-JP')}円
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-800 pt-2 text-sm">
                      <span className="font-extrabold text-white">納付すべき酒税額（100円未満切捨）</span>
                      <span className="font-mono tabular-nums font-extrabold text-pink-300">
                        {selectedExam.q2.finalPayableYen?.toLocaleString('ja-JP')}円
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  ※ {selectedExam.q2.verificationNote}
                </p>
              </>
            ) : (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-1.5">
                <div className="font-bold text-amber-300">第二問 個別商品数値：資料から確認できない</div>
                <p className="text-slate-400 leading-relaxed">{selectedExam.q2.verificationNote}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: 頻出分析・通常vs再試験・優先順位 */}
      {/* ================================================================= */}
      {subTab === 'frequency' && (
        <div className="space-y-5">
          {/* Theory Frequency */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              B-1. 第一問（理論）テーマ別 出題頻度・再出題間隔
            </h3>
            <div className="divide-y divide-slate-800">
              {LIQUOR_THEORY_FREQUENCY.map((row, idx) => (
                <div key={idx} className="py-3 flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[260px]">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`font-extrabold ${TIER_TEXT_STYLE[row.tier] || 'text-slate-200'}`}>
                        [{row.tier}]
                      </span>
                      <span className="font-bold text-white">{row.theme}</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      回数・間隔：{row.confirmedCountNote} ｜ 直近：{row.recentYears}
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed">
                      D（対策コア）：{row.studyCore}
                    </div>
                  </div>
                  <div className="shrink-0">
                    {row.mappedTheoryId && onJumpToTheory ? (
                      <button
                        type="button"
                        onClick={() => onJumpToTheory(row.mappedTheoryId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{row.mappedTheoryLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    ) : (
                      <span className="text-[11px] text-amber-300">{row.mappedTheoryLabel}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Calculation Patterns */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              B-2. 第二問（計算）論点分類
            </h3>
            <div className="divide-y divide-slate-800">
              {LIQUOR_CALC_PATTERNS.map((row, idx) => (
                <div key={idx} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-extrabold ${TIER_TEXT_STYLE[row.tier] || 'text-slate-200'}`}>
                      [{row.tier}]
                    </span>
                    <span className="font-bold text-white">{row.topic}</span>
                    <span className="text-slate-400">· {row.frequency}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{row.keyCheckpoints}</p>
                </div>
              ))}
            </div>
          </div>

          {/* 76th Normal vs Kumamoto Re-exam */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-amber-400 shrink-0" />
              <span>B-3. 第76回 通常試験 vs 熊本再試験 徹底比較</span>
            </h3>
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">比較軸</th>
                    <th className="py-2.5 px-3 font-bold min-w-[200px]">第76回 通常試験</th>
                    <th className="py-2.5 px-3 font-bold min-w-[200px]">第76回 熊本再試験</th>
                    <th className="py-2.5 px-3 font-bold min-w-[220px]">導かれる共通法則・対策</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {LIQUOR_76_NORMAL_VS_REEXAM.map((row, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-2.5 px-3 font-bold text-white whitespace-nowrap">{row.axis}</td>
                      <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{row.normal76}</td>
                      <td className="py-2.5 px-3 text-slate-300 leading-relaxed">{row.kumamoto76}</td>
                      <td className="py-2.5 px-3 text-emerald-300 leading-relaxed">{row.takeaway}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Study Priorities S / A / B / C */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              C. 次回試験に向けた学習優先順位（S / A / B / C・予測不確実性明記）
            </h3>
            <div className="divide-y divide-slate-800">
              {LIQUOR_STUDY_PRIORITIES.map((item, idx) => (
                <div key={idx} className="py-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className={`text-sm font-black ${PRIORITY_TEXT_STYLE[item.rank]}`}>
                        優先度 {item.rank}
                      </span>
                      <span className="font-bold text-white">{item.title}</span>
                      <span className="text-slate-400">· {item.targetSide}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {item.linkedTheoryId && onJumpToTheory && (
                        <button
                          type="button"
                          onClick={() => onJumpToTheory(item.linkedTheoryId)}
                          className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
                        >
                          理論暗記へ
                        </button>
                      )}
                      {item.linkedAnkiDeck && onJumpToAnki && (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToAnki({
                              deckPath: item.linkedAnkiDeck,
                              queueScope: 'all',
                              workspaceTab: 'study',
                            })
                          }
                          className="text-xs font-semibold text-pink-300 hover:text-pink-200 underline underline-offset-2 cursor-pointer"
                        >
                          Anki演習へ
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    <strong className="text-slate-200">根拠：</strong>
                    {item.evidenceBasis}
                  </p>
                  <p className="text-xs text-amber-200/90 leading-relaxed">
                    <strong className="text-amber-300">不確実性・留意：</strong>
                    {item.uncertaintyNote}
                  </p>
                  <p className="text-xs text-emerald-300 leading-relaxed">
                    <strong className="text-emerald-200">実践アクション：</strong>
                    {item.concreteAction}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: 発泡酒・法改正横断＆6段階計算フォーム */}
      {/* ================================================================= */}
      {subTab === 'reform_form' && (
        <div className="space-y-5">
          {/* Happoshu & Beer Reform Matrix */}
          <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h3 className="text-sm font-extrabold text-white">
              E-1. 発泡酒・ビール・第3のビール 横断比較（R2.10 → R5.10 → R8.10.1完全一本化）
            </h3>
            <p className="text-xs text-amber-300 leading-relaxed">
              改正注意：第76回（令和8年8月）以前は段階税率（220k / 200k / 181k / 134,250 / 108k）が適用されていました。令和8年10月1日以後を法令基準とする次回試験では、ビール・発泡酒が一律 155,000円/kl、その他発泡性酒類（87条の2対象外・特例終了）が 100,000円/kl に統一されます。ただし第二問の「品目判定・判定理由」は引き続き配点対象です。
            </p>
            <div className="overflow-x-auto border border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">試験回</th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">対象記号</th>
                    <th className="py-2.5 px-3 font-bold min-w-[200px]">原料構成</th>
                    <th className="py-2.5 px-3 font-bold min-w-[200px]">当時根拠</th>
                    <th className="py-2.5 px-3 font-bold whitespace-nowrap">当時税率</th>
                    <th className="py-2.5 px-3 font-bold min-w-[220px]">R8.10.1一本化後の扱い</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {LIQUOR_HAPPOSHU_CROSS_YEAR.map((row, idx) => (
                    <tr key={idx} className="align-top">
                      <td className="py-2.5 px-3 font-bold text-white whitespace-nowrap">{row.exam}</td>
                      <td className="py-2.5 px-3 font-semibold text-cyan-300 whitespace-nowrap">{row.product}</td>
                      <td className="py-2.5 px-3 text-slate-300">{row.ingredients}</td>
                      <td className="py-2.5 px-3 text-slate-300">{row.legalBasis}</td>
                      <td className="py-2.5 px-3 font-mono tabular-nums text-amber-300 whitespace-nowrap">{row.appliedRate}</td>
                      <td className="py-2.5 px-3 text-emerald-300">{row.reformImpactR810}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive 6-Step Calculation Form & Sandbox */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white">
                  E-2. 本試験 第二問 標準計算フォーム（全6ステップ・端数処理チェックリスト）
                </h3>
                <button
                  type="button"
                  onClick={() => setCheckedSteps({})}
                  className="text-xs text-slate-400 hover:text-white cursor-pointer"
                >
                  チェックをリセット
                </button>
              </div>
              <div className="space-y-3">
                {LIQUOR_STANDARD_6_STEPS.map((st, sIdx) => (
                  <div key={sIdx} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="text-xs font-extrabold text-cyan-300">{st.step}</div>
                    <div className="space-y-1.5">
                      {st.checklist.map((item, cIdx) => {
                        const k = `${sIdx}-${cIdx}`;
                        const done = Boolean(checkedSteps[k]);
                        return (
                          <button
                            key={k}
                            type="button"
                            onClick={() => toggleChecklist(k)}
                            className="w-full text-left flex items-start gap-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                done ? 'text-emerald-400' : 'text-slate-600'
                              }`}
                            />
                            <span className={done ? 'line-through text-slate-500' : ''}>{item}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tax Sandbox */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3 h-fit">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                <Calculator className="w-4 h-4 text-pink-400 shrink-0" />
                <span>端数処理・軽減試算ミニ電卓</span>
              </h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                品目ごとの「1円未満切捨て」、措法87条軽減額の「1円未満切捨て」、納付税額の「100円未満切捨て」を即検算できます。
              </p>

              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="text-slate-300 font-semibold">課税標準数量 (ml)</span>
                  <input
                    type="number"
                    value={sandboxMl}
                    onChange={(e) => setSandboxMl(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-pink-500"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-300 font-semibold">適用税率 (円 / 1kl)</span>
                  <input
                    type="number"
                    value={sandboxRate}
                    onChange={(e) => setSandboxRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-pink-500"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-300 font-semibold">措法87条 実効軽減率 (%)</span>
                  <input
                    type="number"
                    step="0.05"
                    value={sandboxReliefPct}
                    onChange={(e) => setSandboxReliefPct(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-pink-500"
                  />
                </label>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">本則税額 (1円未満切捨)</span>
                  <span className="text-white font-bold">{sandboxResult.honzoku.toLocaleString('ja-JP')}円</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">87条軽減 (1円未満切捨)</span>
                  <span className="text-emerald-300">▲{sandboxResult.relief.toLocaleString('ja-JP')}円</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">軽減後税額</span>
                  <span className="text-slate-200">{sandboxResult.afterRelief.toLocaleString('ja-JP')}円</span>
                </div>
                <div className="flex justify-between border-t border-slate-800 pt-1.5 text-sm">
                  <span className="text-pink-300 font-bold">納付税額 (100円未満切捨)</span>
                  <span className="text-pink-300 font-extrabold">
                    {sandboxResult.net100Floor.toLocaleString('ja-JP')}円
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
