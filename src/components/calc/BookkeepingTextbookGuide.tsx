import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckSquare,
  Lightbulb,
  Search,
  Sparkles,
  Square,
} from 'lucide-react';
import { BOOKKEEPING_TEXTBOOK_GUIDES } from '../../data/bookkeepingTextbookGuide';
import { getBookkeepingIndexEntry } from '../../data/bookkeepingProfitLossIndex';

export interface BookkeepingGuideJumpTarget {
  chapter?: number;
  topicId?: string;
  ts: number;
}

interface BookkeepingTextbookGuideProps {
  initialTarget?: BookkeepingGuideJumpTarget | null;
  onJumpToProblem: (calcId: string) => void;
  onBackToProblems: () => void;
}

const GUIDE_CHECK_STORAGE_KEY = 'bk_pl_guide_checks_v1';

export const BookkeepingTextbookGuide: React.FC<BookkeepingTextbookGuideProps> = ({
  initialTarget,
  onJumpToProblem,
  onBackToProblems,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<number>(
    initialTarget?.chapter || 1
  );
  const [focusedTopicId, setFocusedTopicId] = useState<string | null>(
    initialTarget?.topicId || null
  );
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rankFilter, setRankFilter] = useState<'all' | 'A' | 'B'>('all');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(GUIDE_CHECK_STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!initialTarget) return;
    if (initialTarget.topicId) {
      const matchedChapter = BOOKKEEPING_TEXTBOOK_GUIDES.find((ch) =>
        ch.topics.some((t) => t.id === initialTarget.topicId)
      );
      if (matchedChapter) {
        setSelectedChapter(matchedChapter.chapter);
        setFocusedTopicId(initialTarget.topicId);
        return;
      }
    }
    if (initialTarget.chapter) {
      setSelectedChapter(initialTarget.chapter);
      setFocusedTopicId(null);
    }
  }, [initialTarget]);

  const toggleCheck = (key: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(GUIDE_CHECK_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const activeChapter = useMemo(
    () =>
      BOOKKEEPING_TEXTBOOK_GUIDES.find((c) => c.chapter === selectedChapter) ||
      BOOKKEEPING_TEXTBOOK_GUIDES[0],
    [selectedChapter]
  );

  const visibleTopics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const baseTopics = q
      ? BOOKKEEPING_TEXTBOOK_GUIDES.flatMap((ch) => ch.topics)
      : activeChapter.topics;

    return baseTopics.filter((topic) => {
      if (rankFilter !== 'all' && topic.rank !== rankFilter) return false;
      if (!q) return true;
      const hay = [
        topic.title,
        topic.summaryCore,
        ...topic.bridge3to2Explanation,
        ...topic.keyRules.map((r) => `${r.label} ${r.content}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeChapter, searchQuery, rankFilter]);

  const totalChecklistCount = useMemo(
    () =>
      BOOKKEEPING_TEXTBOOK_GUIDES.reduce(
        (sum, ch) => sum + ch.topics.reduce((s, t) => s + t.memoryChecklist.length, 0),
        0
      ),
    []
  );
  const completedChecklistCount = useMemo(
    () => Object.values(checkedMap).filter(Boolean).length,
    [checkedMap]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-emerald-500/35 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
              <BookOpen className="w-4 h-4" />
              <span>簿記論・損益会計 教科書ガイド（Ch.1〜12 基礎補足・仕訳型）</span>
            </div>
            <h2 className="text-lg font-black text-white">
              みんなが欲しかった！損益会計編（住民税直前暗記とは完全別枠）
            </h2>
            <p className="text-xs text-slate-400">
              簿記3級→2級60点レベルからの「曖昧ポイント」をゼロにする単元整理＆例題・問題集1タップ連携
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono tabular-nums text-emerald-300">
              習得チェック {completedChecklistCount} / {totalChecklistCount}
            </div>
            <button
              type="button"
              onClick={onBackToProblems}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>問題演習（計算Muscle+）へ戻る</span>
            </button>
          </div>
        </div>

        {/* Search & Rank Filter */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="キーワード横断検索（例：売価還元、契約資産、消化仕入、税効果）"
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
            {(['all', 'A', 'B'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRankFilter(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                  rankFilter === r
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r === 'all' ? '全ランク' : `Rank ${r}`}
              </button>
            ))}
          </div>
        </div>

        {/* Chapter Pills (Ch.1 - Ch.12) */}
        {!searchQuery.trim() && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {BOOKKEEPING_TEXTBOOK_GUIDES.map((ch) => {
              const active = ch.chapter === activeChapter.chapter;
              return (
                <button
                  key={ch.chapter}
                  type="button"
                  onClick={() => {
                    setSelectedChapter(ch.chapter);
                    setFocusedTopicId(null);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/60'
                      : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  Ch.{ch.chapter} {ch.title}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Chapter Banner (when not searching across all chapters) */}
      {!searchQuery.trim() && (
        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-mono text-emerald-300">
              Chapter {activeChapter.chapter} · {activeChapter.pageRange}
            </div>
            <h3 className="text-base font-extrabold text-white mt-0.5">
              {activeChapter.title} — {activeChapter.subtitle}
            </h3>
            <p className="text-xs text-slate-300 mt-1">{activeChapter.overview}</p>
          </div>
        </div>
      )}

      {/* Topics List */}
      <div className="space-y-4">
        {visibleTopics.map((topic) => {
          const isFocused = focusedTopicId === topic.id;
          return (
            <div
              key={topic.id}
              className={`p-5 rounded-2xl bg-[#0F172A] border space-y-4 ${
                isFocused ? 'border-emerald-400 ring-1 ring-emerald-500/40' : 'border-slate-800'
              }`}
            >
              {/* Topic Header */}
              <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 font-mono text-slate-300">
                      Ch.{topic.chapter} · {topic.sectionCode}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-bold border ${
                        topic.rank === 'A'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                          : topic.rank === 'B'
                          ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      Rank {topic.rank}
                    </span>
                    <span className="text-slate-400 font-mono">{topic.pageRef}</span>
                    {topic.financialLink && (
                      <span className="text-emerald-300/90 font-semibold">
                        🔗 {topic.financialLink}
                      </span>
                    )}
                  </div>
                  <h4 className="text-base font-extrabold text-white">{topic.title}</h4>
                  <p className="text-xs text-cyan-200 font-medium">{topic.summaryCore}</p>
                </div>
              </div>

              {/* 2nd-grade Bridge Explanation */}
              <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/35 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Lightbulb className="w-4 h-4" />
                  <span>簿記3級→2級60点 基礎補足（ここが曖昧になりやすい）</span>
                </div>
                <ul className="space-y-1 text-xs text-slate-200 leading-relaxed">
                  {topic.bridge3to2Explanation.map((line, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-amber-400 font-bold shrink-0">▸</span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Key Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {topic.keyRules.map((rule, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
                  >
                    <div className="text-xs font-extrabold text-cyan-300">{rule.label}</div>
                    <div className="text-xs text-slate-200 leading-relaxed">{rule.content}</div>
                    {rule.note && <div className="text-[11px] text-slate-400">{rule.note}</div>}
                  </div>
                ))}
              </div>

              {/* Journal Patterns */}
              {topic.journalPatterns && topic.journalPatterns.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>基本仕訳パターン</span>
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-slate-800">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-950 text-slate-400 text-[11px]">
                          <th className="px-3 py-1.5 text-left border-b border-slate-800">場面</th>
                          <th className="px-3 py-1.5 text-left border-b border-slate-800">借方</th>
                          <th className="px-3 py-1.5 text-left border-b border-slate-800">貸方</th>
                          <th className="px-3 py-1.5 text-left border-b border-slate-800">注意点</th>
                        </tr>
                      </thead>
                      <tbody>
                        {topic.journalPatterns.map((jp, idx) => (
                          <tr
                            key={idx}
                            className="border-b border-slate-800/60 last:border-b-0 bg-slate-950/50"
                          >
                            <td className="px-3 py-1.5 text-slate-300 font-semibold">{jp.scene}</td>
                            <td className="px-3 py-1.5 text-emerald-300 font-mono">{jp.debit}</td>
                            <td className="px-3 py-1.5 text-blue-300 font-mono">{jp.credit}</td>
                            <td className="px-3 py-1.5 text-slate-400 text-[11px]">
                              {jp.note || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Visual Box */}
              {topic.visualBox && (
                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
                  {topic.visualBox}
                </pre>
              )}

              {/* Memory Checklist + Direct Exercise Links */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="text-[11px] font-extrabold text-emerald-300">
                    Check List（自力再現できるか確認）
                  </div>
                  <div className="space-y-1.5">
                    {topic.memoryChecklist.map((chk, idx) => {
                      const key = `${topic.id}-chk-${idx}`;
                      const done = !!checkedMap[key];
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => toggleCheck(key)}
                          className="w-full flex items-start gap-2 text-left text-xs text-slate-200 hover:text-white cursor-pointer"
                        >
                          {done ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                          )}
                          <span className={done ? 'line-through text-slate-500' : ''}>{chk}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(topic.relatedExampleIds.length > 0 || topic.relatedWorkbookIds.length > 0) && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="text-[11px] font-extrabold text-blue-300">
                      この単元の例題・問題集を1タップで解く
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {topic.relatedExampleIds.map((exId) => {
                        const d = getBookkeepingIndexEntry(exId);
                        if (!d) return null;
                        return (
                          <button
                            key={exId}
                            type="button"
                            onClick={() => onJumpToProblem(exId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold cursor-pointer"
                          >
                            <span>{d.problemNumber} {d.title}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        );
                      })}
                      {topic.relatedWorkbookIds.map((wbId) => {
                        const d = getBookkeepingIndexEntry(wbId);
                        if (!d) return null;
                        return (
                          <button
                            key={wbId}
                            type="button"
                            onClick={() => onJumpToProblem(wbId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-blue-200 text-[11px] font-bold cursor-pointer"
                          >
                            <span>{d.problemNumber} {d.title}</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
