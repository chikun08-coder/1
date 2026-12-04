import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  TheoryDiffResult,
  TheoryItem,
  ThreeDayRetentionSchedule,
  ThreeDaySlotId,
} from '../../types';
import {
  createThreeDaySchedule,
  diffTheoryRecall,
  evaluateThreeDayScheduleStatus,
  getThreeDaySlotTimingState,
  recordThreeDaySlotRecall,
  THREE_DAY_SLOT_DEFINITIONS,
} from '../../utils/learningOs';

interface ThreeDayRetentionPanelProps {
  theories: TheoryItem[];
  schedulesMap: Record<string, ThreeDayRetentionSchedule>;
  selectedTheory?: TheoryItem;
  onSaveSchedule: (theoryId: string, schedule: ThreeDayRetentionSchedule) => void;
  onJumpToTheory?: (theoryId: string) => void;
}

export const ThreeDayRetentionPanel: React.FC<ThreeDayRetentionPanelProps> = ({
  theories,
  schedulesMap,
  selectedTheory,
  onSaveSchedule,
  onJumpToTheory,
}) => {
  const [activeSlotTest, setActiveSlotTest] = useState<{
    theory: TheoryItem;
    slotId: ThreeDaySlotId;
  } | null>(null);
  const [recallInput, setRecallInput] = useState<string>('');
  const [diffResult, setDiffResult] = useState<TheoryDiffResult | null>(null);
  const [manualScore, setManualScore] = useState<number>(85);

  const enrolledEntries = useMemo(() => {
    const out: Array<{
      theory: TheoryItem;
      schedule: ThreeDayRetentionSchedule;
      evalRes: ReturnType<typeof evaluateThreeDayScheduleStatus>;
    }> = [];
    Object.values(schedulesMap || {}).forEach((sched) => {
      const th = theories.find((t) => t.id === sched.theoryId);
      if (!th) return;
      out.push({
        theory: th,
        schedule: sched,
        evalRes: evaluateThreeDayScheduleStatus(sched),
      });
    });
    return out.sort((a, b) => {
      const aScore = a.evalRes.missedCount * 20 + a.evalRes.dueNowCount * 10;
      const bScore = b.evalRes.missedCount * 20 + b.evalRes.dueNowCount * 10;
      return bScore - aScore || b.schedule.updatedAt - a.schedule.updatedAt;
    });
  }, [schedulesMap, theories]);

  const selectedSchedule = selectedTheory ? schedulesMap[selectedTheory.id] : undefined;

  const handleEnrollTheory = (theory: TheoryItem) => {
    const fresh = createThreeDaySchedule(theory.id);
    onSaveSchedule(theory.id, fresh);
  };

  const handleOpenSlotModal = (theory: TheoryItem, slotId: ThreeDaySlotId) => {
    setActiveSlotTest({ theory, slotId });
    setRecallInput('');
    setDiffResult(null);
    setManualScore(85);
  };

  const handleEvaluateAndSave = (useManualScore: boolean) => {
    if (!activeSlotTest) return;
    const { theory, slotId } = activeSlotTest;
    const current = schedulesMap[theory.id] || createThreeDaySchedule(theory.id);

    let finalScore = manualScore;
    if (!useManualScore && recallInput.trim()) {
      const diff = diffTheoryRecall(theory.lv4FullText || theory.lv2Outline.join('\n'), recallInput);
      setDiffResult(diff);
      finalScore = diff.accuracyPercent;
    }

    const updated = recordThreeDaySlotRecall(
      current,
      slotId,
      finalScore,
      useManualScore ? '口頭/白紙確認' : '入力想起照合'
    );
    onSaveSchedule(theory.id, updated);
    if (useManualScore) {
      setActiveSlotTest(null);
    }
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
            <CalendarClock className="w-4 h-4" />
            <span>3日間の朝・夜 定着管理（実想起ベース判定）</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            新規理論開始から3日間、朝・夜の全6枠で想起を記録。未実施枠は未完了のまま残り、3日経過しても基準精度（80%以上＋3日目完了）を満たすまで自動習得になりません。
          </p>
        </div>

        {selectedTheory && !selectedSchedule && (
          <button
            type="button"
            onClick={() => handleEnrollTheory(selectedTheory)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>「{selectedTheory.theoryNumber}」を3日間定着に登録</span>
          </button>
        )}
      </div>

      {/* Enrolled Theories List */}
      {enrolledEntries.length === 0 ? (
        <div className="bg-slate-950/70 border border-dashed border-slate-800 rounded-xl p-4 text-xs text-slate-400">
          3日間定着プログラムに登録された理論はまだありません。理論を選択して「3日間定着に登録」を押すと、今日から3日間の朝・夜スケジュールが自動生成されます。
        </div>
      ) : (
        <div className="space-y-3">
          {enrolledEntries.map(({ theory, schedule, evalRes }) => (
            <div
              key={theory.id}
              className={`p-3.5 rounded-xl border space-y-3 ${
                evalRes.status === 'retained'
                  ? 'bg-emerald-950/20 border-emerald-700/50'
                  : evalRes.missedCount > 0 || evalRes.status === 'needs_reinforcement'
                  ? 'bg-rose-950/20 border-rose-700/50'
                  : 'bg-slate-950/80 border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onJumpToTheory?.(theory.id)}
                      className="text-sm font-bold text-white hover:text-cyan-300 text-left"
                    >
                      {theory.theoryNumber} {theory.title}
                    </button>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        evalRes.status === 'retained'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : evalRes.status === 'needs_reinforcement'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      }`}
                    >
                      {evalRes.status === 'retained'
                        ? '定着済'
                        : evalRes.status === 'needs_reinforcement'
                        ? '未完了/要再想起'
                        : '定着トレ中'}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">
                    開始日 {schedule.startedDate} · {evalRes.summaryMessage}
                  </div>
                </div>
              </div>

              {/* 6-slot AM/PM Matrix */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {THREE_DAY_SLOT_DEFINITIONS.map((def) => {
                  const slot = schedule.slots[def.slotId];
                  const state = getThreeDaySlotTimingState(slot);
                  return (
                    <button
                      key={def.slotId}
                      type="button"
                      onClick={() => handleOpenSlotModal(theory, def.slotId)}
                      className={`min-h-[48px] p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                        state === 'completed'
                          ? (slot.recallScore ?? 0) >= 80
                            ? 'bg-emerald-950/40 border-emerald-600/60 text-emerald-200'
                            : 'bg-amber-950/40 border-amber-600/60 text-amber-200'
                          : state === 'missed'
                          ? 'bg-rose-950/50 border-rose-600/70 text-rose-200'
                          : state === 'due_now'
                          ? 'bg-cyan-950/50 border-cyan-500 text-cyan-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>{def.shortLabel}</span>
                        {state === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : state === 'missed' ? (
                          <AlertCircle className="w-3.5 h-3.5" />
                        ) : state === 'due_now' ? (
                          <Play className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3 opacity-60" />
                        )}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums mt-1">
                        {state === 'completed'
                          ? `${slot.recallScore ?? 0}%`
                          : state === 'missed'
                          ? '未実施'
                          : state === 'due_now'
                          ? '今実施'
                          : slot.scheduledDate.slice(5)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Active Slot Recall Modal */}
      {activeSlotTest && (
        <div className="bg-slate-950 border border-cyan-500/50 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-cyan-300">
                想起テスト記録: {activeSlotTest.theory.theoryNumber} {activeSlotTest.theory.title}（
                {THREE_DAY_SLOT_DEFINITIONS.find((d) => d.slotId === activeSlotTest.slotId)?.label}）
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                原文を見ずに想起した再現度を入力照合または自己採点で記録します（80%以上で定着カウント）。
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSlotTest(null)}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              閉じる
            </button>
          </div>

          <textarea
            rows={4}
            value={recallInput}
            onChange={(e) => setRecallInput(e.target.value)}
            placeholder="テキストを見ずに柱見出し・要件・条文を入力して照合（口頭想起の場合は下のスコアで記録可）..."
            className="w-full bg-slate-900 border border-slate-700 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-cyan-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={!recallInput.trim()}
              onClick={() => handleEvaluateAndSave(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-bold"
            >
              原文と照合してスコア保存
            </button>

            <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5">
              <span className="text-xs text-slate-300">口頭想起スコア:</span>
              <input
                type="number"
                min={0}
                max={100}
                value={manualScore}
                onChange={(e) => setManualScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="w-16 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono text-white text-center"
              />
              <span className="text-xs text-slate-400">%</span>
              <button
                type="button"
                onClick={() => handleEvaluateAndSave(true)}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold"
              >
                記録
              </button>
            </div>
          </div>

          {diffResult && (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200">
                  照合スコア:{' '}
                  <span className={`font-mono ${diffResult.accuracyPercent >= 80 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {diffResult.accuracyPercent}%
                  </span>
                </span>
                {diffResult.accuracyPercent < 80 && (
                  <span className="text-rose-300 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    80%未満のため「要強化」として残ります
                  </span>
                )}
              </div>
              {diffResult.missingPhrases.length > 0 && (
                <div className="text-rose-300">
                  抜け箇所: {diffResult.missingPhrases.slice(0, 3).join(' / ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
