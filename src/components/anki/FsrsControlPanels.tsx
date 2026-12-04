import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  RefreshCw,
  ShieldAlert,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { AnkiCard, AnkiReviewLog, FsrsSettings, SubjectId } from '../../types';
import {
  FSRS_MAX_RETENTION,
  FSRS_MIN_RETENTION,
  FSRS_OPTIMIZER_MIN_LOGS,
  FsrsDashboardMetrics,
  RETENTION_PRESETS,
  SUBJECT_LABELS_JA,
  estimateRetentionWorkloadMultiplier,
  exportReviewLogsToFsrsCsv,
  normalizeStepUnits,
  rescheduleCardsWithFsrsBackupSafe,
} from '../../utils/fsrsEngine';
import { StorageService } from '../../services/storage';

const SUBJECT_IDS: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];

interface FsrsDashboardPanelProps {
  metrics: FsrsDashboardMetrics;
  reviewLogs: AnkiReviewLog[];
  onFilterLeechCard?: (cardId: string) => void;
}

export const FsrsDashboardPanel: React.FC<FsrsDashboardPanelProps> = ({
  metrics,
  reviewLogs,
  onFilterLeechCard,
}) => {
  const [forecastRange, setForecastRange] = useState<'7d' | '30d'>('7d');

  const activeForecast = forecastRange === '7d' ? metrics.forecast7Days : metrics.forecast30Days;
  const maxForecastCount = Math.max(
    1,
    ...activeForecast.map((d) => d.projectedTotal)
  );
  const maxDiffCount = Math.max(1, ...metrics.overall.difficultyHistogram.map((b) => b.count));
  const maxIvlCount = Math.max(1, ...metrics.overall.intervalDistribution.map((b) => b.count));

  const totalRatings =
    metrics.overall.ratingDistribution.again +
    metrics.overall.ratingDistribution.hard +
    metrics.overall.ratingDistribution.good +
    metrics.overall.ratingDistribution.easy;

  return (
    <div className="space-y-4">
      {/* Today Status Grid */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            本日のFSRS-7 復習状況（JST基準）
          </h3>
          <span className="text-[11px] text-slate-400">
            期限前カード除外済: {metrics.today.futureExcluded}枚 / 本日完了: {metrics.today.completedToday}回（{metrics.today.totalMinutesToday}分）
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/25 p-2.5">
            <div className="text-[11px] text-rose-300 font-bold">期限超過</div>
            <div className="text-xl font-extrabold text-rose-200">{metrics.today.overdue}</div>
            <div className="text-[10px] text-rose-300/75">最優先消化</div>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/25 p-2.5">
            <div className="text-[11px] text-amber-300 font-bold">本日期限</div>
            <div className="text-xl font-extrabold text-amber-200">{metrics.today.dueToday}</div>
            <div className="text-[10px] text-amber-300/75">当日予定分</div>
          </div>
          <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/25 p-2.5">
            <div className="text-[11px] text-indigo-300 font-bold">学習ステップ</div>
            <div className="text-xl font-extrabold text-indigo-200">{metrics.today.learningDue}</div>
            <div className="text-[10px] text-indigo-300/75">
              待機中: {metrics.today.learningWaiting}枚
            </div>
          </div>
          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/25 p-2.5">
            <div className="text-[11px] text-cyan-300 font-bold">本日新規枠</div>
            <div className="text-xl font-extrabold text-cyan-200">{metrics.today.newAvailable}</div>
            <div className="text-[10px] text-cyan-300/75">本日投入済: {metrics.today.newUsedToday}枚</div>
          </div>
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/25 p-2.5">
            <div className="text-[11px] text-emerald-300 font-bold">FSRS予測 R</div>
            <div className="text-xl font-extrabold text-emerald-200">
              {metrics.overall.avgPredictedRetention !== null
                ? `${Math.round(metrics.overall.avgPredictedRetention * 100)}%`
                : '—'}
            </div>
            <div className="text-[10px] text-emerald-300/75">現在想起可能性平均</div>
          </div>
          <div className="rounded-lg border border-slate-700 bg-slate-950/60 p-2.5">
            <div className="text-[11px] text-slate-300 font-bold">実測正答率</div>
            <div className="text-xl font-extrabold text-slate-100">
              {metrics.overall.observedRecallRate !== null
                ? `${Math.round(metrics.overall.observedRecallRate * 100)}%`
                : '—'}
            </div>
            <div className="text-[10px] text-slate-400">
              履歴 {metrics.overall.observedLogCount}件（Again以外）
            </div>
          </div>
        </div>
      </div>

      {/* Subject Breakdown: Predicted R vs Observed Rate */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-emerald-400" />
            科目別 FSRS-7 定着指標（予測 R と実測値を明確に分離表示）
          </h3>
          <span className="text-[11px] text-slate-400">
            総有効カード {metrics.overall.totalActive}枚（未学習 {metrics.overall.newCount} / 学習 {metrics.overall.learningCount} / 復習 {metrics.overall.reviewCount} / 再学習 {metrics.overall.relearningCount}）
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {SUBJECT_IDS.map((subId) => {
            const st = metrics.bySubject[subId];
            return (
              <div key={subId} className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-100">{SUBJECT_LABELS_JA[subId]}</span>
                  <span className="text-[11px] font-mono text-amber-300">要復習 {st.dueNow}枚</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="text-slate-400">
                    全カード: <span className="text-slate-200 font-semibold">{st.total}</span>
                  </div>
                  <div className="text-slate-400">
                    未学習: <span className="text-cyan-300 font-semibold">{st.newCount}</span>
                  </div>
                  <div className="text-slate-400">
                    平均D: <span className="text-slate-200 font-semibold">{st.avgDifficulty ?? '—'}</span>
                  </div>
                  <div className="text-slate-400">
                    平均S: <span className="text-slate-200 font-semibold">{st.avgStability !== null ? `${st.avgStability}日` : '—'}</span>
                  </div>
                  <div className="text-slate-400">
                    予測R: <span className="text-emerald-300 font-semibold">{st.avgPredictedRetention !== null ? `${Math.round(st.avgPredictedRetention * 100)}%` : '—'}</span>
                  </div>
                  <div className="text-slate-400">
                    実測率: <span className="text-slate-100 font-semibold">{st.observedRecallRate !== null ? `${Math.round(st.observedRecallRate * 100)}%` : '未計測'}</span>
                  </div>
                </div>
                {st.leechCount > 0 && (
                  <div className="text-[10px] text-rose-300 pt-0.5">
                    定着難(Leech)候補: {st.leechCount}枚
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Difficulty & Interval & Rating Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <h4 className="text-xs font-bold text-slate-200 mb-3">難易度 D (Difficulty) 分布</h4>
          <div className="space-y-2">
            {metrics.overall.difficultyHistogram.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">{b.label}</span>
                  <span className="text-slate-200 font-mono">{b.count}枚</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-cyan-500/80 rounded-full"
                    style={{ width: `${Math.round((b.count / maxDiffCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
          <h4 className="text-xs font-bold text-slate-200 mb-3">復習間隔 (Interval) 分布</h4>
          <div className="space-y-2">
            {metrics.overall.intervalDistribution.map((b) => (
              <div key={b.label} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">{b.label}</span>
                  <span className="text-slate-200 font-mono">{b.count}枚</span>
                </div>
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500/80 rounded-full"
                    style={{ width: `${Math.round((b.count / maxIvlCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-200 mb-3">
              4段階評価割合（実測ログ {totalRatings}件）
            </h4>
            {totalRatings === 0 ? (
              <p className="text-xs text-slate-400">まだFSRS評価ログがありません。復習を実行すると記録が蓄積されます。</p>
            ) : (
              <div className="space-y-2">
                {(['again', 'hard', 'good', 'easy'] as const).map((r) => {
                  const cnt = metrics.overall.ratingDistribution[r];
                  const pct = Math.round((cnt / totalRatings) * 100);
                  const barColor =
                    r === 'again'
                      ? 'bg-rose-500'
                      : r === 'hard'
                      ? 'bg-amber-500'
                      : r === 'good'
                      ? 'bg-emerald-500'
                      : 'bg-cyan-500';
                  const label = r === 'again' ? 'Again' : r === 'hard' ? 'Hard' : r === 'good' ? 'Good' : 'Easy';
                  return (
                    <div key={r} className="space-y-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-slate-300 font-semibold">{label}</span>
                        <span className="text-slate-300 font-mono">{cnt}回 ({pct}%)</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div className={`h-full ${barColor} rounded-full`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="mt-3 pt-2 border-t border-slate-800 text-[10px] text-slate-400">
            記録済みの全履歴は削除・改変されない追記方式（Cram確認モードは除外）。
          </div>
        </div>
      </div>

      {/* Future Workload Forecast (7-day & 30-day) */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-400" />
              今後の復習負荷予測（推定シミュレーション）
            </h3>
            <p className="text-[11px] text-slate-400">
              既存の期日スケジュール + 新規投入分の波及試算（過去平均解答時間から所要時間を推計）
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setForecastRange('7d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                forecastRange === '7d'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              7日間予測
            </button>
            <button
              type="button"
              onClick={() => setForecastRange('30d')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                forecastRange === '30d'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-slate-950 text-slate-400 border-slate-800'
              }`}
            >
              30日間予測
            </button>
          </div>
        </div>

        {/* Bar chart */}
        <div className="flex items-end gap-1 h-28 pt-2 px-1 border-b border-slate-800 overflow-x-auto">
          {activeForecast.map((day) => {
            const totalH = Math.max(4, Math.round((day.projectedTotal / maxForecastCount) * 88));
            const existingH = Math.max(
              day.existingDue > 0 ? 3 : 0,
              Math.round((day.existingDue / maxForecastCount) * 88)
            );
            return (
              <div
                key={day.date}
                title={`${day.date}: 既存期日 ${day.existingDue}枚 / 推定合計 ${day.projectedTotal}枚 (約${day.estimatedMinutes}分)`}
                className="flex-1 min-w-[14px] flex flex-col items-center justify-end gap-1 group"
              >
                <div className="text-[9px] text-slate-400 font-mono hidden sm:block">
                  {forecastRange === '7d' ? day.projectedTotal : ''}
                </div>
                <div className="w-full max-w-[26px] rounded-t bg-amber-500/35 relative flex flex-col justify-end" style={{ height: `${totalH}px` }}>
                  <div
                    className="w-full rounded-t bg-cyan-500/80"
                    style={{ height: `${Math.min(totalH, existingH)}px` }}
                  />
                </div>
                {forecastRange === '7d' && (
                  <div className="text-[10px] text-slate-400 truncate">{day.label}</div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-cyan-500/80" /> 既存復習スケジュール分
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-500/45" /> 新規投入による推定増加分（※推定）
          </span>
        </div>

        {/* 7-day detail table */}
        {forecastRange === '7d' && (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-1.5 pr-2">日付</th>
                  <th className="py-1.5 px-2">既存期日</th>
                  <th className="py-1.5 px-2">推定合計</th>
                  <th className="py-1.5 px-2">住民</th>
                  <th className="py-1.5 px-2">酒税</th>
                  <th className="py-1.5 px-2">簿記</th>
                  <th className="py-1.5 px-2">財表</th>
                  <th className="py-1.5 pl-2">推定所要時間</th>
                </tr>
              </thead>
              <tbody>
                {metrics.forecast7Days.map((d) => (
                  <tr key={d.date} className="border-b border-slate-800/50 text-slate-200">
                    <td className="py-1.5 pr-2 font-semibold">{d.label} ({d.date.slice(5)})</td>
                    <td className="py-1.5 px-2 font-mono text-cyan-300">{d.existingDue}枚</td>
                    <td className="py-1.5 px-2 font-mono text-amber-300">{d.projectedTotal}枚</td>
                    <td className="py-1.5 px-2 font-mono">{d.bySubject.resident}</td>
                    <td className="py-1.5 px-2 font-mono">{d.bySubject.liquor}</td>
                    <td className="py-1.5 px-2 font-mono">{d.bySubject.bookkeeping}</td>
                    <td className="py-1.5 px-2 font-mono">{d.bySubject.financial}</td>
                    <td className="py-1.5 pl-2 font-mono text-slate-300">約{d.estimatedMinutes}分</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* New card sensitivity simulation */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          {metrics.newCardLoadSimulations.map((sim) => (
            <div key={sim.newPerDay} className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
              <div className="text-slate-400 text-[11px]">新規投入 {sim.newPerDay}枚/日 の場合 (30日平均推定)</div>
              <div className="font-bold text-slate-100 mt-0.5">
                {sim.avgDailyReviews30d}枚/日 <span className="text-slate-400 font-normal">(約{sim.estimatedMinutesPerDay}分/日)</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Leeches list */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            定着難カード（Leech：忘却4回以上 / D≧8.5かつ忘却2回以上）
          </h3>
          <span className="text-xs text-rose-300 font-bold">{metrics.overall.leeches.length}枚</span>
        </div>
        {metrics.overall.leeches.length === 0 ? (
          <p className="text-xs text-slate-400">現在、深刻な定着難カード（Leech）はありません。</p>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {metrics.overall.leeches.slice(0, 20).map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-rose-950/20 px-3 py-2 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-rose-300 font-semibold">
                    {SUBJECT_LABELS_JA[l.subjectId]} · {l.deckName}
                  </div>
                  <div className="text-slate-200 truncate">{l.front}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-mono text-rose-300">
                    忘却{l.lapses}回 {l.difficulty !== null ? `D:${l.difficulty}` : ''}
                  </span>
                  {onFilterLeechCard && (
                    <button
                      type="button"
                      onClick={() => onFilterLeechCard(l.id)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                    >
                      確認
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Logs Export */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-xs">
        <div>
          <div className="font-bold text-slate-200">追記型レビュー履歴ログ ({reviewLogs.length}件)</div>
          <div className="text-[11px] text-slate-400">
            FSRS Optimizer 互換CSV形式で全履歴を出力できます（Cram確認は除外）。
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            const csv = exportReviewLogsToFsrsCsv(reviewLogs);
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `zei_fit_fsrs_revlogs_${new Date().toISOString().slice(0, 10)}.csv`;
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="px-3 py-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/40 text-cyan-200 hover:bg-cyan-900/50 font-bold flex items-center gap-1.5 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          履歴CSV出力
        </button>
      </div>
    </div>
  );
};

interface FsrsSettingsPanelProps {
  settings: FsrsSettings;
  cards: AnkiCard[];
  reviewLogs: AnkiReviewLog[];
  overdueCount: number;
  onSaveSettings: (next: FsrsSettings) => void;
  onBulkRescheduleCards: (updatedCards: AnkiCard[], summary: string) => void;
}

export const FsrsSettingsPanel: React.FC<FsrsSettingsPanelProps> = ({
  settings,
  cards,
  reviewLogs,
  overdueCount,
  onSaveSettings,
  onBulkRescheduleCards,
}) => {
  const [draft, setDraft] = useState<FsrsSettings>(settings);
  const [activeSub, setActiveSub] = useState<SubjectId>('resident');
  const [stepsText, setStepsText] = useState<string>(
    settings.perSubject.resident.learningSteps.join(', ')
  );
  const [relearnText, setRelearnText] = useState<string>(
    settings.perSubject.resident.relearningSteps.join(', ')
  );
  const [rescheduleConfirmChecked, setRescheduleConfirmChecked] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const switchSubject = (subId: SubjectId) => {
    setActiveSub(subId);
    setStepsText(draft.perSubject[subId].learningSteps.join(', '));
    setRelearnText(draft.perSubject[subId].relearningSteps.join(', '));
  };

  const curSubCfg = draft.perSubject[activeSub];
  const savedSubCfg = settings.perSubject[activeSub];
  const workloadMult = useMemo(
    () => estimateRetentionWorkloadMultiplier(savedSubCfg.desiredRetention, curSubCfg.desiredRetention),
    [savedSubCfg.desiredRetention, curSubCfg.desiredRetention]
  );

  const subjectReviewLogCount = useMemo(
    () => reviewLogs.filter((l) => !l.isCram && l.subjectId === activeSub).length,
    [reviewLogs, activeSub]
  );

  const updateSubjectField = <K extends keyof typeof curSubCfg>(
    key: K,
    val: (typeof curSubCfg)[K]
  ) => {
    setDraft((prev) => ({
      ...prev,
      perSubject: {
        ...prev.perSubject,
        [activeSub]: {
          ...prev.perSubject[activeSub],
          [key]: val,
        },
      },
    }));
  };

  const handleSave = () => {
    const parsedSteps = normalizeStepUnits(
      stepsText.split(',').map((s) => s.trim()).filter(Boolean),
      ['1m', '10m']
    );
    const parsedRelearn = normalizeStepUnits(
      relearnText.split(',').map((s) => s.trim()).filter(Boolean),
      ['10m']
    );
    const next: FsrsSettings = {
      ...draft,
      perSubject: {
        ...draft.perSubject,
        [activeSub]: {
          ...draft.perSubject[activeSub],
          learningSteps: parsedSteps,
          relearningSteps: parsedRelearn,
        },
      },
      updatedAt: Date.now(),
    };
    setDraft(next);
    onSaveSettings(next);
    setStatusMessage('設定を保存しました（既存カードの期日は維持され、今後の復習から適用されます）。');
  };

  const handleBackupDownload = () => {
    const { timestamp, json } = StorageService.createPreFsrsMigrationBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zei_fit_backup_before_fsrs_${timestamp.slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDraft((prev) => ({ ...prev, preMigrationBackupAt: timestamp }));
    setStatusMessage(`安全バックアップを作成・ダウンロードしました (${timestamp.slice(0, 19).replace('T', ' ')})`);
  };

  const handleGuardedBulkReschedule = () => {
    if (!rescheduleConfirmChecked) return;
    const { timestamp } = StorageService.createPreFsrsMigrationBackup();
    const res = rescheduleCardsWithFsrsBackupSafe({
      cards,
      reviewLogs,
      settings: draft,
    });
    const nextSettings: FsrsSettings = {
      ...draft,
      preMigrationBackupAt: timestamp,
      updatedAt: Date.now(),
    };
    onSaveSettings(nextSettings);
    const summary = `バックアップ保存(${timestamp.slice(11, 19)})後、一括再計算完了: 履歴再生 ${res.replayedByLogsCount}枚 / 既存状態更新 ${res.prospectiveUpdatedCount}枚 / 未学習維持 ${res.preservedNewCount}枚`;
    onBulkRescheduleCards(res.updatedCards, summary);
    setRescheduleConfirmChecked(false);
    setStatusMessage(summary);
  };

  return (
    <div className="space-y-4">
      {statusMessage && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Overload safeguard notice */}
      {overdueCount >= 20 && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-950/35 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <div className="font-bold">期限超過バックログ警告（現在 {overdueCount}枚）</div>
            <div className="text-amber-200/85 mt-0.5">
              新規カード投入量を減らすか「新規カード追加を一時停止」にして既存復習の消化を優先してください。なお目標定着率を勝手に下げて超過を隠すことはしません。
            </div>
          </div>
        </div>
      )}

      {/* Global New Card & Queue Management */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          全体・日次投入上限 & キュー制御
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex justify-between">
              <span>全科目合計 1日新規カード上限</span>
              <span className="font-mono text-cyan-300">{draft.globalDailyNewLimit}枚/日 (初期値30)</span>
            </label>
            <input
              type="range"
              min={0}
              max={80}
              step={1}
              value={draft.globalDailyNewLimit}
              onChange={(e) =>
                setDraft((p) => ({ ...p, globalDailyNewLimit: Number(e.target.value) }))
              }
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex justify-between">
              <span>理論復習（Notionトグル）1日上限</span>
              <span className="font-mono text-amber-300">{draft.notionToggleQuota}題/日 (初期値3)</span>
            </label>
            <input
              type="range"
              min={1}
              max={15}
              step={1}
              value={draft.notionToggleQuota}
              onChange={(e) =>
                setDraft((p) => ({ ...p, notionToggleQuota: Number(e.target.value) }))
              }
              className="w-full accent-amber-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.pauseNewCards}
              onChange={(e) => setDraft((p) => ({ ...p, pauseNewCards: e.target.checked }))}
              className="rounded border-slate-700 bg-slate-950 text-cyan-500"
            />
            新規カード追加を一時停止（既存復習のみ出題）
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.reviewPriorityMode}
              onChange={(e) => setDraft((p) => ({ ...p, reviewPriorityMode: e.target.checked }))}
              className="rounded border-slate-700 bg-slate-950 text-cyan-500"
            />
            復習優先モード（超過/当日期限15枚以上のとき新規投入を抑制）
          </label>
        </div>
      </div>

      {/* Per-Subject Desired Retention & Steps & Parameters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            科目別 FSRS-7 設定（目標定着率・ステップ・パラメータ）
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_IDS.map((subId) => (
              <button
                key={subId}
                type="button"
                onClick={() => switchSubject(subId)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                  activeSub === subId
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {SUBJECT_LABELS_JA[subId]}
              </button>
            ))}
          </div>
        </div>

        {/* Desired Retention */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-200">
                {SUBJECT_LABELS_JA[activeSub]}：Desired Retention（目標定着率）
              </div>
              <div className="text-[11px] text-slate-400">
                設定範囲: 0.85〜0.97（標準 0.90）。変更後は今後の復習から自動適用されます（既存期日は維持）。
              </div>
            </div>
            <span className="text-lg font-extrabold font-mono text-emerald-300">
              {Math.round(curSubCfg.desiredRetention * 100)}% ({curSubCfg.desiredRetention.toFixed(2)})
            </span>
          </div>

          <input
            type="range"
            min={FSRS_MIN_RETENTION}
            max={FSRS_MAX_RETENTION}
            step={0.01}
            value={curSubCfg.desiredRetention}
            onChange={(e) => updateSubjectField('desiredRetention', Number(e.target.value))}
            className="w-full accent-emerald-500"
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {RETENTION_PRESETS.map((preset) => {
              const selected = Math.abs(curSubCfg.desiredRetention - preset.value) < 0.005;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => updateSubjectField('desiredRetention', preset.value)}
                  className={`text-left rounded-lg border p-2 transition-colors ${
                    selected
                      ? 'border-emerald-500/60 bg-emerald-950/40 text-emerald-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>{preset.label}</span>
                    <span className="font-mono">{preset.value.toFixed(2)}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{preset.note}</div>
                  {preset.caution && (
                    <div className="text-[10px] text-amber-300 mt-0.5">{preset.caution}</div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Workload impact notice before applying */}
          <div className="rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">
              現在設定 ({savedSubCfg.desiredRetention.toFixed(2)}) → 変更後 ({curSubCfg.desiredRetention.toFixed(2)}) の復習負荷目安:
            </span>
            <span
              className={`font-bold font-mono ${
                workloadMult > 1.25
                  ? 'text-rose-300'
                  : workloadMult > 1.05
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              約 {workloadMult}倍（{workloadMult > 1 ? `+${Math.round((workloadMult - 1) * 100)}%` : `${Math.round((workloadMult - 1) * 100)}%`}）
            </span>
          </div>
          {curSubCfg.desiredRetention >= 0.95 && (
            <div className="text-[11px] text-rose-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              0.95以上は試験直前期専用です。毎日の復習枚数が急増するため、実際の復習時間と想起率を確認してから利用してください。
            </div>
          )}
        </div>

        {/* Subject Daily New Limit & Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">科目別 新規上限 (枚/日)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={curSubCfg.dailyNewLimit}
              onChange={(e) =>
                updateSubjectField('dailyNewLimit', Math.max(0, Number(e.target.value) || 0))
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">学習ステップ (カンマ区切り)</label>
            <input
              type="text"
              value={stepsText}
              onChange={(e) => setStepsText(e.target.value)}
              placeholder="1m, 10m"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">再学習ステップ</label>
            <input
              type="text"
              value={relearnText}
              onChange={(e) => setRelearnText(e.target.value)}
              placeholder="10m"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono"
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-300">最大間隔 (日)</label>
            <input
              type="number"
              min={14}
              max={3650}
              value={curSubCfg.maximumInterval}
              onChange={(e) =>
                updateSubjectField('maximumInterval', Math.max(14, Number(e.target.value) || 365))
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 font-mono"
            />
          </div>
        </div>

        {/* FSRS-7 Parameter Status */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-slate-200">
              FSRS-7 モデルパラメータ状態：{curSubCfg.weightsSource === 'default' ? '公式標準パラメータ (34重み)' : 'カスタム重み'}
            </span>
            <span className="font-mono text-[11px] text-cyan-300">
              {SUBJECT_LABELS_JA[activeSub]} 履歴: {subjectReviewLogCount} / {FSRS_OPTIMIZER_MIN_LOGS}件
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {subjectReviewLogCount < FSRS_OPTIMIZER_MIN_LOGS
              ? `履歴が ${FSRS_OPTIMIZER_MIN_LOGS}件 未満のため、過学習を防ぐ目的で公式 FSRS-7 標準パラメータを安全に維持しています（十分な履歴蓄積後にCSV出力して個別最適化可能です）。`
              : `十分なレビュー履歴が蓄積されています。統計タブの「履歴CSV出力」から FSRS Optimizer で重み調整を行えます。`}
          </p>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
          >
            設定を保存（今後の復習から適用）
          </button>
        </div>
      </div>

      {/* Backup & Explicit Guarded Bulk Reschedule */}
      <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              全カードバックアップ ＆ 明示確認付き一括再スケジュール
            </h4>
            <p className="text-[11px] text-slate-400 mt-0.5">
              通常は設定変更しても全カードの期日を一括変更しません。必要な場合のみバックアップ取得と確認チェックのうえ実行してください。
            </p>
          </div>
          <button
            type="button"
            onClick={handleBackupDownload}
            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-slate-200 flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            JSONバックアップ保存
          </button>
        </div>

        {draft.preMigrationBackupAt && (
          <div className="text-[11px] text-emerald-300">
            最終安全バックアップ記録: {draft.preMigrationBackupAt.slice(0, 19).replace('T', ' ')} UTC
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-rose-500/20">
          <label className="flex items-center gap-2 text-xs text-rose-200 cursor-pointer">
            <input
              type="checkbox"
              checked={rescheduleConfirmChecked}
              onChange={(e) => setRescheduleConfirmChecked(e.target.checked)}
              className="rounded border-rose-500/50 bg-slate-950 text-rose-500"
            />
            自動JSONバックアップ作成のうえ、現在の目標定着率で既存復習カード期日を一括再計算することに同意する
          </label>
          <button
            type="button"
            disabled={!rescheduleConfirmChecked}
            onClick={handleGuardedBulkReschedule}
            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            バックアップ後に一括再スケジュール
          </button>
        </div>
      </div>
    </div>
  );
};
