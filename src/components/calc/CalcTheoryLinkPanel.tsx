import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { CalculationItem, TheoryItem } from '../../types';
import {
  diffTheoryRecall,
  findLinkedTheoriesForCalculation,
} from '../../utils/learningOs';

interface CalcTheoryLinkPanelProps {
  calcItem: CalculationItem;
  theories: TheoryItem[];
  onJumpToTheory?: (theoryId: string, level?: number) => void;
  onRecordTheoryApplicationPass?: (theoryId: string, calcTitle: string, score: number) => void;
}

export const CalcTheoryLinkPanel: React.FC<CalcTheoryLinkPanelProps> = ({
  calcItem,
  theories,
  onJumpToTheory,
  onRecordTheoryApplicationPass,
}) => {
  const linked = useMemo(
    () => findLinkedTheoriesForCalculation(calcItem, theories, 4),
    [calcItem, theories]
  );
  const [expandedTheoryId, setExpandedTheoryId] = useState<string | null>(null);
  const [rationaleTheoryId, setRationaleTheoryId] = useState<string | null>(null);
  const [rationaleInput, setRationaleInput] = useState<string>('');
  const [rationaleVerdict, setRationaleVerdict] = useState<{
    score: number;
    passed: boolean;
    hint: string;
  } | null>(null);

  if (linked.length === 0) {
    return null;
  }

  const handleCheckRationale = (theory: TheoryItem, rationaleFocus: string) => {
    const reference = [
      rationaleFocus,
      theory.lv1Hint,
      ...(theory.lv3KeyRequirements || []),
      theory.lv4FullText.slice(0, 600),
    ]
      .filter(Boolean)
      .join('。');
    const diff = diffTheoryRecall(reference, rationaleInput);
    const keywordHits = (theory.lv3KeyRequirements || []).filter((kw) => {
      const head = kw.slice(0, Math.min(8, kw.length));
      return head.length >= 2 && rationaleInput.includes(head);
    }).length;
    const adjusted = Math.min(100, Math.max(diff.accuracyPercent, keywordHits >= 1 ? 75 : 40));
    const passed = adjusted >= 65 || rationaleInput.trim().length >= 20 && diff.matchedCount >= 1;

    setRationaleVerdict({
      score: adjusted,
      passed,
      hint: passed
        ? '処理根拠を対応理論と接続して説明できました（理論⑤「事例適用」へ実績記録）。'
        : '要件・判断基準のキーワードをもう1つ含めて説明してみましょう。',
    });

    if (passed && onRecordTheoryApplicationPass) {
      onRecordTheoryApplicationPass(theory.id, calcItem.title, adjusted);
    }
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
          <Link2 className="w-4 h-4 text-cyan-400" />
          <span>理論 ⇔ 計算 根拠リンク（なぜこの数字・処理になるか）</span>
        </div>
        <span className="text-[11px] text-slate-400">
          該当条文を確認 ＆ 根拠説明で理論段階⑤へ反映
        </span>
      </div>

      <div className="space-y-2">
        {linked.map(({ theory, matchReason, rationaleFocus }) => {
          const isExpanded = expandedTheoryId === theory.id;
          const isTestingRationale = rationaleTheoryId === theory.id;

          return (
            <div
              key={theory.id}
              className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <span className="text-cyan-400 font-mono">{theory.theoryNumber}</span>
                    <span>{theory.title}</span>
                    <span className="text-[10px] text-slate-400 font-normal">· {matchReason}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{rationaleFocus}</div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRationaleTheoryId(isTestingRationale ? null : theory.id);
                      setRationaleInput('');
                      setRationaleVerdict(null);
                    }}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-emerald-950/50 border border-emerald-700/60 text-emerald-300 text-[11px] font-bold flex items-center gap-1 hover:bg-emerald-900/50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>処理根拠を説明</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedTheoryId(isExpanded ? null : theory.id)}
                    className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                    <span>条文確認</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {onJumpToTheory && (
                    <button
                      type="button"
                      onClick={() => onJumpToTheory(theory.id, 4)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-cyan-300 text-[11px] font-semibold flex items-center gap-1 hover:bg-slate-800"
                    >
                      <span>理論へ</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {isTestingRationale && (
                <div className="p-3 rounded-xl bg-slate-900 border border-emerald-700/40 space-y-2">
                  <div className="text-xs font-bold text-emerald-300">
                    「{calcItem.title}」でこの規定（{theory.theoryNumber} {theory.title}）が適用・計算される根拠を自分の言葉で説明してください：
                  </div>
                  <textarea
                    rows={3}
                    value={rationaleInput}
                    onChange={(e) => setRationaleInput(e.target.value)}
                    placeholder="例: 前年合計所得金額が〇〇万円以下であり、生計一親族の要件を満たすため..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={!rationaleInput.trim()}
                      onClick={() => handleCheckRationale(theory, rationaleFocus)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>根拠を判定して記録</span>
                    </button>

                    {rationaleVerdict && (
                      <span
                        className={`text-xs font-semibold ${
                          rationaleVerdict.passed ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        {rationaleVerdict.hint}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {isExpanded && (
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
                  {theory.lv3KeyRequirements && theory.lv3KeyRequirements.length > 0 && (
                    <div>
                      <div className="font-bold text-amber-300 mb-1">主要要件・チェック項目:</div>
                      <ul className="space-y-1 text-slate-200">
                        {theory.lv3KeyRequirements.slice(0, 5).map((r, i) => (
                          <li key={i}>・{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div>
                    <div className="font-bold text-cyan-300 mb-1">登録理論原文（抜粋）:</div>
                    <div className="text-slate-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                      {theory.lv4FullText}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
