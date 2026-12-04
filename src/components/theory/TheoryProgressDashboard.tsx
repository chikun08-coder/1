import React, { useState, useMemo, useEffect } from 'react';
import {
  Star,
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  ArrowUpDown,
  Play,
  AlertTriangle,
  CheckCircle2,
  Circle,
  XCircle,
  Search,
} from 'lucide-react';
import { TheoryItem, SubjectId, TheoryFiveStageProgress, TheoryFiveStageId } from '../../types';
import { StorageService } from '../../services/storage';
import { formatCleanPillarHeading } from '../../utils/date';
import {
  getMasteryStarMeta,
  getTheoryPillarCounts,
  resolvePillarStatus,
  SUBJECT_NAMES,
} from '../../utils/analytics';
import { computeAdventureOsSnapshot } from '../../utils/adventureOs';
import {
  THEORY_FIVE_STAGE_META,
  resolveTheoryFiveStageProgress,
  countCompletedStages,
} from '../../utils/learningOs';
import {
  getResidentCategoryPriorityRank,
  isResidentCh1MaintenanceTheory,
  isResidentCh3MainTheory,
} from '../../utils/theoryPriority';

export type MasterySortOption = 'mastery_asc' | 'mastery_desc' | 'priority' | 'number';

interface TheoryProgressDashboardProps {
  theories: TheoryItem[];
  onSelectTheoryForTraining: (theoryId: string, preferredLevel?: number, focusWeak?: boolean) => void;
}

interface PillarHierarchyNode {
  parentHeading: string;
  items: Array<{
    num: string;
    heading: string;
    status: 'mastered' | 'learning' | 'weak';
    mnemonic?: string;
  }>;
}

function getStructuredPillarTree(
  theory: TheoryItem,
  vault: Record<string, any>
): PillarHierarchyNode[] {
  if (theory.parentSections && theory.parentSections.length > 0) {
    return theory.parentSections.map((p) => ({
      parentHeading: `${p.num} ${p.heading}`.trim(),
      items: (p.subSections || []).map((s) => ({
        num: s.num,
        heading: s.heading,
        status: resolvePillarStatus(theory, s.heading, s.status, vault).status,
        mnemonic: s.mnemonic,
      })),
    }));
  }

  if (theory.structuredSubSections && theory.structuredSubSections.length > 0) {
    return [
      {
        parentHeading: '主要柱構成',
        items: theory.structuredSubSections.map((s) => ({
          num: s.num,
          heading: s.heading,
          status: resolvePillarStatus(theory, s.heading, s.status, vault).status,
          mnemonic: s.mnemonic,
        })),
      },
    ];
  }

  return [
    {
      parentHeading: '答案構成の柱',
      items: (theory.lv2Outline || []).map((line, i) => ({
        num: `[${i + 1}]`,
        heading: line,
        status: resolvePillarStatus(theory, line, 'weak', vault).status,
      })),
    },
  ];
}

export const TheoryProgressDashboard: React.FC<TheoryProgressDashboardProps> = ({
  theories,
  onSelectTheoryForTraining,
}) => {
  const [sortBy, setSortBy] = useState<MasterySortOption>('mastery_asc');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>('all');
  const [onlyWeakFilter, setOnlyWeakFilter] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Expandable hierarchical sub-toggles: Law (税法) -> Category (中分類) -> Theory (小分類・柱展開)
  const [openLaws, setOpenLaws] = useState<Record<string, boolean>>({
    resident: true,
    liquor: true,
    bookkeeping: true,
    financial: true,
  });
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({});
  const [openTheories, setOpenTheories] = useState<Record<string, boolean>>({});
  const [fiveStageMap, setFiveStageMap] = useState<Record<string, TheoryFiveStageProgress>>(() =>
    StorageService.getTheoryFiveStageMap()
  );

  useEffect(() => {
    const refresh = () => setFiveStageMap(StorageService.getTheoryFiveStageMap());
    window.addEventListener('tax_exam_sync_updated', refresh);
    window.addEventListener('tax_exam_local_daily_mutation', refresh);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', refresh);
      window.removeEventListener('tax_exam_local_daily_mutation', refresh);
    };
  }, []);

  const vault = StorageService.getPillarVault();

  // Compute global summary across all tax laws
  const globalStats = useMemo(() => {
    const lvCounts = [0, 0, 0, 0, 0];
    let totalPillars = 0;
    let masteredPillars = 0;
    let weakPillars = 0;

    theories.forEach((t) => {
      const stage = Math.min(Math.max(t.currentStage || 1, 1), 5);
      lvCounts[stage - 1]++;
      const counts = getTheoryPillarCounts(t, vault);
      totalPillars += counts.total;
      masteredPillars += counts.mastered;
      weakPillars += counts.weak;
    });

    const masteryRate = totalPillars > 0 ? Math.round((masteredPillars / totalPillars) * 100) : 0;
    return {
      totalTheories: theories.length,
      lvCounts,
      totalPillars,
      masteredPillars,
      weakPillars,
      masteryRate,
    };
  }, [theories, vault]);

  const fiveStageStats = useMemo(() => {
    const counts: Record<TheoryFiveStageId, number> = {
      understanding: 0,
      pillar: 0,
      cumulative: 0,
      blank_recall: 0,
      application: 0,
    };
    let allFiveCount = 0;
    const perTheoryDone: Record<string, number> = {};

    theories.forEach((t) => {
      const resolved = resolveTheoryFiveStageProgress(t, fiveStageMap[t.id], vault);
      const done = countCompletedStages(resolved);
      perTheoryDone[t.id] = done;
      if (done === 5) allFiveCount++;
      THEORY_FIVE_STAGE_META.forEach((m) => {
        if (resolved.stages[m.id]?.completed) counts[m.id]++;
      });
    });

    return { counts, allFiveCount, perTheoryDone };
  }, [theories, fiveStageMap, vault]);

  const adventureTheoryMetrics = useMemo(() => {
    const reviewLogs = StorageService.getAnkiReviewLogs();
    const snap = computeAdventureOsSnapshot({
      theories,
      calculations: [],
      ankiCards: [],
      reviewLogs,
      ankiMistakeLogs: StorageService.getAnkiMistakeLogs(),
      fsrsSettings: StorageService.getFsrsSettings(),
    });
    return snap.theoryRecallSummary;
  }, [theories]);

  // Filter & Sort master list
  const filteredAndSorted = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = theories.filter((t) => {
      if (subjectFilter !== 'all' && t.subjectId !== subjectFilter) return false;
      if (query) {
        const hit =
          t.title.toLowerCase().includes(query) ||
          t.theoryNumber.toLowerCase().includes(query) ||
          (t.category || '').toLowerCase().includes(query);
        if (!hit) return false;
      }
      if (onlyWeakFilter) {
        const counts = getTheoryPillarCounts(t, vault);
        if (counts.weak === 0 && (t.currentStage || 1) >= 4) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      const aStage = a.currentStage || 1;
      const bStage = b.currentStage || 1;
      const aCounts = getTheoryPillarCounts(a, vault);
      const bCounts = getTheoryPillarCounts(b, vault);

      if (sortBy === 'mastery_asc') {
        if (aStage !== bStage) return aStage - bStage;
        if (bCounts.weak !== aCounts.weak) return bCounts.weak - aCounts.weak;
        return (a.priorityOrder || 99) - (b.priorityOrder || 99);
      }
      if (sortBy === 'mastery_desc') {
        if (bStage !== aStage) return bStage - aStage;
        if (bCounts.completionRate !== aCounts.completionRate) {
          return bCounts.completionRate - aCounts.completionRate;
        }
        return (a.priorityOrder || 99) - (b.priorityOrder || 99);
      }
      if (sortBy === 'priority') {
        return (a.priorityOrder || 99) - (b.priorityOrder || 99);
      }
      return a.theoryNumber.localeCompare(b.theoryNumber, undefined, { numeric: true });
    });
  }, [theories, subjectFilter, onlyWeakFilter, searchQuery, sortBy, vault]);

  // Group into hierarchical Tax Law -> Category -> Theory list
  const taxLawGroups = useMemo(() => {
    const lawOrder: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];
    const presentLaws = lawOrder.filter((subId) =>
      filteredAndSorted.some((t) => t.subjectId === subId)
    );

    return presentLaws.map((subId) => {
      const subTheories = filteredAndSorted.filter((t) => t.subjectId === subId);

      // Preserve sort order inside categories when sorting by mastery, or group by category
      const catNames: string[] = [];
      subTheories.forEach((t) => {
        const cat = t.category || '主要論点';
        if (!catNames.includes(cat)) catNames.push(cat);
      });

      const categories = catNames.map((catName) => {
        const items = subTheories.filter((t) => (t.category || '主要論点') === catName);
        const avgLv =
          items.reduce((s, item) => s + (item.currentStage || 1), 0) / Math.max(1, items.length);
        const catWeak = items.reduce((s, item) => s + getTheoryPillarCounts(item, vault).weak, 0);
        const catMastered = items.reduce(
          (s, item) => s + getTheoryPillarCounts(item, vault).mastered,
          0
        );
        const catTotalPillars = items.reduce(
          (s, item) => s + getTheoryPillarCounts(item, vault).total,
          0
        );
        return {
          catKey: `${subId}::${catName}`,
          catName,
          items,
          avgLv,
          catWeak,
          catMastered,
          catTotalPillars,
        };
      });

      if (sortBy === 'mastery_asc') {
        categories.sort((a, b) => a.avgLv - b.avgLv || b.catWeak - a.catWeak);
      } else if (sortBy === 'mastery_desc') {
        categories.sort((a, b) => b.avgLv - a.avgLv);
      } else if (sortBy === 'priority' && subId === 'resident') {
        categories.sort(
          (a, b) =>
            getResidentCategoryPriorityRank(a.catName) -
            getResidentCategoryPriorityRank(b.catName)
        );
      }

      const lawMastered = subTheories.reduce(
        (s, t) => s + getTheoryPillarCounts(t, vault).mastered,
        0
      );
      const lawTotal = subTheories.reduce((s, t) => s + getTheoryPillarCounts(t, vault).total, 0);
      const lawUnlearned = subTheories.filter((t) => (t.currentStage || 1) === 1).length;

      return {
        subId,
        subName: SUBJECT_NAMES[subId],
        theoriesCount: subTheories.length,
        lawMastered,
        lawTotal,
        lawUnlearned,
        masteryPct: lawTotal > 0 ? Math.round((lawMastered / lawTotal) * 100) : 0,
        categories,
      };
    });
  }, [filteredAndSorted, sortBy, vault]);

  const handleExpandAll = (expand: boolean) => {
    const nextLaws: Record<string, boolean> = {};
    const nextCats: Record<string, boolean> = {};
    const nextTheories: Record<string, boolean> = {};
    taxLawGroups.forEach((law) => {
      nextLaws[law.subId] = expand;
      law.categories.forEach((c) => {
        nextCats[c.catKey] = expand;
        c.items.forEach((item) => {
          nextTheories[item.id] = expand;
        });
      });
    });
    setOpenLaws(nextLaws);
    setOpenCategories(nextCats);
    setOpenTheories(nextTheories);
  };

  const renderColoredStars = (stage: number) => {
    const meta = getMasteryStarMeta(stage);
    return (
      <div className="flex items-center gap-1.5 shrink-0" title={meta.label}>
        <div className="flex items-center gap-0.5" aria-label={`習熟度 ${meta.shortLabel}`}>
          {[1, 2, 3, 4, 5].map((idx) => (
            <Star
              key={idx}
              className={`w-3.5 h-3.5 ${
                idx <= meta.level ? meta.starClass : 'text-slate-800 fill-slate-900'
              }`}
            />
          ))}
        </div>
        <span className={`font-mono text-[11px] font-bold tabular-nums ${meta.textClass}`}>
          {meta.shortLabel}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Cross-Law Mastery Summary */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              全税法 理論習熟度ダッシュボード
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              税法・カテゴリ・論点・柱の階層トグル構造で全論点の完成度（Lv.1〜Lv.5）を一望し、未学習論点から優先攻略します。
            </p>
          </div>

          {/* 4-column unboxed tabular metrics */}
          <div className="grid grid-cols-4 gap-3 sm:gap-5 shrink-0">
            <div>
              <div className="text-[11px] text-slate-400">全論点数</div>
              <div className="font-mono text-lg font-extrabold text-white tabular-nums">
                {globalStats.totalTheories}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">◎暗記完成率</div>
              <div className="font-mono text-lg font-extrabold text-lime-400 tabular-nums">
                {globalStats.masteryRate}%
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">未学習 Lv.1</div>
              <div className="font-mono text-lg font-extrabold text-rose-400 tabular-nums">
                {globalStats.lvCounts[0]}題
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">苦手 ❌ 柱</div>
              <div className="font-mono text-lg font-extrabold text-amber-400 tabular-nums">
                {globalStats.weakPillars}本
              </div>
            </div>
          </div>
        </div>

        {/* 4-Layer Theory Recall & Relapse Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-3 rounded-xl bg-slate-950/75 border border-slate-800">
          <div>
            <div className="text-[10px] text-slate-400">タイトル想起</div>
            <div className="font-mono text-sm font-extrabold text-amber-300 tabular-nums">
              {adventureTheoryMetrics.titleRate !== null ? `${adventureTheoryMetrics.titleRate}%` : '未計測'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">見出し想起</div>
            <div className="font-mono text-sm font-extrabold text-cyan-300 tabular-nums">
              {adventureTheoryMetrics.headingsRate !== null ? `${adventureTheoryMetrics.headingsRate}%` : '未計測'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">要件想起</div>
            <div className="font-mono text-sm font-extrabold text-emerald-300 tabular-nums">
              {adventureTheoryMetrics.requirementsRate !== null ? `${adventureTheoryMetrics.requirementsRate}%` : '未計測'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">原文再現</div>
            <div className="font-mono text-sm font-extrabold text-lime-300 tabular-nums">
              {adventureTheoryMetrics.verbatimRate !== null ? `${adventureTheoryMetrics.verbatimRate}%` : '未計測'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">平均想起時間</div>
            <div className="font-mono text-sm font-extrabold text-white tabular-nums">
              {adventureTheoryMetrics.avgRecallSeconds !== null
                ? `${adventureTheoryMetrics.avgRecallSeconds}秒`
                : '未計測'}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">理論再発率</div>
            <div className="font-mono text-sm font-extrabold text-rose-300 tabular-nums">
              {adventureTheoryMetrics.relapseRate !== null
                ? `${adventureTheoryMetrics.relapseRate}%`
                : '未計測'}
            </div>
          </div>
        </div>

        {/* 5-Stage Memorization Progress Strip (■1) */}
        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 p-3 rounded-xl bg-slate-950/75 border border-slate-800">
          {THEORY_FIVE_STAGE_META.map((meta, idx) => (
            <div key={meta.id} className="space-y-0.5">
              <div className="text-[10px] text-slate-400 truncate">
                {'①②③④⑤'[idx]} {meta.shortLabel}
              </div>
              <div className="font-mono text-sm font-extrabold text-cyan-300 tabular-nums">
                {fiveStageStats.counts[meta.id]}/{globalStats.totalTheories}題
              </div>
            </div>
          ))}
          <div className="space-y-0.5">
            <div className="text-[10px] text-slate-400">全5段階完了</div>
            <div className="font-mono text-sm font-extrabold text-lime-400 tabular-nums">
              {fiveStageStats.allFiveCount}/{globalStats.totalTheories}題
            </div>
          </div>
        </div>

        {/* Lv1-Lv5 Colored Star Legend & Distribution Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
            <span className="text-slate-400 font-medium">習熟度レベル別分布（Lv.1〜Lv.5）</span>
            <div className="flex items-center flex-wrap gap-3 text-[11px] font-mono tabular-nums">
              {[1, 2, 3, 4, 5].map((lv) => {
                const meta = getMasteryStarMeta(lv);
                return (
                  <span key={lv} className="flex items-center gap-1">
                    <Star className={`w-3 h-3 ${meta.starClass}`} />
                    <span className={meta.textClass}>{meta.shortLabel}</span>
                    <span className="text-slate-400">· {globalStats.lvCounts[lv - 1]}題</span>
                  </span>
                );
              })}
            </div>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-950 border border-slate-800 overflow-hidden flex">
            {[
              { lv: 5, color: '#A3E635' },
              { lv: 4, color: '#22D3EE' },
              { lv: 3, color: '#F59E0B' },
              { lv: 2, color: '#8B5CF6' },
              { lv: 1, color: '#F43F5E' },
            ].map(({ lv, color }) => {
              const count = globalStats.lvCounts[lv - 1];
              const pct =
                globalStats.totalTheories > 0 ? (count / globalStats.totalTheories) * 100 : 0;
              if (pct <= 0) return null;
              return (
                <div
                  key={lv}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  title={`Lv.${lv}: ${count}論点`}
                  className="h-full transition-all duration-300"
                />
              );
            })}
          </div>
        </div>

        {/* Interactive Controls: Sort by Mastery Level, Law Filter, Search, Expand/Collapse */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2">
          {/* Sort by Mastery Level Segmented Controls */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-slate-400 flex items-center gap-1 mr-1 whitespace-nowrap">
              <ArrowUpDown className="w-3.5 h-3.5 text-lime-400" />
              <span>並び順:</span>
            </span>
            <div className="flex items-center flex-wrap gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setSortBy('mastery_asc')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                  sortBy === 'mastery_asc'
                    ? 'bg-rose-500 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                習熟度順（未学習 Lv.1優先）
              </button>
              <button
                type="button"
                onClick={() => setSortBy('mastery_desc')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                  sortBy === 'mastery_desc'
                    ? 'bg-lime-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                完成度順（Lv.5→Lv.1）
              </button>
              <button
                type="button"
                onClick={() => setSortBy('priority')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                  sortBy === 'priority'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                優先攻略順（第3章メイン）
              </button>
              <button
                type="button"
                onClick={() => setSortBy('number')}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer whitespace-nowrap shrink-0 ${
                  sortBy === 'number'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                論点番号順
              </button>
            </div>
          </div>

          {/* Search, Filter & Expand controls */}
          <div className="flex items-center flex-wrap gap-2">
            <div className="relative flex-1 sm:flex-none sm:w-44">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="論点・キーワード検索"
                className="w-full min-h-[38px] bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as any)}
              aria-label="税法フィルタ"
              className="min-h-[38px] bg-slate-950 border border-slate-800 text-xs font-medium text-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
            >
              <option value="all">全税法表示</option>
              <option value="resident">住民税のみ</option>
              <option value="liquor">酒税法のみ</option>
              <option value="bookkeeping">簿記論理論</option>
              <option value="financial">財務諸表論理論</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyWeakFilter((v) => !v)}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-lg border transition cursor-pointer whitespace-nowrap shrink-0 ${
                onlyWeakFilter
                  ? 'bg-rose-950/60 text-rose-300 border-rose-500/60'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              苦手❌・未完成のみ
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleExpandAll(true)}
                className="min-h-[38px] px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                全展開
              </button>
              <button
                type="button"
                onClick={() => handleExpandAll(false)}
                className="min-h-[38px] px-2.5 py-1 text-xs font-medium text-slate-400 hover:text-white bg-slate-950 border border-slate-800 rounded-lg cursor-pointer whitespace-nowrap"
              >
                全折畳
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Hierarchical Master Tree across ALL Tax Laws */}
      {taxLawGroups.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-2">
          <p className="text-sm font-bold text-slate-300">該当する論点が見つかりませんでした</p>
          <p className="text-xs text-slate-500">検索条件またはフィルタをリセットしてください。</p>
          <button
            type="button"
            onClick={() => {
              setSubjectFilter('all');
              setOnlyWeakFilter(false);
              setSearchQuery('');
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-bold cursor-pointer"
          >
            フィルタを解除
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {taxLawGroups.map((law) => {
            const isLawOpen = openLaws[law.subId] !== false;
            return (
              <div
                key={law.subId}
                className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden"
              >
                {/* Level 1 Toggle: Tax Law */}
                <button
                  type="button"
                  onClick={() => setOpenLaws((prev) => ({ ...prev, [law.subId]: !isLawOpen }))}
                  className="w-full min-h-[52px] px-4 py-3.5 flex items-center justify-between gap-3 bg-slate-950/60 hover:bg-slate-950 border-b border-slate-800 text-left cursor-pointer transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isLawOpen ? (
                      <ChevronDown className="w-4 h-4 text-amber-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-white">
                        <span className="truncate">{law.subName}</span>
                        <span className="text-slate-500 font-normal">·</span>
                        <span className="text-xs font-mono text-slate-300 tabular-nums whitespace-nowrap">
                          {law.theoriesCount}論点
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                        ◎柱 {law.lawMastered} / {law.lawTotal} ({law.masteryPct}%) · 未学習Lv.1 {law.lawUnlearned}題
                      </div>
                    </div>
                  </div>

                  <div className="hidden sm:flex items-center gap-3 shrink-0">
                    <div className="w-28 h-2 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-lime-400 transition-all duration-300"
                        style={{ width: `${law.masteryPct}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs font-bold text-lime-400 tabular-nums w-10 text-right">
                      {law.masteryPct}%
                    </span>
                  </div>
                </button>

                {/* Level 2 Toggles: Categories inside the Tax Law */}
                {isLawOpen && (
                  <div className="divide-y divide-slate-800/80">
                    {law.categories.map((cat) => {
                      const isCatOpen = openCategories[cat.catKey] !== false;
                      return (
                        <div key={cat.catKey}>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCategories((prev) => ({
                                ...prev,
                                [cat.catKey]: !isCatOpen,
                              }))
                            }
                            className="w-full min-h-[44px] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-900/60 text-left cursor-pointer transition"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isCatOpen ? (
                                <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                              ) : (
                                <Folder className="w-4 h-4 text-slate-500 shrink-0" />
                              )}
                              <span className="text-xs sm:text-sm font-bold text-slate-200 truncate">
                                {cat.catName}
                              </span>
                              {law.subId === 'resident' && cat.catName.startsWith('3.') && (
                                <span className="text-[10px] font-black text-amber-200 bg-amber-950/85 px-1.5 py-0.5 rounded border border-amber-500/70 shrink-0">
                                  🎯 メイン
                                </span>
                              )}
                              {law.subId === 'resident' && cat.catName.startsWith('1.') && (
                                <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/85 px-1.5 py-0.5 rounded border border-cyan-700/70 shrink-0">
                                  🔁 維持復習
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-3 text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                              <span>{cat.items.length}題</span>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-300">★平均 {cat.avgLv.toFixed(1)}</span>
                              <span className="hidden sm:inline" aria-hidden="true">·</span>
                              <span className="hidden sm:inline text-emerald-400">
                                ◎ {cat.catMastered}/{cat.catTotalPillars}
                              </span>
                              {cat.catWeak > 0 && (
                                <span className="text-rose-400 font-bold">❌ {cat.catWeak}</span>
                              )}
                              {isCatOpen ? (
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-500" />
                              )}
                            </div>
                          </button>

                          {/* Level 3 List: Theories with Colored Star Icons & Expandable Pillar Sub-Toggles */}
                          {isCatOpen && (
                            <div className="bg-slate-950/35 divide-y divide-slate-800/50">
                              {cat.items.map((theory) => {
                                const stage = theory.currentStage || 1;
                                const counts = getTheoryPillarCounts(theory, vault);
                                const isTheoryOpen = Boolean(openTheories[theory.id]);
                                const pillarTree = isTheoryOpen
                                  ? getStructuredPillarTree(theory, vault)
                                  : [];

                                return (
                                  <div key={theory.id} className="px-4 sm:px-8 py-3 space-y-2.5">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setOpenTheories((prev) => ({
                                            ...prev,
                                            [theory.id]: !isTheoryOpen,
                                          }))
                                        }
                                        className="flex items-start gap-2.5 text-left min-w-0 flex-1 min-h-[40px] cursor-pointer group"
                                      >
                                        {isTheoryOpen ? (
                                          <ChevronDown className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                                        ) : (
                                          <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300 mt-0.5 shrink-0" />
                                        )}
                                        <div className="min-w-0 flex-1 space-y-1">
                                          <div className="flex items-center flex-wrap gap-2">
                                            <span className="font-mono text-xs font-extrabold text-amber-400 tabular-nums">
                                              {theory.theoryNumber}
                                            </span>
                                            {isResidentCh3MainTheory(theory) && (
                                              <span className="text-[10px] font-black text-amber-200 bg-amber-950/85 border border-amber-500/70 px-1.5 py-0.5 rounded">
                                                🎯 3章メイン
                                              </span>
                                            )}
                                            {isResidentCh1MaintenanceTheory(theory) && (
                                              <span className="text-[10px] font-bold text-cyan-300 bg-cyan-950/85 border border-cyan-700/70 px-1.5 py-0.5 rounded">
                                                🔁 維持復習
                                              </span>
                                            )}
                                            <span className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                                              {theory.title}
                                            </span>
                                          </div>
                                          <div className="flex items-center flex-wrap gap-2 text-[11px] text-slate-400 font-mono tabular-nums">
                                            <span>{theory.priorityRank}ランク</span>
                                            <span aria-hidden="true">·</span>
                                            <span className="text-emerald-400">◎{counts.mastered}</span>
                                            <span className="text-amber-400">○{counts.learning}</span>
                                            <span className="text-rose-400">❌{counts.weak}</span>
                                            <span>/ {counts.total}柱</span>
                                            {theory.isRevised2027 && (
                                              <>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-pink-400 font-semibold">2027改正</span>
                                              </>
                                            )}
                                            {theory.bestScore > 0 && (
                                              <>
                                                <span aria-hidden="true">·</span>
                                                <span className="text-cyan-300">
                                                  最高 {theory.bestScore}点
                                                </span>
                                              </>
                                            )}
                                            <span aria-hidden="true">·</span>
                                            <span
                                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                                                (fiveStageStats.perTheoryDone[theory.id] || 0) === 5
                                                  ? 'bg-emerald-950/60 border-emerald-600/60 text-emerald-300'
                                                  : 'bg-slate-900 border-slate-700 text-slate-300'
                                              }`}
                                            >
                                              5段階 {fiveStageStats.perTheoryDone[theory.id] || 0}/5
                                            </span>
                                          </div>
                                        </div>
                                      </button>

                                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-6 sm:pl-0 shrink-0">
                                        {renderColoredStars(stage)}

                                        <button
                                          type="button"
                                          onClick={() =>
                                            onSelectTheoryForTraining(
                                              theory.id,
                                              Math.min(Math.max(stage, 1), 5),
                                              counts.weak > 0
                                            )
                                          }
                                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
                                        >
                                          <Play className="w-3.5 h-3.5 fill-slate-950" />
                                          <span>{stage <= 1 ? 'Lv.1特訓へ' : '特訓へ'}</span>
                                        </button>
                                      </div>
                                    </div>

                                    {/* Level 4 Sub-Toggle: Pillars Inside Theory */}
                                    {isTheoryOpen && (
                                      <div className="ml-4 sm:ml-6 pl-3 sm:pl-4 border-l border-slate-800 space-y-3 pt-1">
                                        {pillarTree.map((group, gIdx) => (
                                          <div key={gIdx} className="space-y-1.5">
                                            <div className="text-[11px] font-bold text-slate-400">
                                              {group.parentHeading}
                                            </div>
                                            <div className="space-y-1">
                                              {group.items.map((pillar, pIdx) => (
                                                <div
                                                  key={pIdx}
                                                  className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-slate-900/70 border border-slate-800/80 text-xs"
                                                >
                                                  <div className="flex items-center gap-2 min-w-0">
                                                    {pillar.status === 'mastered' ? (
                                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                                    ) : pillar.status === 'learning' ? (
                                                      <Circle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                                    ) : (
                                                      <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                                                    )}
                                                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                                                      {pillar.num}
                                                    </span>
                                                    <span className="text-slate-200 truncate">
                                                      {formatCleanPillarHeading(pillar.heading)}
                                                    </span>
                                                  </div>

                                                  <div className="flex items-center gap-2 shrink-0">
                                                    <span
                                                      className={`font-mono text-[11px] font-bold ${
                                                        pillar.status === 'mastered'
                                                          ? 'text-emerald-400'
                                                          : pillar.status === 'learning'
                                                          ? 'text-amber-400'
                                                          : 'text-rose-400'
                                                      }`}
                                                    >
                                                      {pillar.status === 'mastered'
                                                        ? '◎ 定着'
                                                        : pillar.status === 'learning'
                                                        ? '○ 骨格'
                                                        : '❌ 要復習'}
                                                    </span>
                                                    {pillar.status === 'weak' && (
                                                      <button
                                                        type="button"
                                                        onClick={() =>
                                                          onSelectTheoryForTraining(theory.id, 2, true)
                                                        }
                                                        className="min-h-[30px] px-2 py-0.5 rounded bg-rose-950/70 hover:bg-rose-900/70 border border-rose-700/60 text-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                                      >
                                                        <AlertTriangle className="w-3 h-3" />
                                                        <span>集中復習</span>
                                                      </button>
                                                    )}
                                                  </div>
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
