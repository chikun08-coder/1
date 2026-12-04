import React, { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp,
  Award,
  Trophy,
  Timer,
  AlertTriangle,
  Bot,
  Play,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  AnkiCard,
  SubjectInfo,
  SubjectId,
  StudySession,
  TheoryItem,
  CalculationItem,
  MonthlyMilestone,
  AITrainerAnalysisResult,
  TomorrowMenuItem,
} from '../../types';
import { StorageService } from '../../services/storage';
import { getJSTDateString } from '../../utils/date';
import { formatSeconds } from '../../utils/confetti';
import {
  computeStudySeriesAndComparisons,
  computeCalculationDiagnostics,
  computeGamification,
  getTheoryPillarCounts,
  buildCompactAIAnalysisPayload,
  SUBJECT_NAMES,
  SUBJECT_COLORS,
  ERROR_CATEGORY_LABELS,
} from '../../utils/analytics';
import {
  ABILITY_META,
  computeAdventureOsSnapshot,
  getSubjectShortLabel,
  MISTAKE_CAUSE_LIST,
} from '../../utils/adventureOs';
import {
  computePassRoadmapForecast,
  ForecastScenarioMode,
  PassRoadmapForecastResult,
} from '../../utils/roadmapForecast';
import {
  computeLearningOsDashboardMetrics,
  generateDailyPriorityMenu,
  THEORY_FIVE_STAGE_META,
  DailyPriorityActionItem,
} from '../../utils/learningOs';
import { PassRoadmapForecastCard } from './PassRoadmapForecastCard';

interface GrowthAnalyticsViewProps {
  subjects: SubjectInfo[];
  sessions: StudySession[];
  theories: TheoryItem[];
  calculations: CalculationItem[];
  ankiCards?: AnkiCard[];
  milestones: MonthlyMilestone[];
  streakDays: number;
  onJumpToTheory: (theoryId?: string, level?: number, viewFormat?: string) => void;
  onJumpToCalculation: (calcId?: string) => void;
  onJumpToAnki: () => void;
  onOpenQuickLog?: () => void;
  forecast?: PassRoadmapForecastResult;
  forecastScenario?: ForecastScenarioMode;
  onChangeForecastScenario?: (mode: ForecastScenarioMode) => void;
}

const AI_PLAN_CACHE_KEY = 'tax_exam_ai_study_plan_v1';

interface ProgressRingProps {
  label: string;
  valueText: string;
  subText: string;
  percent: number;
  color: string;
}

const FitPulseRing: React.FC<ProgressRingProps> = ({
  label,
  valueText,
  subText,
  percent,
  color,
}) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const r = 38;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-2">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
          <circle
            cx="48"
            cy="48"
            r={r}
            fill="none"
            stroke="#1E293B"
            strokeWidth="8"
          />
          <circle
            cx="48"
            cy="48"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-base font-extrabold text-white tabular-nums">
            {valueText}
          </span>
          <span className="font-mono text-[10px] text-slate-400 tabular-nums">{clamped}%</span>
        </div>
      </div>
      <div>
        <div className="text-xs font-bold text-slate-200">{label}</div>
        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">{subText}</div>
      </div>
    </div>
  );
};

export const GrowthAnalyticsView: React.FC<GrowthAnalyticsViewProps> = ({
  subjects,
  sessions,
  theories,
  calculations,
  ankiCards = [],
  milestones,
  streakDays,
  onJumpToTheory,
  onJumpToCalculation,
  onJumpToAnki,
  onOpenQuickLog,
  forecast: propForecast,
  forecastScenario: propScenario,
  onChangeForecastScenario,
}) => {
  const [internalScenario, setInternalScenario] = useState<ForecastScenarioMode>('composite');
  const activeScenario = propScenario ?? internalScenario;
  const handleScenarioChange = (mode: ForecastScenarioMode) => {
    if (onChangeForecastScenario) {
      onChangeForecastScenario(mode);
    } else {
      setInternalScenario(mode);
    }
  };

  const [chartPeriod, setChartPeriod] = useState<'week' | 'month'>('week');
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [isAnalyzingAI, setIsAnalyzingAI] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AITrainerAnalysisResult | null>(() => {
    try {
      const saved = localStorage.getItem(AI_PLAN_CACHE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [osRefreshTick, setOsRefreshTick] = useState<number>(0);

  useEffect(() => {
    const refresh = () => setOsRefreshTick((t) => t + 1);
    window.addEventListener('tax_exam_sync_updated', refresh);
    window.addEventListener('tax_exam_local_daily_mutation', refresh);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', refresh);
      window.removeEventListener('tax_exam_local_daily_mutation', refresh);
    };
  }, []);

  const vault = StorageService.getPillarVault();

  const roadmapForecast = useMemo(
    () =>
      propForecast ??
      computePassRoadmapForecast({
        subjects,
        sessions,
        theories,
        calculations,
        ankiCards,
        milestones,
        scenario: activeScenario,
        vaultOverride: vault,
      }),
    [propForecast, subjects, sessions, theories, calculations, ankiCards, milestones, activeScenario, vault]
  );

  const series = useMemo(
    () => computeStudySeriesAndComparisons(sessions, theories, calculations),
    [sessions, theories, calculations]
  );

  const calcDiag = useMemo(
    () => computeCalculationDiagnostics(calculations),
    [calculations]
  );

  const gamification = useMemo(
    () => computeGamification(subjects, sessions, theories, calculations, streakDays),
    [subjects, sessions, theories, calculations, streakDays]
  );

  const adventureSnapshot = useMemo(() => {
    const reviewLogs = StorageService.getAnkiReviewLogs();
    return computeAdventureOsSnapshot({
      theories,
      calculations,
      ankiCards,
      reviewLogs,
      ankiMistakeLogs: StorageService.getAnkiMistakeLogs(),
      fsrsSettings: StorageService.getFsrsSettings(),
    });
  }, [theories, calculations, ankiCards]);

  const learningOsData = useMemo(() => {
    const fiveStageMap = StorageService.getTheoryFiveStageMap();
    const threeDayMap = StorageService.getThreeDayScheduleMap();
    const mistakeNotes = StorageService.getMistakeNotes();
    const metrics = computeLearningOsDashboardMetrics({
      theories,
      calculations,
      fiveStageMap,
      threeDayMap,
      mistakeNotes,
      vault,
    });
    const priorityMenu = generateDailyPriorityMenu({
      theories,
      calculations,
      fiveStageMap,
      threeDayMap,
      mistakeNotes,
      vault,
      maxItems: 6,
    });
    return { metrics, priorityMenu };
  }, [theories, calculations, vault, osRefreshTick]);

  // Today's Drill + Milestone progress for top rings
  const theoryTotals = useMemo(() => {
    let mastered = 0;
    let total = 0;
    theories.forEach((t) => {
      const c = getTheoryPillarCounts(t, vault);
      mastered += c.mastered;
      total += c.total;
    });
    return {
      mastered,
      total,
      pct: total > 0 ? Math.round((mastered / total) * 100) : 0,
    };
  }, [theories, vault]);

  const currentMonthKey = getJSTDateString().slice(0, 7);
  const currentMilestone =
    milestones.find((m) => m.monthKey === currentMonthKey) || milestones[0];
  const monthlyTargetPillars = currentMilestone?.targetMasteredPillars || 20;
  const monthlyMasteredPct = Math.min(
    100,
    Math.round((theoryTotals.mastered / Math.max(1, monthlyTargetPillars)) * 100)
  );

  const dailyStudyGoalMinutes = 90;
  const dailyStudyPct = Math.min(
    100,
    Math.round((series.todayMinutes / dailyStudyGoalMinutes) * 100)
  );

  // Weekly vs Monthly Bar Chart scaling
  const weekMaxMins = Math.max(
    60,
    ...series.thisWeekDays.map((d) => d.totalMinutes)
  );
  const monthMaxHours = Math.max(
    10,
    ...series.monthlyPoints.map((m) => m.totalHours)
  );

  // 14-day Trend polyline points for SVG area chart
  const trendChart = useMemo(() => {
    const pts = series.last14Days;
    const maxMins = Math.max(60, ...pts.map((p) => p.totalMinutes));
    const width = 560;
    const height = 130;
    const padX = 16;
    const padY = 14;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const coords = pts.map((p, idx) => {
      const x = padX + (idx / Math.max(1, pts.length - 1)) * usableW;
      const y = padY + usableH - (p.totalMinutes / maxMins) * usableH;
      return { x, y, ...p };
    });

    const linePath = coords
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
        : '';

    return { coords, linePath, areaPath, width, height, maxMins };
  }, [series.last14Days]);

  const handleRunAIAnalysis = async () => {
    setIsAnalyzingAI(true);
    setAiError(null);
    try {
      const payload = buildCompactAIAnalysisPayload(
        subjects,
        sessions,
        theories,
        calculations,
        milestones,
        streakDays
      );

      const response = await fetch('/api/ai/analyze-study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'AI分析リクエストに失敗しました。');
      }

      const data: AITrainerAnalysisResult = await response.json();
      setAiResult(data);
      try {
        localStorage.setItem(AI_PLAN_CACHE_KEY, JSON.stringify(data));
      } catch {}
    } catch (err: any) {
      setAiError(err?.message || 'AI分析中にエラーが発生しました。');
    } finally {
      setIsAnalyzingAI(false);
    }
  };

  const handleLaunchMenuAction = (item: TomorrowMenuItem) => {
    if (item.type === 'calc') {
      onJumpToCalculation(item.targetId);
    } else if (item.type === 'anki') {
      onJumpToAnki();
    } else {
      onJumpToTheory(item.targetId, 2);
    }
  };

  const totalAdventureMistakeCount = MISTAKE_CAUSE_LIST.reduce(
    (sum, c) => sum + (adventureSnapshot.causeCounts[c.id] || 0),
    0
  );
  const totalErrorCount = Object.values(calcDiag.errorBreakdown).reduce((a, b) => a + b, 0);

  const handleLaunchPriorityItem = (item: DailyPriorityActionItem) => {
    if (item.targetMistakeNoteId) {
      onJumpToCalculation('__mistake_notes__');
      return;
    }
    if (item.targetTheoryId) {
      const targetLv = item.recommendedMode === 'voice_recall' ? 4 : 2;
      onJumpToTheory(item.targetTheoryId, targetLv, item.recommendedMode);
      return;
    }
    if (item.targetCalcId) {
      onJumpToCalculation(
        item.recommendedMode === 'efficiency_calc'
          ? `__efficiency__:${item.targetCalcId}`
          : item.targetCalcId
      );
      return;
    }
    onJumpToTheory(undefined, 2);
  };

  return (
    <div className="space-y-6">
      {/* Row 0.5: Learning OS Auto-Prioritized Daily Action Menu (■11) */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-cyan-500/35 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span>今日の最優先学習メニュー（自動提案 · 最大6件）</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              3日間定着の期限枠・未克服ミスノート・直近不合格/未復習論点・計算誤答から過負荷なく自動抽出します。
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-cyan-300 tabular-nums whitespace-nowrap">
            抽出 {learningOsData.priorityMenu.length}件
          </span>
        </div>

        {learningOsData.priorityMenu.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
            本日の緊急復習・期限枠はありません。新しいS/Aランク論点の5段階暗記または過去問演習を進めましょう。
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {learningOsData.priorityMenu.map((item) => {
              const badgeCls =
                item.badge === '弱点克服'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : item.badge === '3日定着'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : item.badge === '維持復習'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : item.badge === '復習'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="font-bold"
                          style={{ color: SUBJECT_COLORS[item.subjectId] || '#F59E0B' }}
                        >
                          {getSubjectShortLabel(item.subjectId)}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${badgeCls}`}>
                          {item.badge}
                        </span>
                      </div>
                      <span className="text-slate-400 tabular-nums">約{item.estimatedMinutes}分</span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-white line-clamp-1">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug line-clamp-2">
                      {item.reason}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleLaunchPriorityItem(item)}
                    className="w-full min-h-[40px] px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>このタスクを開く</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Row 0.8: Learning OS Core KPI Strip (■10) */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white">
              Learning OS 実力指標（実測ログベース）
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              5段階達成・タイトル/柱/本文想起率・3日間定着率・計算正答率・ミス再発率・弱点克服数を一元表示
            </p>
          </div>
          <span className="font-mono text-xs text-lime-400 font-bold tabular-nums">
            全5段階完了 {learningOsData.metrics.allFiveStagesMasteredCount}/{learningOsData.metrics.totalTheories}題
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">理論5段階達成率</div>
            <div className="font-mono text-lg font-black text-cyan-300 tabular-nums">
              {learningOsData.metrics.fiveStageAchievementRate}%
            </div>
            <div className="text-[10px] text-slate-500 font-mono tabular-nums">
              完了 {learningOsData.metrics.allFiveStagesMasteredCount}/{learningOsData.metrics.totalTheories}題
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">想起率（柱 / 本文）</div>
            <div className="font-mono text-lg font-black text-amber-300 tabular-nums">
              {learningOsData.metrics.pillarRecallRate !== null ? `${learningOsData.metrics.pillarRecallRate}%` : '未計測'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono tabular-nums">
              題:{learningOsData.metrics.titleRecallRate !== null ? `${learningOsData.metrics.titleRecallRate}%` : '未'} · 文:{learningOsData.metrics.verbatimRecallRate !== null ? `${learningOsData.metrics.verbatimRecallRate}%` : '未'}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">3日間定着率</div>
            <div className="font-mono text-lg font-black text-emerald-300 tabular-nums">
              {learningOsData.metrics.threeDayRetentionRate !== null ? `${learningOsData.metrics.threeDayRetentionRate}%` : '未計測'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono tabular-nums">
              定着{learningOsData.metrics.threeDayRetainedCount}/{learningOsData.metrics.threeDayEnrolledCount} · 要対応{learningOsData.metrics.threeDayDueOrMissedSlots}枠
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">計算正答率 · 時間内完了率</div>
            <div className="font-mono text-lg font-black text-white tabular-nums">
              {learningOsData.metrics.calcAccuracyRate !== null ? `${learningOsData.metrics.calcAccuracyRate}%` : '未計測'}
              <span className="text-xs font-bold text-cyan-300 ml-1.5">
                / {learningOsData.metrics.calcOnTimeRatePercent !== null ? `${learningOsData.metrics.calcOnTimeRatePercent}%` : '未'}
              </span>
            </div>
            <div className="text-[10px] text-slate-400 font-mono tabular-nums">
              時短{learningOsData.metrics.calcShortenedCount}問(-{learningOsData.metrics.calcTotalSavedMinutes}m) · 再挑戦○{learningOsData.metrics.calcRetryPassedCount}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">ミス再発率</div>
            <div className="font-mono text-lg font-black text-rose-300 tabular-nums">
              {learningOsData.metrics.mistakeRelapseRate !== null ? `${learningOsData.metrics.mistakeRelapseRate}%` : '未計測'}
            </div>
            <div className="text-[10px] text-slate-400 font-mono tabular-nums">
              未克服 {learningOsData.metrics.activeMistakeNotes}件
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="text-[11px] text-slate-400">弱点克服数</div>
            <div className="font-mono text-lg font-black text-lime-400 tabular-nums">
              {learningOsData.metrics.overcomeMistakeNotes}件
            </div>
            <div className="text-[10px] text-slate-400 font-mono tabular-nums">
              ミス記録計 {learningOsData.metrics.totalMistakeNotes}件
            </div>
          </div>
        </div>

        {/* Stage Breakdown + 4-Subject Progress */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-[11px] font-bold text-slate-300">5段階別 完了論点数</div>
            <div className="grid grid-cols-5 gap-1.5 text-center font-mono tabular-nums">
              {THEORY_FIVE_STAGE_META.map((m, idx) => (
                <div key={m.id} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800">
                  <div className="text-[10px] text-slate-400 truncate">
                    {'①②③④⑤'[idx]}{m.shortLabel}
                  </div>
                  <div className="text-xs font-bold text-cyan-300 mt-0.5">
                    {learningOsData.metrics.stageCompletionCounts[m.id]}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-[11px] font-bold text-slate-300">科目別 5段階達成・計算・未克服ミス</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono tabular-nums">
              {learningOsData.metrics.subjectBreakdown.map((sb) => (
                <div key={sb.subjectId} className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px]">
                  <div className="font-bold" style={{ color: SUBJECT_COLORS[sb.subjectId] }}>
                    {getSubjectShortLabel(sb.subjectId)}
                  </div>
                  <div className="text-slate-200">5段 {sb.fiveStageRate}%</div>
                  <div className="text-[10px] text-slate-400">
                    計:{sb.calcAccuracyRate !== null ? `${sb.calcAccuracyRate}%` : '未'} / 弱:{sb.activeMistakeCount}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: FitPulse 3 Progress Rings + Pass Rank Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FitPulseRing
            label="本日の勉強時間"
            valueText={`${series.todayMinutes}分`}
            subText={`目標 ${dailyStudyGoalMinutes}分`}
            percent={dailyStudyPct}
            color="#A3E635"
          />
          <FitPulseRing
            label="理論暗記完成度"
            valueText={`${theoryTotals.mastered}柱`}
            subText={`全 ${theoryTotals.total}柱中`}
            percent={theoryTotals.pct}
            color="#22D3EE"
          />
          <FitPulseRing
            label="今月目標達成率"
            valueText={`${theoryTotals.mastered}/${monthlyTargetPillars}`}
            subText={currentMilestone ? currentMilestone.label : '今月ノルマ'}
            percent={monthlyMasteredPct}
            color="#8B5CF6"
          />
        </div>

        {/* Pass Rank & Next Milestone Card */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-slate-400">現在の合格ステータス</div>
              <h3 className="text-lg font-extrabold text-white mt-0.5">
                {gamification.passRank.title}
              </h3>
            </div>
            <div className="w-11 h-11 rounded-xl bg-lime-400 text-slate-950 font-mono font-black text-xl flex items-center justify-center shrink-0">
              {gamification.passRank.rank}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-400">{gamification.passRank.nextTitle}</span>
              <span className="font-bold text-lime-400">{gamification.passRank.xpPercent}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-lime-400 to-cyan-400 transition-all duration-500"
                style={{ width: `${gamification.passRank.xpPercent}%` }}
              />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              {gamification.passRank.summary}
            </p>
          </div>
        </div>
      </div>

      {/* Row 1.5: Pass Roadmap Forecast Model (900h Composite + 4-Subject Pass-Readiness Dates) */}
      <PassRoadmapForecastCard
        forecast={roadmapForecast}
        scenario={activeScenario}
        onChangeScenario={handleScenarioChange}
        onJumpToTheory={onJumpToTheory}
        onJumpToCalculation={onJumpToCalculation}
        onJumpToAnki={onJumpToAnki}
        onOpenQuickLog={onOpenQuickLog}
        variant="dashboard"
        showSubjectsMatrix={true}
      />

      {/* Row 2: Week / Month Overview Bar Chart & 14-Day Trend Curve + Past-Self Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Stacked Study Hours Bar Chart */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h3 className="text-base font-extrabold text-white">学習ボリューム推移</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                科目別の勉強時間を日別・月別で比較
              </p>
            </div>

            <div className="flex items-center p-1 bg-slate-950 rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setChartPeriod('week')}
                className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-md cursor-pointer transition whitespace-nowrap ${
                  chartPeriod === 'week'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                直近7日
              </button>
              <button
                type="button"
                onClick={() => setChartPeriod('month')}
                className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-md cursor-pointer transition whitespace-nowrap ${
                  chartPeriod === 'month'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                月別推移
              </button>
            </div>
          </div>

          {chartPeriod === 'week' ? (
            <div className="space-y-3">
              <div className="h-44 flex items-end justify-between gap-2 pt-4 pb-1 px-1">
                {series.thisWeekDays.map((day, idx) => {
                  const totalH = Math.round((day.totalMinutes / weekMaxMins) * 100);
                  const subjectsOrder: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
                  return (
                    <div
                      key={day.date}
                      onMouseEnter={() => setHoveredDayIdx(idx)}
                      onMouseLeave={() => setHoveredDayIdx(null)}
                      className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end cursor-pointer"
                    >
                      <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                        {day.totalMinutes > 0 ? `${day.totalMinutes}m` : '0'}
                      </span>
                      <div className="w-full max-w-[34px] h-28 bg-slate-950 border border-slate-800/80 rounded-t-lg overflow-hidden flex flex-col-reverse">
                        {totalH > 0 &&
                          subjectsOrder.map((sId) => {
                            const mins = day.bySubject[sId];
                            if (mins <= 0) return null;
                            const segPct = (mins / weekMaxMins) * 100;
                            return (
                              <div
                                key={sId}
                                style={{
                                  height: `${Math.max(4, segPct)}%`,
                                  backgroundColor: SUBJECT_COLORS[sId],
                                }}
                                title={`${SUBJECT_NAMES[sId]}: ${mins}分`}
                              />
                            );
                          })}
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {hoveredDayIdx !== null && series.thisWeekDays[hoveredDayIdx] && (
                <div className="text-[11px] font-mono text-slate-300 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center justify-between tabular-nums">
                  <span>{series.thisWeekDays[hoveredDayIdx].date} 内訳</span>
                  <span>
                    住民{series.thisWeekDays[hoveredDayIdx].bySubject.resident}m · 酒税
                    {series.thisWeekDays[hoveredDayIdx].bySubject.liquor}m · 簿記
                    {series.thisWeekDays[hoveredDayIdx].bySubject.bookkeeping}m · 財表
                    {series.thisWeekDays[hoveredDayIdx].bySubject.financial}m
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="h-44 flex items-end justify-between gap-2 pt-4 pb-1 px-1">
              {series.monthlyPoints.map((mp) => {
                const subjectsOrder: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
                return (
                  <div
                    key={mp.monthKey}
                    className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {mp.totalHours}h
                    </span>
                    <div className="w-full max-w-[38px] h-28 bg-slate-950 border border-slate-800/80 rounded-t-lg overflow-hidden flex flex-col-reverse">
                      {subjectsOrder.map((sId) => {
                        const h = mp.bySubjectHours[sId];
                        if (h <= 0) return null;
                        const segPct = (h / monthMaxHours) * 100;
                        return (
                          <div
                            key={sId}
                            style={{
                              height: `${Math.max(4, segPct)}%`,
                              backgroundColor: SUBJECT_COLORS[sId],
                            }}
                            title={`${mp.label} ${SUBJECT_NAMES[sId]}: ${h}h`}
                          />
                        );
                      })}
                    </div>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {mp.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Legend */}
          <div className="flex items-center flex-wrap gap-4 pt-2 border-t border-slate-800 text-[11px] text-slate-300">
            {(['resident', 'liquor', 'bookkeeping', 'financial'] as SubjectId[]).map((id) => (
              <span key={id} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: SUBJECT_COLORS[id] }}
                />
                <span>{SUBJECT_NAMES[id]}</span>
              </span>
            ))}
          </div>
        </div>

        {/* 14-Day Trend Line & Past-Self Comparison */}
        <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-white">過去の自分との成長比較</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                直近14日間の学習強度トレンド・先週比・理論/計算の伸び
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-lime-400 tabular-nums whitespace-nowrap">
              今週 {series.thisWeekHours}h
            </span>
          </div>

          {/* SVG Smooth Area Trend */}
          <div className="w-full overflow-hidden rounded-xl bg-slate-950/70 border border-slate-800/80 p-2">
            <svg
              viewBox={`0 0 ${trendChart.width} ${trendChart.height}`}
              className="w-full h-32"
              role="img"
              aria-label="直近14日間の学習時間推移グラフ"
            >
              <defs>
                <linearGradient id="fitPulseArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#A3E635" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#A3E635" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="16" y1="30" x2="544" y2="30" stroke="#1E293B" strokeDasharray="3 3" />
              <line x1="16" y1="75" x2="544" y2="75" stroke="#1E293B" strokeDasharray="3 3" />
              <line x1="16" y1="116" x2="544" y2="116" stroke="#1E293B" />

              {trendChart.areaPath && <path d={trendChart.areaPath} fill="url(#fitPulseArea)" />}
              {trendChart.linePath && (
                <path
                  d={trendChart.linePath}
                  fill="none"
                  stroke="#A3E635"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {trendChart.coords.map((pt) => (
                <circle
                  key={pt.date}
                  cx={pt.x}
                  cy={pt.y}
                  r={pt.totalMinutes > 0 ? 3.5 : 2}
                  fill={pt.totalMinutes > 0 ? '#A3E635' : '#334155'}
                />
              ))}
            </svg>
          </div>

          {/* Past-Self Comparison Metrics Grid */}
          <div className="grid grid-cols-3 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">先週比 (学習時間)</div>
              <div className="flex items-center gap-1 mt-1 font-mono text-base font-extrabold tabular-nums">
                {series.weekDeltaHours >= 0 ? (
                  <>
                    <ArrowUpRight className="w-4 h-4 text-lime-400 shrink-0" />
                    <span className="text-lime-400">+{series.weekDeltaHours}h</span>
                  </>
                ) : (
                  <>
                    <ArrowDownRight className="w-4 h-4 text-rose-400 shrink-0" />
                    <span className="text-rose-400">{series.weekDeltaHours}h</span>
                  </>
                )}
              </div>
              <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                先週 {series.prevWeekHours}h
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">理論再現スコア</div>
              <div className="font-mono text-base font-extrabold text-white mt-1 tabular-nums">
                {series.latestAvgTheoryScore !== null ? `${series.latestAvgTheoryScore}点` : '未計測'}
              </div>
              <div className="text-[10px] font-mono tabular-nums">
                {series.theoryScoreDelta !== null ? (
                  <span className={series.theoryScoreDelta >= 0 ? 'text-lime-400' : 'text-rose-400'}>
                    初期比 {series.theoryScoreDelta >= 0 ? `+${series.theoryScoreDelta}` : series.theoryScoreDelta}点
                  </span>
                ) : (
                  <span className="text-slate-500">2回以上で比較</span>
                )}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-[11px] text-slate-400">計算平均短縮</div>
              <div className="font-mono text-base font-extrabold text-cyan-400 mt-1 tabular-nums">
                {series.avgSpeedupSeconds > 0 ? `-${series.avgSpeedupSeconds}秒` : '計測待ち'}
              </div>
              <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                初回 vs 最速PR
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2.5: Muscle+ Intellectual Adventure OS (7 KPIs + 5 Abilities + 4-Subject Weak Extraction) */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white">
              Muscle+ 知的冒険成長ボード（過去の自分 vs 最新 · 5能力 · 全4科目弱点抽出）
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              記憶量ではなく「観察・識別・検索・判断・実行」と初期記録からの成長幅を定量評価します（記録のない数値は推測しません）。
            </p>
          </div>
          <span className="font-mono text-xs text-lime-400 font-bold tabular-nums whitespace-nowrap">
            再発記録 {totalAdventureMistakeCount}件分析済
          </span>
        </div>

        {/* 7-KPI Table (Past Self vs Latest) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {adventureSnapshot.kpis.map((kpi) => {
            const deltaColor =
              kpi.isImproved === null
                ? 'text-slate-500'
                : kpi.isImproved
                ? 'text-lime-400'
                : 'text-rose-400';
            return (
              <div
                key={kpi.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
              >
                <div className="text-[11px] font-bold text-slate-400 truncate">{kpi.label}</div>
                <div className="font-mono text-lg font-black text-white tabular-nums">
                  {kpi.latestText}
                </div>
                <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                  <span className="text-slate-500">初期 {kpi.baselineText}</span>
                  <span className={`font-bold ${deltaColor}`}>{kpi.deltaText}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* 5 Abilities Bar Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {adventureSnapshot.abilities.map((ab) => {
            const meta = ABILITY_META[ab.id];
            return (
              <div
                key={ab.id}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-white">{ab.label}</span>
                  <span
                    className="font-mono text-sm font-black tabular-nums"
                    style={{ color: meta.accentColor }}
                  >
                    {ab.score !== null ? `${ab.score}点` : '未計測'}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${ab.score !== null ? ab.score : 0}%`,
                      backgroundColor: meta.accentColor,
                    }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 leading-snug">
                  {ab.sampleCount > 0 ? `${ab.subLabel} · ${ab.sampleCount}件計測` : ab.hint}
                </div>
              </div>
            );
          })}
        </div>

        {/* 4-Subject Auto-Extracted Priority Weak Topics */}
        {adventureSnapshot.weakTopics.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-200">
                全4科目 自動抽出・最優先弱点アクション（再発率・誤答原因・速度遅延スコア順）
              </span>
              <span className="font-mono text-slate-400 tabular-nums">
                {adventureSnapshot.weakTopics.length}件抽出
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {adventureSnapshot.weakTopics.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <span
                        className="font-bold"
                        style={{ color: SUBJECT_COLORS[item.subjectId] || '#F59E0B' }}
                      >
                        {getSubjectShortLabel(item.subjectId)}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-rose-300 font-semibold truncate">
                        {item.reasonBadges.join(' · ') || item.recommendedAction}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm font-bold text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                      {item.accuracyPercent !== null ? `正答/再現 ${item.accuracyPercent}%` : '未計測'}
                      {item.relapseRatePercent !== null ? ` · 再発率 ${item.relapseRatePercent}%` : ''}
                      {item.avgSeconds !== null ? ` · 平均 ${item.avgSeconds}秒` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (item.kind === 'theory') {
                        onJumpToTheory(item.targetId, 2);
                      } else if (item.kind === 'calc') {
                        onJumpToCalculation(item.targetId);
                      } else {
                        onJumpToAnki();
                      }
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-slate-950" />
                    <span>即演習</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Row 3: Calculation Performance, 8-Cause Mistake Breakdown & Auto-Extracted Weak Problems */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Timer className="w-4 h-4 text-cyan-400" />
              <span>8大失点原因の内訳 & 計算スピード診断</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              計算・Anki・理論の誤答記録を8大失点原因で集計し、今すぐ反復すべき計算問題も併せて抽出します。
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono tabular-nums text-right">
            <div>
              <div className="text-[10px] text-slate-400">全体正答率</div>
              <div className="text-base font-extrabold text-white">{calcDiag.accuracyPercent}%</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">時間内完了率</div>
              <div className="text-base font-extrabold text-lime-400">
                {calcDiag.onTimeRatePercent !== null ? `${calcDiag.onTimeRatePercent}%` : '未計測'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">平均解答時間</div>
              <div className="text-base font-extrabold text-cyan-400">
                {calcDiag.avgSolveSeconds > 0 ? formatSeconds(calcDiag.avgSolveSeconds) : '--'}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">平均目標差</div>
              <div
                className={`text-base font-extrabold ${
                  calcDiag.avgTargetGapSeconds <= 0 ? 'text-lime-400' : 'text-rose-400'
                }`}
              >
                {calcDiag.totalAttempts === 0
                  ? '--'
                  : calcDiag.avgTargetGapSeconds <= 0
                  ? `${calcDiag.avgTargetGapSeconds}秒`
                  : `+${calcDiag.avgTargetGapSeconds}秒`}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* 8-Cause Mistake Breakdown (Calc + Anki + Theory Combined) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">8大失点原因の割合（全モジュール合算）</span>
              <span className="font-mono text-slate-400 tabular-nums">
                計 {totalAdventureMistakeCount || totalErrorCount}件
              </span>
            </div>
            <div className="space-y-2">
              {MISTAKE_CAUSE_LIST.map((cause) => {
                const count = adventureSnapshot.causeCounts[cause.id] || 0;
                const denom = totalAdventureMistakeCount > 0 ? totalAdventureMistakeCount : totalErrorCount;
                const pct = denom > 0 ? Math.round((count / denom) * 100) : 0;
                return (
                  <div key={cause.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{cause.label}</span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        {count}件 ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: cause.barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Auto-Extracted Weak Problems */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">自動抽出された優先反復リスト</span>
              <span className="text-slate-400 font-mono tabular-nums">
                {calcDiag.weakItems.length}件抽出
              </span>
            </div>

            {calcDiag.weakItems.length === 0 ? (
              <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
                <p className="text-xs text-slate-400">
                  すべての計算問題が目標タイム内・高正答率で安定しています。
                </p>
                <button
                  type="button"
                  onClick={() => onJumpToCalculation()}
                  className="px-3.5 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold cursor-pointer"
                >
                  計算タイムアタックへ
                </button>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {calcDiag.weakItems.map((item) => (
                  <div
                    key={item.calcId}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          className="font-bold"
                          style={{ color: SUBJECT_COLORS[item.subjectId] }}
                        >
                          {SUBJECT_NAMES[item.subjectId]}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="text-rose-400 font-medium truncate">
                          {item.reasonLabel}
                        </span>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white truncate mt-0.5">
                        {item.title}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToCalculation(item.calcId)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>即演習</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Row 4: Muscle+ Personal Records (PR) & Achievements */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Personal Records (自己ベスト) & 実績バッジ</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              実際の学習ログ・暗記進捗・計算タイムから自動認定されるMuscle+マイルストーン
            </p>
          </div>
          <div className="font-mono text-xs text-lime-400 font-bold tabular-nums">
            解除 {gamification.achievements.filter((a) => a.unlocked).length} /{' '}
            {gamification.achievements.length}
          </div>
        </div>

        {/* 4-column Personal Records */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {gamification.personalRecords.map((pr) => (
            <div
              key={pr.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
            >
              <div className="text-[11px] text-slate-400">{pr.label}</div>
              <div
                className="font-mono text-xl font-black tabular-nums"
                style={{ color: pr.accentColor }}
              >
                {pr.valueText}
              </div>
              <div className="text-[11px] text-slate-500 font-mono tabular-nums">{pr.subText}</div>
            </div>
          ))}
        </div>

        {/* Achievements Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {gamification.achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-3.5 rounded-xl border space-y-2 transition ${
                ach.unlocked
                  ? 'bg-slate-950 border-slate-700'
                  : 'bg-slate-950/40 border-slate-800/70 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: ach.unlocked ? `${ach.accentColor}20` : '#0F172A',
                    color: ach.unlocked ? ach.accentColor : '#64748B',
                    border: `1px solid ${ach.unlocked ? `${ach.accentColor}50` : '#1E293B'}`,
                  }}
                >
                  {ach.unlocked ? <Award className="w-4 h-4" /> : <Lock className="w-3.5 h-3.5" />}
                </div>
                <span className="font-mono text-[11px] font-bold text-slate-300 tabular-nums">
                  {ach.progressText}
                </span>
              </div>

              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  <span>{ach.title}</span>
                  {ach.unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-lime-400 shrink-0" />}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{ach.description}</p>
              </div>

              <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${ach.progressPercent}%`,
                    backgroundColor: ach.unlocked ? ach.accentColor : '#475569',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 5: AI Trainer Diagnosis & Next-Day Auto Menu Generator */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <Bot className="w-4 h-4 text-violet-400" />
              <span>AIトレーナー弱点分析 & 翌日メニュー自動生成</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              住民税の❌柱・酒税法のLv.1論点・簿記論の演習不足を総合診断し、明日のメニューを自動作成します。
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAIAnalysis}
            disabled={isAnalyzingAI}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer transition whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${isAnalyzingAI ? 'animate-spin' : ''}`} />
            <span>{isAnalyzingAI ? 'AI履歴分析中...' : 'AI分析＆翌日メニュー生成'}</span>
          </button>
        </div>

        {aiError && (
          <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{aiError}</span>
          </div>
        )}

        {!aiResult ? (
          <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center space-y-2">
            <p className="text-xs text-slate-300">
              上のボタンを押すと、全科目の学習履歴をAIが分析し、翌日の最優先学習プランを提示します。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Diagnosis Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="text-xs font-bold text-violet-300">{aiResult.paceVerdict}</div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                  {aiResult.overallStatus}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5 text-xs">
                <div className="font-bold text-slate-200">科目別フォーカス診断</div>
                <div className="text-amber-300">
                  住民税: {aiResult.subjectInsights.residentWeakPillars.slice(0, 2).join(' / ') || '堅調'}
                </div>
                <div className="text-pink-300">
                  酒税法: {aiResult.subjectInsights.liquorUnmemorized.slice(0, 2).join(' / ') || '堅調'}
                </div>
                <div className="text-cyan-300 leading-snug">
                  簿記・財表: {aiResult.subjectInsights.bookkeepingAndFinancialNote}
                </div>
              </div>
            </div>

            {/* Tomorrow Generated Menu Items with 1-tap launch */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">生成された翌日の学習メニュー</span>
                <span className="text-slate-500 font-mono tabular-nums">
                  更新: {aiResult.generatedAt}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {aiResult.tomorrowMenu.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <span className="text-slate-300 font-bold">{item.timeSlot}</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span style={{ color: SUBJECT_COLORS[item.subjectId] || '#F59E0B' }}>
                          {SUBJECT_NAMES[item.subjectId] || item.subjectId}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span className="text-slate-400 tabular-nums">{item.targetMinutes}分</span>
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-white truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 line-clamp-1">{item.reason}</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLaunchMenuAction(item)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      <span>開始</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
