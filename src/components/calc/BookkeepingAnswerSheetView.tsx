import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Eraser,
  Eye,
  EyeOff,
  FileText,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  BookkeepingAnswerSheetBlock,
  BookkeepingCalcDetail,
} from '../../data/bookkeepingProfitLossTypes';
import { getBookkeepingIndexEntry } from '../../data/bookkeepingProfitLossIndex';
import { getBookkeepingGuideTopic } from '../../data/bookkeepingTextbookGuide';

function normalizeAnswerStr(raw: string): string {
  return String(raw || '')
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s,，、円千円%％]/g, '')
    .replace(/[（(]/g, '(')
    .replace(/[）)]/g, ')')
    .trim()
    .toLowerCase();
}

function isBlankMatch(userVal: string, expected: string): boolean {
  const u = normalizeAnswerStr(userVal);
  const e = normalizeAnswerStr(expected);
  if (!e) return u === '';
  if (e === '0' && (u === '0' || u === '-' || u === 'なし' || u === '仕訳なし')) return true;
  if (e === '仕訳なし' && (u === '仕訳なし' || u === 'なし')) return true;
  return u === e;
}

interface BookkeepingProblemMaterialsViewProps {
  detail: BookkeepingCalcDetail;
  onJumpToGuideTopic?: (topicId: string) => void;
  onSelectProblem?: (calcId: string) => void;
}

export const BookkeepingProblemMaterialsView: React.FC<BookkeepingProblemMaterialsViewProps> = React.memo(({
  detail,
  onJumpToGuideTopic,
  onSelectProblem,
}) => {
  const [largeFont, setLargeFont] = useState(false);

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              className={`px-2 py-0.5 rounded font-bold border ${
                detail.kind === 'workbook'
                  ? 'bg-blue-500/15 text-blue-300 border-blue-500/40'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {detail.kind === 'workbook' ? '問題集' : '教科書例題'}
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 font-mono">
              Ch.{detail.chapter} · {detail.problemNumber}
            </span>
            {detail.rank && (
              <span
                className={`px-2 py-0.5 rounded font-bold border ${
                  detail.rank === 'A'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                Rank {detail.rank}
              </span>
            )}
            <span className="text-slate-400 font-mono">{detail.pageRef}</span>
          </div>
          <h4 className="text-sm sm:text-base font-extrabold text-white">{detail.title}</h4>
        </div>

        <button
          type="button"
          onClick={() => setLargeFont((v) => !v)}
          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-bold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
        >
          文字サイズ: {largeFont ? '拡大中' : '標準'}
        </button>
      </div>

      {/* Prompt Lead */}
      <div
        className={`p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-100 leading-relaxed whitespace-pre-wrap ${
          largeFont ? 'text-sm' : 'text-xs'
        }`}
      >
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-blue-300 mb-1">
          <FileText className="w-3.5 h-3.5" />
          <span>問題文</span>
        </div>
        {detail.promptLead}
      </div>

      {/* Materials */}
      <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
        {detail.materials.map((sec) => (
          <div
            key={sec.id}
            className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5"
          >
            {sec.heading && (
              <div className="text-xs font-extrabold text-amber-300">{sec.heading}</div>
            )}
            {sec.body && (
              <p
                className={`text-slate-200 leading-relaxed whitespace-pre-wrap ${
                  largeFont ? 'text-sm' : 'text-xs'
                }`}
              >
                {sec.body}
              </p>
            )}
            {sec.items && sec.items.length > 0 && (
              <div className="space-y-1.5">
                {sec.items.map((item) => (
                  <div
                    key={item.id}
                    className={`p-2.5 rounded-lg bg-slate-950/75 border border-slate-800/80 text-slate-200 leading-relaxed space-y-1 ${
                      largeFont ? 'text-sm' : 'text-xs'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{item.text}</div>
                    {item.subNotes && item.subNotes.length > 0 && (
                      <ul className="pl-3 space-y-0.5 text-[11px] text-slate-400 list-disc">
                        {item.subNotes.map((sn, idx) => (
                          <li key={idx}>{sn}</li>
                        ))}
                      </ul>
                    )}
                    {item.hint && (
                      <div className="text-[11px] text-cyan-300 font-medium pt-0.5">
                        💡 {item.hint}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {sec.tables &&
              sec.tables.map((tbl, tIdx) => (
                <div key={tIdx} className="space-y-1">
                  {(tbl.title || tbl.unitNote) && (
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-bold text-slate-200">{tbl.title || ''}</span>
                      {tbl.unitNote && <span className="font-mono">{tbl.unitNote}</span>}
                    </div>
                  )}
                  <div className="overflow-x-auto rounded-lg border border-slate-800">
                    <table className="w-full text-[11px] border-collapse">
                      <thead>
                        <tr className="bg-slate-950 text-slate-300">
                          {tbl.headers.map((h, hIdx) => (
                            <th
                              key={hIdx}
                              className="px-2.5 py-1.5 text-left font-bold border-b border-slate-800 whitespace-nowrap"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {tbl.rows.map((row, rIdx) => (
                          <tr
                            key={rIdx}
                            className="border-b border-slate-800/60 last:border-b-0 bg-slate-950/40"
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="px-2.5 py-1.5 text-slate-200 tabular-nums whitespace-pre-wrap"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
          </div>
        ))}
      </div>

      {/* Quick Guide & Companion Links */}
      {(detail.pedagogy.guideTopicIds.length > 0 ||
        (detail.pedagogy.companionIds && detail.pedagogy.companionIds.length > 0)) && (
        <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
          {detail.pedagogy.guideTopicIds.map((gid) => {
            const topic = getBookkeepingGuideTopic(gid);
            if (!topic) return null;
            return (
              <button
                key={gid}
                type="button"
                onClick={() => onJumpToGuideTopic?.(gid)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold cursor-pointer transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>教科書ガイド: {topic.sectionCode} {topic.title}</span>
              </button>
            );
          })}
          {detail.pedagogy.companionIds?.map((cid) => {
            const comp = getBookkeepingIndexEntry(cid);
            if (!comp) return null;
            return (
              <button
                key={cid}
                type="button"
                onClick={() => onSelectProblem?.(cid)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
              >
                <span>
                  関連{comp.kind === 'example' ? '例題' : '問題'}: {comp.problemNumber}
                </span>
                <ArrowRight className="w-3 h-3" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});

interface BookkeepingAnswerSheetViewProps {
  detail: BookkeepingCalcDetail;
  isRunning: boolean;
  hideAnswersWhileRunning: boolean;
  onToggleHideAnswers: () => void;
  onSelectProblem?: (calcId: string) => void;
  onJumpToGuideTopic?: (topicId: string) => void;
}

export const BookkeepingAnswerSheetView: React.FC<BookkeepingAnswerSheetViewProps> = React.memo(({
  detail,
  isRunning,
  hideAnswersWhileRunning,
  onToggleHideAnswers,
  onSelectProblem,
  onJumpToGuideTopic,
}) => {
  const [activeTab, setActiveTab] = useState<'sheet' | 'solution' | 'bridge'>('sheet');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checkedResult, setCheckedResult] = useState<Record<string, boolean> | null>(null);

  const storageKey = `bk_pl_sheet_${detail.id}`;

  useEffect(() => {
    setCheckedResult(null);
    setActiveTab('sheet');
    try {
      const raw = localStorage.getItem(storageKey);
      setInputs(raw ? JSON.parse(raw) : {});
    } catch {
      setInputs({});
    }
  }, [storageKey]);

  const updateInput = (fieldKey: string, val: string) => {
    setInputs((prev) => {
      const next = { ...prev, [fieldKey]: val };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });
    if (checkedResult) {
      setCheckedResult(null);
    }
  };

  const handleClearInputs = () => {
    setInputs({});
    setCheckedResult(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  };

  const blankFieldExpectations = useMemo(() => {
    const entries: Array<{ key: string; expected: string }> = [];
    detail.answerSheet.forEach((block, bIdx) => {
      if (block.kind === 'journal') {
        block.rows.forEach((row) => {
          if (!row.prefilledDebitAcc && row.debitAccAnswer !== undefined) {
            entries.push({ key: `${bIdx}-${row.id}-da`, expected: row.debitAccAnswer });
          }
          if (!row.prefilledDebitAmt && row.debitAmtAnswer !== undefined) {
            entries.push({ key: `${bIdx}-${row.id}-dm`, expected: row.debitAmtAnswer });
          }
          if (!row.prefilledCreditAcc && row.creditAccAnswer !== undefined) {
            entries.push({ key: `${bIdx}-${row.id}-ca`, expected: row.creditAccAnswer });
          }
          if (!row.prefilledCreditAmt && row.creditAmtAnswer !== undefined) {
            entries.push({ key: `${bIdx}-${row.id}-cm`, expected: row.creditAmtAnswer });
          }
        });
      } else if (block.kind === 'table') {
        block.rows.forEach((row) => {
          row.cells.forEach((cell, cIdx) => {
            if (cell.isBlank && cell.answer !== undefined) {
              entries.push({ key: `${bIdx}-${row.id}-c${cIdx}`, expected: cell.answer });
            }
          });
        });
      } else if (block.kind === 't_account') {
        block.debitRows.forEach((row) => {
          if (row.isAccountBlank && row.accountAnswer !== undefined) {
            entries.push({ key: `${bIdx}-d-${row.id}-acc`, expected: row.accountAnswer });
          }
          if (row.isAmountBlank && row.amountAnswer !== undefined) {
            entries.push({ key: `${bIdx}-d-${row.id}-amt`, expected: row.amountAnswer });
          }
        });
        block.creditRows.forEach((row) => {
          if (row.isAccountBlank && row.accountAnswer !== undefined) {
            entries.push({ key: `${bIdx}-c-${row.id}-acc`, expected: row.accountAnswer });
          }
          if (row.isAmountBlank && row.amountAnswer !== undefined) {
            entries.push({ key: `${bIdx}-c-${row.id}-amt`, expected: row.amountAnswer });
          }
        });
      } else if (block.kind === 'kv_list') {
        block.items.forEach((item) => {
          entries.push({ key: `${bIdx}-${item.id}`, expected: item.answer });
        });
      }
    });
    return entries.filter((e) => e.expected !== '');
  }, [detail.answerSheet]);

  const handleCheckAnswers = () => {
    const resultMap: Record<string, boolean> = {};
    blankFieldExpectations.forEach(({ key, expected }) => {
      resultMap[key] = isBlankMatch(inputs[key] || '', expected);
    });
    setCheckedResult(resultMap);
  };

  const checkStats = useMemo(() => {
    if (!checkedResult) return null;
    const total = blankFieldExpectations.length;
    const correct = blankFieldExpectations.filter((e) => checkedResult[e.key]).length;
    return { total, correct };
  }, [checkedResult, blankFieldExpectations]);

  const shouldObscureAnswers = isRunning && hideAnswersWhileRunning;

  const getFieldBorder = (fieldKey: string) => {
    if (!checkedResult || !(fieldKey in checkedResult)) {
      return 'border-slate-700 focus:border-blue-400';
    }
    return checkedResult[fieldKey]
      ? 'border-emerald-500 bg-emerald-950/25 text-emerald-200'
      : 'border-rose-500 bg-rose-950/25 text-rose-200';
  };

  const renderAnswerSheetBlock = (block: BookkeepingAnswerSheetBlock, bIdx: number) => {
    if (block.kind === 'journal') {
      return (
        <div
          key={bIdx}
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-blue-300">
              {block.title || '仕訳解答欄'}
            </div>
            {block.unitNote && (
              <span className="text-[11px] font-mono text-slate-400">{block.unitNote}</span>
            )}
          </div>
          {block.note && <p className="text-[11px] text-slate-400">{block.note}</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[540px]">
              <thead>
                <tr className="bg-slate-900 text-slate-300 text-[11px]">
                  <th className="px-2 py-1.5 text-left border border-slate-800 w-24">区分</th>
                  <th className="px-2 py-1.5 text-left border border-slate-800">借方科目</th>
                  <th className="px-2 py-1.5 text-right border border-slate-800 w-24">借方金額</th>
                  <th className="px-2 py-1.5 text-left border border-slate-800">貸方科目</th>
                  <th className="px-2 py-1.5 text-right border border-slate-800 w-24">貸方金額</th>
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row) => {
                  const daKey = `${bIdx}-${row.id}-da`;
                  const dmKey = `${bIdx}-${row.id}-dm`;
                  const caKey = `${bIdx}-${row.id}-ca`;
                  const cmKey = `${bIdx}-${row.id}-cm`;
                  return (
                    <tr key={row.id} className="border-b border-slate-800/70">
                      <td className="px-2 py-1.5 border border-slate-800 text-[11px] text-slate-300 font-semibold align-top">
                        <div>{row.label || '-'}</div>
                        {row.rowHint && (
                          <div className="text-[10px] text-slate-500 font-normal mt-0.5">
                            {row.rowHint}
                          </div>
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {row.prefilledDebitAcc ? (
                          <span className="px-2 text-slate-200">{row.prefilledDebitAcc}</span>
                        ) : row.debitAccAnswer === '' ? (
                          <span className="px-2 text-slate-600 text-[11px]">（空欄）</span>
                        ) : (
                          <input
                            type="text"
                            value={inputs[daKey] || ''}
                            onChange={(e) => updateInput(daKey, e.target.value)}
                            placeholder="借方科目"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs text-white focus:outline-none ${getFieldBorder(
                              daKey
                            )}`}
                          />
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {row.prefilledDebitAmt ? (
                          <span className="px-2 text-slate-200 font-mono tabular-nums block text-right">
                            {row.prefilledDebitAmt}
                          </span>
                        ) : row.debitAmtAnswer === '' ? (
                          <span className="px-2 text-slate-600 text-[11px] block text-right">-</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="numeric"
                            value={inputs[dmKey] || ''}
                            onChange={(e) => updateInput(dmKey, e.target.value)}
                            placeholder="金額"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs font-mono tabular-nums text-right text-white focus:outline-none ${getFieldBorder(
                              dmKey
                            )}`}
                          />
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {row.prefilledCreditAcc ? (
                          <span className="px-2 text-slate-200">{row.prefilledCreditAcc}</span>
                        ) : row.creditAccAnswer === '' ? (
                          <span className="px-2 text-slate-600 text-[11px]">（空欄）</span>
                        ) : (
                          <input
                            type="text"
                            value={inputs[caKey] || ''}
                            onChange={(e) => updateInput(caKey, e.target.value)}
                            placeholder="貸方科目"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs text-white focus:outline-none ${getFieldBorder(
                              caKey
                            )}`}
                          />
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {row.prefilledCreditAmt ? (
                          <span className="px-2 text-slate-200 font-mono tabular-nums block text-right">
                            {row.prefilledCreditAmt}
                          </span>
                        ) : row.creditAmtAnswer === '' ? (
                          <span className="px-2 text-slate-600 text-[11px] block text-right">-</span>
                        ) : (
                          <input
                            type="text"
                            inputMode="numeric"
                            value={inputs[cmKey] || ''}
                            onChange={(e) => updateInput(cmKey, e.target.value)}
                            placeholder="金額"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs font-mono tabular-nums text-right text-white focus:outline-none ${getFieldBorder(
                              cmKey
                            )}`}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (block.kind === 'table') {
      return (
        <div
          key={bIdx}
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-blue-300">
              {block.title || '答案用紙（表形式）'}
            </div>
            {block.unitNote && (
              <span className="text-[11px] font-mono text-slate-400">{block.unitNote}</span>
            )}
          </div>
          {block.note && <p className="text-[11px] text-slate-400">{block.note}</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-slate-900 text-slate-300 text-[11px]">
                  {block.headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-2.5 py-1.5 text-left border border-slate-800">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row) => (
                  <tr key={row.id}>
                    {row.cells.map((cell, cIdx) => {
                      const cellKey = `${bIdx}-${row.id}-c${cIdx}`;
                      return (
                        <td
                          key={cIdx}
                          colSpan={cell.colSpan}
                          className={`p-1.5 border border-slate-800 ${
                            cell.align === 'right'
                              ? 'text-right'
                              : cell.align === 'center'
                              ? 'text-center'
                              : 'text-left'
                          }`}
                        >
                          {cell.isBlank ? (
                            <input
                              type="text"
                              value={inputs[cellKey] || ''}
                              onChange={(e) => updateInput(cellKey, e.target.value)}
                              placeholder={cell.placeholder || '解答'}
                              className={`w-full min-w-[90px] px-2 py-1 rounded bg-slate-900 border text-xs font-mono tabular-nums text-white focus:outline-none ${
                                cell.align === 'right' ? 'text-right' : 'text-left'
                              } ${getFieldBorder(cellKey)}`}
                            />
                          ) : (
                            <span className="text-slate-200 px-1 whitespace-pre-wrap">
                              {cell.value}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (block.kind === 't_account') {
      const maxLen = Math.max(block.debitRows.length, block.creditRows.length);
      return (
        <div
          key={bIdx}
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-blue-300">
              {block.title || `${block.accountName} 勘定`}
            </div>
            {block.unitNote && (
              <span className="text-[11px] font-mono text-slate-400">{block.unitNote}</span>
            )}
          </div>
          {block.note && <p className="text-[11px] text-slate-400">{block.note}</p>}

          <div className="text-center font-extrabold text-xs text-white pb-1 border-b-2 border-slate-600">
            {block.accountName}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse min-w-[520px]">
              <thead>
                <tr className="bg-slate-900 text-slate-400 text-[10px]">
                  <th className="px-2 py-1 text-left border border-slate-800 w-16">日付</th>
                  <th className="px-2 py-1 text-left border border-slate-800">借方相手勘定</th>
                  <th className="px-2 py-1 text-right border border-slate-800 w-24">金額</th>
                  <th className="px-2 py-1 text-left border border-slate-800 w-16 border-l-2 border-l-slate-600">
                    日付
                  </th>
                  <th className="px-2 py-1 text-left border border-slate-800">貸方相手勘定</th>
                  <th className="px-2 py-1 text-right border border-slate-800 w-24">金額</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: maxLen }).map((_, idx) => {
                  const dRow = block.debitRows[idx];
                  const cRow = block.creditRows[idx];
                  const dAccKey = dRow ? `${bIdx}-d-${dRow.id}-acc` : '';
                  const dAmtKey = dRow ? `${bIdx}-d-${dRow.id}-amt` : '';
                  const cAccKey = cRow ? `${bIdx}-c-${cRow.id}-acc` : '';
                  const cAmtKey = cRow ? `${bIdx}-c-${cRow.id}-amt` : '';

                  return (
                    <tr key={idx}>
                      <td className="px-2 py-1 border border-slate-800 text-[11px] text-slate-400">
                        {dRow?.dateOrLabel || ''}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {!dRow ? null : dRow.isAccountBlank ? (
                          <input
                            type="text"
                            value={inputs[dAccKey] || ''}
                            onChange={(e) => updateInput(dAccKey, e.target.value)}
                            placeholder="勘定科目"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs text-white focus:outline-none ${getFieldBorder(
                              dAccKey
                            )}`}
                          />
                        ) : (
                          <span className="px-1.5 text-slate-200">{dRow.prefilledAccount}</span>
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {!dRow ? null : dRow.isAmountBlank ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            value={inputs[dAmtKey] || ''}
                            onChange={(e) => updateInput(dAmtKey, e.target.value)}
                            placeholder="金額"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs font-mono tabular-nums text-right text-white focus:outline-none ${getFieldBorder(
                              dAmtKey
                            )}`}
                          />
                        ) : (
                          <span className="px-1.5 text-slate-200 font-mono tabular-nums block text-right">
                            {dRow.prefilledAmount}
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-1 border border-slate-800 border-l-2 border-l-slate-600 text-[11px] text-slate-400">
                        {cRow?.dateOrLabel || ''}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {!cRow ? null : cRow.isAccountBlank ? (
                          <input
                            type="text"
                            value={inputs[cAccKey] || ''}
                            onChange={(e) => updateInput(cAccKey, e.target.value)}
                            placeholder="勘定科目"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs text-white focus:outline-none ${getFieldBorder(
                              cAccKey
                            )}`}
                          />
                        ) : (
                          <span className="px-1.5 text-slate-200">{cRow.prefilledAccount}</span>
                        )}
                      </td>
                      <td className="p-1 border border-slate-800">
                        {!cRow ? null : cRow.isAmountBlank ? (
                          <input
                            type="text"
                            inputMode="numeric"
                            value={inputs[cAmtKey] || ''}
                            onChange={(e) => updateInput(cAmtKey, e.target.value)}
                            placeholder="金額"
                            className={`w-full px-2 py-1 rounded bg-slate-900 border text-xs font-mono tabular-nums text-right text-white focus:outline-none ${getFieldBorder(
                              cAmtKey
                            )}`}
                          />
                        ) : (
                          <span className="px-1.5 text-slate-200 font-mono tabular-nums block text-right">
                            {cRow.prefilledAmount}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    // kv_list
    return (
      <div
        key={bIdx}
        className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-extrabold text-blue-300">
            {block.title || '解答欄'}
          </div>
          {block.unitNote && (
            <span className="text-[11px] font-mono text-slate-400">{block.unitNote}</span>
          )}
        </div>
        {block.note && <p className="text-[11px] text-slate-400">{block.note}</p>}

        <div className="space-y-2">
          {block.items.map((item) => {
            const key = `${bIdx}-${item.id}`;
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800"
              >
                <span className="text-xs font-semibold text-slate-200">{item.prompt}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {item.prefix && <span className="text-xs text-slate-400">{item.prefix}</span>}
                  <input
                    type="text"
                    value={inputs[key] || ''}
                    onChange={(e) => updateInput(key, e.target.value)}
                    placeholder={item.placeholder || (item.isTextAnswer ? '解答を入力' : '数値')}
                    className={`w-44 px-2.5 py-1.5 rounded-lg bg-slate-950 border text-xs font-mono tabular-nums text-white focus:outline-none ${
                      item.isTextAnswer ? 'text-left' : 'text-right'
                    } ${getFieldBorder(key)}`}
                  />
                  {item.suffix && <span className="text-xs text-slate-400">{item.suffix}</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('sheet')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === 'sheet'
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            📝 答案用紙（解答枠・練習入力）
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('solution')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === 'solution'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            ✅ 解答・解説（計算過程）
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bridge')}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
              activeTab === 'bridge'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🎓 3級→2級補足＆ガイド連携
          </button>
        </div>

        {isRunning && (
          <button
            type="button"
            onClick={onToggleHideAnswers}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
          >
            {hideAnswersWhileRunning ? (
              <>
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>解答を表示する</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                <span>演習中は解答を隠す</span>
              </>
            )}
          </button>
        )}
      </div>

      {activeTab === 'sheet' && (
        <div className="space-y-4">
          <div className="p-3 rounded-xl bg-blue-950/25 border border-blue-500/30 text-xs text-blue-100 flex flex-wrap items-center justify-between gap-2">
            <span>
              💡 <strong>答案用紙（解答枠）:</strong> 先に「何を答えるか」を把握してから計算をスタートしましょう。
            </span>
            {detail.answerSheetNote && (
              <span className="text-[11px] text-blue-300">{detail.answerSheetNote}</span>
            )}
          </div>

          <div className="space-y-3">
            {detail.answerSheet.map((block, idx) => renderAnswerSheetBlock(block, idx))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCheckAnswers}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold cursor-pointer transition-colors"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>入力欄を判定する</span>
              </button>
              <button
                type="button"
                onClick={handleClearInputs}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold cursor-pointer transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>入力クリア</span>
              </button>
            </div>

            {checkStats && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold font-mono tabular-nums ${
                  checkStats.correct === checkStats.total
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                }`}
              >
                {checkStats.correct === checkStats.total ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400" />
                )}
                <span>
                  判定結果: {checkStats.correct} / {checkStats.total} 欄一致
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('solution')}
                  className="ml-2 underline text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  解説を見る →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'solution' && (
        <div className="space-y-4">
          {shouldObscureAnswers ? (
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-3">
              <div className="text-sm font-bold text-amber-300">
                タイマー計測中のため解答・解説を非表示にしています
              </div>
              <p className="text-xs text-slate-400">
                自力で「答案用紙」タブを埋めきってから解答を確認しましょう。
              </p>
              <button
                type="button"
                onClick={onToggleHideAnswers}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" />
                <span>今すぐ解答・解説を表示する</span>
              </button>
            </div>
          ) : (
            <>
              {/* Summary Answers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {detail.solution.summaryAnswers.map((ans, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/35 space-y-0.5"
                  >
                    <div className="text-[11px] text-emerald-300 font-bold">{ans.label}</div>
                    <div className="text-sm font-extrabold text-white font-mono tabular-nums">
                      {ans.value}
                    </div>
                    {ans.note && <div className="text-[11px] text-slate-400">{ans.note}</div>}
                  </div>
                ))}
              </div>

              {/* Official Journal Entries */}
              {detail.solution.journals && detail.solution.journals.length > 0 && (
                <div className="space-y-3">
                  {detail.solution.journals.map((grp, gIdx) => (
                    <div
                      key={gIdx}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                    >
                      {grp.subLabel && (
                        <div className="text-xs font-bold text-cyan-300">{grp.subLabel}</div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-900 text-slate-400 text-[11px]">
                              <th className="px-2.5 py-1.5 text-left border border-slate-800">借方科目</th>
                              <th className="px-2.5 py-1.5 text-right border border-slate-800 w-24">金額</th>
                              <th className="px-2.5 py-1.5 text-left border border-slate-800">貸方科目</th>
                              <th className="px-2.5 py-1.5 text-right border border-slate-800 w-24">金額</th>
                            </tr>
                          </thead>
                          <tbody>
                            {grp.lines.map((ln, lIdx) => (
                              <tr key={lIdx} className="border-b border-slate-800/60">
                                <td className="px-2.5 py-1.5 border border-slate-800 text-white font-semibold">
                                  {ln.debitAcc}
                                </td>
                                <td className="px-2.5 py-1.5 border border-slate-800 text-right font-mono tabular-nums text-emerald-300">
                                  {ln.debitAmt}
                                </td>
                                <td className="px-2.5 py-1.5 border border-slate-800 text-white font-semibold">
                                  {ln.creditAcc}
                                </td>
                                <td className="px-2.5 py-1.5 border border-slate-800 text-right font-mono tabular-nums text-emerald-300">
                                  {ln.creditAmt}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {grp.note && <div className="text-[11px] text-slate-400">{grp.note}</div>}
                    </div>
                  ))}
                </div>
              )}

              {/* Solution Tables */}
              {detail.solution.tables &&
                detail.solution.tables.map((tbl, tIdx) => (
                  <div
                    key={tIdx}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                  >
                    {(tbl.title || tbl.unitNote) && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-cyan-300">{tbl.title}</span>
                        {tbl.unitNote && (
                          <span className="text-[11px] font-mono text-slate-400">
                            {tbl.unitNote}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-900 text-slate-300 text-[11px]">
                            {tbl.headers.map((h, i) => (
                              <th key={i} className="px-2.5 py-1.5 text-left border border-slate-800">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((r, rIdx) => (
                            <tr key={rIdx}>
                              {r.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-2.5 py-1.5 border border-slate-800 text-slate-200 tabular-nums"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}

              {/* Step-by-Step Calculation */}
              <div className="space-y-2.5">
                {detail.solution.steps.map((st, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5"
                  >
                    <div className="text-xs font-extrabold text-cyan-300">
                      STEP {idx + 1}｜{st.title}
                    </div>
                    {st.formula && (
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-amber-200 whitespace-pre-wrap tabular-nums">
                        {st.formula}
                      </div>
                    )}
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {st.detail}
                    </p>
                  </div>
                ))}
              </div>

              {/* Visual Diagrams */}
              {detail.solution.diagrams &&
                detail.solution.diagrams.map((dg, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
                  >
                    <div className="text-xs font-bold text-indigo-300">{dg.title}</div>
                    <pre className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
                      {dg.content}
                    </pre>
                  </div>
                ))}

              {/* TAC Point */}
              <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/40 text-xs text-amber-100 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-extrabold text-amber-300 mb-0.5">TAC 要点まとめ</div>
                  <div>{detail.solution.tacPoint}</div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'bridge' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/35 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
              <Lightbulb className="w-4 h-4" />
              <span>{detail.pedagogy.bridgeTitle}</span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-200 leading-relaxed">
              {detail.pedagogy.bridgePoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-amber-400 font-bold shrink-0">•</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/35 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-rose-300">
              <AlertTriangle className="w-4 h-4" />
              <span>やりがちな落とし穴・減点ポイント</span>
            </div>
            <ul className="space-y-1.5 text-xs text-rose-100 leading-relaxed">
              {detail.pedagogy.commonTraps.map((trap, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-rose-400 font-bold shrink-0">×</span>
                  <span>{trap}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="text-xs font-extrabold text-emerald-300">
              教科書の該当セクション・対応問題へジャンプ
            </div>
            <div className="flex flex-wrap gap-2">
              {detail.pedagogy.guideTopicIds.map((gid) => {
                const topic = getBookkeepingGuideTopic(gid);
                if (!topic) return null;
                return (
                  <button
                    key={gid}
                    type="button"
                    onClick={() => onJumpToGuideTopic?.(gid)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      教科書ガイドを見る（{topic.sectionCode} {topic.title} · {topic.pageRef}）
                    </span>
                  </button>
                );
              })}

              {detail.pedagogy.companionIds?.map((cid) => {
                const comp = getBookkeepingIndexEntry(cid);
                if (!comp) return null;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onSelectProblem?.(cid)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-blue-400" />
                    <span>
                      {comp.kind === 'example' ? '教科書例題' : '問題集'}: {comp.problemNumber}「
                      {comp.title}」を解く
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
