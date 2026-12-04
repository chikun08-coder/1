import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Calculator,
  Check,
  FileText,
  Flame,
  Link2,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CalculationItem,
  MistakeLinkedTarget,
  SubjectId,
  TheoryItem,
} from '../../types';
import { MUSCLE_CHEAT_TOPICS } from '../../data/residentCalcCheatSheet';
import { SUBJECT_NAMES } from '../../utils/analytics';
import {
  dedupeMistakeLinkedTargets,
  suggestRelatedTargetsForMistake,
} from '../../utils/mistakeLinkage';

interface MistakeLinkPickerProps {
  selectedTargets: MistakeLinkedTarget[];
  onChange: (nextTargets: MistakeLinkedTarget[]) => void;
  contextText: string;
  subjectId?: SubjectId;
  sourceId?: string;
  theories?: TheoryItem[];
  calculations?: CalculationItem[];
  compact?: boolean;
}

type PickerTab = 'cheat_sheet' | 'theory' | 'calc';

export const MistakeLinkPicker: React.FC<MistakeLinkPickerProps> = React.memo(({
  selectedTargets,
  onChange,
  contextText,
  subjectId,
  sourceId,
  theories = [],
  calculations = [],
  compact = false,
}) => {
  const [isBrowserOpen, setIsBrowserOpen] = useState<boolean>(!compact);
  const [activeTab, setActiveTab] = useState<PickerTab>('cheat_sheet');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectId>(
    subjectId || 'resident'
  );
  const deferredContextText = useDeferredValue(contextText);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const selectedKeys = useMemo(
    () => new Set(selectedTargets.map((t) => `${t.kind}:${t.id}`)),
    [selectedTargets]
  );

  const autoSuggestions = useMemo(() => {
    const raw = suggestRelatedTargetsForMistake({
      text: deferredContextText,
      subjectId,
      sourceId,
      theories,
      calculations,
      maxPerKind: 4,
    });
    return raw.filter((t) => !selectedKeys.has(`${t.kind}:${t.id}`));
  }, [deferredContextText, subjectId, sourceId, theories, calculations, selectedKeys]);

  const toggleTarget = (target: MistakeLinkedTarget) => {
    const key = `${target.kind}:${target.id}`;
    if (selectedKeys.has(key)) {
      onChange(selectedTargets.filter((t) => `${t.kind}:${t.id}` !== key));
    } else {
      onChange(dedupeMistakeLinkedTargets([...selectedTargets, target]));
    }
  };

  const addAllSuggestions = () => {
    if (autoSuggestions.length === 0) return;
    onChange(dedupeMistakeLinkedTargets([...selectedTargets, ...autoSuggestions]));
  };

  const cheatSheetOptions = useMemo(() => {
    if (!isBrowserOpen) return [];
    const q = deferredSearchQuery.trim().toLowerCase();
    const list: MistakeLinkedTarget[] = [
      ...MUSCLE_CHEAT_TOPICS.map((topic) => ({
        kind: 'cheat_sheet' as const,
        id: topic.id,
        label: topic.title,
        subLabel: `${topic.stageLabel} · ${topic.priority}ランク`,
      })),
      {
        kind: 'retirement_studio' as const,
        id: 'retirement_muscle',
        label: '退職所得 完全攻略Muscle+',
        subLabel: '退職所得専用スタジオ',
      },
    ];
    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.subLabel || '').toLowerCase().includes(q)
    );
  }, [isBrowserOpen, deferredSearchQuery]);

  const theoryOptions = useMemo(() => {
    if (!isBrowserOpen || activeTab !== 'theory') return [];
    const q = deferredSearchQuery.trim().toLowerCase();
    return theories
      .filter((t) => (subjectFilter === 'all' ? true : t.subjectId === subjectFilter))
      .filter((t) => {
        if (!q) return true;
        return (
          t.theoryNumber.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      })
      .map((t) => ({
        kind: 'theory' as const,
        id: t.id,
        label: `${t.theoryNumber} ${t.title}`,
        subLabel: `${SUBJECT_NAMES[t.subjectId]} · ${t.priorityRank}ランク`,
      }));
  }, [isBrowserOpen, activeTab, theories, subjectFilter, deferredSearchQuery]);

  const calcOptions = useMemo(() => {
    if (!isBrowserOpen || activeTab !== 'calc') return [];
    const q = deferredSearchQuery.trim().toLowerCase();
    return calculations
      .filter((c) => (subjectFilter === 'all' ? true : c.subjectId === subjectFilter))
      .filter((c) => {
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      })
      .map((c) => ({
        kind: 'calc' as const,
        id: c.id,
        label: c.title,
        subLabel: `${SUBJECT_NAMES[c.subjectId]} · ${c.category}`,
      }));
  }, [isBrowserOpen, activeTab, calculations, subjectFilter, deferredSearchQuery]);

  const activeList =
    activeTab === 'cheat_sheet'
      ? cheatSheetOptions
      : activeTab === 'theory'
      ? theoryOptions
      : calcOptions;
  const visiblePickerList = activeList.slice(0, 40);

  return (
    <div className="space-y-3 rounded-xl bg-slate-950/90 border border-slate-800 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
          <Link2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>関連シート・理論・計算カードを複数指定</span>
          <span className="font-mono tabular-nums text-slate-400 font-normal">
            {selectedTargets.length}件選択中
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsBrowserOpen((v) => !v)}
          className="px-3 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          {isBrowserOpen ? '選択リストを閉じる' : '+ 一覧から複数選択する'}
        </button>
      </div>

      {/* Selected Links */}
      {selectedTargets.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedTargets.map((target) => (
            <div
              key={`${target.kind}:${target.id}`}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-slate-900 border border-cyan-700/50 text-xs text-slate-100"
            >
              <TargetKindIcon kind={target.kind} />
              <span className="truncate max-w-[240px] font-medium">{target.label}</span>
              <button
                type="button"
                onClick={() => toggleTarget(target)}
                aria-label={`${target.label}を解除`}
                className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-[11px] text-slate-400">
          まだ関連シート・カードは指定されていません。下の候補または一覧から複数選択できます。
        </div>
      )}

      {/* Smart Suggestions Strip */}
      {autoSuggestions.length > 0 && (
        <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>内容から推定された関連候補（タップで追加）</span>
            </span>
            {autoSuggestions.length > 1 && (
              <button
                type="button"
                onClick={addAllSuggestions}
                className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
              >
                候補 {autoSuggestions.length}件をまとめて追加
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {autoSuggestions.map((sug) => (
              <button
                key={`${sug.kind}:${sug.id}`}
                type="button"
                onClick={() => toggleTarget(sug)}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3 text-emerald-400 shrink-0" />
                <TargetKindIcon kind={sug.kind} />
                <span className="truncate max-w-[220px]">{sug.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Select Picker Browser */}
      {isBrowserOpen && (
        <div className="pt-2.5 border-t border-slate-800/80 space-y-2.5">
          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
              {(
                [
                  { id: 'cheat_sheet', label: '直前暗記シート' },
                  { id: 'theory', label: '理論カード' },
                  { id: 'calc', label: '計算カード' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    activeTab === tab.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab !== 'cheat_sheet' && (
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectId)}
                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="all">全科目</option>
                <option value="resident">住民税</option>
                <option value="liquor">酒税法</option>
                <option value="bookkeeping">簿記論</option>
                <option value="financial">財務諸表論</option>
              </select>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'cheat_sheet'
                  ? '直前暗記シートを検索（例: 配当, 譲渡, 62万, 速算表, 税率）'
                  : activeTab === 'theory'
                  ? '理論番号・タイトルを検索（例: 3-4, 配偶者, 譲渡, 納税）'
                  : '計算問題名を検索（例: 76回, 配当, 退職）'
              }
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Scrollable Checkbox List */}
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-slate-900/50">
            {visiblePickerList.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400">
                該当する項目が見つかりません
              </div>
            ) : (
              visiblePickerList.map((item) => {
                const isSelected = selectedKeys.has(`${item.kind}:${item.id}`);
                return (
                  <button
                    key={`${item.kind}:${item.id}`}
                    type="button"
                    onClick={() => toggleTarget(item)}
                    className={`w-full text-left px-3 py-2.5 min-h-[42px] flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected ? 'bg-cyan-950/30' : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs font-semibold text-white truncate">
                        {item.label}
                      </div>
                      {item.subLabel && (
                        <div className="text-[11px] text-slate-400 truncate">
                          {item.subLabel}
                        </div>
                      )}
                    </div>
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                          : 'bg-slate-950 border-slate-700 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })
            )}
            {activeList.length > visiblePickerList.length && (
              <div className="px-3 py-2 text-center text-[11px] text-slate-400 bg-slate-950/60">
                上位{visiblePickerList.length}件を表示中（全{activeList.length}件・検索で絞り込めます）
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

const TargetKindIcon: React.FC<{ kind: MistakeLinkedTarget['kind'] }> = ({ kind }) => {
  if (kind === 'cheat_sheet') {
    return <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
  }
  if (kind === 'theory') {
    return <FileText className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
  }
  if (kind === 'retirement_studio') {
    return <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
  }
  return <Calculator className="w-3.5 h-3.5 text-cyan-400 shrink-0" />;
};

interface LinkedTargetButtonsRowProps {
  targets: MistakeLinkedTarget[];
  isUserSpecified?: boolean;
  onJumpToTarget: (target: MistakeLinkedTarget) => void;
  onJumpToMultipleCheatSheets?: (topicIds: string[]) => void;
  onEditLinks?: () => void;
}

export const LinkedTargetButtonsRow: React.FC<LinkedTargetButtonsRowProps> = React.memo(({
  targets,
  isUserSpecified = false,
  onJumpToTarget,
  onJumpToMultipleCheatSheets,
  onEditLinks,
}) => {
  const cheatSheetIds = targets
    .filter((t) => t.kind === 'cheat_sheet')
    .map((t) => t.id);

  return (
    <div className="pt-2 border-t border-slate-800/80 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
          <Link2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>関連シート・理論・計算カード</span>
          <span className="text-slate-500 font-normal">·</span>
          <span className="font-mono tabular-nums text-slate-400 font-normal">
            {isUserSpecified ? `指定済み ${targets.length}件` : `自動関連候補 ${targets.length}件`}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {cheatSheetIds.length >= 2 && onJumpToMultipleCheatSheets && (
            <button
              type="button"
              onClick={() => onJumpToMultipleCheatSheets(cheatSheetIds)}
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 border border-emerald-600/50 text-[11px] font-bold text-emerald-200 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <BookOpen className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>関連シート {cheatSheetIds.length}件をまとめて確認</span>
            </button>
          )}
          {onEditLinks && (
            <button
              type="button"
              onClick={onEditLinks}
              className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3 h-3 shrink-0" />
              <span>関連リンクを指定・変更</span>
            </button>
          )}
        </div>
      </div>

      {targets.length === 0 ? (
        <div className="text-[11px] text-slate-500">
          関連シートや理論・計算カードが未指定です。「関連リンクを指定・変更」から複数タグ付けできます。
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {targets.map((target) => {
            const toneClass =
              target.kind === 'cheat_sheet'
                ? 'bg-emerald-950/35 hover:bg-emerald-900/45 border-emerald-700/50 text-emerald-100'
                : target.kind === 'theory'
                ? 'bg-amber-950/30 hover:bg-amber-900/40 border-amber-700/50 text-amber-100'
                : target.kind === 'retirement_studio'
                ? 'bg-amber-950/40 hover:bg-amber-900/50 border-amber-600/60 text-amber-100'
                : 'bg-cyan-950/30 hover:bg-cyan-900/40 border-cyan-700/50 text-cyan-100';

            const kindShort =
              target.kind === 'cheat_sheet'
                ? 'シート'
                : target.kind === 'theory'
                ? '理論'
                : target.kind === 'retirement_studio'
                ? '退職Studio'
                : '計算';

            return (
              <button
                key={`${target.kind}:${target.id}`}
                type="button"
                onClick={() => onJumpToTarget(target)}
                className={`inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${toneClass}`}
              >
                <TargetKindIcon kind={target.kind} />
                <span className="text-[10px] opacity-80 whitespace-nowrap shrink-0">
                  [{kindShort}]
                </span>
                <span className="truncate max-w-[230px]">{target.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 opacity-75 shrink-0" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
});
