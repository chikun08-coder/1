import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trophy,
} from 'lucide-react';
import {
  CalculationItem,
  MistakeCauseId,
  MistakeLinkedTarget,
  MistakeNoteRecord,
  SubjectId,
  TheoryItem,
} from '../../types';
import {
  applyMistakeNoteRetest,
  CALC_MISTAKE_CAUSES_7,
  createMistakeNoteRecord,
  getCalcMistakePrescription,
} from '../../utils/learningOs';
import { SUBJECT_NAMES } from '../../utils/analytics';
import {
  dedupeMistakeLinkedTargets,
  suggestRelatedTargetsForMistake,
} from '../../utils/mistakeLinkage';
import { LinkedTargetButtonsRow, MistakeLinkPicker } from './MistakeLinkPicker';

interface MistakeNotesPanelProps {
  notes: MistakeNoteRecord[];
  theories?: TheoryItem[];
  calculations?: CalculationItem[];
  defaultSubjectId?: SubjectId;
  defaultTopic?: string;
  defaultSourceId?: string;
  onSaveNote: (note: MistakeNoteRecord) => void;
  onJumpToLinkedTarget?: (target: MistakeLinkedTarget, noteTopic?: string) => void;
  onJumpToMultipleCheatSheets?: (topicIds: string[], noteTopic?: string) => void;
}

export const MistakeNotesPanel: React.FC<MistakeNotesPanelProps> = React.memo(({
  notes,
  theories = [],
  calculations = [],
  defaultSubjectId = 'resident',
  defaultTopic = '',
  defaultSourceId,
  onSaveNote,
  onJumpToLinkedTarget,
  onJumpToMultipleCheatSheets,
}) => {
  const [filter, setFilter] = useState<'active' | 'overcome' | 'all'>('active');
  const [visibleCount, setVisibleCount] = useState<number>(15);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [topic, setTopic] = useState<string>(defaultTopic);
  const [subjectId, setSubjectId] = useState<SubjectId>(defaultSubjectId);
  const [wrongJudgment, setWrongJudgment] = useState<string>('');
  const [correctJudgment, setCorrectJudgment] = useState<string>('');
  const [cause, setCause] = useState<MistakeCauseId>('judgment_miss');
  const [nextCheckPoint, setNextCheckPoint] = useState<string>('');
  const [linkedTargets, setLinkedTargets] = useState<MistakeLinkedTarget[]>([]);
  const [retestMemoMap, setRetestMemoMap] = useState<Record<string, string>>({});

  const [editingLinksNoteId, setEditingLinksNoteId] = useState<string | null>(null);
  const [draftLinkedTargets, setDraftLinkedTargets] = useState<MistakeLinkedTarget[]>([]);

  const counts = useMemo(() => {
    const active = notes.filter((n) => n.status === 'active').length;
    const overcome = notes.filter((n) => n.status === 'overcome').length;
    return { active, overcome, all: notes.length };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    return notes
      .filter((n) => (filter === 'all' ? true : n.status === filter))
      .slice()
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return (b.priorityScore || 0) - (a.priorityScore || 0) || b.relapseCount - a.relapseCount;
      });
  }, [notes, filter]);

  const visibleNotes = useMemo(
    () => filteredNotes.slice(0, visibleCount),
    [filteredNotes, visibleCount]
  );

  const visibleSuggestedLinksMap = useMemo(() => {
    const map = new Map<string, MistakeLinkedTarget[]>();
    visibleNotes.forEach((note) => {
      if (!note.linkedTargets || note.linkedTargets.length === 0) {
        map.set(
          note.id,
          suggestRelatedTargetsForMistake({
            text: `${note.topic} ${note.wrongJudgment} ${note.correctJudgment} ${note.nextCheckPoint}`,
            subjectId: note.subjectId,
            sourceId: note.sourceId,
            theories,
            calculations,
            maxPerKind: 3,
          })
        );
      }
    });
    return map;
  }, [visibleNotes, theories, calculations]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !wrongJudgment.trim() || !correctJudgment.trim()) return;
    const rec = createMistakeNoteRecord({
      subjectId,
      sourceKind: 'calc',
      sourceId: defaultSourceId,
      topic,
      wrongJudgment,
      correctJudgment,
      cause,
      nextCheckPoint: nextCheckPoint || getCalcMistakePrescription(cause).reviewMethod,
      linkedTargets: dedupeMistakeLinkedTargets(linkedTargets),
    });
    onSaveNote(rec);
    setWrongJudgment('');
    setCorrectJudgment('');
    setNextCheckPoint('');
    setLinkedTargets([]);
    setShowAddForm(false);
  };

  const handleStartEditNoteLinks = (note: MistakeNoteRecord) => {
    if (editingLinksNoteId === note.id) {
      setEditingLinksNoteId(null);
      return;
    }
    setEditingLinksNoteId(note.id);
    if (note.linkedTargets && note.linkedTargets.length > 0) {
      setDraftLinkedTargets(note.linkedTargets);
    } else {
      const auto = suggestRelatedTargetsForMistake({
        text: `${note.topic} ${note.wrongJudgment} ${note.correctJudgment} ${note.nextCheckPoint}`,
        subjectId: note.subjectId,
        sourceId: note.sourceId,
        theories,
        calculations,
        maxPerKind: 3,
      });
      setDraftLinkedTargets(auto);
    }
  };

  const handleSaveNoteLinks = (note: MistakeNoteRecord) => {
    onSaveNote({
      ...note,
      linkedTargets: dedupeMistakeLinkedTargets(draftLinkedTargets),
      updatedAt: Date.now(),
    });
    setEditingLinksNoteId(null);
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
            <ClipboardList className="w-4 h-4 text-rose-400" />
            <span>ミスノート・弱点管理（再発時自動優先度UP・克服履歴保持）</span>
          </div>
          <p className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
            未克服 {counts.active}件 · 克服済み {counts.overcome}件 · 総記録 {counts.all}件
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-500 hover:bg-rose-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>ミスノートを追加</span>
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'active', label: `未克服 (${counts.active})` },
            { id: 'overcome', label: `克服済み履歴 (${counts.overcome})` },
            { id: 'all', label: `すべて (${counts.all})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setFilter(tab.id);
              setVisibleCount(15);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              filter === tab.id
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {showAddForm && (
        <form onSubmit={handleCreate} className="bg-slate-950 border border-slate-700 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">科目</label>
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value as SubjectId)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="resident">住民税</option>
                <option value="liquor">酒税法</option>
                <option value="bookkeeping">簿記論</option>
                <option value="financial">財務諸表論</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">原因分類（7分類）</label>
              <select
                value={cause}
                onChange={(e) => setCause(e.target.value as MistakeCauseId)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                {CALC_MISTAKE_CAUSES_7.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">論点・設問名</label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="例: ひとり親控除と寡婦控除の判定順序 / 調整控除の合計所得2,500万超"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-rose-300 mb-1">誤った判断・処理</label>
              <textarea
                rows={2}
                required
                value={wrongJudgment}
                onChange={(e) => setWrongJudgment(e.target.value)}
                placeholder="自分がどう誤ったか..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] text-emerald-300 mb-1">正しい判断・根拠</label>
              <textarea
                rows={2}
                required
                value={correctJudgment}
                onChange={(e) => setCorrectJudgment(e.target.value)}
                placeholder="本来どう判断すべきだったか..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-cyan-300 mb-1">次回の確認ポイント</label>
            <input
              type="text"
              value={nextCheckPoint}
              onChange={(e) => setNextCheckPoint(e.target.value)}
              placeholder="例: 子の総所得金額等62万円(R9改正)と生計一を最初に丸囲み"
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white"
            />
          </div>

          {/* Multi-tag related cheat sheets / theories / calculation cards */}
          <MistakeLinkPicker
            selectedTargets={linkedTargets}
            onChange={setLinkedTargets}
            contextText={`${topic} ${wrongJudgment} ${correctJudgment} ${nextCheckPoint}`}
            subjectId={subjectId}
            sourceId={defaultSourceId}
            theories={theories}
            calculations={calculations}
            compact={true}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
            >
              キャンセル
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              ミスノートに保存
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {filteredNotes.length === 0 ? (
        <div className="bg-slate-950/70 border border-dashed border-slate-800 rounded-xl p-4 text-xs text-slate-400">
          該当するミスノートはありません。誤答後の原因分類画面からワンクリックで追加できます。
        </div>
      ) : (
        <div className="space-y-3">
          {visibleNotes.map((note) => {
            const rx = getCalcMistakePrescription(note.cause);
            const savedLinks = note.linkedTargets || [];
            const isUserSpecified = savedLinks.length > 0;
            const autoSuggestedLinks = isUserSpecified
              ? savedLinks
              : visibleSuggestedLinksMap.get(note.id) || [];
            const isEditingLinks = editingLinksNoteId === note.id;

            return (
              <div
                key={note.id}
                className={`p-3.5 sm:p-4 rounded-xl border space-y-2.5 ${
                  note.status === 'overcome'
                    ? 'bg-emerald-950/15 border-emerald-800/40'
                    : note.relapseCount >= 2
                    ? 'bg-rose-950/30 border-rose-600/70'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400">
                      {SUBJECT_NAMES[note.subjectId]}
                    </span>
                    <span className="text-slate-600">·</span>
                    <span className="text-sm font-bold text-white">{note.topic}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${rx.chipClass}`}>
                      {rx.label}
                    </span>
                    {note.relapseCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/50 font-mono tabular-nums">
                        再発 {note.relapseCount}回
                      </span>
                    )}
                    {note.status === 'overcome' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/50">
                        克服済み
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    優先度スコア {note.priorityScore} · 再テスト {(note.retestHistory || []).length}回
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-rose-950/20 border border-rose-900/40">
                    <div className="text-[10px] font-bold text-rose-300">誤った判断</div>
                    <div className="text-slate-200 mt-0.5">{note.wrongJudgment}</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-950/20 border border-emerald-900/40">
                    <div className="text-[10px] font-bold text-emerald-300">正しい判断</div>
                    <div className="text-slate-200 mt-0.5">{note.correctJudgment}</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="text-cyan-300 font-bold">次回確認: </span>
                    <span className="text-slate-200">{note.nextCheckPoint}</span>
                  </div>
                </div>

                {/* Linked Targets & Direct Jump Controls */}
                {onJumpToLinkedTarget && (
                  <>
                    <LinkedTargetButtonsRow
                      targets={autoSuggestedLinks}
                      isUserSpecified={isUserSpecified}
                      onJumpToTarget={(target) => onJumpToLinkedTarget(target, note.topic)}
                      onJumpToMultipleCheatSheets={
                        onJumpToMultipleCheatSheets
                          ? (topicIds) => onJumpToMultipleCheatSheets(topicIds, note.topic)
                          : undefined
                      }
                      onEditLinks={() => handleStartEditNoteLinks(note)}
                    />

                    {isEditingLinks && (
                      <div className="space-y-2.5 pt-1">
                        <MistakeLinkPicker
                          selectedTargets={draftLinkedTargets}
                          onChange={setDraftLinkedTargets}
                          contextText={`${note.topic} ${note.wrongJudgment} ${note.correctJudgment} ${note.nextCheckPoint}`}
                          subjectId={note.subjectId}
                          sourceId={note.sourceId}
                          theories={theories}
                          calculations={calculations}
                          compact={false}
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingLinksNoteId(null)}
                            className="px-3 min-h-[36px] rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
                          >
                            キャンセル
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveNoteLinks(note)}
                            className="inline-flex items-center gap-1.5 px-4 min-h-[36px] rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>関連リンクを保存</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Retest verification actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <input
                    type="text"
                    value={retestMemoMap[note.id] || ''}
                    onChange={(e) =>
                      setRetestMemoMap((prev) => ({ ...prev, [note.id]: e.target.value }))
                    }
                    placeholder="再テスト結果メモ（任意）..."
                    className="flex-1 min-w-[180px] bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />

                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveNote(applyMistakeNoteRetest(note, false, retestMemoMap[note.id]))
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/70 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>再発した（優先度UP）</span>
                    </button>

                    {note.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveNote(applyMistakeNoteRetest(note, true, retestMemoMap[note.id]))
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Trophy className="w-3.5 h-3.5" />
                        <span>再テスト合格 → 克服済み</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onSaveNote({
                            ...note,
                            status: 'active',
                            updatedAt: Date.now(),
                          })
                        }
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>現役リストに戻す</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* History Trail */}
                {note.retestHistory && note.retestHistory.length > 0 && (
                  <div className="text-[11px] text-slate-400 flex flex-wrap gap-2 pt-1 border-t border-slate-800/80">
                    <span>再テスト履歴:</span>
                    {note.retestHistory.slice(-4).map((h) => (
                      <span
                        key={h.id}
                        className={`inline-flex items-center gap-1 ${
                          h.passed ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {h.passed ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                        {h.date.slice(5, 10)} {h.passed ? '合格' : '再発'}
                        {h.note ? `(${h.note})` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {filteredNotes.length > visibleNotes.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 15)}
                className="px-4 min-h-[40px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 cursor-pointer transition-colors"
              >
                さらに表示（あと {Math.min(15, filteredNotes.length - visibleNotes.length)}件 / 残り {filteredNotes.length - visibleNotes.length}件）
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredNotes.length)}
                className="px-4 min-h-[40px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer transition-colors"
              >
                すべて表示 ({filteredNotes.length}件)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
