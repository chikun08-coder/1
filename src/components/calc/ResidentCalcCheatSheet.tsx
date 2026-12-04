import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitBranch,
  Layers,
  Plus,
  Search,
  Square,
  X,
} from 'lucide-react';
import {
  CheatSheetStageId,
  CheatSheetTopic,
  MASTER_FLOW_STAGES,
  MUSCLE_CHEAT_TOPICS,
  PROCESS_VISUAL_DIAGRAMS,
  ProcessVisualDiagram,
  RESIDENT_CALC_CHEAT_SHEET,
  TAX_LAW_AUDIT_ITEMS,
} from '../../data/residentCalcCheatSheet';
import { AnkiCard, CalculationItem } from '../../types';
import { StorageService } from '../../services/storage';
import { CARD_TYPE_META } from '../../utils/fsrsEngine';
import { getJSTDateString } from '../../utils/date';
import {
  buildAnkiCardFromCandidate,
  computeTopicLinkageMetrics,
  loadResidentReflections,
  TopicLinkageMetrics,
} from '../../utils/calcCheatSheetLinkage';
import { RetirementMuscleStudio } from './RetirementMuscleStudio';

export interface CheatSheetAnkiJumpTarget {
  deckPath?: string;
  sourceExamFilter?: string;
  searchQuery?: string;
  queueScope?: 'due' | 'all';
  workspaceTab?: 'study' | 'organize';
}

export interface CheatSheetJumpTarget {
  focusTopicId?: string;
  linkedTopicIds?: string[];
  searchQuery?: string;
  returnLabel?: string;
  ts: number;
}

interface ResidentCalcCheatSheetProps {
  calculations?: CalculationItem[];
  ankiCards?: AnkiCard[];
  initialTarget?: CheatSheetJumpTarget | null;
  onAddAnkiCards?: (cards: AnkiCard[]) => void;
  onJumpToCalculation?: (calcId?: string) => void;
  onJumpToPastExams?: () => void;
  onJumpToAnki?: (target: CheatSheetAnkiJumpTarget) => void;
  onReturnToMistakeNote?: () => void;
}

type QuickFilterMode = 'all' | 'priority_s' | 'r9_only' | 'weak_only' | 'audit_only';

const STAGE_ACTIVE_STYLES: Record<CheatSheetStageId, string> = {
  step1: 'bg-cyan-500/15 text-cyan-200 border-cyan-500/50',
  step2: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/50',
  step3: 'bg-amber-500/15 text-amber-200 border-amber-500/50',
  step4: 'bg-purple-500/15 text-purple-200 border-purple-500/50',
  step5: 'bg-rose-500/15 text-rose-200 border-rose-500/50',
};

const STAGE_ACCENT_TEXT: Record<CheatSheetStageId, string> = {
  step1: 'text-cyan-300',
  step2: 'text-emerald-300',
  step3: 'text-amber-300',
  step4: 'text-purple-300',
  step5: 'text-rose-300',
};

const KPI_TONE_CLASSES: Record<'cyan' | 'amber' | 'emerald' | 'rose', string> = {
  cyan: 'border-cyan-800/70 bg-cyan-950/20 text-cyan-200',
  amber: 'border-amber-800/70 bg-amber-950/20 text-amber-200',
  emerald: 'border-emerald-800/70 bg-emerald-950/20 text-emerald-200',
  rose: 'border-rose-800/70 bg-rose-950/20 text-rose-200',
};

const KPI_NUM_CLASSES: Record<'cyan' | 'amber' | 'emerald' | 'rose', string> = {
  cyan: 'text-cyan-300',
  amber: 'text-amber-300',
  emerald: 'text-emerald-300',
  rose: 'text-rose-300',
};

const DIAGRAM_TONE_CLASSES: Record<'default' | 'accent' | 'warn' | 'reform', string> = {
  default: 'border-slate-800 bg-slate-950/80',
  accent: 'border-cyan-700/60 bg-cyan-950/20',
  warn: 'border-rose-700/60 bg-rose-950/20',
  reform: 'border-amber-700/60 bg-amber-950/20',
};

function topicMatchesQuery(topic: CheatSheetTopic, q: string): { matched: boolean; matchedInLevel3: boolean } {
  if (!q) return { matched: true, matchedInLevel3: false };

  const level1And2 = [
    topic.stageLabel,
    topic.title,
    topic.level2Reason,
    ...(topic.kpiFigures || []).flatMap((k) => [k.value, k.label, k.sub || '']),
    ...(topic.diffComparisons || []).flatMap((d) => [d.label, d.oldValue, d.newValue, d.note || '']),
    ...topic.level1Lines.flatMap((l) => [l.condition, l.result]),
    ...topic.traps,
  ]
    .join(' ')
    .toLowerCase();

  const level3Text = [
    ...topic.level3Details.flatMap((d) => [d.heading, ...d.points]),
    ...(topic.tables || []).flatMap((t) => [
      t.caption,
      t.selectionCriterion,
      ...t.headers,
      ...t.rows.flatMap((r) => [
        r.bracket,
        r.criterion || '',
        r.formula,
        r.deductionOrRate,
        r.trapNote || '',
        r.roundingRule || '',
      ]),
      t.footnote || '',
    ]),
    ...(topic.verificationNotes || []).flatMap((v) => [
      v.title,
      v.originalText,
      v.issue,
      v.sourceEvidence,
      v.proposedCorrection,
    ]),
  ]
    .join(' ')
    .toLowerCase();

  const in12 = level1And2.includes(q);
  const in3 = level3Text.includes(q);
  return { matched: in12 || in3, matchedInLevel3: !in12 && in3 };
}

export const ResidentCalcCheatSheet: React.FC<ResidentCalcCheatSheetProps> = React.memo(({
  calculations = [],
  ankiCards = [],
  initialTarget,
  onAddAnkiCards,
  onJumpToCalculation,
  onJumpToPastExams,
  onJumpToAnki,
  onReturnToMistakeNote,
}) => {
  const [activeStage, setActiveStage] = useState<'all' | CheatSheetStageId>('all');
  const [quickFilter, setQuickFilter] = useState<QuickFilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showRetirementStudio, setShowRetirementStudio] = useState<boolean>(false);
  const [linkedTopicIdsFilter, setLinkedTopicIdsFilter] = useState<string[] | null>(null);
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(null);

  // Visual diagram panel state
  const [showVisualFlowPanel, setShowVisualFlowPanel] = useState<boolean>(true);
  const [visualFlowTab, setVisualFlowTab] = useState<'master' | 'processes'>('master');
  const [selectedDiagramId, setSelectedDiagramId] = useState<ProcessVisualDiagram['id']>('loss-offset');

  // Topic Level 3 & Candidate drawer states
  const [expandedLevel3Ids, setExpandedLevel3Ids] = useState<Record<string, boolean>>({});
  const [expandedCandidatePanelIds, setExpandedCandidatePanelIds] = useState<Record<string, boolean>>({});
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Record<string, boolean>>({});
  const [addedNoticeByTopic, setAddedNoticeByTopic] = useState<Record<string, string>>({});

  // Load saved mistake logs & reflections cleanly from existing storage
  const mistakeLogs = useMemo(() => StorageService.getAnkiMistakeLogs(), [ankiCards.length]);
  const fsrsSettings = useMemo(() => StorageService.getFsrsSettings(), []);
  const reflections = useMemo(() => {
    const allCalcIds = MUSCLE_CHEAT_TOPICS.flatMap((t) => t.linkage.calcIds);
    return loadResidentReflections(allCalcIds);
  }, [calculations]);

  // Precompute live metrics per topic without mutating or duplicating any DB
  const metricsByTopicId = useMemo(() => {
    const now = new Date();
    const map: Record<string, TopicLinkageMetrics> = {};
    MUSCLE_CHEAT_TOPICS.forEach((topic) => {
      map[topic.id] = computeTopicLinkageMetrics({
        topic,
        calculations,
        ankiCards,
        mistakeLogs,
        reflections,
        fsrsSettings,
        now,
      });
    });
    return map;
  }, [calculations, ankiCards, mistakeLogs, reflections, fsrsSettings]);

  const summaryCounts = useMemo(() => {
    const values = Object.values(metricsByTopicId);
    const weakCount = values.filter((m) => m.needsReview).length;
    const totalCandidates = MUSCLE_CHEAT_TOPICS.reduce((s, t) => s + t.ankiCandidates.length, 0);
    const uncoveredCandidates = values.reduce(
      (s, m) => s + m.candidateStates.filter((c) => !c.isDuplicateOrCovered).length,
      0
    );
    return {
      totalTopics: MUSCLE_CHEAT_TOPICS.length,
      weakCount,
      auditCount: TAX_LAW_AUDIT_ITEMS.length,
      totalCandidates,
      uncoveredCandidates,
    };
  }, [metricsByTopicId]);

  useEffect(() => {
    if (!initialTarget) return;
    setShowRetirementStudio(false);
    setActiveStage('all');
    setQuickFilter('all');

    if (initialTarget.linkedTopicIds && initialTarget.linkedTopicIds.length > 0) {
      setLinkedTopicIdsFilter(initialTarget.linkedTopicIds);
      setSearchQuery('');
      setExpandedLevel3Ids((prev) => {
        const next = { ...prev };
        initialTarget.linkedTopicIds?.forEach((id) => {
          next[id] = true;
        });
        return next;
      });
      setFocusedTopicId(initialTarget.focusTopicId || initialTarget.linkedTopicIds[0]);
      setShowVisualFlowPanel(false);
    } else if (initialTarget.focusTopicId) {
      setLinkedTopicIdsFilter(null);
      setSearchQuery('');
      setExpandedLevel3Ids((prev) => ({
        ...prev,
        [initialTarget.focusTopicId!]: true,
      }));
      setFocusedTopicId(initialTarget.focusTopicId);
      setShowVisualFlowPanel(false);
    } else if (initialTarget.searchQuery) {
      setLinkedTopicIdsFilter(null);
      setSearchQuery(initialTarget.searchQuery);
      setFocusedTopicId(null);
    }

    const scrollTargetId = initialTarget.focusTopicId || initialTarget.linkedTopicIds?.[0];
    if (scrollTargetId) {
      setTimeout(() => {
        const el = document.getElementById(`cheat-topic-${scrollTargetId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 120);
    }
  }, [initialTarget]);

  const filteredTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MUSCLE_CHEAT_TOPICS.map((topic) => {
      const searchRes = topicMatchesQuery(topic, q);
      return { topic, searchRes };
    }).filter(({ topic, searchRes }) => {
      if (linkedTopicIdsFilter && linkedTopicIdsFilter.length > 0) {
        if (!linkedTopicIdsFilter.includes(topic.id)) return false;
      }
      if (activeStage !== 'all' && topic.stageId !== activeStage) return false;
      if (quickFilter === 'priority_s' && topic.priority !== 'S') return false;
      if (quickFilter === 'r9_only' && !topic.isR9Point) return false;
      if (quickFilter === 'audit_only' && !topic.hasVerificationFlag) return false;
      if (quickFilter === 'weak_only' && !metricsByTopicId[topic.id]?.needsReview) return false;
      return searchRes.matched;
    });
  }, [activeStage, quickFilter, searchQuery, metricsByTopicId, linkedTopicIdsFilter]);

  const groupedByStage = useMemo(() => {
    return RESIDENT_CALC_CHEAT_SHEET.map((stage) => ({
      stage,
      items: filteredTopics.filter((item) => item.topic.stageId === stage.id),
    })).filter((g) => g.items.length > 0);
  }, [filteredTopics]);

  const activeProcessDiagram = useMemo(
    () =>
      PROCESS_VISUAL_DIAGRAMS.find((d) => d.id === selectedDiagramId) ||
      PROCESS_VISUAL_DIAGRAMS[0],
    [selectedDiagramId]
  );

  const toggleLevel3 = (topicId: string) => {
    setExpandedLevel3Ids((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const toggleAllLevel3 = () => {
    const allOpen =
      filteredTopics.length > 0 &&
      filteredTopics.every(({ topic }) => Boolean(expandedLevel3Ids[topic.id]));
    if (allOpen) {
      setExpandedLevel3Ids({});
    } else {
      const next: Record<string, boolean> = {};
      filteredTopics.forEach(({ topic }) => {
        next[topic.id] = true;
      });
      setExpandedLevel3Ids(next);
    }
  };

  const toggleCandidateSelection = (candId: string) => {
    setSelectedCandidateIds((prev) => ({ ...prev, [candId]: !prev[candId] }));
  };

  const handleAddSelectedCandidates = (topic: CheatSheetTopic, metrics: TopicLinkageMetrics) => {
    if (!onAddAnkiCards) return;
    const chosen = metrics.candidateStates
      .filter((cs) => selectedCandidateIds[cs.candidate.id])
      .map((cs) => cs.candidate);
    if (chosen.length === 0) return;

    const todayStr = getJSTDateString();
    const newCards = chosen.map((c) => buildAnkiCardFromCandidate(c, todayStr));

    // Register custom deck paths cleanly if not yet present
    const existingDecks = StorageService.getCustomAnkiDecks();
    const deckAdditions = Array.from(
      new Set(newCards.map((c) => c.deckName).filter((d) => !existingDecks.includes(d)))
    );
    if (deckAdditions.length > 0) {
      StorageService.saveCustomAnkiDecks([...existingDecks, ...deckAdditions]);
    }

    onAddAnkiCards(newCards);
    setSelectedCandidateIds((prev) => {
      const next = { ...prev };
      chosen.forEach((c) => {
        delete next[c.id];
      });
      return next;
    });
    setAddedNoticeByTopic((prev) => ({
      ...prev,
      [topic.id]: `${newCards.length}枚をFSRS学習キューへ追加しました`,
    }));
    setTimeout(() => {
      setAddedNoticeByTopic((prev) => {
        const next = { ...prev };
        delete next[topic.id];
        return next;
      });
    }, 3500);
  };

  const allExpandedNow =
    filteredTopics.length > 0 &&
    filteredTopics.every(({ topic }) => Boolean(expandedLevel3Ids[topic.id]));

  return (
    <div className="space-y-5">
      {/* ================================================================
          1. COMPACT CONTROL & FILTER HEADER (Mobile-First, >=44px Hitboxes)
          ================================================================ */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold text-emerald-300">住民税 計算直前暗記シート</span>
              <span aria-hidden="true">·</span>
              <span>令和9年度改正（令和8年分所得）統一</span>
              <span aria-hidden="true">·</span>
              <span>森林環境税除外</span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              Ⅰ〜Ⅴ 全工程 最重要暗記事項・速算表まとめ
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              LEVEL 1（3秒判定）→ LEVEL 2（背景理解）→ LEVEL 3（詳細・速算表展開）。既存FSRS/過去問ミスと直結。
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {onReturnToMistakeNote && (
              <button
                type="button"
                onClick={onReturnToMistakeNote}
                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-cyan-500/20"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>ミスノートへ戻る</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowRetirementStudio(!showRetirementStudio)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-amber-400/20"
            >
              <span>{showRetirementStudio ? '← 暗記シート一覧へ戻る' : '🔥 退職所得 完全攻略Muscle+'}</span>
            </button>

            {onJumpToPastExams && (
              <button
                type="button"
                onClick={onJumpToPastExams}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] text-xs font-semibold text-cyan-200 bg-slate-900 border border-cyan-700/50 rounded-xl hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>過去問演習へ戻る</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {linkedTopicIdsFilter && linkedTopicIdsFilter.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-950/30 border border-emerald-700/50 text-xs">
            <div className="flex items-center gap-2 text-emerald-200 font-semibold">
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                ミスノート連携中の関連シートのみ表示しています（{linkedTopicIdsFilter.length}件）
                {initialTarget?.returnLabel ? ` · ${initialTarget.returnLabel}` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLinkedTopicIdsFilter(null);
                setFocusedTopicId(null);
              }}
              className="px-3 min-h-[34px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              全論点（Ⅰ〜Ⅴ）を表示する
            </button>
          </div>
        )}

        {/* Live Telemetry Summary Strip (No pill clutter) */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-mono tabular-nums pt-1 border-t border-slate-800/80">
          <span>
            全 <strong className="text-white">{summaryCounts.totalTopics}</strong> 論点
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>
            要復習・弱点 <strong className={summaryCounts.weakCount > 0 ? 'text-rose-300' : 'text-emerald-300'}>{summaryCounts.weakCount}</strong> 件
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>
            法令要確認 <strong className="text-amber-300">{summaryCounts.auditCount}</strong> 件
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span>
            厳選Anki候補未登録 <strong className="text-cyan-300">{summaryCounts.uncoveredCandidates}</strong>/{summaryCounts.totalCandidates} 枚
          </span>
        </div>

        {/* 5-Stage Pipeline Interactive Filter */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveStage('all')}
            className={`px-3 min-h-[44px] text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeStage === 'all'
                ? 'bg-slate-800 text-white border-slate-600'
                : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200'
            }`}
          >
            すべて (Ⅰ〜Ⅴ)
          </button>

          {RESIDENT_CALC_CHEAT_SHEET.map((stage, idx) => {
            const isSelected = activeStage === stage.id;
            return (
              <React.Fragment key={stage.id}>
                <button
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  className={`px-3 min-h-[44px] text-xs font-bold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? STAGE_ACTIVE_STYLES[stage.id]
                      : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {stage.roman} {stage.title}
                </button>
                {idx < RESIDENT_CALC_CHEAT_SHEET.length - 1 && (
                  <span className="text-slate-600 text-xs select-none hidden sm:inline" aria-hidden="true">
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Search & Smart Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-800/80">
          <div className="relative flex-1 min-w-[220px] lg:max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="キーワード検索（74万, 62万, 特定親族, 30万, 調整控除, 切捨）"
              className="w-full min-h-[44px] bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-10 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="検索をクリア"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: '全論点' },
                { id: 'priority_s', label: 'S最優先' },
                { id: 'r9_only', label: 'R9改正' },
                { id: 'weak_only', label: `要復習 (${summaryCounts.weakCount})` },
                { id: 'audit_only', label: `要確認 (${summaryCounts.auditCount})` },
              ] as Array<{ id: QuickFilterMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setQuickFilter(opt.id)}
                className={`px-3 min-h-[44px] text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quickFilter === opt.id
                    ? opt.id === 'weak_only'
                      ? 'bg-rose-500/20 text-rose-200 border-rose-500/60'
                      : opt.id === 'audit_only' || opt.id === 'r9_only'
                      ? 'bg-amber-500/20 text-amber-200 border-amber-500/60'
                      : 'bg-cyan-500/20 text-cyan-200 border-cyan-500/60'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}

            <button
              type="button"
              onClick={toggleAllLevel3}
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] text-xs font-semibold rounded-xl border border-slate-800 bg-slate-950 text-slate-300 hover:text-white hover:border-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {allExpandedNow ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{allExpandedNow ? '詳細を閉じる' : '詳細を一括展開'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ================================================================
          2. VISUAL FLOW DIAGRAMS PANEL (Ⅰ→Ⅴ Master + 6 Key Processes)
          ================================================================ */}
      <section className="rounded-2xl bg-[#0F172A] border border-slate-800 overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-cyan-400 shrink-0" />
            <h3 className="text-sm font-bold text-white">計算の流れ・構造ビジュアル図解</h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setShowVisualFlowPanel(true);
                setVisualFlowTab('master');
              }}
              className={`px-3 min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                showVisualFlowPanel && visualFlowTab === 'master'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              Ⅰ→Ⅴ 全体フロー図
            </button>
            <button
              type="button"
              onClick={() => {
                setShowVisualFlowPanel(true);
                setVisualFlowTab('processes');
              }}
              className={`px-3 min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                showVisualFlowPanel && visualFlowTab === 'processes'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
              }`}
            >
              6つの重点プロセス図解
            </button>
            <button
              type="button"
              onClick={() => setShowVisualFlowPanel((v) => !v)}
              className="px-3 min-h-[44px] rounded-xl text-xs font-semibold border border-slate-800 bg-slate-950 text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
            >
              {showVisualFlowPanel ? '折りたたむ' : '開く'}
            </button>
          </div>
        </div>

        {showVisualFlowPanel && (
          <div className="p-4 sm:p-5 space-y-4">
            {visualFlowTab === 'master' ? (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-400">
                  各工程で「何を入力し、何を処理・控除し、何を次へ渡すか」の縦フロー。工程カードをタップすると該当論点へ絞り込めます。
                </p>

                <div className="space-y-2">
                  {MASTER_FLOW_STAGES.map((st, idx) => (
                    <React.Fragment key={st.id}>
                      <button
                        type="button"
                        onClick={() => setActiveStage(st.id)}
                        className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${st.colorBorder} ${st.colorBg} hover:border-slate-500`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className={`text-sm font-bold ${st.colorText}`}>
                            {st.roman}　{st.title}
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-slate-300">
                            {st.roundingRule}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800/80">
                            <div className="text-[10px] font-semibold text-slate-400 mb-0.5">入力（INPUT）</div>
                            <div className="text-slate-200 leading-snug">{st.input}</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800/80">
                            <div className="text-[10px] font-semibold text-slate-400 mb-0.5">計算・処理</div>
                            <div className="text-slate-100 font-medium leading-snug">{st.compute}</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800/80">
                            <div className="text-[10px] font-semibold text-slate-400 mb-0.5">控除する項目</div>
                            <div className="text-slate-200 leading-snug">{st.deduct}</div>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-950/75 border border-slate-800/80">
                            <div className="text-[10px] font-semibold text-slate-400 mb-0.5">次工程へ渡す出力</div>
                            <div className={`font-semibold leading-snug ${st.colorText}`}>{st.output}</div>
                          </div>
                        </div>
                      </button>

                      {idx < MASTER_FLOW_STAGES.length - 1 && (
                        <div className="flex justify-center py-0.5" aria-hidden="true">
                          <ArrowDown className="w-4 h-4 text-slate-500" />
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  {PROCESS_VISUAL_DIAGRAMS.map((diag) => {
                    const active = diag.id === activeProcessDiagram.id;
                    return (
                      <button
                        key={diag.id}
                        type="button"
                        onClick={() => setSelectedDiagramId(diag.id)}
                        className={`px-3 min-h-[44px] rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50'
                            : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        {diag.shortTitle}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm sm:text-base font-bold text-white">{activeProcessDiagram.title}</h4>
                    <button
                      type="button"
                      onClick={() => setActiveStage(activeProcessDiagram.stageId)}
                      className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 underline cursor-pointer min-h-[36px]"
                    >
                      該当工程へ絞り込む
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{activeProcessDiagram.summary}</p>

                  <div className="space-y-2 pt-1">
                    {activeProcessDiagram.steps.map((step, sIdx) => (
                      <React.Fragment key={sIdx}>
                        <div
                          className={`p-3 rounded-xl border ${
                            DIAGRAM_TONE_CLASSES[step.tone || 'default']
                          } space-y-1`}
                        >
                          <div className="flex flex-wrap items-baseline gap-2">
                            {step.stepNum && (
                              <span className="text-[11px] font-mono font-bold text-cyan-300 shrink-0">
                                {step.stepNum}
                              </span>
                            )}
                            <span className="text-xs sm:text-sm font-bold text-white">{step.title}</span>
                          </div>
                          <div className="text-xs font-mono tabular-nums text-slate-100 leading-relaxed">
                            {step.formulaOrRule}
                          </div>
                          {step.subNote && (
                            <div className="text-[11px] text-amber-300/90 leading-relaxed">{step.subNote}</div>
                          )}
                        </div>
                        {sIdx < activeProcessDiagram.steps.length - 1 && (
                          <div className="flex justify-center" aria-hidden="true">
                            <ArrowDown className="w-3.5 h-3.5 text-slate-500" />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>

                  {activeProcessDiagram.exceptionStrip && (
                    <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-800/60 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{activeProcessDiagram.exceptionStrip.title}</span>
                      </div>
                      <ul className="space-y-1 text-xs text-rose-100/90 leading-relaxed">
                        {activeProcessDiagram.exceptionStrip.items.map((item, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-rose-400 select-none shrink-0">×</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ================================================================
          3. TOPIC LIST BY STAGE (LEVEL 1 -> LEVEL 2 -> TRAPS -> LEVEL 3 -> ACTION)
          ================================================================ */}
      {showRetirementStudio ? (
        <RetirementMuscleStudio onBackToCalcList={() => setShowRetirementStudio(false)} />
      ) : groupedByStage.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-3">
          <div className="text-sm font-bold text-white">条件に一致する暗記論点がありません</div>
          <p className="text-xs text-slate-400">
            検索語またはフィルタ条件を解除して全論点を表示してください。
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveStage('all');
              setQuickFilter('all');
              setSearchQuery('');
            }}
            className="px-4 min-h-[44px] text-xs font-semibold bg-slate-800 text-white rounded-xl hover:bg-slate-700 transition-colors cursor-pointer"
          >
            フィルタをすべて解除
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByStage.map(({ stage, items }) => (
            <section
              key={stage.id}
              className="rounded-2xl bg-[#0F172A] border border-slate-800 p-4 sm:p-5 space-y-4"
            >
              {/* Stage Banner */}
              <div className="pb-3 border-b border-slate-800 space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className={`text-base sm:text-lg font-bold ${STAGE_ACCENT_TEXT[stage.id]}`}>
                    {stage.roman}　{stage.title}
                  </h3>
                  <span className="text-xs text-slate-400">{stage.subtitle}</span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono tabular-nums text-slate-200">
                  {stage.quickFormula}
                </div>
              </div>

              {/* Topics */}
              <div className="space-y-4">
                {items.map(({ topic, searchRes }) => {
                  const metrics = metricsByTopicId[topic.id];
                  const isLevel3Open = Boolean(expandedLevel3Ids[topic.id]) || searchRes.matchedInLevel3;
                  const isCandOpen = Boolean(expandedCandidatePanelIds[topic.id]);
                  const selectedCandCount = (metrics?.candidateStates || []).filter(
                    (cs) => selectedCandidateIds[cs.candidate.id]
                  ).length;

                  const statusColor =
                    metrics?.statusLabel === '要復習・弱点'
                      ? 'text-rose-300'
                      : metrics?.statusLabel === '定着途中'
                      ? 'text-amber-300'
                      : metrics?.statusLabel === '安定習得'
                      ? 'text-emerald-300'
                      : 'text-slate-400';

                  const isFocused = focusedTopicId === topic.id;
                  return (
                    <article
                      id={`cheat-topic-${topic.id}`}
                      key={topic.id}
                      className={`rounded-2xl bg-slate-950/90 border p-4 sm:p-5 space-y-4 transition-colors ${
                        isFocused
                          ? 'border-cyan-400 ring-2 ring-cyan-500/20'
                          : 'border-slate-800'
                      }`}
                    >
                      {/* Topic Header: Clean Typographic Metadata + Live Telemetry */}
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-400">
                            <span className={`font-bold ${STAGE_ACCENT_TEXT[topic.stageId]}`}>
                              {topic.priority}ランク
                            </span>
                            {topic.isR9Point && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-amber-300">R9改正重点</span>
                              </>
                            )}
                            {topic.hasVerificationFlag && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-rose-300">法令・数値 要確認あり</span>
                              </>
                            )}
                          </div>

                          {metrics && (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums">
                              <span className={`font-bold ${statusColor}`}>{metrics.statusLabel}</span>
                              {metrics.matchedAnkiCount > 0 && (
                                <>
                                  <span className="text-slate-600" aria-hidden="true">·</span>
                                  <span className="text-slate-300">Anki {metrics.matchedAnkiCount}枚</span>
                                </>
                              )}
                              {metrics.dueAnkiCount > 0 && (
                                <>
                                  <span className="text-slate-600" aria-hidden="true">·</span>
                                  <span className="text-amber-300 font-bold">期日 {metrics.dueAnkiCount}枚</span>
                                </>
                              )}
                              {metrics.avgRetrievabilityPercent !== null && (
                                <>
                                  <span className="text-slate-600" aria-hidden="true">·</span>
                                  <span className="text-cyan-300">平均R {metrics.avgRetrievabilityPercent}%</span>
                                </>
                              )}
                              {metrics.totalMistakeCount > 0 && (
                                <>
                                  <span className="text-slate-600" aria-hidden="true">·</span>
                                  <span className="text-rose-300 font-bold">ミス記録 {metrics.totalMistakeCount}件</span>
                                </>
                              )}
                            </div>
                          )}
                        </div>

                        <h4 className="text-base sm:text-lg font-bold text-white leading-snug">
                          {topic.title}
                        </h4>
                      </div>

                      {/* Visual KPI Numbers Row */}
                      {topic.kpiFigures && topic.kpiFigures.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {topic.kpiFigures.map((kpi, kIdx) => {
                            const tone = kpi.tone || 'cyan';
                            return (
                              <div
                                key={kIdx}
                                className={`p-3 rounded-xl border ${KPI_TONE_CLASSES[tone]} space-y-0.5`}
                              >
                                <div className={`text-lg sm:text-xl font-black font-mono tabular-nums ${KPI_NUM_CLASSES[tone]}`}>
                                  {kpi.value}
                                </div>
                                <div className="text-xs font-bold text-white">{kpi.label}</div>
                                {kpi.sub && <div className="text-[11px] text-slate-400">{kpi.sub}</div>}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Side-by-Side Diff Comparisons */}
                      {topic.diffComparisons && topic.diffComparisons.length > 0 && (
                        <div className="space-y-2">
                          {topic.diffComparisons.map((diff, dIdx) => (
                            <div
                              key={dIdx}
                              className={`p-3 rounded-xl border ${
                                diff.needsCheck
                                  ? 'border-rose-700/60 bg-rose-950/15'
                                  : 'border-amber-800/60 bg-amber-950/15'
                              } space-y-2`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-200">
                                <span>改正・比較ポイント：{diff.label}</span>
                                {diff.needsCheck && (
                                  <span className="text-rose-300 font-mono">※要確認</span>
                                )}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono tabular-nums">
                                <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800">
                                  <div className="text-[10px] font-sans text-slate-400 mb-0.5">旧基準 / 比較元</div>
                                  <div className="text-slate-300">{diff.oldValue}</div>
                                </div>
                                <div className="p-2.5 rounded-lg bg-slate-900/90 border border-amber-700/50">
                                  <div className="text-[10px] font-sans text-amber-300 mb-0.5">R9基準 / 照合先</div>
                                  <div className="text-amber-200 font-bold">{diff.newValue}</div>
                                </div>
                              </div>
                              {diff.note && <div className="text-[11px] text-slate-300">{diff.note}</div>}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* LEVEL 1: 3-Second Judgment */}
                      <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-800/60 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <Layers className="w-3.5 h-3.5 shrink-0" />
                          <span>LEVEL 1｜3秒判定</span>
                        </div>
                        <div className="space-y-1.5">
                          {topic.level1Lines.map((line, lIdx) => (
                            <div
                              key={lIdx}
                              className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2 text-xs leading-relaxed"
                            >
                              <span className="font-bold text-slate-200 shrink-0 sm:min-w-[165px]">
                                {line.condition}
                              </span>
                              <span className="hidden sm:inline text-cyan-400 select-none" aria-hidden="true">
                                →
                              </span>
                              <span
                                className={`font-mono tabular-nums ${
                                  line.emphasis ? 'text-cyan-200 font-semibold' : 'text-slate-200'
                                }`}
                              >
                                {line.result}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* LEVEL 2: Background & Conceptual Understanding */}
                      <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1">
                        <div className="text-xs font-bold text-emerald-300">LEVEL 2｜背景・理解（なぜそうするか）</div>
                        <p className="text-xs text-slate-200 leading-relaxed">{topic.level2Reason}</p>
                      </div>

                      {/* Separated Mistake Traps */}
                      <div className="p-3.5 rounded-xl bg-rose-950/15 border border-rose-800/50 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>間違えやすいポイント（試験トラップ）</span>
                        </div>
                        <ul className="space-y-1 text-xs text-rose-100/90 leading-relaxed">
                          {topic.traps.map((trap, tIdx) => (
                            <li key={tIdx} className="flex items-start gap-2">
                              <span className="text-rose-400 font-mono shrink-0">{tIdx + 1}.</span>
                              <span>{trap}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* LEVEL 3: Collapsible Details, Responsive Quick Tables & Law Audit */}
                      <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900/40">
                        <button
                          type="button"
                          onClick={() => toggleLevel3(topic.id)}
                          className="w-full px-4 min-h-[46px] flex items-center justify-between gap-2 text-left text-xs font-bold text-slate-200 hover:bg-slate-900/80 transition-colors cursor-pointer"
                        >
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-purple-300">LEVEL 3｜詳細・例外・速算表</span>
                            <span className="text-[11px] font-mono text-slate-400 font-normal">
                              （詳細 {topic.level3Details.length}ブロック
                              {topic.tables && topic.tables.length > 0 ? ` · 速算表 ${topic.tables.length}点` : ''}
                              {topic.verificationNotes && topic.verificationNotes.length > 0
                                ? ` · 要確認 ${topic.verificationNotes.length}件`
                                : ''}
                              ）
                            </span>
                          </span>
                          {isLevel3Open ? (
                            <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>

                        {isLevel3Open && (
                          <div className="p-4 border-t border-slate-800 space-y-4 bg-slate-950/60">
                            {/* Detail Bullet Groups */}
                            {topic.level3Details.map((group, gIdx) => (
                              <div key={gIdx} className="space-y-1.5">
                                <div className="text-xs font-bold text-purple-200">{group.heading}</div>
                                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                                  {group.points.map((pt, pIdx) => (
                                    <li key={pIdx} className="flex items-start gap-2">
                                      <span className="text-slate-500 select-none shrink-0">•</span>
                                      <span className="whitespace-pre-line">{pt}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}

                            {/* Responsive Quick Tables: Mobile Cards + Desktop Table */}
                            {topic.tables &&
                              topic.tables.map((tbl) => (
                                <div key={tbl.id} className="space-y-2.5 pt-1">
                                  <div className="space-y-1">
                                    <div className="text-xs font-bold text-white">{tbl.caption}</div>
                                    <div className="text-[11px] text-cyan-200/90 bg-cyan-950/20 border border-cyan-800/50 rounded-lg px-3 py-1.5">
                                      選択基準：{tbl.selectionCriterion}
                                    </div>
                                  </div>

                                  {/* Mobile Vertical Stacked Cards (< md) */}
                                  <div className="space-y-2 md:hidden">
                                    {tbl.rows.map((row, rIdx) => (
                                      <div
                                        key={rIdx}
                                        className={`p-3 rounded-xl border space-y-1.5 text-xs ${
                                          row.needsCheck
                                            ? 'border-rose-700/60 bg-rose-950/20'
                                            : row.highlightR9
                                            ? 'border-amber-700/60 bg-amber-950/20'
                                            : 'border-slate-800 bg-slate-900/70'
                                        }`}
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-1">
                                          <span className="font-bold text-white">{row.bracket}</span>
                                          <span className="text-[11px] font-mono">
                                            {row.highlightR9 && <span className="text-amber-300 font-bold">R9改正</span>}
                                            {row.needsCheck && (
                                              <span className="text-rose-300 font-bold ml-1.5">要確認</span>
                                            )}
                                          </span>
                                        </div>

                                        <div className="grid grid-cols-1 gap-1 font-mono tabular-nums pt-1 border-t border-slate-800/80">
                                          <div>
                                            <span className="text-[10px] font-sans text-slate-400 mr-1.5">
                                              {tbl.headers[1]}:
                                            </span>
                                            <span className="text-cyan-200 font-semibold">{row.formula}</span>
                                          </div>
                                          <div>
                                            <span className="text-[10px] font-sans text-slate-400 mr-1.5">
                                              {tbl.headers[2]}:
                                            </span>
                                            <span className="text-slate-200">{row.deductionOrRate}</span>
                                          </div>
                                          {(row.trapNote || row.roundingRule) && (
                                            <div className="text-[11px] font-sans text-amber-200/90">
                                              {[row.roundingRule, row.trapNote].filter(Boolean).join(' ／ ')}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  {/* Desktop Ledger Table (md+) */}
                                  <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800">
                                    <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                                      <thead>
                                        <tr className="bg-slate-900 border-b border-slate-800 text-slate-300">
                                          {tbl.headers.map((header, hIdx) => (
                                            <th key={hIdx} className="px-3 py-2.5 font-semibold whitespace-nowrap">
                                              {header}
                                            </th>
                                          ))}
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-800/80">
                                        {tbl.rows.map((row, rIdx) => (
                                          <tr
                                            key={rIdx}
                                            className={
                                              row.needsCheck
                                                ? 'bg-rose-950/20 text-rose-100'
                                                : row.highlightR9
                                                ? 'bg-amber-950/20 text-amber-100'
                                                : 'bg-slate-950/70 text-slate-200'
                                            }
                                          >
                                            <td className="px-3 py-2.5 align-top font-sans font-semibold">
                                              <div>{row.bracket}</div>
                                              {(row.highlightR9 || row.needsCheck) && (
                                                <div className="text-[10px] mt-0.5 font-mono">
                                                  {row.highlightR9 && <span className="text-amber-300">R9改正ライン</span>}
                                                  {row.needsCheck && (
                                                    <span className="text-rose-300 ml-1.5">要確認</span>
                                                  )}
                                                </div>
                                              )}
                                            </td>
                                            <td className="px-3 py-2.5 align-top whitespace-pre-line">{row.formula}</td>
                                            <td className="px-3 py-2.5 align-top whitespace-pre-line">
                                              {row.deductionOrRate}
                                            </td>
                                            <td className="px-3 py-2.5 align-top font-sans text-slate-300 whitespace-pre-line">
                                              {[row.roundingRule, row.trapNote].filter(Boolean).join('\n') || '—'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {tbl.footnote && (
                                    <p className="text-[11px] text-slate-400 leading-relaxed">{tbl.footnote}</p>
                                  )}
                                </div>
                              ))}

                            {/* Law & Figure Audit Verification Panel */}
                            {topic.verificationNotes && topic.verificationNotes.length > 0 && (
                              <div className="space-y-2 pt-1">
                                {topic.verificationNotes.map((audit) => (
                                  <div
                                    key={audit.id}
                                    className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-700/60 space-y-2 text-xs"
                                  >
                                    <div className="font-bold text-amber-300">
                                      法令・改正要確認｜{audit.title}
                                    </div>
                                    <div className="grid grid-cols-1 gap-1.5 text-slate-200 leading-relaxed">
                                      <div>
                                        <span className="font-bold text-slate-400 mr-1.5">原文:</span>
                                        <span className="font-mono">{audit.originalText}</span>
                                      </div>
                                      <div>
                                        <span className="font-bold text-rose-300 mr-1.5">問題箇所:</span>
                                        <span>{audit.issue}</span>
                                      </div>
                                      <div>
                                        <span className="font-bold text-cyan-300 mr-1.5">確認根拠:</span>
                                        <span>{audit.sourceEvidence}</span>
                                      </div>
                                      <div>
                                        <span className="font-bold text-emerald-300 mr-1.5">修正案:</span>
                                        <span>{audit.proposedCorrection}</span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Connected Actions & Selective Anki Candidate Drawer */}
                      <div className="pt-2 border-t border-slate-800/80 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {onJumpToCalculation && metrics?.bestJumpCalcId && (
                            <button
                              type="button"
                              onClick={() => onJumpToCalculation(metrics.bestJumpCalcId)}
                              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-700/50 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
                            >
                              <Calculator className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span>
                                関連計算を解く（{metrics.bestJumpCalcTitle || '演習問題'}）
                              </span>
                            </button>
                          )}

                          {onJumpToAnki && (
                            <button
                              type="button"
                              onClick={() =>
                                onJumpToAnki({
                                  deckPath: topic.linkage.deckPath || '住民税::TAC過去問集',
                                  sourceExamFilter: topic.linkage.sourceExamFilter,
                                  searchQuery: topic.linkage.keywords[0] || '',
                                  queueScope: (metrics?.dueAnkiCount || 0) > 0 ? 'due' : 'all',
                                  workspaceTab: topic.linkage.sourceExamFilter ? 'study' : 'organize',
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-700/50 text-xs font-semibold text-amber-200 transition-colors cursor-pointer"
                            >
                              <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span>
                                関連Anki演習を開く
                                {metrics && metrics.matchedAnkiCount > 0
                                  ? ` (${metrics.matchedAnkiCount}枚${
                                      metrics.dueAnkiCount > 0 ? ` · 期日${metrics.dueAnkiCount}` : ''
                                    })`
                                  : ''}
                              </span>
                            </button>
                          )}

                          {onAddAnkiCards && topic.ankiCandidates.length > 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedCandidatePanelIds((prev) => ({
                                  ...prev,
                                  [topic.id]: !prev[topic.id],
                                }))
                              }
                              className="inline-flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-700/50 text-xs font-semibold text-emerald-200 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>
                                Anki追加候補（{topic.ankiCandidates.length}枚・選択式）
                              </span>
                            </button>
                          )}
                        </div>

                        {addedNoticeByTopic[topic.id] && (
                          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-950/40 border border-emerald-700/60 text-xs text-emerald-200 font-semibold">
                            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span>{addedNoticeByTopic[topic.id]}</span>
                          </div>
                        )}

                        {isCandOpen && metrics && (
                          <div className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-emerald-300">
                                1論点1カード厳選候補（重複確認済み・自動追加なし）
                              </span>
                              <span className="text-[11px] text-slate-400">
                                追加したいカードのみチェックして登録してください
                              </span>
                            </div>

                            <div className="space-y-2">
                              {metrics.candidateStates.map(({ candidate, isDuplicateOrCovered, matchedCardFront, similarityPercent }) => {
                                const isChecked = Boolean(selectedCandidateIds[candidate.id]);
                                const meta = CARD_TYPE_META[candidate.cardType];
                                return (
                                  <button
                                    key={candidate.id}
                                    type="button"
                                    onClick={() => toggleCandidateSelection(candidate.id)}
                                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                                      isChecked
                                        ? 'bg-emerald-950/25 border-emerald-500/60'
                                        : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                                    }`}
                                  >
                                    <div className="flex items-start gap-2.5">
                                      <span className="mt-0.5 text-emerald-400 shrink-0">
                                        {isChecked ? (
                                          <CheckSquare className="w-4 h-4" />
                                        ) : (
                                          <Square className="w-4 h-4 text-slate-500" />
                                        )}
                                      </span>
                                      <div className="flex-1 min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                                          <span className="font-bold text-cyan-300">{meta.label}</span>
                                          <span className="text-slate-600" aria-hidden="true">·</span>
                                          <span className="text-slate-400">{candidate.deckName.replace(/::/g, ' › ')}</span>
                                          <span className="text-slate-600" aria-hidden="true">·</span>
                                          {isDuplicateOrCovered ? (
                                            <span className="text-amber-300 font-semibold">
                                              類似既存カードあり ({similarityPercent}%)
                                            </span>
                                          ) : (
                                            <span className="text-emerald-300 font-semibold">未登録・追加可</span>
                                          )}
                                        </div>

                                        <div className="text-xs font-bold text-white leading-snug">
                                          Q: {candidate.front}
                                        </div>
                                        <div className="text-xs text-slate-300 whitespace-pre-line leading-relaxed">
                                          A: {candidate.back}
                                        </div>
                                        {isDuplicateOrCovered && matchedCardFront && (
                                          <div className="text-[11px] text-amber-200/80 pt-0.5">
                                            既存類似: 「{matchedCardFront.slice(0, 60)}…」
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                disabled={selectedCandCount === 0}
                                onClick={() => handleAddSelectedCandidates(topic, metrics)}
                                className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                              >
                                <Plus className="w-4 h-4" />
                                <span>選択した {selectedCandCount} 枚をAnkiに追加</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {onReturnToMistakeNote && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#0F172A] border border-cyan-700/50">
          <div className="text-xs text-slate-300">
            関連シートの確認が終わったら、元のミスノート画面へ戻れます。
          </div>
          <button
            type="button"
            onClick={onReturnToMistakeNote}
            className="inline-flex items-center gap-1.5 px-4 min-h-[44px] text-xs font-bold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>ミスノートへ戻る</span>
          </button>
        </div>
      )}
    </div>
  );
});
