import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  TheoryAiSupportHistoryEntry,
  TheoryAiSupportRecord,
  TheoryAiSupportResponse,
  TheoryItem,
} from '../../types';
import { StorageService } from '../../services/storage';

interface TheoryAiSupportPanelProps {
  theory: TheoryItem;
  isStage1Completed: boolean;
  savedRecord?: TheoryAiSupportRecord | null;
  onAiSupportUpdated?: (record: TheoryAiSupportRecord) => void;
  onCompleteStage1Understanding: (score: number, method: string) => void;
}

function formatSavedTimestamp(ts?: number): string {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  } catch {
    return '';
  }
}

export const TheoryAiSupportPanel: React.FC<TheoryAiSupportPanelProps> = ({
  theory,
  isStage1Completed,
  savedRecord,
  onAiSupportUpdated,
  onCompleteStage1Understanding,
}) => {
  const [record, setRecord] = useState<TheoryAiSupportRecord | null>(() =>
    savedRecord ?? StorageService.getTheoryAiSupport(theory.id)
  );
  const [activeEntryId, setActiveEntryId] = useState<string>(() => {
    const initial = savedRecord ?? StorageService.getTheoryAiSupport(theory.id);
    return initial?.latestEntryId || initial?.history?.[0]?.id || '';
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [userQuestion, setUserQuestion] = useState<string>('');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>(() => {
    const initial = savedRecord ?? StorageService.getTheoryAiSupport(theory.id);
    const entry =
      initial?.history?.find((h) => h.id === initial.latestEntryId) || initial?.history?.[0];
    return entry?.quizAnswers ? { ...entry.quizAnswers } : {};
  });
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(() => {
    const initial = savedRecord ?? StorageService.getTheoryAiSupport(theory.id);
    const entry =
      initial?.history?.find((h) => h.id === initial.latestEntryId) || initial?.history?.[0];
    return Boolean(entry?.quizSubmitted);
  });

  useEffect(() => {
    const resolved = savedRecord ?? StorageService.getTheoryAiSupport(theory.id);
    setRecord(resolved);
    const targetEntry =
      resolved?.history?.find((h) => h.id === resolved.latestEntryId) || resolved?.history?.[0] || null;
    setActiveEntryId(targetEntry?.id || '');
    setSelectedAnswers(targetEntry?.quizAnswers ? { ...targetEntry.quizAnswers } : {});
    setQuizSubmitted(Boolean(targetEntry?.quizSubmitted));
    setErrorMsg(null);
    setUserQuestion('');
  }, [theory.id]);

  // Sync in remote/external updates cleanly while preserving current selection if present
  useEffect(() => {
    if (!savedRecord || savedRecord.theoryId !== theory.id) return;
    setRecord(savedRecord);
    setActiveEntryId((prevId) => {
      const stillExists = savedRecord.history.some((h) => h.id === prevId);
      const nextId = stillExists
        ? prevId
        : savedRecord.latestEntryId || savedRecord.history[0]?.id || '';
      const entry = savedRecord.history.find((h) => h.id === nextId);
      if (entry && !prevId) {
        setSelectedAnswers(entry.quizAnswers ? { ...entry.quizAnswers } : {});
        setQuizSubmitted(Boolean(entry.quizSubmitted));
      }
      return nextId;
    });
  }, [savedRecord, theory.id]);

  const activeEntry: TheoryAiSupportHistoryEntry | null = useMemo(() => {
    if (!record || !Array.isArray(record.history) || record.history.length === 0) return null;
    return record.history.find((h) => h.id === activeEntryId) || record.history[0] || null;
  }, [record, activeEntryId]);

  const data: TheoryAiSupportResponse | null = activeEntry?.response || null;

  const handleSelectHistoryEntry = (entry: TheoryAiSupportHistoryEntry) => {
    setActiveEntryId(entry.id);
    setSelectedAnswers(entry.quizAnswers ? { ...entry.quizAnswers } : {});
    setQuizSubmitted(Boolean(entry.quizSubmitted));
    setErrorMsg(null);
  };

  const handleFetchSupport = async (questionOverride?: string) => {
    const effectiveQuestion = (questionOverride ?? userQuestion).trim();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/theory-support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theoryId: theory.id,
          theoryNumber: theory.theoryNumber,
          title: theory.title,
          registeredFullText: theory.lv4FullText || theory.lv2Outline.join('\n'),
          userQuestion: effectiveQuestion,
        }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || 'AI理解サポートの取得に失敗しました。');
      }
      const json: TheoryAiSupportResponse = await res.json();
      const updatedRecord = StorageService.saveTheoryAiSupportResult(
        theory.id,
        json,
        effectiveQuestion || undefined
      );
      setRecord(updatedRecord);
      setActiveEntryId(updatedRecord.latestEntryId);
      setQuizSubmitted(false);
      setSelectedAnswers({});
      if (effectiveQuestion) {
        setUserQuestion('');
      }
      onAiSupportUpdated?.(updatedRecord);
    } catch (e: any) {
      setErrorMsg(e?.message || '通信エラーが発生しました。再試行してください。');
    } finally {
      setLoading(false);
    }
  };

  const handleGradeUnderstandingQuiz = () => {
    if (!data || data.comprehensionQuestions.length === 0) return;
    let correct = 0;
    data.comprehensionQuestions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) correct++;
    });
    const pct = Math.round((correct / data.comprehensionQuestions.length) * 100);
    setQuizSubmitted(true);
    if (activeEntry) {
      const updated = StorageService.updateTheoryAiSupportQuiz(
        theory.id,
        activeEntry.id,
        selectedAnswers,
        true,
        pct
      );
      if (updated) {
        setRecord(updated);
        onAiSupportUpdated?.(updated);
      }
    }
    onCompleteStage1Understanding(pct, 'AI理解チェッククイズ');
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap text-xs font-bold text-violet-300">
            <Sparkles className="w-4 h-4 text-violet-400" />
            <span>AI 制度理解サポート（登録原文厳密準拠・改変なし）</span>
            {isStage1Completed && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px]">
                ①趣旨理解 達成済
              </span>
            )}
            {activeEntry && (
              <span className="px-2 py-0.5 rounded bg-violet-500/15 text-violet-200 border border-violet-500/40 text-[10px] inline-flex items-center gap-1">
                <BookmarkCheck className="w-3 h-3 text-emerald-400" />
                <span>自動保存済 · {formatSavedTimestamp(activeEntry.savedAt)}</span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            登録テキスト原文の引用を明示したうえで、趣旨・仕組み・具体例・比較例を解説し、生成結果は自動保存されて後からいつでも見返せます。
          </p>
        </div>

        <button
          type="button"
          onClick={() => handleFetchSupport()}
          disabled={loading}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
          <span>{data ? '解説を再生成' : '趣旨・仕組み・具体例をAI解説'}</span>
        </button>
      </div>

      {/* Follow-up Question Input */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={userQuestion}
          onChange={(e) => setUserQuestion(e.target.value)}
          placeholder="この理論で分かりにくい用語・要件・比較疑問があれば質問（任意）..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
        />
        <button
          type="button"
          disabled={loading || !userQuestion.trim()}
          onClick={() => handleFetchSupport(userQuestion)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:bg-slate-800 disabled:opacity-40 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5 text-violet-400" />
          <span>原文根拠で質問</span>
        </button>
      </div>

      {/* Saved History Switcher (when >= 1 saved entry exists) */}
      {record && record.history.length > 1 && (
        <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
            <Clock className="w-3.5 h-3.5 text-violet-400" />
            <span>保存済みのAI解説・質問履歴（{record.history.length}件・自動保存）</span>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {record.history.map((entry) => {
              const isSelected = entry.id === activeEntry?.id;
              const labelText = entry.question
                ? `💬 ${entry.question.slice(0, 18)}${entry.question.length > 18 ? '…' : ''}`
                : '📘 標準AI解説';
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectHistoryEntry(entry)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-violet-600/30 border-violet-400 text-white font-bold'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <span>{labelText}</span>
                  <span className="text-[10px] font-mono opacity-75">
                    {formatSavedTimestamp(entry.savedAt)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-700/60 text-xs text-rose-200 flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => handleFetchSupport()}
            className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold shrink-0"
          >
            再試行
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-4">
          {data.answerToUserQuestion && (
            <div className="p-3.5 rounded-xl bg-violet-950/35 border border-violet-600/50 space-y-1.5">
              {activeEntry?.question && (
                <div className="text-[11px] font-semibold text-violet-200/90 bg-violet-900/40 px-2.5 py-1 rounded-lg border border-violet-700/40 inline-block">
                  質問: {activeEntry.question}
                </div>
              )}
              <div className="text-xs font-bold text-violet-300">質問への回答</div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed whitespace-pre-wrap">
                {data.answerToUserQuestion}
              </p>
            </div>
          )}

          {/* Grounded Original Quotes (Strictly separated from explanation) */}
          {data.originalQuotes.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-800/50 space-y-2">
              <div className="text-xs font-bold text-cyan-300">
                登録テキスト原文からの根拠抜粋（改変なし）
              </div>
              <ul className="space-y-1.5 text-xs text-slate-200">
                {data.originalQuotes.map((q, i) => (
                  <li key={i} className="pl-2.5 border-l-2 border-cyan-500/60 leading-relaxed">
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Structured Explanations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-amber-400">趣旨・制度の背景</div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {data.purposeAndBackground}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-emerald-400">制度の仕組み</div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {data.mechanismExplanation}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-cyan-400">具体例イメージ</div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {data.concreteExample}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <div className="text-xs font-bold text-violet-400">他規定・例外との比較</div>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                {data.comparisonExample}
              </p>
            </div>
          </div>

          {/* Requirements meanings */}
          {data.requirementsMeanings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="text-xs font-bold text-slate-200">主要要件の意味整理</div>
              <div className="space-y-2">
                {data.requirementsMeanings.map((req, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 text-xs">
                    <div className="font-bold text-amber-300">{req.term}</div>
                    <div className="text-slate-200 mt-1">{req.meaning}</div>
                    <div className="text-[11px] text-slate-400 mt-1">原文根拠: {req.basisQuote}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Caveats */}
          {data.verificationCaveats.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-700/40 text-xs text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                <span>一般論・税制改正年度の確認メモ</span>
              </div>
              {data.verificationCaveats.map((c, i) => (
                <div key={i}>・{c}</div>
              ))}
            </div>
          )}

          {/* Active Comprehension Quiz to unlock Stage 1 */}
          {data.comprehensionQuestions.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-950 border border-emerald-700/40 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4" />
                  <span>理解確認ミニクイズ（合格で「①趣旨・制度の理解」完了）</span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {quizSubmitted && typeof activeEntry?.quizScorePercent === 'number'
                    ? `記録済スコア: ${activeEntry.quizScorePercent}%`
                    : '読むだけでは完了になりません'}
                </span>
              </div>

              <div className="space-y-3">
                {data.comprehensionQuestions.map((q, qIdx) => (
                  <div key={qIdx} className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                    <div className="text-xs font-semibold text-white">
                      Q{qIdx + 1}. {q.question}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {q.options.map((opt, optIdx) => {
                        const selected = selectedAnswers[qIdx] === optIdx;
                        const isRight = quizSubmitted && optIdx === q.correctIndex;
                        const isWrongPicked = quizSubmitted && selected && optIdx !== q.correctIndex;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`min-h-[40px] px-3 py-2 rounded-lg border text-left text-xs transition ${
                              isRight
                                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-bold'
                                : isWrongPicked
                                ? 'bg-rose-950/60 border-rose-500 text-rose-200'
                                : selected
                                ? 'bg-violet-600/30 border-violet-400 text-white font-semibold'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <div className="text-[11px] text-slate-300 pt-1 border-t border-slate-800 space-y-0.5">
                        <div>解説: {q.explanation}</div>
                        <div className="text-cyan-300">根拠原文: {q.basisQuote}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={handleGradeUnderstandingQuiz}
                disabled={
                  Object.keys(selectedAnswers).length < data.comprehensionQuestions.length
                }
                className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{quizSubmitted ? '理解チェックを再採点して記録する' : '理解チェックを採点して記録する'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
