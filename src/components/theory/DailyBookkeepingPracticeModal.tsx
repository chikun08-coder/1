import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  CalculationItem,
  CalculationLog,
  MistakeCauseId,
  StudySession,
  SubjectId,
} from '../../types';
import { BookkeepingCalcDetail } from '../../data/bookkeepingProfitLossTypes';
import {
  getBookkeepingIndexEntry,
  loadBookkeepingCalcDetail,
} from '../../data/bookkeepingProfitLoss';
import { getBookkeepingGuideTopic } from '../../data/bookkeepingTextbookGuide';
import {
  BookkeepingAnswerSheetView,
  BookkeepingProblemMaterialsView,
} from '../calc/BookkeepingAnswerSheetView';
import {
  BookkeepingGuideJumpTarget,
  BookkeepingTextbookGuide,
} from '../calc/BookkeepingTextbookGuide';
import { firePRCelebration, formatSeconds, formatTimeDigital } from '../../utils/confetti';
import { getJSTDateString } from '../../utils/date';
import { createMistakeNoteRecord, getCalcMistakePrescription } from '../../utils/learningOs';
import { StorageService } from '../../services/storage';

export interface DailyBookkeepingModalRequest {
  mode: 'problem' | 'guide';
  calcId?: string;
  guideTarget?: BookkeepingGuideJumpTarget | null;
  returnCalcId?: string | null;
  ts: number;
}

interface DailyBookkeepingPracticeModalProps {
  request: DailyBookkeepingModalRequest;
  calculations: CalculationItem[];
  pendingNextCalcIds: string[];
  onClose: () => void;
  onSwitchRequest: (next: DailyBookkeepingModalRequest) => void;
  onUpdateCalculation?: (updated: CalculationItem) => void;
  onRecordStudyTime?: (
    subjectId: SubjectId,
    minutes: number,
    note: string,
    type?: StudySession['type']
  ) => void;
  onMarkDoneToday: (calcId: string) => void;
  onJumpToCalculation?: (calcId?: string) => void;
}

const BK_MISTAKE_TYPES: Array<{
  id: MistakeCauseId;
  label: string;
  desc: string;
}> = [
  {
    id: 'lack_of_knowledge',
    label: '① 知識不足',
    desc: '仕訳・勘定科目・算式が曖昧',
  },
  {
    id: 'judgment_miss',
    label: '② 解法・手順が出ない',
    desc: '解き方・処理手順の判断が止まった',
  },
  {
    id: 'execution_miss',
    label: '③ 純粋な計算ミス',
    desc: '電卓打ち間違い・端数・転記ミス',
  },
  {
    id: 'observation_miss',
    label: '④ 問題文の読み違い',
    desc: '注記・日付・資料条件の見落とし',
  },
];

interface BookkeepingModalStopwatchBarProps {
  resetKey: string;
  targetMinutes: number;
  secondsRef: React.MutableRefObject<number>;
  onRunningChange: (running: boolean) => void;
}

const BookkeepingModalStopwatchBar: React.FC<BookkeepingModalStopwatchBarProps> = React.memo(
  ({ resetKey, targetMinutes, secondsRef, onRunningChange }) => {
    const [seconds, setSeconds] = useState(0);
    const [isRunning, setIsRunning] = useState(false);

    useEffect(() => {
      setIsRunning(false);
      setSeconds(0);
      secondsRef.current = 0;
      onRunningChange(false);
    }, [resetKey, secondsRef, onRunningChange]);

    useEffect(() => {
      if (!isRunning) return;
      const timerId = window.setInterval(() => {
        setSeconds((prev) => {
          const next = prev + 1;
          secondsRef.current = next;
          return next;
        });
      }, 1000);
      return () => window.clearInterval(timerId);
    }, [isRunning, secondsRef]);

    const targetSec = Math.max(60, targetMinutes * 60);
    const isOverTarget = seconds > targetSec;

    const handleToggle = () => {
      setIsRunning((prev) => {
        const next = !prev;
        onRunningChange(next);
        return next;
      });
    };

    const handleReset = () => {
      setIsRunning(false);
      setSeconds(0);
      secondsRef.current = 0;
      onRunningChange(false);
    };

    return (
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border font-mono tabular-nums ${
            isOverTarget
              ? 'bg-rose-950/50 border-rose-500/50 text-rose-200'
              : 'bg-slate-900 border-slate-700 text-white'
          }`}
        >
          <Clock className={`w-4 h-4 ${isOverTarget ? 'text-rose-400' : 'text-blue-400'}`} />
          <span className="text-base font-black tracking-wider">{formatTimeDigital(seconds)}</span>
          <span className="text-[11px] text-slate-400 font-semibold">
            / 目安 {targetMinutes}分
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggle}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
            isRunning
              ? 'bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200'
              : 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200'
          }`}
        >
          {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{isRunning ? '一時停止' : 'タイマー開始'}</span>
        </button>

        <button
          type="button"
          onClick={handleReset}
          title="タイマーをリセット"
          className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }
);

export const DailyBookkeepingPracticeModal: React.FC<DailyBookkeepingPracticeModalProps> = ({
  request,
  calculations,
  pendingNextCalcIds,
  onClose,
  onSwitchRequest,
  onUpdateCalculation,
  onRecordStudyTime,
  onMarkDoneToday,
  onJumpToCalculation,
}) => {
  const [detail, setDetail] = useState<BookkeepingCalcDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hideAnswersWhileRunning, setHideAnswersWhileRunning] = useState<boolean>(true);
  const [recordNonce, setRecordNonce] = useState<number>(0);

  const [showWrongForm, setShowWrongForm] = useState<boolean>(false);
  const [selectedCause, setSelectedCause] = useState<MistakeCauseId>('judgment_miss');
  const [memoInput, setMemoInput] = useState<string>('');
  const [manualMinutes, setManualMinutes] = useState<string>('');

  const [savedBanner, setSavedBanner] = useState<{
    calcId: string;
    isCorrect: boolean;
    timeSeconds: number;
    isPB: boolean;
    isInTime: boolean;
    causeLabel?: string;
  } | null>(null);

  const secondsRef = useRef<number>(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const activeCalc = useMemo(
    () => (request.calcId ? calculations.find((c) => c.id === request.calcId) : undefined),
    [calculations, request.calcId]
  );

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Load problem detail asynchronously per chapter
  useEffect(() => {
    if (request.mode !== 'problem' || !request.calcId) {
      setDetail(null);
      setLoadingDetail(false);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setLoadingDetail(true);
    setLoadError(null);
    setShowWrongForm(false);
    setSavedBanner(null);
    setManualMinutes('');
    setMemoInput('');

    loadBookkeepingCalcDetail(request.calcId)
      .then((loaded) => {
        if (cancelled) return;
        if (!loaded) {
          setDetail(null);
          setLoadError('問題データが見つかりませんでした。');
        } else {
          setDetail(loaded);
          scrollContainerRef.current?.scrollTo({ top: 0 });
        }
        setLoadingDetail(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDetail(null);
        setLoadError('問題の読み込みに失敗しました。');
        setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [request.mode, request.calcId, request.ts]);

  const historySummary = useMemo(() => {
    if (!activeCalc || !activeCalc.logs || activeCalc.logs.length === 0) {
      return null;
    }
    const logs = activeCalc.logs;
    const latest = logs[0];
    const oldest = logs[logs.length - 1];
    const correctCount = logs.filter((l) => l.isCorrect).length;
    return {
      totalAttempts: logs.length,
      correctRate: Math.round((correctCount / logs.length) * 100),
      latest,
      oldest: logs.length > 1 ? oldest : null,
      bestSeconds: activeCalc.bestTimeSeconds || 0,
    };
  }, [activeCalc]);

  const nextPendingCalcId = useMemo(() => {
    return pendingNextCalcIds.find((id) => id !== request.calcId) || null;
  }, [pendingNextCalcIds, request.calcId]);

  const nextPendingEntry = useMemo(
    () => (nextPendingCalcId ? getBookkeepingIndexEntry(nextPendingCalcId) : undefined),
    [nextPendingCalcId]
  );

  const openProblemInModal = (calcId: string) => {
    onSwitchRequest({
      mode: 'problem',
      calcId,
      ts: Date.now(),
    });
  };

  const openGuideInModal = (topicId?: string) => {
    const topic = topicId ? getBookkeepingGuideTopic(topicId) : undefined;
    const fallbackChapter = detail?.chapter || 1;
    onSwitchRequest({
      mode: 'guide',
      returnCalcId: request.mode === 'problem' ? request.calcId || null : request.returnCalcId || null,
      guideTarget: {
        chapter: topic ? topic.chapter : fallbackChapter,
        topicId: topic ? topic.id : topicId,
        ts: Date.now(),
      },
      ts: Date.now(),
    });
  };

  const handleSaveResult = (isCorrect: boolean) => {
    if (!activeCalc) return;

    const parsedManualMin = parseFloat(manualMinutes.trim());
    const finalElapsed =
      Number.isFinite(parsedManualMin) && parsedManualMin > 0
        ? Math.round(parsedManualMin * 60)
        : Math.max(0, secondsRef.current);

    const prevBest = activeCalc.bestTimeSeconds || 0;
    const isPB =
      isCorrect && finalElapsed > 0 && (prevBest === 0 || finalElapsed < prevBest);
    const targetSec = Math.max(60, (activeCalc.targetMinutes || 5) * 60);
    const isCompletedInTime = finalElapsed > 0 ? finalElapsed <= targetSec : true;

    if (isPB) {
      firePRCelebration();
    }

    let linkedMistakeNoteId: string | undefined;
    if (!isCorrect) {
      const autoNote = createMistakeNoteRecord({
        subjectId: activeCalc.subjectId,
        sourceKind: 'calc',
        sourceId: activeCalc.id,
        topic: activeCalc.title,
        wrongJudgment: memoInput.trim() || '簿記論・本日のメニュー演習での誤答',
        correctJudgment: '解答・解説および「3級→2級補足＆ガイド連携」を確認',
        cause: selectedCause,
        nextCheckPoint: getCalcMistakePrescription(selectedCause).reviewMethod,
      });
      StorageService.saveMistakeNote(autoNote);
      linkedMistakeNoteId = autoNote.id;
    }

    const newLog: CalculationLog = {
      id: `clog-${Date.now()}`,
      date: getJSTDateString(),
      timeSeconds: finalElapsed,
      previousBestSeconds: prevBest || undefined,
      isCorrect,
      isCompletedInTime,
      errorCategory: isCorrect ? 'none' : selectedCause,
      ...(!isCorrect ? { mistakeCauses: [selectedCause] } : {}),
      memo: memoInput.trim(),
      isPersonalBest: isPB,
      solveScope: 'all',
      targetMinutesUsed: activeCalc.targetMinutes,
      practiceMode: 'full',
      ...(linkedMistakeNoteId ? { mistakeNoteId: linkedMistakeNoteId } : {}),
    };

    const updatedCalc: CalculationItem = {
      ...activeCalc,
      bestTimeSeconds: isPB ? finalElapsed : activeCalc.bestTimeSeconds,
      consecutiveCorrect: isCorrect ? (activeCalc.consecutiveCorrect || 0) + 1 : 0,
      logs: [newLog, ...(activeCalc.logs || [])],
      updatedAt: Date.now(),
    };

    onUpdateCalculation?.(updatedCalc);
    onMarkDoneToday(activeCalc.id);

    if (finalElapsed >= 60 && onRecordStudyTime) {
      const mins = Math.max(1, Math.round(finalElapsed / 60));
      onRecordStudyTime(
        'bookkeeping',
        mins,
        `計算演習「${activeCalc.title}」所要:${formatSeconds(finalElapsed)} (${
          isCorrect ? '正解○' : '不正解×'
        })`,
        'calc'
      );
      window.dispatchEvent(
        new CustomEvent('tax_exam_manual_session_logged', { detail: { minutes: mins } })
      );
    }

    const causeMeta = BK_MISTAKE_TYPES.find((c) => c.id === selectedCause);
    setSavedBanner({
      calcId: activeCalc.id,
      isCorrect,
      timeSeconds: finalElapsed,
      isPB,
      isInTime: isCompletedInTime,
      causeLabel: !isCorrect ? causeMeta?.label : undefined,
    });
    setShowWrongForm(false);
    setMemoInput('');
    setManualMinutes('');
    setRecordNonce((n) => n + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="w-full max-w-6xl h-[94vh] flex flex-col rounded-2xl bg-[#0B1120] border border-slate-700 shadow-2xl overflow-hidden">
        {/* Top Modal Header */}
        <div className="px-4 py-3 bg-[#0F172A] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Calculator className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="text-xs sm:text-sm font-extrabold text-white truncate">
              {request.mode === 'guide'
                ? '損益会計 教科書ガイド（本日のメニュー内）'
                : activeCalc?.title || detail?.title || '簿記論・損益会計演習'}
            </span>
            {request.mode === 'problem' && detail && (
              <span className="text-[11px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                · Ch.{detail.chapter} {detail.problemNumber} · {detail.pageRef}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {request.mode === 'problem' ? (
              <button
                type="button"
                onClick={() => openGuideInModal(detail?.pedagogy.guideTopicIds[0])}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>教科書ガイド</span>
              </button>
            ) : request.returnCalcId ? (
              <button
                type="button"
                onClick={() => openProblemInModal(request.returnCalcId!)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-blue-200 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>解いていた問題に戻る</span>
              </button>
            ) : null}

            {request.mode === 'problem' && request.calcId && onJumpToCalculation && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onJumpToCalculation(request.calcId);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                title="計算Muscle+タブで開く"
              >
                Muscle+で開く
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>閉じる</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-3 sm:p-5 space-y-4">
          {request.mode === 'guide' ? (
            <BookkeepingTextbookGuide
              initialTarget={request.guideTarget || { chapter: 1, ts: request.ts }}
              onJumpToProblem={(calcId) => openProblemInModal(calcId)}
              onBackToProblems={() => {
                if (request.returnCalcId) {
                  openProblemInModal(request.returnCalcId);
                } else {
                  onClose();
                }
              }}
            />
          ) : loadingDetail ? (
            <div className="py-16 text-center text-sm font-bold text-slate-300">
              問題・答案用紙データを読み込み中...
            </div>
          ) : loadError || !detail || !activeCalc ? (
            <div className="p-6 rounded-2xl bg-[#0F172A] border border-rose-500/40 text-center space-y-3">
              <div className="text-sm font-bold text-rose-300">
                {loadError || '対象の問題が見つかりませんでした。'}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-white cursor-pointer"
              >
                本日のメニューに戻る
              </button>
            </div>
          ) : (
            <>
              {/* Stopwatch + Stats Strip */}
              <div className="p-3.5 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <BookkeepingModalStopwatchBar
                  resetKey={`${activeCalc.id}:${recordNonce}`}
                  targetMinutes={activeCalc.targetMinutes || detail.targetMinutes}
                  secondsRef={secondsRef}
                  onRunningChange={setIsRunning}
                />

                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
                  {historySummary ? (
                    <>
                      <span>
                        自己ベスト{' '}
                        <strong className="text-amber-300">
                          {historySummary.bestSeconds > 0
                            ? formatSeconds(historySummary.bestSeconds)
                            : '未計測'}
                        </strong>
                      </span>
                      <span className="text-slate-600">·</span>
                      <span>
                        最新{' '}
                        <strong
                          className={
                            historySummary.latest.isCorrect ? 'text-emerald-300' : 'text-rose-300'
                          }
                        >
                          {historySummary.latest.isCorrect ? '○' : '×'}{' '}
                          {historySummary.latest.timeSeconds > 0
                            ? formatSeconds(historySummary.latest.timeSeconds)
                            : '時間未記録'}
                        </strong>
                      </span>
                      {historySummary.oldest && (
                        <>
                          <span className="text-slate-600">·</span>
                          <span>
                            最古記録 {historySummary.oldest.isCorrect ? '○' : '×'}{' '}
                            {historySummary.oldest.timeSeconds > 0
                              ? formatSeconds(historySummary.oldest.timeSeconds)
                              : '時間未記録'}
                          </span>
                        </>
                      )}
                      <span className="text-slate-600">·</span>
                      <span>
                        反復 {historySummary.totalAttempts}回 (正答率 {historySummary.correctRate}%)
                      </span>
                    </>
                  ) : (
                    <span className="text-cyan-300 font-bold">
                      初回（未確認・自己力で解答しましょう）
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setHideAnswersWhileRunning((v) => !v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-sans font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    {hideAnswersWhileRunning ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                        <span>タイマー中答え隠しON</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                        <span>答え隠しOFF</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Saved Feedback Banner */}
              {savedBanner && savedBanner.calcId === activeCalc.id && (
                <div
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    savedBanner.isCorrect
                      ? 'bg-emerald-950/30 border-emerald-500/50'
                      : 'bg-rose-950/30 border-rose-500/50'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-white">
                      {savedBanner.isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-400" />
                      )}
                      <span>
                        {savedBanner.isCorrect ? '正解○で記録しました' : '不正解×で記録しました'}
                      </span>
                      {savedBanner.timeSeconds > 0 && (
                        <span className="font-mono tabular-nums text-xs text-slate-200">
                          · 所要 {formatSeconds(savedBanner.timeSeconds)}
                          {savedBanner.isInTime ? ' (目標時間内)' : ' (目標超過)'}
                        </span>
                      )}
                      {savedBanner.isPB && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs">
                          <Award className="w-3.5 h-3.5" />
                          自己ベスト更新
                        </span>
                      )}
                    </div>
                    {savedBanner.causeLabel && (
                      <div className="text-xs text-rose-200">
                        原因分類: {savedBanner.causeLabel}（ミスノートへ自動登録済）
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {nextPendingCalcId && nextPendingEntry && (
                      <button
                        type="button"
                        onClick={() => openProblemInModal(nextPendingCalcId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        <span>
                          次の未完了へ ({nextPendingEntry.problemNumber})
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      本日のメニューに戻る
                    </button>
                  </div>
                </div>
              )}

              {/* Two-Zone Sandbox: Materials + Interactive Answer Sheet */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                <BookkeepingProblemMaterialsView
                  detail={detail}
                  onJumpToGuideTopic={(gid) => openGuideInModal(gid)}
                  onSelectProblem={(cid) => openProblemInModal(cid)}
                />

                <BookkeepingAnswerSheetView
                  detail={detail}
                  isRunning={isRunning}
                  hideAnswersWhileRunning={hideAnswersWhileRunning}
                  onToggleHideAnswers={() => setHideAnswersWhileRunning((v) => !v)}
                  onSelectProblem={(cid) => openProblemInModal(cid)}
                  onJumpToGuideTopic={(gid) => openGuideInModal(gid)}
                />
              </div>

              {/* In-Modal Grading & Completion Footer */}
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-white">
                      この場で解答結果を記録して「本日の完了」にする
                    </div>
                    <div className="text-[11px] text-slate-400">
                      答え合わせ後に ○ / × を押すと、計算履歴・連続正解・ベストタイムに即時反映されます
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5">
                      <span>手入力(分):</span>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        value={manualMinutes}
                        onChange={(e) => setManualMinutes(e.target.value)}
                        placeholder="タイマー使用"
                        className="w-20 bg-transparent text-xs font-mono tabular-nums text-white placeholder-slate-500 focus:outline-none"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => handleSaveResult(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>正解 ○ で完了</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowWrongForm((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                        showWrongForm
                          ? 'bg-rose-600 text-white border-rose-500'
                          : 'bg-rose-950/40 hover:bg-rose-950/70 text-rose-200 border-rose-500/50'
                      }`}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>不正解 ×（ミス分類）</span>
                    </button>
                  </div>
                </div>

                {showWrongForm && (
                  <div className="pt-3 border-t border-slate-800 space-y-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>計算ミス4分類（必須選択）</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {BK_MISTAKE_TYPES.map((cause) => {
                        const active = selectedCause === cause.id;
                        return (
                          <button
                            key={cause.id}
                            type="button"
                            onClick={() => setSelectedCause(cause.id)}
                            className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                              active
                                ? 'bg-rose-500/20 border-rose-400 text-white'
                                : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <div className="text-xs font-extrabold">{cause.label}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{cause.desc}</div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={memoInput}
                        onChange={(e) => setMemoInput(e.target.value)}
                        placeholder="どこで間違えたか1行メモ（例: 売上割引を営業外費用ではなく売上控除にしてしまった）"
                        className="flex-1 min-w-[240px] px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveResult(false)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
                      >
                        この原因で不正解を記録
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
