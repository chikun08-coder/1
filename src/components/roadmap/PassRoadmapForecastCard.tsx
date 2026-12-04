import React, { useState } from 'react';
import {
  CalendarClock,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Play,
  Target,
} from 'lucide-react';
import {
  ForecastHealthStatus,
  ForecastScenarioMode,
  PassRoadmapForecastResult,
  SubjectPassForecast,
  formatForecastDateJa,
  formatMarginDaysJa,
} from '../../utils/roadmapForecast';

interface PassRoadmapForecastCardProps {
  forecast: PassRoadmapForecastResult;
  scenario: ForecastScenarioMode;
  onChangeScenario: (mode: ForecastScenarioMode) => void;
  onJumpToTheory: (theoryId?: string, level?: number) => void;
  onJumpToCalculation: (calcId?: string) => void;
  onJumpToAnki: () => void;
  onOpenQuickLog?: () => void;
  variant?: 'dashboard' | 'roadmap';
  showSubjectsMatrix?: boolean;
}

const SCENARIO_OPTIONS: Array<{ id: ForecastScenarioMode; label: string }> = [
  { id: 'composite', label: '複合バランス' },
  { id: 'actual14d', label: '直近14日実績' },
  { id: 'plan', label: '月別計画準拠' },
  { id: 'strict_mastery', label: '習熟度厳格（時間除外）' },
];

function getStatusTextClass(status: ForecastHealthStatus): string {
  switch (status) {
    case 'completed':
    case 'ahead':
      return 'text-lime-400';
    case 'on_track':
      return 'text-emerald-400';
    case 'behind':
      return 'text-rose-400';
    case 'no_recent_data':
    default:
      return 'text-amber-400';
  }
}

function getStatusStrokeColor(status: ForecastHealthStatus): string {
  switch (status) {
    case 'completed':
    case 'ahead':
      return '#A3E635';
    case 'on_track':
      return '#10B981';
    case 'behind':
      return '#F43F5E';
    case 'no_recent_data':
    default:
      return '#F59E0B';
  }
}

export const PassRoadmapForecastCard: React.FC<PassRoadmapForecastCardProps> = ({
  forecast,
  scenario,
  onChangeScenario,
  onJumpToTheory,
  onJumpToCalculation,
  onJumpToAnki,
  onOpenQuickLog,
  variant = 'dashboard',
  showSubjectsMatrix = true,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { overall, subjects } = forecast;
  const isStrictMode = scenario === 'strict_mastery' || overall.unitLabel === '%';
  const unit = overall.unitLabel;

  // Build SVG coordinate geometry for trajectory chart
  const pts = overall.trajectoryPoints;
  const chartW = 580;
  const chartH = 152;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const usableW = chartW - padL - padR;
  const usableH = chartH - padT - padB;
  const maxVal = Math.max(
    overall.targetTotalHours,
    ...pts.map((p) => Math.max(p.projectedHours ?? 0, p.planHours ?? 0))
  );
  const yTicks = isStrictMode ? [0, 50, 100] : [0, 450, 900];

  const coords = pts.map((pt, i) => {
    const x = padL + (i / Math.max(1, pts.length - 1)) * usableW;
    const projY =
      pt.projectedHours !== null
        ? padT + usableH - (pt.projectedHours / maxVal) * usableH
        : null;
    const planY =
      pt.planHours !== null
        ? padT + usableH - (pt.planHours / maxVal) * usableH
        : null;
    return { ...pt, x, projY, planY, idx: i };
  });

  const planLinePath = coords
    .filter((c) => c.planY !== null)
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${(c.planY as number).toFixed(1)}`)
    .join(' ');

  const projPoints = coords.filter((c) => c.projY !== null);
  const projLinePath = projPoints
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${(c.projY as number).toFixed(1)}`)
    .join(' ');
  const projAreaPath =
    projPoints.length > 1
      ? `${projLinePath} L ${projPoints[projPoints.length - 1].x.toFixed(1)} ${(padT + usableH).toFixed(1)} L ${projPoints[0].x.toFixed(1)} ${(padT + usableH).toFixed(1)} Z`
      : '';

  const goalRefY = padT + usableH - (overall.targetTotalHours / maxVal) * usableH;
  const activeCoord =
    hoveredIdx !== null && coords[hoveredIdx]
      ? coords[hoveredIdx]
      : coords[coords.length - 1] || null;
  const lineStrokeColor = getStatusStrokeColor(overall.status);

  const handleSubjectAction = (sub: SubjectPassForecast) => {
    if (sub.bottleneck === 'calc') {
      onJumpToCalculation(sub.recommendedTargetId);
      return;
    }
    if (sub.bottleneck === 'theory') {
      if (sub.recommendedTargetId) {
        onJumpToTheory(sub.recommendedTargetId, 2);
      } else {
        onJumpToAnki();
      }
      return;
    }
    if (sub.hasTheoryTrack && (sub.theoryReadinessPct ?? 100) < 90) {
      if (sub.recommendedTargetId) {
        onJumpToTheory(sub.recommendedTargetId, 2);
      } else {
        onJumpToAnki();
      }
      return;
    }
    onJumpToCalculation(sub.recommendedTargetId);
  };

  const priorityDrillSubject =
    subjects.find((s) => s.status !== 'completed') ?? subjects[0];

  const headerSubtitle = isStrictMode
    ? '学習時間を一切評価せず、理論（◎柱＆Lv.4+再現率95%）と計算（目標時間内2連続○ 90%）の直近30日実力伸長のみで合格到達日を厳格算出。'
    : scenario === 'actual14d'
    ? '直近14日間の実測ペースのみに、理論◎再現・計算目標時間クリア率を統合して算出。'
    : scenario === 'plan'
    ? '月別マイルストーン計画ペースに、理論◎再現・計算目標時間クリア率を統合して算出。'
    : '直近14日実績（60%）と月別マイルストーン計画（40%）の複合ペースに、理論◎再現・計算目標時間クリア率を統合して算出。';

  return (
    <section className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
      {/* Header Row with Scenario Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400">
            <Target className="w-3.5 h-3.5 text-lime-400 shrink-0" />
            <span>PASS ROADMAP FORECAST</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span>本試験 {formatForecastDateJa(overall.examDateStr)}（残 {overall.daysUntilExam}日）</span>
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
            {isStrictMode
              ? '合格ロードマップ予測モデル（習熟度厳格 · 時間評価0%）'
              : variant === 'roadmap'
              ? '合格ロードマップ予測モデル（900h軌跡 × 4科目別予測）'
              : '合格ロードマップ予測モデル（900h達成予測 · 4科目合格水準到達日）'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{headerSubtitle}</p>
        </div>

        {/* Scenario Mode Segmented Switcher */}
        <div
          className="flex items-center flex-wrap gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 self-start xl:self-auto shrink-0"
          role="group"
          aria-label="予測ペース基準の切り替え"
        >
          {SCENARIO_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeScenario(opt.id)}
              className={`min-h-[34px] px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap ${
                scenario === opt.id
                  ? opt.id === 'strict_mastery'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-lime-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Zero-Data / Insufficient Recent Pace Guardrail */}
      {isStrictMode && !overall.hasRecentMasteryData && overall.status !== 'completed' && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold text-amber-300">
                直近30日間の理論再現合格・計算時間内完答が 0件のため、到達日は「計測待ち」です
              </div>
              <p className="text-slate-400">
                習熟度厳格モデルでは学習時間の消化を一切評価しません。理論の柱を「◎」に更新するか、計算問題を目標時間内で完答すると直近30日の実力伸長から到達予測を算出します。
              </p>
            </div>
          </div>
          {priorityDrillSubject && (
            <button
              type="button"
              onClick={() => handleSubjectAction(priorityDrillSubject)}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {priorityDrillSubject.subjectName}を鍛える
            </button>
          )}
        </div>
      )}

      {!isStrictMode && !overall.hasRecentActualData && overall.remainingHours > 0 && (
        <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="font-bold text-amber-300">
                直近14日間の学習時間記録が 0h のため、実測ペースは「計測待ち」です
              </div>
              <p className="text-slate-400">
                記録のない数値を推測せず、{scenario === 'actual14d' ? '到達日は計測待ち' : '月別計画基準の参考日'}を表示しています。1回でも演習・学習を記録すると実測予測へ自動更新されます。
              </p>
            </div>
          </div>
          {onOpenQuickLog && (
            <button
              type="button"
              onClick={onOpenQuickLog}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer"
            >
              学習を記録する
            </button>
          )}
        </div>
      )}

      {/* Top Row: Composite or Strict Summary + Trajectory SVG Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Hero Metrics */}
        <div className="lg:col-span-5 p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>
                  {isStrictMode ? (
                    '全4科目 合格習熟到達予測日（時間除外）'
                  ) : (
                    <>
                      900時間 到達予測日
                      {!overall.hasRecentActualData && scenario === 'composite' && overall.remainingHours > 0
                        ? '（計画参考）'
                        : ''}
                    </>
                  )}
                </span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-black text-white tabular-nums mt-1">
                {overall.status === 'completed'
                  ? isStrictMode
                    ? '全4科目 合格圏'
                    : '900h 達成済'
                  : formatForecastDateJa(overall.predictedDate)}
              </div>
            </div>

            <div className="text-right font-mono tabular-nums shrink-0">
              <div className="text-[10px] text-slate-500">本試験日比</div>
              <div className={`text-sm font-extrabold mt-0.5 ${getStatusTextClass(overall.status)}`}>
                {overall.status === 'completed'
                  ? '完遂'
                  : formatMarginDaysJa(overall.examMarginDays)}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          {isStrictMode ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-400">
                  4科目厳格習熟 <strong className="text-white">{overall.strictReadinessPct}%</strong> / 100%
                </span>
                <span className="text-cyan-400 font-bold">
                  合格基準達成 {overall.strictReadySubjectCount}/4科目
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${overall.strictReadinessPct}%`,
                    backgroundColor: lineStrokeColor,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-400">
                  累計 <strong className="text-white">{overall.currentTotalHours}h</strong> / 900h
                </span>
                <span className="text-cyan-400 font-bold">
                  残 {overall.remainingHours}h ({overall.progressPct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${overall.progressPct}%`,
                    backgroundColor: lineStrokeColor,
                  }}
                />
              </div>
            </div>
          )}

          {/* 4-cell Compact Breakdown */}
          {isStrictMode ? (
            <div className="grid grid-cols-2 gap-2.5 pt-1 font-mono tabular-nums">
              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">直近30日 習熟伸長</div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  +{overall.strict30dVelocityPctPerDay.toFixed(2)}%/日
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    overall.dailyPaceGapToRequired >= 0 ? 'text-lime-400' : 'text-rose-400'
                  }`}
                >
                  必達比 {overall.dailyPaceGapToRequired >= 0 ? '+' : ''}
                  {overall.dailyPaceGapToRequired.toFixed(2)}%
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">試験必達伸長ライン</div>
                <div className="text-sm font-extrabold text-amber-300 mt-0.5">
                  +{overall.requiredDailyToExam.toFixed(2)}%/日
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  週換算 +{(overall.requiredDailyToExam * 7).toFixed(1)}%/週
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">理論厳格 (◎＆Lv.4+)</div>
                <div className="text-sm font-extrabold text-cyan-400 mt-0.5">
                  未◎柱 {overall.strictTheoryRemainingPillars}本
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Lv.4未満 {overall.strictTheoryBelowLv4Count}題
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">計算厳格 (2連続時間内○)</div>
                <div className="text-sm font-extrabold text-slate-200 mt-0.5">
                  {overall.strictCalcMasteredCount}/{overall.strictCalcTotalCount}題
                </div>
                <div className="text-[10px] text-amber-400 mt-0.5">
                  時間評価 完全に除外
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 pt-1 font-mono tabular-nums">
              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">採用予測ペース</div>
                <div className="text-sm font-extrabold text-white mt-0.5">
                  {overall.scenarioDailyHours.toFixed(2)}h/日
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    overall.dailyPaceGapToRequired >= 0 ? 'text-lime-400' : 'text-rose-400'
                  }`}
                >
                  必達比 {overall.dailyPaceGapToRequired >= 0 ? '+' : ''}
                  {overall.dailyPaceGapToRequired.toFixed(2)}h
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">本試験必達ライン</div>
                <div className="text-sm font-extrabold text-amber-300 mt-0.5">
                  {overall.requiredDailyToExam.toFixed(2)}h/日
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  週換算 {(overall.requiredDailyToExam * 7).toFixed(1)}h/週
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">直近14日実績ペース</div>
                <div className="text-sm font-extrabold text-cyan-400 mt-0.5">
                  {overall.hasRecentActualData ? `${overall.actual14dDailyHours.toFixed(2)}h/日` : '0.00h/日'}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  14日計 {overall.actual14dTotalHours}h
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-[#0F172A] border border-slate-800/80">
                <div className="text-[10px] text-slate-400 font-sans">月別計画ペース</div>
                <div className="text-sm font-extrabold text-slate-200 mt-0.5">
                  {overall.planDailyHours.toFixed(2)}h/日
                </div>
                <div
                  className={`text-[10px] mt-0.5 ${
                    overall.currentMonthPlanGapHours >= 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  今月計画比 {overall.currentMonthPlanGapHours >= 0 ? '+' : ''}
                  {overall.currentMonthPlanGapHours}h
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Interactive Trajectory SVG Chart */}
        <div className="lg:col-span-7 p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                <span>
                  {isStrictMode
                    ? '習熟度100% 到達軌跡シミュレーション（時間除外）'
                    : '900時間 到達軌跡シミュレーション'}
                </span>
              </div>
              <div className="flex items-center flex-wrap gap-3 text-[11px] text-slate-400 mt-1">
                <span className="flex items-center gap-1.5">
                  <span
                    className="w-3 h-0.5 inline-block"
                    style={{ backgroundColor: lineStrokeColor }}
                  />
                  <span>予測推移</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dashed border-amber-400 inline-block" />
                  <span>{isStrictMode ? '試験日必達ライン' : '月別計画ライン'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t border-dotted border-cyan-400 inline-block" />
                  <span>{isStrictMode ? '100%合格基準' : '900h目標'}</span>
                </span>
              </div>
            </div>

            {activeCoord && (
              <div className="font-mono text-[11px] text-slate-300 tabular-nums bg-[#0F172A] px-2.5 py-1.5 rounded-lg border border-slate-800 self-start sm:self-auto">
                <span className="text-slate-400">{activeCoord.label}</span>
                <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                <span className="font-bold text-white">
                  予測 {activeCoord.projectedHours ?? '--'}{unit}
                </span>
                <span className="text-slate-600 mx-1.5" aria-hidden="true">/</span>
                <span className="text-amber-300">
                  {isStrictMode ? '必達' : '計画'} {activeCoord.planHours ?? '--'}{unit}
                </span>
              </div>
            )}
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label={isStrictMode ? '習熟度厳格到達軌跡チャート' : '900時間到達軌跡チャート'}
            >
              <defs>
                <linearGradient id="roadmapForecastGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={lineStrokeColor} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={lineStrokeColor} stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Y-axis horizontal grid ticks */}
              {yTicks.map((val) => {
                const y = padT + usableH - (val / maxVal) * usableH;
                const isTarget = val === overall.targetTotalHours;
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      stroke={isTarget ? '#22D3EE' : '#1E293B'}
                      strokeWidth={isTarget ? '1.2' : '1'}
                      strokeDasharray={isTarget ? '3 3' : undefined}
                      opacity={isTarget ? 0.7 : 0.9}
                    />
                    <text
                      x={padL - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 text-[9px] font-mono tabular-nums"
                    >
                      {val}{unit}
                    </text>
                  </g>
                );
              })}

              {/* Explicit target reference line */}
              <line
                x1={padL}
                y1={goalRefY}
                x2={chartW - padR}
                y2={goalRefY}
                stroke="#22D3EE"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.55"
              />

              {/* Plan / Required Dashed Curve */}
              {planLinePath && (
                <path
                  d={planLinePath}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                />
              )}

              {/* Scenario Forecast Area & Line */}
              {projAreaPath && (
                <path d={projAreaPath} fill="url(#roadmapForecastGrad)" />
              )}
              {projLinePath && (
                <path
                  d={projLinePath}
                  fill="none"
                  stroke={lineStrokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Data Points + Hover Columns + X-axis Month Labels */}
              {coords.map((pt) => {
                const isSelected = activeCoord?.key === pt.key;
                return (
                  <g key={pt.key}>
                    {isSelected && (
                      <line
                        x1={pt.x}
                        y1={padT}
                        x2={pt.x}
                        y2={padT + usableH}
                        stroke="#475569"
                        strokeWidth="1"
                        strokeDasharray="2 2"
                      />
                    )}
                    {pt.planY !== null && (
                      <circle
                        cx={pt.x}
                        cy={pt.planY}
                        r={isSelected ? 3.5 : 2.5}
                        fill="#F59E0B"
                      />
                    )}
                    {pt.projY !== null && (
                      <circle
                        cx={pt.x}
                        cy={pt.projY}
                        r={isSelected ? 4.5 : 3}
                        fill={lineStrokeColor}
                        stroke="#0F172A"
                        strokeWidth="1.5"
                      />
                    )}
                    <text
                      x={pt.x}
                      y={chartH - 6}
                      textAnchor="middle"
                      className={`text-[9px] font-mono ${
                        isSelected ? 'fill-white font-bold' : 'fill-slate-500'
                      }`}
                    >
                      {pt.label}
                    </text>
                    {/* Wide invisible hit target for instant hover/tap */}
                    <rect
                      x={pt.x - Math.max(14, usableW / Math.max(2, coords.length) / 2)}
                      y={0}
                      width={Math.max(28, usableW / Math.max(2, coords.length))}
                      height={chartH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(pt.idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(pt.idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Row: 4-Subject Pass-Readiness Forecast Grid (Single-Elevation Rows) */}
      {showSubjectsMatrix && (
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
          <span className="font-bold text-slate-200">
            {isStrictMode
              ? '4科目別 厳格合格予測日（学習時間 0%評価 · 理論95%以上 × 計算90%以上）'
              : '4科目別 合格水準達成予測日（時間消化 × 理論◎・再現Lv × 計算正答率・目標時間）'}
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            {isStrictMode
              ? '◎柱＋Lv.4以上再現 · 計算目標時間内2連続○のみで判定'
              : 'クリティカルパス（時間と習熟のうち遅い方）で判定'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {subjects.map((sub) => {
            const marginClass = getStatusTextClass(sub.status);
            return (
              <div
                key={sub.subjectId}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
              >
                {/* Row 1: Subject Title + Pass-Readiness Date */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span className="text-sm font-extrabold text-white">
                        {sub.subjectName}
                      </span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="font-mono text-xs text-slate-300 tabular-nums">
                        {isStrictMode
                          ? `厳格習熟 ${sub.overallReadinessPct}%`
                          : `${sub.currentHours}/${sub.targetHours}h (${sub.hoursProgressPct}%)`}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                      {isStrictMode ? (
                        <>
                          時間考慮なし
                          <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                          {sub.hasTheoryTrack && sub.theoryTotalCount > 0
                            ? `理論Lv.4+ ${sub.theoryLv4PlusCount}/${sub.theoryTotalCount}`
                            : sub.hasTheoryTrack
                            ? `長期Anki ${sub.ankiRetainedCount}/${sub.ankiTotalCount}`
                            : '理論なし'}
                          <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                          計算2連続○ {sub.calcStrictMasteredCount}/{sub.calcTotalCount}
                        </>
                      ) : (
                        <>
                          時間消化予測: {formatForecastDateJa(sub.hoursForecastDate)}
                          <span className="text-slate-600 mx-1.5" aria-hidden="true">·</span>
                          ペース {sub.scenarioDailyHours.toFixed(2)}h/日
                        </>
                      )}
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-[10px] text-slate-500">
                      {isStrictMode ? '厳格合格予測' : '合格水準予測'}
                    </div>
                    <div className="text-sm sm:text-base font-black text-white">
                      {sub.status === 'completed'
                        ? '達成済'
                        : formatForecastDateJa(sub.passForecastDate)}
                    </div>
                    <div className={`text-[10px] font-bold ${marginClass}`}>
                      {sub.status === 'completed'
                        ? '合格水準到達'
                        : formatMarginDaysJa(sub.examMarginDays)}
                    </div>
                  </div>
                </div>

                {/* Row 2: Unified Readiness Bar & Sub-Dimension Readouts */}
                <div className="space-y-1.5">
                  <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${sub.overallReadinessPct}%`,
                        backgroundColor: sub.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-300">
                    <span>
                      {isStrictMode ? '厳格習熟' : '総合習熟'}{' '}
                      <strong className="text-white">{sub.overallReadinessPct}%</strong>
                    </span>
                    <span className="text-slate-600" aria-hidden="true">/</span>
                    <span>
                      理論・暗記:{' '}
                      {sub.hasTheoryTrack ? (
                        sub.theoryPillarsTotal > 0 ? (
                          <strong className="text-cyan-300">
                            {isStrictMode
                              ? `◎${sub.theoryMasteredPct ?? 0}% · Lv.4+ ${sub.theoryLv4PlusCount}/${sub.theoryTotalCount}`
                              : `◎${sub.theoryMasteredPct ?? 0}% (Lv.${sub.theoryAvgStage ?? 1})`}
                          </strong>
                        ) : (
                          <strong className="text-cyan-300">
                            {isStrictMode ? '長期Anki' : 'Anki'} {sub.ankiRetainedCount}/{sub.ankiTotalCount}
                          </strong>
                        )
                      ) : (
                        <span className="text-slate-500">計算特化科目</span>
                      )}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">/</span>
                    <span>
                      計算:{' '}
                      {sub.hasCalcTrack ? (
                        sub.calcAttemptedCount > 0 ? (
                          <strong className="text-amber-300">
                            {isStrictMode
                              ? `2連続○ ${sub.calcStrictMasteredCount}/${sub.calcTotalCount}題`
                              : `正答${sub.calcAccuracyPct ?? 0}% · 時間内${sub.calcInTimePct ?? 0}%`}
                          </strong>
                        ) : (
                          <span className="text-slate-400">未演習 ({sub.calcTotalCount}題)</span>
                        )
                      ) : (
                        <span className="text-slate-500">未登録</span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Row 3: Bottleneck + Direct 1-Tap Drill Action */}
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-800/80">
                  <div className="text-[11px] text-slate-400 truncate flex items-center gap-1.5">
                    {sub.bottleneck === 'none' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-lime-400 shrink-0" />
                    ) : (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{
                          backgroundColor:
                            sub.status === 'behind' ? '#F43F5E' : '#F59E0B',
                        }}
                      />
                    )}
                    <span className="truncate">
                      {sub.bottleneck === 'none' ? '完了: ' : '律速要因: '}
                      <strong className="text-slate-200 font-medium">{sub.bottleneckDetail}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSubjectAction(sub)}
                    className="min-h-[30px] px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-lime-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3 h-3 fill-lime-300" />
                    <span>{sub.recommendedActionLabel}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}
    </section>
  );
};
