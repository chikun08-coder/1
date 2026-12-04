import React, { useMemo, useState } from 'react';
import { 
  Trophy, Flame, Clock, Calendar, CheckCircle2, 
  Download, Upload, ChevronRight, Award, Plus, Sparkles, AlertCircle, Copy, RefreshCw, ShieldCheck, Cloud, LogIn, LogOut, Database, Play
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { AnkiCard, SubjectInfo, StudySession, SubjectId, TheoryItem, CalculationItem, MonthlyMilestone } from '../../types';
import { StorageService } from '../../services/storage';
import { checkSupabaseStatus, migrateLocalStateToSupabase } from '../../services/supabaseSync';
import { getJSTDateString, normalizePillarKey } from '../../utils/date';
import { GrowthAnalyticsView } from './GrowthAnalyticsView';
import {
  computePassRoadmapForecast,
  ForecastScenarioMode,
  formatForecastDateJa,
  formatMarginDaysJa,
} from '../../utils/roadmapForecast';
import { PassRoadmapForecastCard } from './PassRoadmapForecastCard';

interface RoadmapViewProps {
  subjects: SubjectInfo[];
  sessions: StudySession[];
  theories?: TheoryItem[];
  calculations?: CalculationItem[];
  ankiCards?: AnkiCard[];
  milestones?: MonthlyMilestone[];
  streakDays?: number;
  onUpdateMilestones?: (updated: MonthlyMilestone[]) => void;
  onOpenQuickLog: () => void;
  onRestoreData: () => void;
  onJumpToTheory?: (theoryId?: string, level?: number) => void;
  onJumpToCalculation?: (calcId?: string) => void;
  onJumpToAnki?: () => void;
  authUser?: User | null;
  authLoading?: boolean;
  authError?: string | null;
  syncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onSyncNow?: () => void;
}

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  subjects,
  sessions,
  theories = [],
  calculations = [],
  ankiCards = [],
  milestones: propMilestones,
  streakDays = 1,
  onUpdateMilestones,
  onOpenQuickLog,
  onRestoreData,
  onJumpToTheory,
  onJumpToCalculation,
  onJumpToAnki,
  authUser,
  authLoading = false,
  authError = null,
  syncStatus = 'idle',
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
}) => {
  const [subView, setSubView] = useState<'analytics' | 'milestones' | 'history'>('analytics');
  const [forecastScenario, setForecastScenario] = useState<ForecastScenarioMode>('composite');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [syncUserIdInput, setSyncUserIdInput] = useState<string>(() => StorageService.getSyncUserId());
  const [hasPreFixBackup, setHasPreFixBackup] = useState<boolean>(false);
  const [isSyncingNow, setIsSyncingNow] = useState<boolean>(false);
  const [isMigratingSupabase, setIsMigratingSupabase] = useState<boolean>(false);

  React.useEffect(() => {
    StorageService.getPreFixBackupJson()
      .then((json) => setHasPreFixBackup(Boolean(json)))
      .catch(() => {});
  }, []);

  // Local milestones state with fallback to StorageService
  const [milestones, setMilestones] = useState<MonthlyMilestone[]>(() => {
    return propMilestones && propMilestones.length > 0
      ? propMilestones
      : StorageService.getMilestones();
  });

  // Custom Milestone Editor Modal State
  const [isEditingMilestones, setIsEditingMilestones] = useState<boolean>(false);
  const [editingMilestone, setEditingMilestone] = useState<MonthlyMilestone | null>(null);

  // Sync prop changes
  React.useEffect(() => {
    if (propMilestones && propMilestones.length > 0) {
      setMilestones(propMilestones);
    }
  }, [propMilestones]);

  // Aggregate user's genuine theory mastered and learning pillars count
  const residentTheories = theories.filter((t) => t.subjectId === 'resident');
  let totalMasteredPillars = 0;
  let totalLearningPillars = 0;
  let totalPillarsCount = 0;
  const vault = StorageService.getPillarVault();

  residentTheories.forEach((theory) => {
    const subs = theory.parentSections
      ? theory.parentSections.flatMap((p) => p.subSections)
      : theory.structuredSubSections || [];
    
    subs.forEach((s) => {
      totalPillarsCount++;
      const normH = normalizePillarKey(s.heading);
      const vEntry = vault[`${theory.id}::${s.heading}`] || vault[`${theory.id}::${normH}`];
      const pStat = theory.pillarStatuses?.[s.heading] || theory.pillarStatuses?.[normH];
      
      let status: 'mastered' | 'learning' | 'weak' = 'weak';
      if (vEntry && vEntry.isUserAction) {
        if (pStat && pStat.isUserAction === true && (pStat.updatedAt || 0) >= (vEntry.updatedAt || 0)) {
          status = pStat.status;
        } else {
          status = vEntry.status;
        }
      } else if (pStat && pStat.isUserAction === true) {
        status = pStat.status;
      } else {
        status = pStat?.status || s.status || 'weak';
      }

      if (status === 'mastered') totalMasteredPillars++;
      else if (status === 'learning') totalLearningPillars++;
    });
  });

  // Current Month calculation
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const currentMilestone = milestones.find((m) => m.monthKey === currentMonthKey) || milestones[0];

  const roadmapForecast = useMemo(
    () =>
      computePassRoadmapForecast({
        subjects,
        sessions,
        theories,
        calculations,
        ankiCards,
        milestones,
        scenario: forecastScenario,
        vaultOverride: vault,
      }),
    [subjects, sessions, theories, calculations, ankiCards, milestones, forecastScenario, vault]
  );

  const handleSaveMilestoneEdit = (updated: MonthlyMilestone) => {
    const stamped: MonthlyMilestone = { ...updated, updatedAt: Date.now() };
    const nextList = milestones.map((m) => (m.monthKey === stamped.monthKey ? stamped : m));
    setMilestones(nextList);
    StorageService.saveMilestones(nextList);
    if (onUpdateMilestones) onUpdateMilestones(nextList);
    setIsEditingMilestones(false);
    setEditingMilestone(null);
  };

  const totalMinutes = sessions.reduce((sum, s) => sum + (s.minutes > 0 ? s.minutes : 0), 0);
  const sessionTotalHours = Math.round((totalMinutes / 60) * 10) / 10;
  const subjectsTotalHours = Math.round(subjects.reduce((sum, s) => sum + (s.currentHours || 0), 0) * 10) / 10;
  const totalHours = Math.max(sessionTotalHours, subjectsTotalHours);
  const targetTotal = 900;
  const progressRatio = Math.min(100, Math.round((totalHours / targetTotal) * 100));

  // Exam Date calculation
  const examDate = new Date('2027-08-04T09:00:00');
  const diffDays = Math.max(0, Math.ceil((examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  // Filtered study sessions
  const filteredSessions = selectedSubjectFilter === 'all'
    ? sessions
    : sessions.filter((s) => s.subjectId === selectedSubjectFilter);

  // Subject hours breakdown
  const subjectHours = (subId: SubjectId) => {
    const mins = sessions
      .filter((s) => s.subjectId === subId && s.minutes > 0)
      .reduce((sum, s) => sum + s.minutes, 0);
    const sesHours = Math.round((mins / 60) * 10) / 10;
    const subInfo = subjects.find((s) => s.id === subId);
    return Math.max(subInfo?.currentHours || 0, sesHours);
  };

  // Export JSON backup
  const handleExportBackup = () => {
    const jsonStr = StorageService.exportBackup();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tax_exam_os_backup_${getJSTDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON backup
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = StorageService.importBackup(content);
      if (success) {
        setImportStatus('バックアップデータを正常に復元しました！');
        onRestoreData();
      } else {
        setImportStatus('ファイルの形式が不正です。');
      }
    };
    reader.readAsText(file);
  };

  // Download pre-fix automatic safety snapshot
  const handleDownloadPreFixBackup = async () => {
    const jsonStr = await StorageService.getPreFixBackupJson();
    if (!jsonStr) {
      setImportStatus('自動退避データはまだ作成されていません（通常バックアップをご利用ください）。');
      return;
    }
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tax_exam_pre_fix_backup_${getJSTDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportStatus('自動退避JSONバックアップを出力しました。');
  };

  const handleMigrateToSupabase = async () => {
    if (!authUser) {
      setImportStatus('Supabase へデータ移行するには、先に Google ログインしてください。');
      return;
    }
    setIsMigratingSupabase(true);
    setImportStatus('Supabase の接続とテーブルを確認しています...');
    try {
      const status = await checkSupabaseStatus();
      if (!status.configured) {
        setImportStatus(
          'Secrets に SUPABASE_URL と SUPABASE_SERVICE_ROLE_KEY がまだ反映されていません（設定後にサーバーを再起動してください）。'
        );
        return;
      }
      if (!status.tablesReady) {
        setImportStatus(
          `Supabase 側にテーブルが未作成です（未作成: ${status.missingTables.join(', ')}）。SQL Editor で作成用 SQL を実行してください。`
        );
        return;
      }
      const res = await migrateLocalStateToSupabase(authUser);
      if (!res.ok) {
        setImportStatus(`Supabase 移行エラー: ${res.error || '失敗しました'}`);
        return;
      }
      const c = res.counts || {};
      setImportStatus(
        `Supabase へ全件同期完了（理論 ${c.theory_progress ?? 0} / 記録 ${c.study_sessions ?? 0} / 計算 ${c.calculations ?? 0} / Anki ${c.anki_cards ?? 0} / 日次 ${c.daily_menus ?? 0}）。`
      );
    } catch (err: any) {
      setImportStatus(`Supabase 移行中にエラーが発生しました: ${err?.message || '通信エラー'}`);
    } finally {
      setIsMigratingSupabase(false);
    }
  };

  const handleCopySyncId = async () => {
    const cur = StorageService.getSyncUserId();
    try {
      await navigator.clipboard.writeText(cur);
      setImportStatus(`同期ID「${cur}」をコピーしました。別端末で貼り付けて同期できます。`);
    } catch {
      setImportStatus(`現在の同期ID: ${cur}`);
    }
  };

  const handleApplySyncId = async () => {
    const trimmed = syncUserIdInput.trim();
    if (!trimmed) return;
    setIsSyncingNow(true);
    try {
      const savedId = StorageService.setSyncUserId(trimmed);
      setSyncUserIdInput(savedId);
      await StorageService.pullFromServer(true);
      await StorageService.pushToServer();
      onRestoreData();
      setImportStatus(`同期ID「${savedId}」でサーバーとマージ同期しました。`);
    } catch {
      setImportStatus('同期処理中にエラーが発生しました。');
    } finally {
      setIsSyncingNow(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-View Switcher inside 4科目900h Tab */}
      <div className="flex items-center justify-between flex-wrap gap-3 pb-2 border-b border-slate-800">
        <div className="flex items-center flex-wrap gap-1.5 p-1 bg-[#0F172A] rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setSubView('analytics')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'analytics'
                ? 'bg-lime-400 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            成長グラフ・分析 (FitPulse)
          </button>
          <button
            type="button"
            onClick={() => setSubView('milestones')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'milestones'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            900h目標・月別マイルストーン
          </button>
          <button
            type="button"
            onClick={() => setSubView('history')}
            className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'history'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            学習履歴・クラウド同期
          </button>
        </div>
      </div>

      {subView === 'analytics' && (
        <GrowthAnalyticsView
          subjects={subjects}
          sessions={sessions}
          theories={theories}
          calculations={calculations}
          ankiCards={ankiCards}
          milestones={milestones}
          streakDays={streakDays}
          onJumpToTheory={(tId, lv) => onJumpToTheory?.(tId, lv)}
          onJumpToCalculation={(cId) => onJumpToCalculation?.(cId)}
          onJumpToAnki={() => onJumpToAnki?.()}
          onOpenQuickLog={onOpenQuickLog}
          forecast={roadmapForecast}
          forecastScenario={forecastScenario}
          onChangeForecastScenario={setForecastScenario}
        />
      )}

      {subView === 'milestones' && (
        <>
          {/* 2027 Tax Exam Mission Banner */}
      <div className="p-4 md:p-6 rounded-2xl bg-[#0F172A] border border-amber-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-1">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>2027年 税理士試験合格ロードマップ</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">2026年11月3日 再始動</span>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">
            住民税絶対合格 × 4科目900時間STUDY OS
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            10月の未達は引きずらない。今日からMuscle+の「前回の自分を超える」原則を日々の理論暗唱・計算スピードに適用し、確実に合格水準を突破する。
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-4 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800 self-start lg:self-auto shrink-0">
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-medium">本試験まで残り</div>
            <div className="font-mono text-xl sm:text-2xl font-black text-amber-400 tabular-nums">
              {diffDays} <span className="text-xs text-slate-400 font-normal">日</span>
            </div>
          </div>
          <div className="w-[1px] h-9 bg-slate-800" />
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-medium">900時間達成率</div>
            <div className="font-mono text-xl sm:text-2xl font-black text-emerald-400 tabular-nums">
              {progressRatio}%
            </div>
          </div>
          <div className="w-[1px] h-9 bg-slate-800" />
          <div className="text-right">
            <div className="text-[10px] text-slate-400 font-medium">
              {forecastScenario === 'strict_mastery' ? '厳格合格予測日' : '900h予測到達日'}
            </div>
            <div className="font-mono text-base sm:text-lg font-black text-white tabular-nums">
              {roadmapForecast.overall.status === 'completed'
                ? forecastScenario === 'strict_mastery'
                  ? '全4科目 合格圏'
                  : '900h達成済'
                : formatForecastDateJa(roadmapForecast.overall.predictedDate)}
            </div>
            <div
              className={`font-mono text-[10px] font-bold tabular-nums ${
                roadmapForecast.overall.status === 'behind'
                  ? 'text-rose-400'
                  : roadmapForecast.overall.status === 'no_recent_data'
                  ? 'text-amber-400'
                  : 'text-lime-400'
              }`}
            >
              {roadmapForecast.overall.status === 'completed'
                ? '完遂'
                : formatMarginDaysJa(roadmapForecast.overall.examMarginDays)}
              <span className="text-slate-500 ml-1">
                {forecastScenario === 'strict_mastery'
                  ? `(+${roadmapForecast.overall.strict30dVelocityPctPerDay.toFixed(2)}%/日)`
                  : `(${roadmapForecast.overall.scenarioDailyHours.toFixed(1)}h/日)`}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Synchronized Pass Roadmap Forecast Chart & Scenario Switcher */}
      <PassRoadmapForecastCard
        forecast={roadmapForecast}
        scenario={forecastScenario}
        onChangeScenario={setForecastScenario}
        onJumpToTheory={(tId, lv) => onJumpToTheory?.(tId, lv)}
        onJumpToCalculation={(cId) => onJumpToCalculation?.(cId)}
        onJumpToAnki={() => onJumpToAnki?.()}
        onOpenQuickLog={onOpenQuickLog}
        variant="roadmap"
        showSubjectsMatrix={false}
      />

      {/* Hall of Fame: 8/10 簿記3級合格勋章 */}
      <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
            💮
          </div>
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <span>簿記3級 合格達成</span>
              <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-800/40">
                2026年8月10日 合格
              </span>
            </h4>
            <p className="text-xs text-slate-400">
              最初の勲章獲得！簿記論・財務諸表論の計算土台へステップアップ中。
            </p>
          </div>
        </div>
        <div className="text-xs font-bold text-slate-400 font-mono">
          簿記2級 予定 → 簿記論へ接続
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🎯 月別理論暗記マイルストーン & 8月本試験逆算ダッシュボード (新機能)            */}
      {/* ========================================================================= */}
      <div className="p-4 md:p-6 rounded-2xl bg-slate-900/90 border border-indigo-500/30 space-y-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/60">
                本試験逆算 × 暗記本数連動
              </span>
              <span className="text-xs text-slate-400">2026年11月 〜 2027年8月</span>
            </div>
            <h3 className="text-lg font-black text-white mt-1 flex items-center gap-2">
              <span>🎯 月別理論暗記マイルストーン（現在地と目標進捗）</span>
            </h3>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-right">
              <div className="text-[10px] text-slate-400 font-medium">現在暗記達成</div>
              <div className="font-mono text-base font-black text-emerald-400">
                {totalMasteredPillars}本 <span className="text-xs text-amber-400 font-normal">（骨格○: {totalLearningPillars}本）</span>
              </div>
            </div>

            <button
              onClick={() => setIsEditingMilestones(true)}
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-md shadow-indigo-600/20 cursor-pointer"
            >
              <span>⚙️ 目標本数を編集</span>
            </button>
          </div>
        </div>

        {/* Current Month Focus Highlight Card */}
        {currentMilestone && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/40 via-slate-950 to-amber-950/20 border border-indigo-500/40 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-black text-slate-950 bg-amber-400 px-2 py-0.5 rounded">
                  今月の現在地
                </span>
                <span className="text-sm font-bold text-white">{currentMilestone.label}</span>
                <span className="text-xs text-indigo-300 font-medium">（{currentMilestone.phaseName}）</span>
              </div>

              <div className="text-xs font-mono">
                今月目標: <strong className="text-amber-300 font-bold">{currentMilestone.targetMasteredPillars}本</strong>
                <span className="text-slate-400 ml-2">
                  （現在: <strong className="text-emerald-400">{totalMasteredPillars}本</strong> / 達成率: {Math.min(100, Math.round((totalMasteredPillars / Math.max(1, currentMilestone.targetMasteredPillars)) * 100))}%）
                </span>
              </div>
            </div>

            <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-emerald-400 to-indigo-500 rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, Math.round((totalMasteredPillars / Math.max(1, currentMilestone.targetMasteredPillars)) * 100))}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 flex-wrap gap-2 pt-0.5">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="text-amber-400">📌 重点論点:</span>
                <span>{currentMilestone.focusTheoriesNote}</span>
              </span>
              <span className="font-mono text-slate-400">
                目標累計学習時間: <strong className="text-white">{currentMilestone.targetTotalHours}h</strong>
              </span>
            </div>
          </div>
        )}

        {/* 10-Month Milestone Timeline Cards (2026/11 〜 2027/08) */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-slate-300 flex items-center justify-between">
            <span>📅 8月本試験までの月別ロードマップ全推移</span>
            <span className="text-[11px] text-slate-400 font-normal">カードをクリックして各月の目標値をカスタム変更</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {milestones.map((ms, idx) => {
              const isCurrent = ms.monthKey === currentMonthKey;
              const isPast = ms.monthKey < currentMonthKey;
              const isPassedTarget = totalMasteredPillars >= ms.targetMasteredPillars;

              let phaseBadgeColor = 'text-cyan-400 bg-cyan-950/60 border-cyan-800/60';
              if (ms.phase === 'applied') phaseBadgeColor = 'text-amber-400 bg-amber-950/60 border-amber-800/60';
              if (ms.phase === 'pre_exam') phaseBadgeColor = 'text-rose-400 bg-rose-950/60 border-rose-800/60';
              if (ms.phase === 'exam') phaseBadgeColor = 'text-yellow-300 bg-yellow-950/80 border-yellow-500/80 font-black';

              return (
                <div
                  key={ms.monthKey}
                  onClick={() => {
                    setEditingMilestone({ ...ms });
                    setIsEditingMilestones(true);
                  }}
                  className={`p-3 rounded-xl border transition-all text-xs space-y-2 cursor-pointer group relative ${
                    isCurrent
                      ? 'bg-slate-950 border-amber-500 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
                      : isPast
                      ? 'bg-slate-950/50 border-slate-800/80 opacity-80'
                      : 'bg-slate-950/80 border-slate-800 hover:border-indigo-500/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-bold text-white text-[11px] flex items-center gap-1">
                      <span>{ms.label}</span>
                      {isCurrent && (
                        <span className="text-[9px] font-bold text-slate-950 bg-amber-400 px-1 py-0.2 rounded font-sans">
                          現在
                        </span>
                      )}
                    </span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${phaseBadgeColor}`}>
                      {ms.phaseName.replace(/^第[0-9]期\s*/, '')}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">暗記目標:</span>
                      <span className="font-bold text-amber-300 text-xs">{ms.targetMasteredPillars}本</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-slate-400">目安時間:</span>
                      <span className="font-bold text-slate-200">{ms.targetTotalHours}h</span>
                    </div>
                  </div>

                  <div className="pt-1 border-t border-slate-850 text-[10px] text-slate-400 line-clamp-2 leading-tight">
                    {ms.focusTheoriesNote}
                  </div>

                  {isPassedTarget && (
                    <div className="text-[9px] font-bold text-emerald-400 flex items-center gap-1 pt-0.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span>達成水準クリア</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4 Subjects Progress & Pass-Readiness Forecast Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {subjects.map((sub) => {
          const currentH = subjectHours(sub.id);
          const percent = Math.min(100, Math.round((currentH / sub.targetHours) * 100));
          const subForecast = roadmapForecast.subjects.find((sf) => sf.subjectId === sub.id);
          const marginClass =
            subForecast?.status === 'behind'
              ? 'text-rose-400'
              : subForecast?.status === 'no_recent_data'
              ? 'text-amber-400'
              : 'text-lime-400';

          return (
            <div
              key={sub.id}
              className="p-4 rounded-xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: sub.color }}
                      />
                      <span>{sub.badge}</span>
                    </div>
                    <h4 className="text-base font-extrabold text-white mt-0.5">{sub.name}</h4>
                  </div>
                  {sub.has2027Reform && (
                    <span className="text-[10px] font-mono font-bold text-pink-400 whitespace-nowrap">
                      &apos;27改正
                    </span>
                  )}
                </div>

                {/* Hours Progress */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="text-slate-400">目標: {sub.targetHours}h</span>
                    <span className="font-bold text-white">
                      {currentH}h ({percent}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${percent}%`, backgroundColor: sub.color }}
                    />
                  </div>
                </div>

                {/* Pass-Readiness Date & Theory/Calc Breakdown */}
                {subForecast && (
                  <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1.5 font-mono tabular-nums">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] font-sans text-slate-400">
                        {forecastScenario === 'strict_mastery' ? '厳格合格予測' : '合格水準予測'}
                      </span>
                      <span className="text-sm font-black text-white">
                        {subForecast.status === 'completed'
                          ? '達成済'
                          : formatForecastDateJa(subForecast.passForecastDate)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-slate-500">
                        {forecastScenario === 'strict_mastery'
                          ? `時間除外 · 厳格${subForecast.overallReadinessPct}%`
                          : `時間: ${formatForecastDateJa(subForecast.hoursForecastDate)}`}
                      </span>
                      <span className={`font-bold ${marginClass}`}>
                        {subForecast.status === 'completed'
                          ? '合格圏維持'
                          : formatMarginDaysJa(subForecast.examMarginDays)}
                      </span>
                    </div>
                    <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px] text-slate-300">
                      <span>
                        理論:{' '}
                        {subForecast.hasTheoryTrack
                          ? subForecast.theoryPillarsTotal > 0
                            ? forecastScenario === 'strict_mastery'
                              ? `◎${subForecast.theoryMasteredPct ?? 0}%/Lv4+ ${subForecast.theoryLv4PlusCount}`
                              : `◎${subForecast.theoryMasteredPct ?? 0}%`
                            : `Anki ${subForecast.ankiRetainedCount}/${subForecast.ankiTotalCount}`
                          : '計算特化'}
                      </span>
                      <span>
                        計算:{' '}
                        {subForecast.hasCalcTrack
                          ? subForecast.calcAttemptedCount > 0
                            ? forecastScenario === 'strict_mastery'
                              ? `2連続○ ${subForecast.calcStrictMasteredCount}/${subForecast.calcTotalCount}`
                              : `${subForecast.calcAccuracyPct ?? 0}% / 時間内${subForecast.calcInTimePct ?? 0}%`
                            : '未演習'
                          : '--'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottleneck & 1-Tap Drill Action */}
              {subForecast && (
                <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 truncate">
                    {subForecast.bottleneckDetail}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (subForecast.bottleneck === 'calc') {
                        onJumpToCalculation?.(subForecast.recommendedTargetId);
                      } else if (subForecast.bottleneck === 'theory') {
                        if (subForecast.recommendedTargetId) {
                          onJumpToTheory?.(subForecast.recommendedTargetId, 2);
                        } else {
                          onJumpToAnki?.();
                        }
                      } else if (subForecast.hasTheoryTrack && (subForecast.theoryReadinessPct ?? 100) < 90) {
                        if (subForecast.recommendedTargetId) {
                          onJumpToTheory?.(subForecast.recommendedTargetId, 2);
                        } else {
                          onJumpToAnki?.();
                        }
                      } else {
                        onJumpToCalculation?.(subForecast.recommendedTargetId);
                      }
                    }}
                    className="min-h-[28px] px-2 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-lime-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-2.5 h-2.5 fill-lime-300" />
                    <span>{subForecast.recommendedActionLabel}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
        </>
      )}

      {subView === 'history' && (
        <>
      {/* Muscle+ Study History & Quick Action */}
      <div className="p-4 md:p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4 shadow-xl">
        <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">日々の学習セッション履歴（Muscle+ログ）</h3>
          </div>

          <div className="flex items-center gap-2">
            {/* Subject filter */}
            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
            >
              <option value="all">全科目</option>
              <option value="resident">住民税</option>
              <option value="liquor">酒税法</option>
              <option value="bookkeeping">簿記論</option>
              <option value="financial">財務諸表論</option>
            </select>

            <button
              onClick={onOpenQuickLog}
              className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold rounded-lg transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>手動記録</span>
            </button>
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500 bg-slate-950/40 rounded-xl border border-slate-800">
            まだ記録がありません。「＋ 記録する」から今日の学習時間を残しましょう。
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {filteredSessions.map((ses) => {
              const sub = subjects.find((s) => s.id === ses.subjectId);
              return (
                <div
                  key={ses.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-slate-500 text-[11px]">{ses.date}</span>
                    <span
                      className="px-2 py-0.5 rounded text-[10px] font-bold"
                      style={{
                        backgroundColor: `${sub?.color || '#94A3B8'}20`,
                        color: sub?.color || '#F8FAFC',
                        border: `1px solid ${sub?.color || '#94A3B8'}40`,
                      }}
                    >
                      {sub?.shortName || ses.subjectId}
                    </span>
                    <span className="font-bold text-white font-mono text-sm tabular-nums">
                      {ses.minutes}分
                    </span>
                  </div>

                  <div className="text-slate-400 text-right truncate max-w-[200px] sm:max-w-md">
                    {ses.notes}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cloud Persistence (Google Auth + Express / Supabase) & Local JSON Backup */}
      <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className={`w-4 h-4 ${authUser ? 'text-emerald-400' : 'text-sky-400'}`} />
              <h4 className="text-xs font-bold text-white">
                {authUser ? 'Googleクラウド永続保存（Supabase接続中）' : 'Googleログインで学習記録を永続保存'}
              </h4>
            </div>
            {authUser ? (
              <p className="text-[11px] text-slate-300">
                アカウント: <span className="font-mono text-emerald-300">{authUser.email || authUser.displayName}</span>
                <span className="text-slate-500 mx-1.5">·</span>
                <span>
                  {syncStatus === 'syncing'
                    ? '同期中...'
                    : syncStatus === 'error'
                    ? '同期間エラー（再試行してください）'
                    : 'PC・スマホ間でリアルタイム同期中'}
                </span>
              </p>
            ) : (
              <p className="text-[11px] text-slate-400">
                同じGoogleアカウントでログインすると、時間経過やサーバー再起動でも学習状況が消えず、PCとスマホで自動同期されます。
              </p>
            )}
            {authError && (
              <p className="text-[11px] font-medium text-rose-400 flex items-center gap-1 pt-0.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{authError}</span>
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {authUser ? (
              <>
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={syncStatus === 'syncing'}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-50 rounded-lg transition cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  <span>今すぐ同期</span>
                </button>
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-950 border border-slate-700 hover:bg-slate-800 rounded-lg transition cursor-pointer whitespace-nowrap"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>ログアウト</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoading}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 disabled:opacity-50 rounded-lg transition cursor-pointer whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authLoading ? '接続中...' : 'Googleでログインして保存'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h4 className="text-xs font-bold text-slate-300">ローカルJSONバックアップ & 復元</h4>
            <p className="text-[11px] text-slate-400">
              端末内の記録をいつでもJSONファイルとして保存・復元できます。
            </p>
            {importStatus && (
              <p className="text-[11px] font-bold text-emerald-400 mt-1">{importStatus}</p>
            )}
          </div>

          <div className="flex items-center flex-wrap gap-2">
            {hasPreFixBackup && (
              <button
                type="button"
                onClick={handleDownloadPreFixBackup}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-cyan-300 bg-cyan-950/50 border border-cyan-800/60 rounded-lg hover:bg-cyan-900/50 transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                <span>自動退避JSON保存</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleMigrateToSupabase}
              disabled={isMigratingSupabase}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-300 bg-sky-950/50 border border-sky-800/60 rounded-lg hover:bg-sky-900/50 disabled:opacity-50 transition cursor-pointer"
            >
              <Database className="w-3.5 h-3.5 text-sky-400" />
              <span>{isMigratingSupabase ? '全件同期中...' : 'Supabase へ全件同期'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>データ出力</span>
            </button>

            <label className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>データ復元</span>
              <input
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {!authUser && (
          <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 shrink-0">旧ローカル同期ID:</span>
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <input
                type="text"
                value={syncUserIdInput}
                onChange={(e) => setSyncUserIdInput(e.target.value)}
                placeholder="usr_..."
                className="flex-1 bg-slate-900 border border-slate-700 text-slate-200 font-mono text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={handleCopySyncId}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-300 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>コピー</span>
              </button>
              <button
                type="button"
                disabled={isSyncingNow}
                onClick={handleApplySyncId}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-950 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 rounded-lg transition cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingNow ? 'animate-spin' : ''}`} />
                <span>適用して同期</span>
              </button>
            </div>
          </div>
        )}
      </div>
        </>
      )}
      {/* ========================================================================= */}
      {/* ⚙️ 月別暗記目標 カスタム編集モーダル (ユーザーが自由に本数変更可能)             */}
      {/* ========================================================================= */}
      {isEditingMilestones && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4">
          <div className="w-full max-w-lg bg-[#0D131F] border border-slate-700 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-base">⚙️</span>
                <h3 className="text-sm sm:text-base font-black text-white">
                  {editingMilestone ? `${editingMilestone.label} の暗記目標編集` : '月別暗記目標のカスタム設定'}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsEditingMilestones(false);
                  setEditingMilestone(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer text-xs font-bold"
              >
                ✕ 閉じる
              </button>
            </div>

            {editingMilestone ? (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-200">{editingMilestone.label}</span>
                    <span className="text-[10px] text-amber-400 font-mono font-bold">{editingMilestone.phaseName}</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold block">
                    目標暗記本数（完璧◎の本数）:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={editingMilestone.targetMasteredPillars}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          targetMasteredPillars: Math.max(1, parseInt(e.target.value, 10) || 1),
                        })
                      }
                      className="bg-slate-950 border border-slate-700 text-amber-300 font-mono font-black text-base rounded-xl px-3 py-2 w-28 focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-slate-400">本</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    現在の暗記達成: <strong className="text-emerald-400">{totalMasteredPillars}本</strong>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold block">
                    目標累計学習時間（時間）:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={10}
                      max={1500}
                      value={editingMilestone.targetTotalHours}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          targetTotalHours: Math.max(10, parseInt(e.target.value, 10) || 10),
                        })
                      }
                      className="bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm rounded-xl px-3 py-2 w-28 focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-slate-400">時間</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-slate-300 font-bold block">
                    今月の重点論点・メモ:
                  </label>
                  <input
                    type="text"
                    value={editingMilestone.focusTheoriesNote}
                    onChange={(e) =>
                      setEditingMilestone({
                        ...editingMilestone,
                        focusTheoriesNote: e.target.value,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500"
                    placeholder="例: Sランク基礎論点の暗記＋計算個別スピード"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingMilestones(false);
                      setEditingMilestone(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs transition cursor-pointer"
                  >
                    キャンセル
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveMilestoneEdit(editingMilestone)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow-md shadow-amber-500/20 transition cursor-pointer"
                  >
                    保存して更新
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                <p className="text-slate-400 pb-1">
                  編集したい月を選択してください。各月の目標暗記本数や累計時間を調整できます。
                </p>
                <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
                  {milestones.map((ms) => (
                    <div
                      key={ms.monthKey}
                      onClick={() => setEditingMilestone({ ...ms })}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/60 flex items-center justify-between cursor-pointer transition"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-xs">{ms.label}</span>
                          <span className="text-[10px] text-slate-400">（{ms.phaseName}）</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[240px] pt-0.5">
                          {ms.focusTheoriesNote}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono font-bold text-amber-400 text-sm">
                          {ms.targetMasteredPillars}本
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {ms.targetTotalHours}h
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
