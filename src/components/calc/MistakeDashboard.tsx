import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  CalculationItem,
  MistakeLinkedTarget,
  MistakeSupplementRecord,
  SubjectId,
  TheoryItem,
} from '../../types';
import {
  ClipboardList,
  AlertTriangle,
  Calendar,
  Tag,
  ArrowRight,
  FileText,
  Flame,
  Search,
  ShieldAlert,
  Sparkles,
  Edit3,
  Save,
  BookOpen,
  Link2,
} from 'lucide-react';
import { formatSeconds } from '../../utils/confetti';
import { normalizeTaxpayerName } from '../../data/residentPastExams';
import { StorageService } from '../../services/storage';
import {
  dedupeMistakeLinkedTargets,
  suggestRelatedTargetsForMistake,
} from '../../utils/mistakeLinkage';
import { LinkedTargetButtonsRow, MistakeLinkPicker } from './MistakeLinkPicker';

interface MistakeDashboardProps {
  calculations: CalculationItem[];
  theories?: TheoryItem[];
  onSelectCalculation: (calcId: string, solveScope?: string) => void;
  onJumpToCheatSheet?: (searchQuery?: string) => void;
  onJumpToLinkedTarget?: (target: MistakeLinkedTarget, contextLabel?: string) => void;
  onJumpToMultipleCheatSheets?: (topicIds: string[], contextLabel?: string) => void;
}

interface ExtractedMistakeItem {
  calcId: string;
  calcTitle: string;
  subjectId: SubjectId;
  logId: string;
  date: string;
  timeSeconds: number;
  isCorrect: boolean;
  solveScope: string;
  personName?: string;
  memo: string;
  mistakeTags: string[];
  wrongPersons: Array<{
    name: string;
    userPref: number;
    correctPref: number;
    userMuni: number;
    correctMuni: number;
  }>;
  errorCategory: string;
}

export const MistakeDashboard: React.FC<MistakeDashboardProps> = React.memo(({
  calculations,
  theories = [],
  onSelectCalculation,
  onJumpToCheatSheet,
  onJumpToLinkedTarget,
  onJumpToMultipleCheatSheets,
}) => {
  const [selectedTagFilter, setSelectedTagFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const deferredSearchTerm = useDeferredValue(searchTerm);
  const [showOnlyErrors, setShowOnlyErrors] = useState<boolean>(false);
  const [visibleCount, setVisibleCount] = useState<number>(15);

  const [supplements, setSupplements] = useState<Record<string, MistakeSupplementRecord>>(() =>
    StorageService.getMistakeSupplementsMap()
  );
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editMissing, setEditMissing] = useState<string>('');
  const [editPrevention, setEditPrevention] = useState<string>('');
  const [editLinkedTargets, setEditLinkedTargets] = useState<MistakeLinkedTarget[]>([]);

  const [linkingItemKey, setLinkingItemKey] = useState<string | null>(null);
  const [inlineLinkedTargets, setInlineLinkedTargets] = useState<MistakeLinkedTarget[]>([]);

  useEffect(() => {
    setVisibleCount(15);
  }, [selectedTagFilter, deferredSearchTerm, showOnlyErrors]);

  // Extract all mistakes, memos, and logs from calculations
  const extractedMistakes = useMemo(() => {
    const list: ExtractedMistakeItem[] = [];
    calculations.forEach((calc) => {
      (calc.logs || []).forEach((log, lIdx) => {
        const hasWrong = log.isCorrect === false;
        const hasMemo = Boolean(log.memo && log.memo.trim().length > 0);
        const hasTags = Array.isArray(log.mistakeTags) && log.mistakeTags.length > 0;
        const hasWrongPersons = Array.isArray(log.wrongPersons) && log.wrongPersons.length > 0;

        if (!hasWrong && !hasMemo && !hasTags && !hasWrongPersons) return;

        const rawTags = Array.isArray(log.mistakeTags) ? log.mistakeTags : [];
        const normalizedTags: string[] = [];
        rawTags.forEach((t) => {
          if (!t) return;
          normalizedTags.push(String(t).trim());
        });

        list.push({
          calcId: calc.id,
          calcTitle: calc.title,
          subjectId: calc.subjectId,
          logId: log.id || `log-${lIdx}`,
          date: log.date || '2026-11-22',
          timeSeconds: log.timeSeconds || 0,
          isCorrect: Boolean(log.isCorrect),
          solveScope: log.solveScope || 'all',
          personName: log.personName ? normalizeTaxpayerName(log.personName) : undefined,
          memo: log.memo || '',
          mistakeTags: normalizedTags,
          wrongPersons: Array.isArray(log.wrongPersons) ? log.wrongPersons : [],
          errorCategory: log.errorCategory || 'none',
        });
      });
    });

    return list.sort((a, b) => b.date.localeCompare(a.date) || b.logId.localeCompare(a.logId));
  }, [calculations]);

  // Compute tag frequencies and priority ranking
  const tagFrequencyMap = useMemo(() => {
    const map = new Map<string, number>();
    extractedMistakes.forEach((item) => {
      item.mistakeTags.forEach((tag) => {
        const cleanTag = tag.includes(':') ? tag.split(':')[1].trim() : tag;
        map.set(cleanTag, (map.get(cleanTag) || 0) + 1);
      });
    });
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }, [extractedMistakes]);

  // Filtered list
  const filteredMistakes = useMemo(() => {
    const q = deferredSearchTerm.trim().toLowerCase();
    const tagQ = selectedTagFilter.toLowerCase();
    return extractedMistakes.filter((item) => {
      if (showOnlyErrors && item.isCorrect) return false;
      if (selectedTagFilter !== 'all') {
        const matchesTag = item.mistakeTags.some((t) => t.toLowerCase().includes(tagQ));
        if (!matchesTag) return false;
      }
      if (q) {
        const matchesTitle = item.calcTitle.toLowerCase().includes(q);
        const matchesMemo = item.memo.toLowerCase().includes(q);
        const matchesPerson = item.personName ? item.personName.toLowerCase().includes(q) : false;
        const matchesTagText = item.mistakeTags.some((t) => t.toLowerCase().includes(q));
        if (!matchesTitle && !matchesMemo && !matchesPerson && !matchesTagText) return false;
      }
      return true;
    });
  }, [extractedMistakes, selectedTagFilter, deferredSearchTerm, showOnlyErrors]);

  const visibleMistakes = useMemo(
    () => filteredMistakes.slice(0, visibleCount),
    [filteredMistakes, visibleCount]
  );

  const totalErrorsCount = useMemo(
    () => extractedMistakes.filter((i) => !i.isCorrect).length,
    [extractedMistakes]
  );
  const totalMemosCount = useMemo(
    () => extractedMistakes.filter((i) => i.memo.length > 0).length,
    [extractedMistakes]
  );
  const supplementedCount = useMemo(
    () =>
      Object.values(supplements).filter((s) =>
        Boolean(s?.missingKnowledge?.trim() || s?.absolutePreventionRule?.trim())
      ).length,
    [supplements]
  );

  const getSuggestedForItem = (item: ExtractedMistakeItem) => {
    const context = [item.calcTitle, item.personName || '', item.memo, ...item.mistakeTags].join(' ');
    return suggestRelatedTargetsForMistake({
      text: context,
      subjectId: item.subjectId,
      sourceId: item.calcId,
      theories,
      calculations,
      maxPerKind: 3,
    });
  };

  // Precompute suggestions ONLY for visible cards without user-saved links
  const visibleSuggestedLinksMap = useMemo(() => {
    const map = new Map<string, MistakeLinkedTarget[]>();
    visibleMistakes.forEach((item) => {
      const itemKey = `${item.calcId}-${item.logId}`;
      const saved = supplements[itemKey]?.linkedTargets;
      if (!saved || saved.length === 0) {
        map.set(itemKey, getSuggestedForItem(item));
      }
    });
    return map;
  }, [visibleMistakes, supplements, theories, calculations]);

  const handleStartEdit = (key: string, item: ExtractedMistakeItem) => {
    setLinkingItemKey(null);
    setEditingKey(key);
    const existing = supplements[key];
    if (existing) {
      setEditMissing(existing.missingKnowledge);
      setEditPrevention(existing.absolutePreventionRule);
      setEditLinkedTargets(
        existing.linkedTargets && existing.linkedTargets.length > 0
          ? existing.linkedTargets
          : getSuggestedForItem(item)
      );
    } else {
      const suggestedMissing = item.memo
        ? `メモ: ${item.memo}`
        : '前提条件・条文要件の見落としまたは計算手順の誤り';
      const suggestedPrevention =
        item.mistakeTags.length > 0
          ? `【絶対対策】「${item.mistakeTags.join(', ')}」の該当条文・端数処理ルールを問題用紙余白に必ずメモしてから計算する。`
          : '【絶対対策】問題文の注記と除外規定を2回読み返してから電卓を叩く。';
      setEditMissing(suggestedMissing);
      setEditPrevention(suggestedPrevention);
      setEditLinkedTargets(getSuggestedForItem(item));
    }
  };

  const handleSaveSupplement = (key: string) => {
    if (!editMissing.trim() && !editPrevention.trim() && editLinkedTargets.length === 0) return;
    const next: Record<string, MistakeSupplementRecord> = {
      ...supplements,
      [key]: {
        missingKnowledge: editMissing.trim(),
        absolutePreventionRule: editPrevention.trim(),
        linkedTargets: dedupeMistakeLinkedTargets(editLinkedTargets),
        updatedAt: Date.now(),
      },
    };
    setSupplements(next);
    StorageService.saveMistakeSupplementsMap(next);
    setEditingKey(null);
  };

  const handleStartInlineLinks = (key: string, item: ExtractedMistakeItem) => {
    if (linkingItemKey === key) {
      setLinkingItemKey(null);
      return;
    }
    setEditingKey(null);
    setLinkingItemKey(key);
    const existing = supplements[key];
    setInlineLinkedTargets(
      existing?.linkedTargets && existing.linkedTargets.length > 0
        ? existing.linkedTargets
        : getSuggestedForItem(item)
    );
  };

  const handleSaveInlineLinks = (key: string) => {
    const existing = supplements[key];
    const next: Record<string, MistakeSupplementRecord> = {
      ...supplements,
      [key]: {
        missingKnowledge: existing?.missingKnowledge || '',
        absolutePreventionRule: existing?.absolutePreventionRule || '',
        linkedTargets: dedupeMistakeLinkedTargets(inlineLinkedTargets),
        updatedAt: Date.now(),
      },
    };
    setSupplements(next);
    StorageService.saveMistakeSupplementsMap(next);
    setLinkingItemKey(null);
  };

  const handleAutoGenerateAiSupplement = (item: ExtractedMistakeItem) => {
    const missingParts: string[] = [];
    const preventionParts: string[] = [];
    const text = (item.calcTitle + ' ' + item.memo + ' ' + item.mistakeTags.join(' ')).toLowerCase();

    // 1. 配当控除
    if (text.includes('配当控除') || text.includes('配当')) {
      missingParts.push(`【配当控除の完全解説】
・制度趣旨：法人税と所得税（住民税）の二重課税調整のため、総合課税の配当所得がある場合に税額から一定割合を控除する制度。
・計算算式：配当所得の金額 × 控除率（課税総所得金額が1,000万円以下の部分は原則10%、超える部分は5%など）。
・注意点：申告分離課税を選択した上場株式等の配当（20.315%源泉分離・申告不要または分離課税）には配当控除は適用されません（総合課税の配当のみ対象）。`);
      preventionParts.push(`【配当控除の絶対対策】
① 配当を見つけたらまず「総合課税か？分離課税か？」をチェック。総合課税なら必ず「配当控除（10%or5%）」の計算枠を用意する。`);
    }

    // 2. 株式など譲渡所得割額控除 ＆ 配当割額控除
    if (text.includes('譲渡所得割額控除') || text.includes('配当割額控除') || text.includes('株式など')) {
      missingParts.push(`【株式等譲渡所得割額控除 ＆ 配当割額控除の完全解説】
・制度趣旨：特定口座（源泉徴収あり）などで源泉徴収された住民税（5%）や配当割（5%）を、確定申告（または住民税申告）により所得割額から控除する仕組み。
・控除順序：県民税所得割から控除し、引ききれない場合は市民税所得割から控除、それでもなお控除しきれない金額は還付または充当される。
・手順：申告分離課税を選択した上場株式譲渡益や上場配当について、源泉徴収された税額（5%分）を漏れなく集計して税額控除欄に記入する。`);
      preventionParts.push(`【譲渡所得割額控除の絶対対策】
① 源泉徴収あり特定口座の「株式等譲渡所得割額」や「配当割額」の記載を見落とさない。
② 県民税・市民税の最終控除欄に必ず「5%分」の源泉徴収税額を記入し、控除しきれない端数がないか検算する。`);
    }

    // 3. 納付税額（年税額と第1〜4期・特別徴収）
    if (text.includes('納付税額') || text.includes('特別徴収') || text.includes('第1期') || text.includes('納付')) {
      missingParts.push(`【納付税額（住民税の最終計算構造）の完全解説】
1. 令和9年度分として納付すべき税額（年税額）＝ 算出所得割額 ＋ 均等割額 － 税額控除額（配当控除・住宅ローン控除・寄附金控除・配当割額控除等）。
2. 納付方法の分岐：
   - 給与所得に係る特別徴収（6月〜翌年5月の12回分割）。
   - 公的年金等に係る特別徴収（4月・6月・8月・10月・12月・翌年2月）。
   - 普通徴収（第1期〜第4期：通常6月、8月、10月、翌年1月に分割納付）。
3. 令和8年度中に特別徴収された税額（前年度からの継続分）との差額や、本試験で問われる「納付すべき最終税額」のテーブル記入手順。`);
      preventionParts.push(`【納付税額の絶対対策】
① TAC式2テーブル（①令和9年度分として納付すべき税額、②令和8年度中に特別徴収された税額）のどこにどの数値を転記すべきか、枠ごとに指差し確認する。
② 端数処理は県民税・市民税それぞれ「百円未満切捨」を厳守。`);
    }

    // 4. 株式譲渡所得の仕組み・手順
    if (text.includes('譲渡所得の株式') || text.includes('非上場') || text.includes('上場株式') || text.includes('譲渡所得')) {
      missingParts.push(`【株式等の譲渡所得の仕組みと計算手順の完全解説】
1. 区分：上場株式等（申告分離課税：所得税15%＋住民税5%＝20%） vs 非上場株式（申告分離課税または総合課税）。
2. 計算手順：
   - 収入金額 － 取得費 － 譲渡費用 ＝ 譲渡所得の金額（損失の場合はマイナス）。
   - 損益通算ルール：上場同士のプラスマイナスは通算可能。非上場株式の譲渡損失は、上場株式等の譲渡益と損益通算『不可』（別枠）。
   - 繰越控除：前年から繰り越された株式譲渡損失がある場合は、当年の譲渡益から控除する。`);
      preventionParts.push(`【株式譲渡の絶対対策】
① 譲渡所得の計算では「上場」と「非上場」を絶対に混同せず別行に集計する。
② 非上場株式の損失（マイナス）が出てきたら、計算前に「通算不可（×）」と赤字で記入する。`);
    }

    // 5. 配偶者特別控除
    if (text.includes('配偶者特別控除') || text.includes('配偶者')) {
      missingParts.push(`【配偶者特別控除の完全解説】
1. 要件：納税者本人の合計所得金額が1,000万円以下。配偶者の合計所得金額が「62万円超〜133万円以下」（令和9年度改正による下限引上げ：従来は48万円超）。
2. 金額算出：配偶者の所得金額に応じて段階的に控除額が縮小する（最高38万円から徐々に減少）。
3. 他の控除との排他：配偶者控除（配偶者の所得が48万円以下）とは同時に受けられない。`);
      preventionParts.push(`【配偶者特別控除の絶対対策】
① 配偶者の所得金額が「62万円超」になっているか、48万円（基礎控除等）と混同していないかを必ず確認。
② 本人所得が1,000万円超であれば一発で対象外（0円）にする。`);
    }

    // 6. 雑所得・速算表
    if (text.includes('雑所得') || text.includes('速算表') || text.includes('公的年金')) {
      missingParts.push(`【雑所得・公的年金等控除の速算表の仕組み】
1. 雑所得（公的年金等）：公的年金等の収入金額に応じ、公的年金等控除額を控除して算出。
   - 65歳未満 vs 65歳以上で控除額の最低保障額および速算表の区分（段階的控除）が異なる。
2. 雑所得（その他・副業等）：総収入金額 － 必要経費 ＝ 雑所得の金額。
3. 速算表の適用では、段階ごとの「超・以下」の区切りと控除額の計算ミス（引き算・掛け算の順序）に細心の注意が必要。`);
      preventionParts.push(`【雑所得・速算表の絶対対策】
① 公的年金等受給者の年齢（65歳未満 or 65歳以上）を問題文から必ずチェックし、該当する速算表の行を選択する。
② 速算表の「収入金額 × ○% － ○○円」の算式を余白に書き出して検算する。`);
    }

    // 7. 特定公社債 ＆ 利子所得・配当所得
    if (text.includes('特定公社債') || text.includes('利子所得')) {
      missingParts.push(`【特定公社債・利子所得・配当所得の完全解説】
1. 利子所得：預貯金の利子、公社債の利子など（原則15.315%＋5%＝20.315%の源泉分離課税で完結、確定申告不要）。
2. 特定公社債等の利子・譲渡所得：申告分離課税を選択することが可能であり、上場株式等の譲渡損失との損益通算が可能。
3. 配当所得との違い：利子所得は原則として他の所得と損益通算できないが、特定公社債の譲渡損益は株式等譲渡損失と通算可能。`);
      preventionParts.push(`【特定公社債・利子所得の絶対対策】
① 利子所得は原則「申告不要（源泉分離）」として扱い、あえて申告分離を選択する場合のみ計算に組み込む。
② 特定公社債の利子は配当割・譲渡所得割の対象範囲を確認する。`);
    }

    // 8. 課総山退以外の税率（分離課税・総合課税）
    if (text.includes('税率') || text.includes('分離課税') || text.includes('総合課税') || text.includes('課総山退')) {
      missingParts.push(`【住民税の税率構造（課総山退および各種分離課税）の完全解説】
1. 総合課税（課税総所得金額）：住民税の標準税率 10%（都道府県民税4%＋市区町村民税6%）。※政令指定都市は都道府県2%、市区町村8%。
2. 退職所得（課税退職所得金額）：総合課税とは別枠の分離課税（10%固定）。
3. 譲渡所得（土地・建物、株式等）：
   - 土地・建物（短期譲渡 30%、長期譲渡 15%等）。
   - 上場株式等の譲渡・配当（住民税 5%）。
4. 住民税の均等割：都道府県民税 1,000円 ＋ 市市区町村民税 3,000円 ＝ 合計 4,000円（※自治体により異なる場合あり）。`);
      preventionParts.push(`【税率の絶対対策】
① 総合課税の所得には一律「10%」、上場株式等の分離課税には「5%」を乗じる。
② 土地建物や短期・長期の保有期間に応じた税率の違いを問題文から正確に読み取る。`);
    }

    // Fallback if no specific keyword matched, include general comprehensive breakdown
    if (missingParts.length === 0) {
      missingParts.push(`【不足していた知識・条文要件の詳細解説】
1. 「${item.calcTitle}」における該当税法（地方税法・所得税法）の法定要件、例外規定、および端数処理の正確な適用。
2. 納税義務者別の所得金額計算から課税標準、算出税額、税額控除、最終納付税額に至るまでの全プロセス。`);
      preventionParts.push(`【次回絶対死守の絶対対策ルール】
① 問題文の注記に赤線を引き、該当する条文ルールを問題用紙の余白に必ず書き出す。
② 計算結果はパーツごとに必ず検算を行う。`);
    }

    setEditMissing(missingParts.join('\n\n'));
    setEditPrevention(preventionParts.join('\n\n'));
  };

  return (
    <div className="space-y-6">
      {/* Top Banner / Summary Stats */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-[#0F172A] to-slate-900 border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <ClipboardList className="w-4 h-4" />
              <span>Muscle+ 過去演習ログ自動集計 ＆ 不足知識・絶対対策補足</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white">
              ミスノート・弱点分析ダッシュボード
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              間違えた問題の「何が不足していたか」「なぜ勘違いしたか」を言語化し、次回絶対に同じミスを繰り返さないための<strong>絶対対策ルール</strong>を補完・徹底管理します。
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[11px] text-slate-400">記録総数</div>
              <div className="text-lg font-black text-white font-mono tabular-nums">
                {extractedMistakes.length}件
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[11px] text-slate-400">失点・ミス</div>
              <div className="text-lg font-black text-rose-400 font-mono tabular-nums">
                {totalErrorsCount}件
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[11px] text-slate-400">振り返りメモ</div>
              <div className="text-lg font-black text-cyan-400 font-mono tabular-nums">
                {totalMemosCount}件
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-center">
              <div className="text-[11px] text-slate-400">対策補足済</div>
              <div className="text-lg font-black text-amber-400 font-mono tabular-nums">
                {supplementedCount}件
              </div>
            </div>
          </div>
        </div>

        {/* Priority Weakness Tags Ranking Bar */}
        {tagFrequencyMap.length > 0 && (
          <div className="pt-3 border-t border-slate-800/80 space-y-2">
            <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              <span>頻出弱点タグ ランキング（優先的に復習すべき項目）</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedTagFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  selectedTagFilter === 'all'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-950 border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                すべて ({extractedMistakes.length})
              </button>
              {tagFrequencyMap.slice(0, 8).map(({ tag, count }) => {
                const active = selectedTagFilter.toLowerCase() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTagFilter(active ? 'all' : tag)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition flex items-center gap-1.5 font-mono tabular-nums ${
                      active
                        ? 'bg-rose-500 text-white border-rose-400 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <span>{tag}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] ${
                        active ? 'bg-slate-950/40 text-white' : 'bg-slate-900 text-amber-300'
                      }`}
                    >
                      {count}回
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0F172A] p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="問題名、納税者名、メモ、ミスタグで検索..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyErrors}
              onChange={(e) => setShowOnlyErrors(e.target.checked)}
              className="rounded border-slate-700 bg-slate-950 text-rose-500 focus:ring-0 w-4 h-4"
            />
            <span>失点・ミス（×）のみ表示</span>
          </label>
        </div>
      </div>

      {/* Timeline List of Mistakes & Memos */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
          <span>時系列ミス・不足知識＆絶対対策一覧 ({filteredMistakes.length}件)</span>
          <span className="font-mono tabular-nums text-amber-400">次回の失点を絶対に防ぐ</span>
        </div>

        {filteredMistakes.length === 0 ? (
          <div className="p-10 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-3">
            <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto opacity-80" />
            <div className="text-sm font-bold text-white">該当するミス・メモ履歴がありません</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              計算演習の完了時や答え合わせタブでメモを残したり、失点時にミス箇所を選択すると、ここに時系列で自動集計され、不足知識と絶対対策を補うことができます。
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleMistakes.map((item) => {
              const itemKey = `${item.calcId}-${item.logId}`;
              const supp = supplements[itemKey];
              const isEditing = editingKey === itemKey;
              const isLinkingInline = linkingItemKey === itemKey;
              const hasSupplementText = Boolean(
                supp && (supp.missingKnowledge.trim() || supp.absolutePreventionRule.trim())
              );
              const savedLinks = supp?.linkedTargets || [];
              const isUserSpecified = savedLinks.length > 0;
              const displayLinks = isUserSpecified
                ? savedLinks
                : visibleSuggestedLinksMap.get(itemKey) || [];

              return (
                <div
                  key={itemKey}
                  className={`p-4 sm:p-5 rounded-2xl border transition-colors space-y-3.5 ${
                    !item.isCorrect
                      ? 'bg-rose-950/15 border-rose-900/40'
                      : 'bg-[#0F172A] border-slate-800'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-mono tabular-nums text-xs flex-wrap">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                        {item.date}
                      </span>
                      <span className="text-slate-300 font-semibold">{item.calcTitle}</span>
                      {item.personName && (
                        <span className="text-cyan-300 font-bold">
                          [個別: {item.personName}]
                        </span>
                      )}
                      <span
                        className={`font-bold px-2 py-0.5 rounded text-[11px] ${
                          item.isCorrect
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {item.isCorrect ? '○ 正解' : '× 失点・ミス'}
                      </span>
                      <span className="text-slate-400">
                        所要 {formatSeconds(item.timeSeconds)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(itemKey, item)}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                          hasSupplementText
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                            : 'bg-slate-900 text-rose-300 border-rose-700/60 hover:bg-slate-800'
                        }`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{hasSupplementText ? '絶対対策を編集' : '⚠️ 不足知識＆絶対対策を追加'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectCalculation(item.calcId, item.personName)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <span>この問題を解き直す</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {onJumpToCheatSheet && (
                        <button
                          type="button"
                          onClick={() => onJumpToCheatSheet(item.calcTitle)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-500/40 text-xs font-bold text-emerald-200 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                          <span>直前暗記シートで確認</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Mistake Tags */}
                  {item.mistakeTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                        <Tag className="w-3 h-3" />
                        ミス箇所:
                      </span>
                      {item.mistakeTags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-200 text-[11px] font-mono tabular-nums font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Wrong Persons Table / Numerical Mismatch */}
                  {item.wrongPersons.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-rose-950/25 border border-rose-900/50 text-xs font-mono tabular-nums space-y-1">
                      <div className="font-bold text-rose-300">数値相違（答え合わせ記録）:</div>
                      {item.wrongPersons.map((wp, wIdx) => {
                        const pDiff = wp.userPref - wp.correctPref;
                        const mDiff = wp.userMuni - wp.correctMuni;
                        return (
                          <div key={wIdx} className="text-slate-200">
                            <strong className="text-white mr-2">{wp.name}</strong>
                            県 {wp.userPref.toLocaleString()} (正解 {wp.correctPref.toLocaleString()} / 差{' '}
                            {pDiff >= 0 ? `+${pDiff.toLocaleString()}` : pDiff.toLocaleString()}円) · 市{' '}
                            {wp.userMuni.toLocaleString()} (正解 {wp.correctMuni.toLocaleString()} / 差{' '}
                            {mDiff >= 0 ? `+${mDiff.toLocaleString()}` : mDiff.toLocaleString()}円)
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* User Memo */}
                  {item.memo && (
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 space-y-1 leading-relaxed">
                      <div className="text-[11px] font-bold text-cyan-400 flex items-center gap-1">
                        <FileText className="w-3 h-3" />
                        振り返りメモ:
                      </div>
                      <div className="whitespace-pre-wrap">{item.memo}</div>
                    </div>
                  )}

                  {/* SUPPLEMENTED KNOWLEDGE & FOOLPROOF PREVENTION RULE */}
                  {!isEditing && hasSupplementText && supp && (
                    <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                        <ShieldAlert className="w-4 h-4 text-amber-400" />
                        <span>次回絶対死守の対策ルール ＆ 不足していた知識</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-200 font-mono tabular-nums">
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
                          <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wide">
                            ① 何が不足していたか・勘違いの核心
                          </span>
                          <p className="text-white whitespace-pre-wrap leading-relaxed">{supp.missingKnowledge}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 space-y-1">
                          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wide">
                            ② 次に絶対同じミスをしないための絶対対策
                          </span>
                          <p className="text-white whitespace-pre-wrap leading-relaxed font-semibold">{supp.absolutePreventionRule}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {!isEditing && !hasSupplementText && (
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          まだ「不足していた知識」と「次回絶対同じミスをしないための対策」が未登録です。必ず補完してください。
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(itemKey, item)}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer transition whitespace-nowrap"
                      >
                        対策を登録する
                      </button>
                    </div>
                  )}

                  {/* RELATED SHEETS / THEORY / CALC LINKS ROW */}
                  {!isEditing && (
                    <>
                      <LinkedTargetButtonsRow
                        targets={displayLinks}
                        isUserSpecified={isUserSpecified}
                        onJumpToTarget={(target) => {
                          if (onJumpToLinkedTarget) {
                            onJumpToLinkedTarget(target, item.calcTitle);
                          } else if (target.kind === 'calc') {
                            onSelectCalculation(target.id);
                          } else if (onJumpToCheatSheet) {
                            onJumpToCheatSheet(target.label);
                          }
                        }}
                        onJumpToMultipleCheatSheets={
                          onJumpToMultipleCheatSheets
                            ? (topicIds) => onJumpToMultipleCheatSheets(topicIds, item.calcTitle)
                            : undefined
                        }
                        onEditLinks={() => handleStartInlineLinks(itemKey, item)}
                      />

                      {isLinkingInline && (
                        <div className="space-y-2.5 pt-1">
                          <MistakeLinkPicker
                            selectedTargets={inlineLinkedTargets}
                            onChange={setInlineLinkedTargets}
                            contextText={[item.calcTitle, item.personName || '', item.memo, ...item.mistakeTags].join(' ')}
                            subjectId={item.subjectId}
                            sourceId={item.calcId}
                            theories={theories}
                            calculations={calculations}
                            compact={false}
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setLinkingItemKey(null)}
                              className="px-3 min-h-[36px] rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer"
                            >
                              キャンセル
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSaveInlineLinks(itemKey)}
                              className="inline-flex items-center gap-1.5 px-4 min-h-[36px] rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                              <span>関連リンクを保存する</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {/* EDIT FORM */}
                  {isEditing && (
                    <div className="p-4 rounded-xl bg-slate-950 border border-cyan-500/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300">
                          <ShieldAlert className="w-4 h-4 text-cyan-400" />
                          <span>不足していた知識と絶対対策の補完・編集</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAutoGenerateAiSupplement(item)}
                          className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/50 text-[11px] font-bold text-cyan-200 cursor-pointer transition whitespace-nowrap"
                        >
                          <Sparkles className="w-3 h-3 text-cyan-400" />
                          <span>AI自動補足（専門解説＆対策案）</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        <div>
                          <label className="block text-[11px] font-bold text-rose-300 mb-1">
                            ① 何が不足していたか・勘違いしていた点（知識・前提の抜け）
                          </label>
                          <textarea
                            rows={2}
                            value={editMissing}
                            onChange={(e) => setEditMissing(e.target.value)}
                            placeholder="例：非上場株式の譲渡損益と上場株式の損益通算ができないルールを忘れていた..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 leading-relaxed font-mono"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-amber-300 mb-1">
                            ② 次に絶対同じミスをしないための絶対対策（次回死守するルール）
                          </label>
                          <textarea
                            rows={2}
                            value={editPrevention}
                            onChange={(e) => setEditPrevention(e.target.value)}
                            placeholder="例：株式関連は「上場・非上場」を必ず問題文から丸囲みし、損益通算不可のものは計算前に×印をつける..."
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 leading-relaxed font-mono font-semibold"
                          />
                        </div>

                        <MistakeLinkPicker
                          selectedTargets={editLinkedTargets}
                          onChange={setEditLinkedTargets}
                          contextText={[item.calcTitle, item.personName || '', item.memo, ...item.mistakeTags, editMissing].join(' ')}
                          subjectId={item.subjectId}
                          sourceId={item.calcId}
                          theories={theories}
                          calculations={calculations}
                          compact={true}
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingKey(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white text-xs cursor-pointer"
                        >
                          キャンセル
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveSupplement(itemKey)}
                          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer shadow-lg shadow-cyan-500/20"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>絶対対策と関連リンクを保存する</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredMistakes.length > visibleMistakes.length && (
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 15)}
                  className="px-4 min-h-[42px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-cyan-300 cursor-pointer transition-colors"
                >
                  さらに表示（あと {Math.min(15, filteredMistakes.length - visibleMistakes.length)}件 / 残り {filteredMistakes.length - visibleMistakes.length}件）
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredMistakes.length)}
                  className="px-4 min-h-[42px] rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 cursor-pointer transition-colors"
                >
                  すべて表示 ({filteredMistakes.length}件)
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
});
