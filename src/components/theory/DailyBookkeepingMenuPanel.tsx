import React, { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { CalculationItem, StudySession, SubjectId } from '../../types';
import {
  BOOKKEEPING_PL_CHAPTER_META,
  getBookkeepingIndexEntry,
} from '../../data/bookkeepingProfitLossIndex';
import { getBookkeepingGuideTopic } from '../../data/bookkeepingTextbookGuide';
import { StorageService } from '../../services/storage';
import { getJSTDateString } from '../../utils/date';
import { formatSeconds } from '../../utils/confetti';
import type { DailyBookkeepingModalRequest } from './DailyBookkeepingPracticeModal';

const DailyBookkeepingPracticeModal = lazy(() =>
  import('./DailyBookkeepingPracticeModal').then((m) => ({
    default: m.DailyBookkeepingPracticeModal,
  }))
);

interface DailyBookkeepingMenuPanelProps {
  calculations: CalculationItem[];
  onUpdateCalculation?: (updated: CalculationItem) => void;
  onRecordStudyTime?: (
    subjectId: SubjectId,
    minutes: number,
    note: string,
    type?: StudySession['type']
  ) => void;
  onJumpToCalculation?: (calcId?: string) => void;
}

const BK_QUOTA_KEY = 'bk_pl_daily_quota_v1';
const BK_CHAPTER_KEY = 'bk_pl_daily_chapter_v1';

export const DailyBookkeepingMenuPanel: React.FC<DailyBookkeepingMenuPanelProps> = React.memo(({
  calculations,
  onUpdateCalculation,
  onRecordStudyTime,
  onJumpToCalculation,
}) => {
  const todayStr = getJSTDateString();
  const doneKey = `bk_pl_daily_done_${todayStr}`;

  const [quota, setQuota] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(BK_QUOTA_KEY);
      const num = saved ? parseInt(saved, 10) : 3;
      return [2, 3, 5, 8].includes(num) ? num : 3;
    } catch {
      return 3;
    }
  });

  const [chapterScope, setChapterScope] = useState<'auto' | number>(() => {
    try {
      const saved = localStorage.getItem(BK_CHAPTER_KEY);
      if (!saved || saved === 'auto') return 'auto';
      const n = parseInt(saved, 10);
      return Number.isFinite(n) && n >= 2 && n <= 12 ? n : 'auto';
    } catch {
      return 'auto';
    }
  });

  const [includeExamples, setIncludeExamples] = useState<boolean>(true);
  const [manualDoneMap, setManualDoneMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(doneKey);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);
  const [modalRequest, setModalRequest] = useState<DailyBookkeepingModalRequest | null>(null);

  const bkCalculations = useMemo(
    () =>
      calculations.filter(
        (c) => c.id.startsWith('bk-wb-') || c.id.startsWith('bk-ex-')
      ),
    [calculations]
  );

  const stats = useMemo(() => {
    const workbooks = bkCalculations.filter((c) => c.id.startsWith('bk-wb-'));
    const examples = bkCalculations.filter((c) => c.id.startsWith('bk-ex-'));
    const wbMastered = workbooks.filter((c) => c.consecutiveCorrect >= 1).length;
    const exMastered = examples.filter((c) => c.consecutiveCorrect >= 1).length;
    return {
      wbTotal: workbooks.length,
      wbMastered,
      exTotal: examples.length,
      exMastered,
    };
  }, [bkCalculations]);

  const dailyMenuItems = useMemo(() => {
    const pool = bkCalculations.filter((c) => {
      const detail = getBookkeepingIndexEntry(c.id);
      if (!detail) return false;
      if (!includeExamples && detail.kind === 'example') return false;
      if (chapterScope !== 'auto' && detail.chapter !== chapterScope) return false;
      return true;
    });

    const scored = pool.map((calc) => {
      const detail = getBookkeepingIndexEntry(calc.id)!;
      const logs = calc.logs || [];
      const latestLog = logs[0];
      const practicedToday = logs.some((l) => l.date === todayStr);
      const isDoneToday = Boolean(manualDoneMap[calc.id] || practicedToday);

      let priority = 0;
      let reason = '';

      if (latestLog && !latestLog.isCorrect) {
        priority += 500;
        reason = '前回ミス・優先復習';
      } else if (logs.length === 0 && detail.kind === 'workbook' && detail.rank === 'A') {
        priority += 400 - detail.chapter * 10;
        reason = '問題集未着手・Rank A';
      } else if (logs.length === 0 && detail.kind === 'workbook') {
        priority += 300 - detail.chapter * 10;
        reason = '問題集未着手・Rank B';
      } else if (logs.length === 0 && detail.kind === 'example') {
        priority += 220 - detail.chapter * 10;
        reason = '教科書例題・基礎確認';
      } else if (calc.consecutiveCorrect < 2) {
        priority += 160;
        reason = `定着確認(${calc.consecutiveCorrect}/2回)`;
      } else {
        priority += 40;
        reason = 'タイム短縮・再確認';
      }

      if (isDoneToday) {
        priority -= 1000;
      }

      return {
        calc,
        detail,
        priority,
        reason,
        isDoneToday,
      };
    });

    scored.sort((a, b) => b.priority - a.priority);
    return scored.slice(0, quota);
  }, [bkCalculations, includeExamples, chapterScope, todayStr, manualDoneMap, quota]);

  const doneCount = dailyMenuItems.filter((item) => item.isDoneToday).length;
  const pendingNextCalcIds = useMemo(
    () => dailyMenuItems.filter((item) => !item.isDoneToday).map((item) => item.calc.id),
    [dailyMenuItems]
  );

  const handleUpdateQuota = (next: number) => {
    setQuota(next);
    try {
      localStorage.setItem(BK_QUOTA_KEY, String(next));
      StorageService.setDailyMenuItem(BK_QUOTA_KEY, String(next));
    } catch {}
  };

  const handleUpdateChapter = (val: string) => {
    const next: 'auto' | number = val === 'auto' ? 'auto' : parseInt(val, 10);
    setChapterScope(next);
    try {
      localStorage.setItem(BK_CHAPTER_KEY, String(next));
      StorageService.setDailyMenuItem(BK_CHAPTER_KEY, String(next));
    } catch {}
  };

  const toggleDone = (calcId: string) => {
    setManualDoneMap((prev) => {
      const next = { ...prev, [calcId]: !prev[calcId] };
      const serialized = JSON.stringify(next);
      try {
        localStorage.setItem(doneKey, serialized);
        StorageService.setDailyMenuItem(doneKey, serialized);
      } catch {}
      return next;
    });
  };

  const markDoneToday = useCallback(
    (calcId: string) => {
      setManualDoneMap((prev) => {
        if (prev[calcId]) return prev;
        const next = { ...prev, [calcId]: true };
        const serialized = JSON.stringify(next);
        try {
          localStorage.setItem(doneKey, serialized);
          StorageService.setDailyMenuItem(doneKey, serialized);
        } catch {}
        return next;
      });
    },
    [doneKey]
  );

  const openProblemModal = useCallback((calcId: string) => {
    setModalRequest({
      mode: 'problem',
      calcId,
      ts: Date.now(),
    });
  }, []);

  const openGuideModal = useCallback(
    (topicId?: string) => {
      const topic = topicId ? getBookkeepingGuideTopic(topicId) : undefined;
      const fallbackChapter = chapterScope === 'auto' ? 1 : chapterScope;
      setModalRequest({
        mode: 'guide',
        guideTarget: {
          chapter: topic ? topic.chapter : fallbackChapter,
          topicId: topic ? topic.id : topicId,
          ts: Date.now(),
        },
        ts: Date.now(),
      });
    },
    [chapterScope]
  );

  if (bkCalculations.length === 0) return null;

  return (
    <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-blue-500/40 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm sm:text-base font-black text-white">
              <Calculator className="w-4 h-4 text-blue-400" />
              <span>📘 本日の簿記論（損益会計）メニュー</span>
            </span>
            <span className="px-2 py-0.5 rounded bg-blue-500/15 border border-blue-500/40 text-blue-200 text-[10px] font-bold">
              この場で完結
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-bold ${
                dailyMenuItems.length > 0 && doneCount === dailyMenuItems.length
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-900 text-slate-300 border border-slate-700'
              }`}
            >
              本日 {doneCount} / {dailyMenuItems.length} 問完了
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-mono tabular-nums">
            問題集進捗 {stats.wbMastered}/{stats.wbTotal}問 · 教科書例題 {stats.exMastered}/{stats.exTotal}題（問題・答案用紙・解説をこの場で実行）
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openGuideModal()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>損益会計 教科書ガイド</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold cursor-pointer"
          >
            {isCollapsed ? (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>開く</span>
              </>
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>折りたたむ</span>
              </>
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <>
          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1.5 text-slate-300">
                <span className="text-[11px] text-slate-400">対象章:</span>
                <select
                  value={String(chapterScope)}
                  onChange={(e) => handleUpdateChapter(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="auto">自動優先（Ch.2〜12 Rank A→未着手）</option>
                  {BOOKKEEPING_PL_CHAPTER_META.filter((m) => m.chapter >= 2).map((m) => (
                    <option key={m.chapter} value={String(m.chapter)}>
                      Ch.{m.chapter} {m.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeExamples}
                  onChange={(e) => setIncludeExamples(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 text-blue-500"
                />
                <span>教科書例題も混ぜる</span>
              </label>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-950 rounded-lg border border-slate-800">
              {[2, 3, 5, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleUpdateQuota(n)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer tabular-nums ${
                    quota === n
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {n}問
                </button>
              ))}
            </div>
          </div>

          {/* Menu Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {dailyMenuItems.map(({ calc, detail, reason, isDoneToday }) => {
              const firstExampleId = detail.firstExampleId;
              const firstGuideId = detail.firstGuideId;
              const latestLog = calc.logs?.[0];

              return (
                <div
                  key={calc.id}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                    isDoneToday
                      ? 'bg-emerald-950/15 border-emerald-500/40'
                      : 'bg-slate-950 border-slate-800 hover:border-blue-500/50'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap text-[10px]">
                        <span
                          className={`px-1.5 py-0.5 rounded font-bold ${
                            detail.kind === 'workbook'
                              ? 'bg-blue-500/20 text-blue-300'
                              : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {detail.kind === 'workbook' ? '問題集' : '教科書例題'}
                        </span>
                        <span className="font-mono text-slate-400">
                          Ch.{detail.chapter} {detail.problemNumber}
                        </span>
                        {detail.rank && (
                          <span className="text-amber-300 font-bold">Rank {detail.rank}</span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleDone(calc.id)}
                        title={isDoneToday ? '完了を取り消す' : '本日の完了にする'}
                        className={`p-1 rounded-lg border cursor-pointer transition-colors ${
                          isDoneToday
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        {isDoneToday ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="text-xs font-extrabold text-white line-clamp-1">
                      {detail.title}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="text-amber-300/90 font-semibold flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {reason}
                      </span>
                      <span className="font-mono tabular-nums">
                        {calc.bestTimeSeconds > 0
                          ? `ベスト ${formatSeconds(calc.bestTimeSeconds)} / `
                          : ''}
                        目安 {detail.targetMinutes}分
                      </span>
                    </div>
                    {latestLog && (
                      <div className="text-[10px] font-mono tabular-nums text-slate-400">
                        最新: {latestLog.isCorrect ? '○正解' : '×不正解'}
                        {latestLog.timeSeconds > 0 ? ` · ${formatSeconds(latestLog.timeSeconds)}` : ''}
                        {' · '}反復{calc.logs.length}回
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-1">
                      {firstGuideId && (
                        <button
                          type="button"
                          onClick={() => openGuideModal(firstGuideId)}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-emerald-300 cursor-pointer"
                        >
                          📖 ガイド
                        </button>
                      )}
                      {firstExampleId && detail.kind === 'workbook' && (
                        <button
                          type="button"
                          onClick={() => openProblemModal(firstExampleId)}
                          className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-bold text-cyan-300 cursor-pointer"
                        >
                          対応例題
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => openProblemModal(calc.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <span>この場で解く</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {modalRequest && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 text-xs font-bold text-slate-200">
              演習画面を読み込み中...
            </div>
          }
        >
          <DailyBookkeepingPracticeModal
            request={modalRequest}
            calculations={calculations}
            pendingNextCalcIds={pendingNextCalcIds}
            onClose={() => setModalRequest(null)}
            onSwitchRequest={(next) => setModalRequest(next)}
            onUpdateCalculation={onUpdateCalculation}
            onRecordStudyTime={onRecordStudyTime}
            onMarkDoneToday={markDoneToday}
            onJumpToCalculation={onJumpToCalculation}
          />
        </Suspense>
      )}
    </div>
  );
});

