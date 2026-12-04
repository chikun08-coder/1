import React, { useState, useEffect } from 'react';
import { X, BookOpen, ChevronDown, AlertTriangle, Layers, ArrowRight, Compass, Flame } from 'lucide-react';
import { AnkiCard } from '../../types';
import { CardCheatSheetMatchResult } from '../../utils/calcCheatSheetLinkage';
import {
  RETIREMENT_ANSWER_TEMPLATE,
  RETIREMENT_BASIC_STEPS,
  RETIREMENT_CLASSIFICATIONS,
  RETIREMENT_SPECIAL_FLOWS,
  isRetirementAnkiCard,
  resolveCardRetirementFlowSummary,
} from '../../data/retirementTaxGuide';

interface CheatSheetTopicModalProps {
  isOpen: boolean;
  onClose: () => void;
  card: AnkiCard | null;
  match: CardCheatSheetMatchResult | null;
  onJumpToCheatSheet?: () => void;
  onJumpToRetirementMuscle?: () => void;
}

export const CheatSheetTopicModal: React.FC<CheatSheetTopicModalProps> = ({
  isOpen,
  onClose,
  card,
  match,
  onJumpToCheatSheet,
  onJumpToRetirementMuscle,
}) => {
  const [selectedTopicIdx, setSelectedTopicIdx] = useState(0);
  const [showLevel3, setShowLevel3] = useState(false);
  const [showRetirementTemplate, setShowRetirementTemplate] = useState(false);

  useEffect(() => {
    setSelectedTopicIdx(0);
    setShowLevel3(false);
    setShowRetirementTemplate(false);
  }, [card?.id, isOpen]);

  if (!isOpen || !card) return null;

  const topics = match?.topics || [];
  const activeTopic = topics[selectedTopicIdx] || topics[0] || null;
  const diagrams = match?.diagrams || [];
  const stage = match?.stage || null;
  const relatedTheory = match?.relatedTheory || null;
  const isRetirementTopic = isRetirementAnkiCard(card) || activeTopic?.id === 'topic-step1-retirement';
  const retirementSummary = isRetirementTopic
    ? resolveCardRetirementFlowSummary(card, card.steps || [])
    : null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#0D131F] border border-slate-700 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="font-bold">計算Muscle+ 全体構造・直前暗記シート連携</span>
              {activeTopic && (
                <>
                  <span className="text-slate-600">·</span>
                  <span className="text-cyan-300 truncate">{activeTopic.stageLabel}</span>
                </>
              )}
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-white truncate mt-0.5">
              {activeTopic
                ? activeTopic.title
                : stage
                ? `${stage.roman} ${stage.title}`
                : relatedTheory
                ? `問${relatedTheory.theoryNumber} ${relatedTheory.title}`
                : card.sourceExam || card.deckName.replace(/::/g, ' › ')}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label="閉じる"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-topic selector if card spans multiple topics */}
        {topics.length > 1 && (
          <div className="px-4 py-2 bg-slate-900/70 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto">
            {topics.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTopicIdx(idx);
                  setShowLevel3(false);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer border transition-colors ${
                  idx === selectedTopicIdx
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {t.title}
              </button>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
          {/* Overall Stage Flow Context */}
          {stage && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className={`font-extrabold ${stage.colorText}`}>
                  {stage.roman} {stage.title}（全体地図での位置づけ）
                </span>
                <span className="font-mono text-slate-400">端数: {stage.roundingRule}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-300 font-mono">
                <span className="text-slate-400">入力:</span>
                <span>{stage.input}</span>
                <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="text-slate-200 font-bold">{stage.compute}</span>
                <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="text-amber-300 font-bold">{stage.output}</span>
              </div>
            </div>
          )}

          {activeTopic ? (
            <>
              {/* KPI Figures */}
              {activeTopic.kpiFigures && activeTopic.kpiFigures.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {activeTopic.kpiFigures.map((kpi, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                    >
                      <div className="font-mono text-sm font-black text-cyan-300 tabular-nums">
                        {kpi.value}
                      </div>
                      <div className="text-[11px] font-bold text-slate-200 mt-0.5">{kpi.label}</div>
                      {kpi.sub && <div className="text-[10px] text-slate-400 mt-0.5">{kpi.sub}</div>}
                    </div>
                  ))}
                </div>
              )}

              {/* LEVEL 1: 3秒判定 */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black text-cyan-300 font-mono">
                    LEVEL 1 · 3秒判定（要件・算式・ライン）
                  </span>
                  {activeTopic.isR9Point && (
                    <span className="text-[10px] font-bold text-amber-300 font-mono">R9改正論点</span>
                  )}
                </div>
                <div className="space-y-1.5">
                  {activeTopic.level1Lines.map((line, idx) => (
                    <div
                      key={idx}
                      className={`p-2 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-1 ${
                        line.emphasis
                          ? 'bg-cyan-950/30 border-cyan-700/60 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-200'
                      }`}
                    >
                      <span className="font-semibold text-slate-300">{line.condition}</span>
                      <span className="font-mono font-bold text-amber-300">{line.result}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* LEVEL 2: 背景・なぜ？ */}
              <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-700/40 space-y-1.5">
                <div className="text-[11px] font-black text-emerald-300 font-mono">
                  LEVEL 2 · なぜそうなる？（仕組み・背景）
                </div>
                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {activeTopic.level2Reason}
                </p>
              </div>

              {/* Traps */}
              {activeTopic.traps && activeTopic.traps.length > 0 && (
                <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-700/40 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-rose-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>試験ひっかけポイント・失点注意</span>
                  </div>
                  <ul className="space-y-1 text-slate-200 list-disc list-inside">
                    {activeTopic.traps.map((trap, i) => (
                      <li key={i} className="leading-relaxed">
                        {trap}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Quick Tables */}
              {activeTopic.tables && activeTopic.tables.length > 0 && (
                <div className="space-y-3">
                  {activeTopic.tables.map((tbl) => (
                    <div
                      key={tbl.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden"
                    >
                      <div className="px-3 py-2 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-100">{tbl.caption}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{tbl.selectionCriterion}</span>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] border-collapse">
                          <thead className="bg-slate-900/60 text-slate-300">
                            <tr>
                              {tbl.headers.map((h, i) => (
                                <th key={i} className="px-2.5 py-1.5 text-left border-b border-slate-800 font-semibold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {tbl.rows.map((row, rIdx) => (
                              <tr key={rIdx} className={row.highlightR9 ? 'bg-amber-950/20' : ''}>
                                <td className="px-2.5 py-1.5 font-bold text-white">{row.bracket}</td>
                                {row.criterion && <td className="px-2.5 py-1.5 text-slate-300">{row.criterion}</td>}
                                <td className="px-2.5 py-1.5 font-mono text-cyan-200">{row.formula}</td>
                                <td className="px-2.5 py-1.5 font-mono text-amber-300">{row.deductionOrRate}</td>
                                {row.trapNote && <td className="px-2.5 py-1.5 text-rose-300">{row.trapNote}</td>}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* LEVEL 3: 詳細・例外 (collapsible) */}
              {activeTopic.level3Details && activeTopic.level3Details.length > 0 && (
                <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowLevel3((v) => !v)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-200 hover:bg-slate-900 cursor-pointer"
                  >
                    <span>LEVEL 3 · 例外・詳細規定・計算手順（{activeTopic.level3Details.length}ブロック）</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform ${
                        showLevel3 ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {showLevel3 && (
                    <div className="p-3.5 border-t border-slate-800 space-y-3 bg-slate-900/40">
                      {activeTopic.level3Details.map((detail, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="font-bold text-amber-300">{detail.heading}</div>
                          <ul className="space-y-1 text-slate-300 list-disc list-inside">
                            {detail.points.map((pt, pIdx) => (
                              <li key={pIdx} className="leading-relaxed">
                                {pt}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : relatedTheory ? (
            /* Fallback: Linked Theory Outline & Essence */
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
              <div className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>関連理論の全体骨格（問{relatedTheory.theoryNumber} {relatedTheory.title}）</span>
              </div>
              {relatedTheory.easyExplanation && (
                <div className="p-2.5 rounded-lg bg-cyan-950/25 border border-cyan-800/40 text-cyan-100 leading-relaxed">
                  {relatedTheory.easyExplanation}
                </div>
              )}
              {relatedTheory.lv2Outline && relatedTheory.lv2Outline.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-400 font-bold">柱構成:</div>
                  <ul className="space-y-1 text-slate-200 list-disc list-inside font-mono">
                    {relatedTheory.lv2Outline.map((o, i) => (
                      <li key={i}>{o}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 leading-relaxed space-y-2">
              <div className="font-bold text-white">全体整理メモ</div>
              <p>
                {card.commuteBack || card.keyPoint || 'このカードの計算過程と前提条件を確認してください。'}
              </p>
            </div>
          )}

          {/* Matched Process Diagrams */}
          {diagrams.length > 0 && (
            <div className="space-y-2.5">
              {diagrams.slice(0, 1).map((diag) => (
                <div
                  key={diag.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-indigo-700/40 space-y-2"
                >
                  <div className="text-[11px] font-black text-indigo-300 font-mono">
                    処理フロー図解: {diag.title}
                  </div>
                  <p className="text-[11px] text-slate-400">{diag.summary}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {diag.steps.map((st, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-lg bg-slate-900 border border-slate-800 space-y-0.5"
                      >
                        <div className="font-bold text-slate-100">
                          {st.stepNum ? `${st.stepNum} ` : ''}{st.title}
                        </div>
                        <div className="font-mono text-[11px] text-amber-300">{st.formulaOrRule}</div>
                        {st.subNote && <div className="text-[10px] text-slate-400">{st.subNote}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-slate-800 bg-slate-950/90 flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-400 truncate">
            {card.sourceExam || card.tag || 'FSRS-7 Anki演習'}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            {onJumpToCheatSheet && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToCheatSheet();
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700/50 text-xs font-bold cursor-pointer"
              >
                全工程シートを開く
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
            >
              演習へ戻る
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
