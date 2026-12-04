import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Grid,
  Play,
  Plus,
} from 'lucide-react';
import {
  AnkiCard,
  StudySession,
  SubjectId,
  SubjectInfo,
  TheoryItem,
} from '../../types';
import { StorageService } from '../../services/storage';
import {
  SUBJECT_COLORS,
  SUBJECT_NAMES,
  getMasteryStarMeta,
  resolvePillarStatus,
  resolveTheoryPillarsList,
} from '../../utils/analytics';
import { addDaysJST, getJSTDateString, getJSTMonthKey } from '../../utils/date';

interface HeatmapHubViewProps {
  subjects: SubjectInfo[];
  sessions: StudySession[];
  theories: TheoryItem[];
  ankiCards: AnkiCard[];
  onJumpToTheory: (theoryId?: string, level?: number) => void;
  onOpenQuickLog: () => void;
}

const WEEKDAY_LABELS = ['日', '月', '火', '水', '木', '金', '土'] as const;
const SUBJECT_ORDER: SubjectId[] = ['resident', 'liquor', 'bookkeeping', 'financial'];

type CalendarFilter = 'all' | SubjectId;
type TheorySortMode = 'number' | 'weakest';

function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function formatDurationShort(minutes: number): string {
  if (minutes <= 0) return '0分';
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`;
}

function formatHoursDecimal(minutes: number): string {
  const hrs = Math.round((minutes / 60) * 10) / 10;
  return `${hrs}h`;
}

function getCalendarHeatLevel(minutes: number, ankiCount: number): 0 | 1 | 2 | 3 | 4 {
  if (minutes <= 0) {
    return ankiCount > 0 ? 1 : 0;
  }
  if (minutes < 45) return 1;
  if (minutes < 90) return 2;
  if (minutes < 180) return 3;
  return 4;
}

function getSubjectSingleHeatStyle(subjectId: SubjectId, level: 0 | 1 | 2 | 3 | 4): string {
  if (level === 0) return 'bg-[#0B1120] border-slate-800/80 text-slate-500';
  switch (subjectId) {
    case 'resident':
      if (level === 1) return 'bg-amber-950/70 border-amber-800/60 text-amber-200';
      if (level === 2) return 'bg-amber-900/70 border-amber-600/70 text-amber-100';
      if (level === 3) return 'bg-amber-700/75 border-amber-400/80 text-white';
      return 'bg-amber-500 border-amber-300 text-slate-950 font-black';
    case 'liquor':
      if (level === 1) return 'bg-pink-950/70 border-pink-800/60 text-pink-200';
      if (level === 2) return 'bg-pink-900/70 border-pink-600/70 text-pink-100';
      if (level === 3) return 'bg-pink-700/75 border-pink-400/80 text-white';
      return 'bg-pink-500 border-pink-300 text-slate-950 font-black';
    case 'bookkeeping':
      if (level === 1) return 'bg-blue-950/70 border-blue-800/60 text-blue-200';
      if (level === 2) return 'bg-blue-900/70 border-blue-600/70 text-blue-100';
      if (level === 3) return 'bg-blue-700/75 border-blue-400/80 text-white';
      return 'bg-blue-500 border-blue-300 text-slate-950 font-black';
    case 'financial':
      if (level === 1) return 'bg-emerald-950/70 border-emerald-800/60 text-emerald-200';
      if (level === 2) return 'bg-emerald-900/70 border-emerald-600/70 text-emerald-100';
      if (level === 3) return 'bg-emerald-700/75 border-emerald-400/80 text-white';
      return 'bg-emerald-500 border-emerald-300 text-slate-950 font-black';
  }
}

function getMixedHeatCellStyle(level: 0 | 1 | 2 | 3 | 4, isFuture: boolean): string {
  if (level === 0) {
    return isFuture
      ? 'bg-[#0B1120]/45 border-slate-800/45 text-slate-600'
      : 'bg-[#0B1120] border-slate-800/85 text-slate-400 hover:border-slate-600';
  }
  if (level === 1) return 'bg-slate-900/95 border-slate-700/80 text-slate-200 hover:border-slate-500';
  if (level === 2) return 'bg-emerald-950/65 border-emerald-800/70 text-emerald-100 hover:border-emerald-500';
  if (level === 3) return 'bg-emerald-900/60 border-emerald-600/75 text-white hover:border-emerald-400';
  return 'bg-emerald-800/70 border-emerald-400/85 text-white hover:border-emerald-300';
}

function getTheoryWeaknessHeatStyle(completionRate: number, weakCount: number, totalCount: number): {
  tierLabel: string;
  tileClass: string;
  accentTextClass: string;
} {
  if (totalCount > 0 && weakCount === 0 && completionRate === 100) {
    return {
      tierLabel: '全柱◎ 完成',
      tileClass: 'bg-emerald-600/35 border-emerald-400/80 text-white hover:bg-emerald-600/45',
      accentTextClass: 'text-emerald-200',
    };
  }
  if (completionRate >= 80) {
    return {
      tierLabel: 'ほぼ完成',
      tileClass: 'bg-emerald-950/75 border-emerald-600/65 text-emerald-100 hover:border-emerald-400',
      accentTextClass: 'text-emerald-300',
    };
  }
  if (completionRate >= 50) {
    return {
      tierLabel: '定着途上',
      tileClass: 'bg-amber-950/65 border-amber-500/65 text-amber-100 hover:border-amber-400',
      accentTextClass: 'text-amber-300',
    };
  }
  if (completionRate >= 25) {
    return {
      tierLabel: '苦手多め',
      tileClass: 'bg-orange-950/75 border-orange-500/70 text-orange-100 hover:border-orange-400',
      accentTextClass: 'text-orange-300',
    };
  }
  return {
    tierLabel: '超苦手・要補強',
    tileClass: 'bg-rose-950/85 border-rose-500/75 text-rose-100 hover:border-rose-400',
    accentTextClass: 'text-rose-300',
  };
}

export const HeatmapHubView: React.FC<HeatmapHubViewProps> = ({
  subjects,
  sessions,
  theories,
  ankiCards,
  onJumpToTheory,
  onOpenQuickLog,
}) => {
  const todayStr = getJSTDateString();
  const currentMonthKey = getJSTMonthKey();

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(currentMonthKey);
  const [calendarSubjectFilter, setCalendarSubjectFilter] = useState<CalendarFilter>('all');
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);
  const [reviewVersion, setReviewVersion] = useState<number>(0);

  const [theorySubjectFilter, setTheorySubjectFilter] = useState<'all' | SubjectId>('all');
  const [theorySortMode, setTheorySortMode] = useState<TheorySortMode>('number');
  const [selectedTheoryId, setSelectedTheoryId] = useState<string | null>(null);

  useEffect(() => {
    const bump = () => setReviewVersion((v) => v + 1);
    window.addEventListener('tax_exam_sync_updated', bump);
    window.addEventListener('tax_exam_anki_review_logged', bump);
    return () => {
      window.removeEventListener('tax_exam_sync_updated', bump);
      window.removeEventListener('tax_exam_anki_review_logged', bump);
    };
  }, []);

  // =========================================================================
  // PART 1: Monthly Study Time & Subject Balance Calendar Heatmap
  // =========================================================================
  const monthMeta = useMemo(() => {
    const [year, month] = selectedMonthKey.split('-').map(Number);
    const lastDayOfMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const isCurrentMonth = selectedMonthKey === currentMonthKey;
    const todayDay = isCurrentMonth
      ? Number(todayStr.split('-')[2])
      : selectedMonthKey < currentMonthKey
      ? lastDayOfMonth
      : 0;
    return { year, month, lastDayOfMonth, firstWeekday, isCurrentMonth, todayDay };
  }, [selectedMonthKey, currentMonthKey, todayStr]);

  const calendarData = useMemo(() => {
    const explicitAnkiLog = StorageService.getAnkiMonthlyReviewCounts(selectedMonthKey);
    const cardBaselineByDate: Record<string, number> = {};
    ankiCards.forEach((card) => {
      if (card.isDeleted || !card.lastReviewedDate) return;
      cardBaselineByDate[card.lastReviewedDate] =
        (cardBaselineByDate[card.lastReviewedDate] || 0) + 1;
    });

    const sessionsByDate = new Map<string, StudySession[]>();
    const minutesByDateSubject = new Map<string, Record<SubjectId, number>>();

    sessions.forEach((s) => {
      if (!s?.date || s.minutes <= 0) return;
      const list = sessionsByDate.get(s.date) || [];
      list.push(s);
      sessionsByDate.set(s.date, list);

      const rec = minutesByDateSubject.get(s.date) || {
        resident: 0,
        liquor: 0,
        bookkeeping: 0,
        financial: 0,
      };
      if (s.subjectId in rec) {
        rec[s.subjectId] += s.minutes;
      }
      minutesByDateSubject.set(s.date, rec);
    });

    const monthSubjectMinutes: Record<SubjectId, number> = {
      resident: 0,
      liquor: 0,
      bookkeeping: 0,
      financial: 0,
    };
    let monthTotalMinutes = 0;
    let monthAnkiTotal = 0;
    let activeStudyDays = 0;

    const days: Array<{
      day: number;
      dateStr: string;
      weekdayIndex: number;
      bySubject: Record<SubjectId, number>;
      totalMinutes: number;
      displayMinutes: number;
      ankiCount: number;
      daySessions: StudySession[];
      level: 0 | 1 | 2 | 3 | 4;
      isToday: boolean;
      isFuture: boolean;
    }> = [];

    for (let day = 1; day <= monthMeta.lastDayOfMonth; day++) {
      const dateStr = `${selectedMonthKey}-${String(day).padStart(2, '0')}`;
      const weekdayIndex = (monthMeta.firstWeekday + day - 1) % 7;
      const bySubject = minutesByDateSubject.get(dateStr) || {
        resident: 0,
        liquor: 0,
        bookkeeping: 0,
        financial: 0,
      };
      const totalMinutes =
        bySubject.resident + bySubject.liquor + bySubject.bookkeeping + bySubject.financial;
      const displayMinutes =
        calendarSubjectFilter === 'all' ? totalMinutes : bySubject[calendarSubjectFilter];
      const ankiCount = Math.max(
        explicitAnkiLog[dateStr] || 0,
        cardBaselineByDate[dateStr] || 0
      );
      const isToday = dateStr === todayStr;
      const isFuture = dateStr > todayStr;

      monthSubjectMinutes.resident += bySubject.resident;
      monthSubjectMinutes.liquor += bySubject.liquor;
      monthSubjectMinutes.bookkeeping += bySubject.bookkeeping;
      monthSubjectMinutes.financial += bySubject.financial;
      monthTotalMinutes += totalMinutes;
      monthAnkiTotal += ankiCount;

      if (displayMinutes > 0 || (calendarSubjectFilter === 'all' && ankiCount > 0)) {
        activeStudyDays += 1;
      }

      days.push({
        day,
        dateStr,
        weekdayIndex,
        bySubject,
        totalMinutes,
        displayMinutes,
        ankiCount,
        daySessions: sessionsByDate.get(dateStr) || [],
        level: getCalendarHeatLevel(
          displayMinutes,
          calendarSubjectFilter === 'all' ? ankiCount : 0
        ),
        isToday,
        isFuture,
      });
    }

    // Consecutive study days streak up to today
    const hasActivityOnDate = (dStr: string): boolean => {
      const rec = minutesByDateSubject.get(dStr);
      const mins = rec ? rec.resident + rec.liquor + rec.bookkeeping + rec.financial : 0;
      if (mins > 0) return true;
      const mk = dStr.slice(0, 7);
      const logCount =
        mk === selectedMonthKey
          ? explicitAnkiLog[dStr] || 0
          : StorageService.getAnkiMonthlyReviewCounts(mk)[dStr] || 0;
      return Math.max(logCount, cardBaselineByDate[dStr] || 0) > 0;
    };

    let streak = 0;
    let cursor = hasActivityOnDate(todayStr) ? todayStr : addDaysJST(todayStr, -1);
    for (let i = 0; i < 90; i++) {
      if (hasActivityOnDate(cursor)) {
        streak += 1;
        cursor = addDaysJST(cursor, -1);
      } else {
        break;
      }
    }

    return {
      days,
      monthSubjectMinutes,
      monthTotalMinutes,
      monthAnkiTotal,
      activeStudyDays,
      streakDays: streak,
    };
  }, [
    selectedMonthKey,
    monthMeta,
    sessions,
    ankiCards,
    calendarSubjectFilter,
    todayStr,
    reviewVersion,
  ]);

  const effectiveSelectedDate = selectedDateStr.startsWith(selectedMonthKey)
    ? selectedDateStr
    : monthMeta.isCurrentMonth
    ? todayStr
    : `${selectedMonthKey}-01`;

  const selectedDayInfo =
    calendarData.days.find((d) => d.dateStr === effectiveSelectedDate) || calendarData.days[0];

  // =========================================================================
  // PART 2: Full Theory Number Weakness Heatmap
  // =========================================================================
  const vault = StorageService.getPillarVault();

  const theoryAnalysis = useMemo(() => {
    const items = theories.map((t) => {
      const pillars = resolveTheoryPillarsList(t);
      const pillarDetails = pillars.map((p) => {
        const resolved = resolvePillarStatus(t, p.heading, p.defaultStatus, vault);
        return {
          ...p,
          status: resolved.status,
          lockCount: resolved.lockCount,
        };
      });

      const totalPillars = pillarDetails.length;
      const masteredCount = pillarDetails.filter((p) => p.status === 'mastered').length;
      const learningCount = pillarDetails.filter((p) => p.status === 'learning').length;
      const weakCount = pillarDetails.filter((p) => p.status === 'weak').length;
      const completionRate =
        totalPillars > 0 ? Math.round((masteredCount / totalPillars) * 100) : 0;
      const heatStyle = getTheoryWeaknessHeatStyle(completionRate, weakCount, totalPillars);

      return {
        theory: t,
        pillarDetails,
        totalPillars,
        masteredCount,
        learningCount,
        weakCount,
        completionRate,
        heatStyle,
      };
    });

    const overallTotalPillars = items.reduce((sum, x) => sum + x.totalPillars, 0);
    const overallMastered = items.reduce((sum, x) => sum + x.masteredCount, 0);
    const overallLearning = items.reduce((sum, x) => sum + x.learningCount, 0);
    const overallWeak = items.reduce((sum, x) => sum + x.weakCount, 0);
    const overallPct =
      overallTotalPillars > 0 ? Math.round((overallMastered / overallTotalPillars) * 100) : 0;

    return {
      items,
      overallTotalPillars,
      overallMastered,
      overallLearning,
      overallWeak,
      overallPct,
    };
  }, [theories, vault]);

  const filteredTheoryGroups = useMemo(() => {
    const scoped = theoryAnalysis.items.filter((item) =>
      theorySubjectFilter === 'all' ? true : item.theory.subjectId === theorySubjectFilter
    );

    const sortList = (list: typeof scoped) => {
      if (theorySortMode === 'weakest') {
        return [...list].sort((a, b) => {
          if (a.completionRate !== b.completionRate) return a.completionRate - b.completionRate;
          if (b.weakCount !== a.weakCount) return b.weakCount - a.weakCount;
          return a.theory.priorityOrder - b.theory.priorityOrder;
        });
      }
      return list;
    };

    const subjectIdsPresent = Array.from(new Set(scoped.map((x) => x.theory.subjectId)));
    const orderedSubjects = SUBJECT_ORDER.filter((s) => subjectIdsPresent.includes(s));

    return orderedSubjects.map((subId) => ({
      subjectId: subId,
      subjectName: SUBJECT_NAMES[subId] || subId,
      accentColor: SUBJECT_COLORS[subId] || '#F59E0B',
      items: sortList(scoped.filter((x) => x.theory.subjectId === subId)),
    }));
  }, [theoryAnalysis.items, theorySubjectFilter, theorySortMode]);

  const selectedTheoryEntry = useMemo(() => {
    if (selectedTheoryId) {
      const found = theoryAnalysis.items.find((x) => x.theory.id === selectedTheoryId);
      if (found) return found;
    }
    // Default to the weakest S/A theory so weak spots are highlighted immediately
    const sortedWeak = [...theoryAnalysis.items]
      .filter((x) => x.weakCount > 0 || x.completionRate < 100)
      .sort((a, b) => {
        const aRank = a.theory.priorityRank === 'S' ? 0 : a.theory.priorityRank === 'A' ? 1 : 2;
        const bRank = b.theory.priorityRank === 'S' ? 0 : b.theory.priorityRank === 'A' ? 1 : 2;
        if (a.completionRate !== b.completionRate) return a.completionRate - b.completionRate;
        return aRank - bRank;
      });
    return sortedWeak[0] || theoryAnalysis.items[0] || null;
  }, [selectedTheoryId, theoryAnalysis.items]);

  const subjectCountsForTabs = useMemo(() => {
    const counts: Record<string, number> = { all: theories.length };
    theories.forEach((t) => {
      counts[t.subjectId] = (counts[t.subjectId] || 0) + 1;
    });
    return counts;
  }, [theories]);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Workspace Title Banner */}
      <header className="bg-[#111827] border border-slate-800 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-100 tracking-tight flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>学習バランス・弱点ヒートマップ</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            当月の学習時間・4科目の学習バランスと全理論番号の定着度をひと目で把握
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQuickLog}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition whitespace-nowrap shrink-0 min-h-[40px] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>学習を記録する</span>
        </button>
      </header>

      {/* =====================================================================
          SECTION 1: MONTHLY STUDY & SUBJECT BALANCE CALENDAR HEATMAP
          ===================================================================== */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-5">
        {/* Month Selector + Quick Metrics */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedMonthKey((mk) => shiftMonthKey(mk, -1))}
              aria-label="前の月へ"
              className="p-2 rounded-lg bg-[#0B1120] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="min-w-[130px] text-center">
              <h2 className="text-sm sm:text-base font-black text-white font-mono tabular-nums">
                {monthMeta.year}年{monthMeta.month}月
              </h2>
              <div className="text-[11px] text-slate-400">月別カレンダーヒートマップ</div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMonthKey((mk) => shiftMonthKey(mk, 1))}
              aria-label="次の月へ"
              className="p-2 rounded-lg bg-[#0B1120] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {selectedMonthKey !== currentMonthKey && (
              <button
                type="button"
                onClick={() => {
                  setSelectedMonthKey(currentMonthKey);
                  setSelectedDateStr(todayStr);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-amber-300 border border-slate-700 cursor-pointer"
              >
                今月へ
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-800 border border-slate-800 rounded-lg bg-[#0B1120]">
            <div className="px-3.5 py-2">
              <div className="text-[10px] text-slate-400">当月合計学習</div>
              <div className="text-sm font-mono font-black text-white tabular-nums mt-0.5">
                {formatHoursDecimal(calendarData.monthTotalMinutes)}
                <span className="text-[11px] font-normal text-slate-400 ml-1">
                  ({calendarData.monthTotalMinutes}分)
                </span>
              </div>
            </div>
            <div className="px-3.5 py-2">
              <div className="text-[10px] text-slate-400">稼働日数</div>
              <div className="text-sm font-mono font-black text-emerald-300 tabular-nums mt-0.5">
                {calendarData.activeStudyDays}
                <span className="text-[11px] font-normal text-slate-400">
                  /{Math.max(1, monthMeta.todayDay)}日
                </span>
              </div>
            </div>
            <div className="px-3.5 py-2">
              <div className="text-[10px] text-slate-400">当月Anki演習</div>
              <div className="text-sm font-mono font-black text-purple-300 tabular-nums mt-0.5">
                {calendarData.monthAnkiTotal}回
              </div>
            </div>
            <div className="px-3.5 py-2">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <Flame className="w-3 h-3 text-amber-400" />
                <span>連続記録</span>
              </div>
              <div className="text-sm font-mono font-black text-amber-300 tabular-nums mt-0.5">
                {calendarData.streakDays}日
              </div>
            </div>
          </div>
        </div>

        {/* Monthly Subject Balance Color-Coding Bar & Filter */}
        <div className="bg-[#0B1120] border border-slate-800/90 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-slate-200">
                当月の科目別学習バランス（カラーコーディング）
              </div>
              <div className="text-[11px] text-slate-400">
                科目ボタンをタップすると、その科目単体の学習時間ヒートマップに絞り込めます
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCalendarSubjectFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                calendarSubjectFilter === 'all'
                  ? 'bg-slate-800 text-white border-slate-600'
                  : 'bg-transparent text-slate-400 border-slate-800 hover:text-slate-200'
              }`}
            >
              全4科目ミックス表示
            </button>
          </div>

          {/* 100% Proportional Stacked Balance Bar */}
          <div className="h-3 w-full rounded-md overflow-hidden bg-slate-900 border border-slate-800 flex">
            {calendarData.monthTotalMinutes > 0 ? (
              SUBJECT_ORDER.map((subId) => {
                const mins = calendarData.monthSubjectMinutes[subId];
                if (mins <= 0) return null;
                const pct = (mins / calendarData.monthTotalMinutes) * 100;
                return (
                  <div
                    key={subId}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: SUBJECT_COLORS[subId],
                    }}
                    title={`${SUBJECT_NAMES[subId]}: ${formatHoursDecimal(mins)} (${Math.round(pct)}%)`}
                    className="h-full transition-all duration-300"
                  />
                );
              })
            ) : (
              <div className="w-full h-full bg-slate-900/80" />
            )}
          </div>

          {/* 4-Subject Balance Breakdown Cards / Filter Buttons */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {SUBJECT_ORDER.map((subId) => {
              const mins = calendarData.monthSubjectMinutes[subId];
              const pct =
                calendarData.monthTotalMinutes > 0
                  ? Math.round((mins / calendarData.monthTotalMinutes) * 100)
                  : 0;
              const isSelected = calendarSubjectFilter === subId;
              const subInfo = subjects.find((s) => s.id === subId);
              const color = SUBJECT_COLORS[subId];

              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() =>
                    setCalendarSubjectFilter((prev) => (prev === subId ? 'all' : subId))
                  }
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/90 border-slate-500 ring-1 ring-slate-400/50'
                      : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-200 truncate">
                        {SUBJECT_NAMES[subId]}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums truncate">
                        目標 {subInfo?.targetHours || 0}h比
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-xs font-extrabold text-white">
                      {formatHoursDecimal(mins)}
                    </div>
                    <div className="text-[10px] text-slate-400">{pct}%</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 7-Column Full-Size Calendar Heat Map */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-bold pb-1">
            {WEEKDAY_LABELS.map((label, idx) => (
              <div
                key={label}
                className={
                  idx === 0 ? 'text-rose-400/85' : idx === 6 ? 'text-cyan-400/85' : 'text-slate-400'
                }
              >
                {label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: monthMeta.firstWeekday }).map((_, emptyIdx) => (
              <div
                key={`empty-${emptyIdx}`}
                aria-hidden="true"
                className="min-h-[64px] sm:min-h-[78px] rounded-lg bg-[#0B1120]/20 border border-slate-800/25"
              />
            ))}

            {calendarData.days.map((entry) => {
              const isSelected = selectedDayInfo?.dateStr === entry.dateStr;
              const cellStyle =
                calendarSubjectFilter === 'all'
                  ? getMixedHeatCellStyle(entry.level, entry.isFuture)
                  : getSubjectSingleHeatStyle(calendarSubjectFilter, entry.level);
              const ringStyle = isSelected
                ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#111827]'
                : entry.isToday
                ? 'ring-1 ring-amber-400/80'
                : '';

              return (
                <button
                  key={entry.dateStr}
                  type="button"
                  onClick={() => setSelectedDateStr(entry.dateStr)}
                  aria-label={`${monthMeta.month}月${entry.day}日: 学習${entry.displayMinutes}分, Anki ${entry.ankiCount}回`}
                  aria-pressed={isSelected}
                  className={`min-h-[64px] sm:min-h-[78px] rounded-lg border p-1.5 flex flex-col justify-between text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${cellStyle} ${ringStyle}`}
                >
                  {/* Top Row: Day number + Anki indicator */}
                  <div className="w-full flex items-center justify-between gap-1 leading-none">
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        entry.isToday ? 'text-amber-300' : ''
                      }`}
                    >
                      {entry.day}
                    </span>
                    {entry.ankiCount > 0 && (
                      <span
                        title={`Anki演習 ${entry.ankiCount}回`}
                        className="text-[9px] font-mono tabular-nums text-purple-300 hidden sm:inline"
                      >
                        A{entry.ankiCount}
                      </span>
                    )}
                  </div>

                  {/* Center Row: Study Time */}
                  <div className="my-auto py-0.5 w-full text-center">
                    {entry.displayMinutes > 0 ? (
                      <span className="text-[11px] sm:text-xs font-mono font-extrabold tabular-nums">
                        {formatDurationShort(entry.displayMinutes)}
                      </span>
                    ) : entry.ankiCount > 0 && calendarSubjectFilter === 'all' ? (
                      <span className="text-[10px] font-mono text-purple-300 tabular-nums">
                        Anki {entry.ankiCount}
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono opacity-35 tabular-nums">—</span>
                    )}
                  </div>

                  {/* Bottom Row: Daily Subject Balance Color Bar */}
                  {calendarSubjectFilter === 'all' ? (
                    <div
                      className="w-full h-1.5 rounded-sm overflow-hidden flex gap-[1px] bg-slate-950/75"
                      title={SUBJECT_ORDER.filter((id) => entry.bySubject[id] > 0)
                        .map((id) => `${SUBJECT_NAMES[id]} ${entry.bySubject[id]}分`)
                        .join(' / ')}
                    >
                      {entry.totalMinutes > 0 &&
                        SUBJECT_ORDER.map((subId) => {
                          const subMins = entry.bySubject[subId];
                          if (subMins <= 0) return null;
                          const pct = (subMins / entry.totalMinutes) * 100;
                          return (
                            <div
                              key={subId}
                              style={{
                                width: `${pct}%`,
                                backgroundColor: SUBJECT_COLORS[subId],
                              }}
                              className="h-full"
                            />
                          );
                        })}
                    </div>
                  ) : (
                    <div className="w-full h-1.5 rounded-sm overflow-hidden bg-slate-950/75">
                      {entry.displayMinutes > 0 && (
                        <div
                          style={{
                            width: `${Math.min(100, Math.round((entry.displayMinutes / 180) * 100))}%`,
                            backgroundColor: SUBJECT_COLORS[calendarSubjectFilter],
                          }}
                          className="h-full"
                        />
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Calendar Legend & Selected Day Details */}
        <div className="bg-[#0B1120] border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-800/80 pb-2.5">
            {selectedDayInfo && (
              <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
                <span className="font-bold text-white">
                  {monthMeta.year}年{monthMeta.month}月{selectedDayInfo.day}日(
                  {WEEKDAY_LABELS[selectedDayInfo.weekdayIndex]})
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-emerald-300 font-bold">
                  合計 {selectedDayInfo.totalMinutes}分 ({formatHoursDecimal(selectedDayInfo.totalMinutes)})
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="text-purple-300 font-bold">
                  Anki {selectedDayInfo.ankiCount}回
                </span>
              </div>
            )}

            <div className="flex items-center gap-2 text-[10px] text-slate-400">
              <span>少</span>
              {([0, 1, 2, 3, 4] as const).map((lvl) => (
                <span
                  key={lvl}
                  className={`w-3 h-3 rounded-[3px] border ${
                    calendarSubjectFilter === 'all'
                      ? getMixedHeatCellStyle(lvl, false)
                      : getSubjectSingleHeatStyle(calendarSubjectFilter, lvl)
                  }`}
                />
              ))}
              <span>多 (3h+)</span>
            </div>
          </div>

          {selectedDayInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Day Subject Breakdown */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-400">
                  選択日の科目内訳
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SUBJECT_ORDER.map((subId) => {
                    const mins = selectedDayInfo.bySubject[subId];
                    const share =
                      selectedDayInfo.totalMinutes > 0
                        ? Math.round((mins / selectedDayInfo.totalMinutes) * 100)
                        : 0;
                    return (
                      <div
                        key={subId}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800/80 font-mono tabular-nums"
                      >
                        <span className="flex items-center gap-1.5 text-slate-300 font-sans">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: SUBJECT_COLORS[subId] }}
                          />
                          <span className="text-[11px] font-semibold">{SUBJECT_NAMES[subId]}</span>
                        </span>
                        <span className={mins > 0 ? 'text-white font-bold' : 'text-slate-600'}>
                          {mins}分{mins > 0 ? ` (${share}%)` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recorded Study Sessions on Selected Date */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold text-slate-400">
                  当日の学習ログ ({selectedDayInfo.daySessions.length}件)
                </div>
                {selectedDayInfo.daySessions.length === 0 ? (
                  <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-500">
                    この日の学習時間ログはありません。
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                    {selectedDayInfo.daySessions.map((ses) => (
                      <div
                        key={ses.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-800/80 text-[11px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2 h-2 rounded-sm shrink-0"
                            style={{ backgroundColor: SUBJECT_COLORS[ses.subjectId] || '#F59E0B' }}
                          />
                          <span className="text-slate-300 font-semibold shrink-0">
                            {SUBJECT_NAMES[ses.subjectId] || ses.subjectId}
                          </span>
                          <span className="text-slate-400 truncate">{ses.notes}</span>
                        </div>
                        <span className="font-mono font-bold text-emerald-300 tabular-nums shrink-0">
                          {ses.minutes}分
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* =====================================================================
          SECTION 2: ALL THEORY NUMBERS WEAKNESS HEATMAP
          ===================================================================== */}
      <section className="bg-[#111827] border border-slate-800 rounded-xl p-4 sm:p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <Grid className="w-4 h-4 text-rose-400 shrink-0" />
              <span>全理論番号 弱点ヒートマップ</span>
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mt-1 font-mono tabular-nums">
              <span>全{theories.length}題</span>
              <span aria-hidden="true">·</span>
              <span className="text-emerald-300 font-bold">
                ◎ {theoryAnalysis.overallMastered}/{theoryAnalysis.overallTotalPillars}柱 (
                {theoryAnalysis.overallPct}%)
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">○ {theoryAnalysis.overallLearning}柱</span>
              <span aria-hidden="true">·</span>
              <span className="text-rose-400 font-bold">❌ {theoryAnalysis.overallWeak}柱</span>
            </div>
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex bg-[#0B1120] border border-slate-800 rounded-lg p-1 gap-1">
              {(['all', 'resident', 'liquor'] as const).map((sub) => {
                const count = subjectCountsForTabs[sub] || 0;
                if (sub !== 'all' && count === 0) return null;
                const active = theorySubjectFilter === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setTheorySubjectFilter(sub)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer tabular-nums ${
                      active
                        ? 'bg-slate-800 text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sub === 'all' ? 'すべて' : SUBJECT_NAMES[sub]} ({count})
                  </button>
                );
              })}
            </div>

            <div className="inline-flex bg-[#0B1120] border border-slate-800 rounded-lg p-1 gap-1">
              <button
                type="button"
                onClick={() => setTheorySortMode('number')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  theorySortMode === 'number'
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                番号順
              </button>
              <button
                type="button"
                onClick={() => setTheorySortMode('weakest')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
                  theorySortMode === 'weakest'
                    ? 'bg-rose-500/20 text-rose-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                苦手順
              </button>
            </div>
          </div>
        </div>

        {/* Weakness Heat Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-[#0B1120] border border-slate-800/80 rounded-lg px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-3 text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-rose-950/90 border border-rose-500/80" />
              <span>0〜24% 超苦手</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-orange-950/80 border border-orange-500/75" />
              <span>25〜49% 苦手多</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-950/70 border border-amber-500/70" />
              <span>50〜79% 途上</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-950/80 border border-emerald-600/70" />
              <span>80〜99% ほぼ完成</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-600/45 border border-emerald-400" />
              <span>100% 全柱◎</span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-[10px]">
            <span>各柱マス:</span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-emerald-400" />◎
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-amber-400" />○
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-[2px] bg-rose-500" />❌
            </span>
          </div>
        </div>

        {/* Theory Number Tiles Grouped by Subject */}
        <div className="space-y-5">
          {filteredTheoryGroups.map((group) => (
            <div key={group.subjectId} className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-200">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: group.accentColor }}
                  />
                  <span>{group.subjectName} 理論一覧</span>
                  <span className="text-slate-500 font-mono tabular-nums font-normal">
                    ({group.items.length}題)
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  番号カードをクリックで柱別の苦手内訳＆特訓ジャンプ
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {group.items.map((item) => {
                  const isSelected = selectedTheoryEntry?.theory.id === item.theory.id;
                  const stageMeta = getMasteryStarMeta(item.theory.currentStage);

                  return (
                    <button
                      key={item.theory.id}
                      type="button"
                      onClick={() => setSelectedTheoryId(item.theory.id)}
                      aria-pressed={isSelected}
                      className={`rounded-lg border p-2.5 text-left flex flex-col justify-between gap-2 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        item.heatStyle.tileClass
                      } ${
                        isSelected
                          ? 'ring-2 ring-amber-400 ring-offset-1 ring-offset-[#111827]'
                          : ''
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-sm font-mono font-black tracking-tight tabular-nums">
                            {item.theory.theoryNumber}
                          </span>
                          <span className="text-[10px] font-mono text-slate-300/80">
                            {item.theory.priorityRank} · {stageMeta.shortLabel}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold leading-snug line-clamp-2 opacity-90">
                          {item.theory.title}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        {/* Per-pillar heat micro-blocks */}
                        {item.pillarDetails.length > 0 && (
                          <div className="flex flex-wrap gap-1" aria-hidden="true">
                            {item.pillarDetails.map((p, pIdx) => (
                              <span
                                key={`${item.theory.id}-${pIdx}`}
                                title={`${p.num} ${p.heading}`}
                                className={`w-2 h-2 rounded-[2px] ${
                                  p.status === 'mastered'
                                    ? 'bg-emerald-400'
                                    : p.status === 'learning'
                                    ? 'bg-amber-400'
                                    : 'bg-rose-500'
                                }`}
                              />
                            ))}
                          </div>
                        )}

                        <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
                          <span className={`font-bold ${item.heatStyle.accentTextClass}`}>
                            {item.completionRate}%
                          </span>
                          <span className="text-slate-300/85">
                            {item.weakCount > 0 ? `❌${item.weakCount}` : '全◎'}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected Theory Weakness Inspector & Direct Jump CTA */}
        {selectedTheoryEntry && (
          <div className="bg-[#0B1120] border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-800/80 pb-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums">
                  <span className="font-black text-amber-300 text-sm">
                    {selectedTheoryEntry.theory.theoryNumber}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-300 font-sans font-semibold">
                    {SUBJECT_NAMES[selectedTheoryEntry.theory.subjectId]}
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className={selectedTheoryEntry.heatStyle.accentTextClass}>
                    {selectedTheoryEntry.heatStyle.tierLabel} ({selectedTheoryEntry.completionRate}%)
                  </span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-400">
                    ◎{selectedTheoryEntry.masteredCount} ○{selectedTheoryEntry.learningCount} ❌
                    {selectedTheoryEntry.weakCount}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white truncate">
                  {selectedTheoryEntry.theory.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() =>
                  onJumpToTheory(
                    selectedTheoryEntry.theory.id,
                    selectedTheoryEntry.theory.currentStage || 1
                  )
                }
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition shrink-0 whitespace-nowrap min-h-[40px] cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-slate-950" />
                <span>この理論を5段階特訓で復習</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {selectedTheoryEntry.pillarDetails.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {selectedTheoryEntry.pillarDetails.map((pillar, idx) => (
                  <div
                    key={`${pillar.num}-${idx}`}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs ${
                      pillar.status === 'mastered'
                        ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200'
                        : pillar.status === 'learning'
                        ? 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                        : 'bg-rose-950/45 border-rose-500/55 text-rose-200'
                    }`}
                  >
                    <span className="truncate font-medium">
                      <span className="font-mono text-slate-400 mr-1.5">{pillar.num}</span>
                      {pillar.heading}
                    </span>
                    <span className="font-mono font-bold shrink-0">
                      {pillar.status === 'mastered'
                        ? '◎'
                        : pillar.status === 'learning'
                        ? '○'
                        : '❌'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">柱の構成データがありません。</p>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
