import React, { useState } from 'react';
import { BookOpen, ChevronDown, Compass } from 'lucide-react';
import { AnkiCalcStep, AnkiCard } from '../../types';
import {
  RETIREMENT_BASIC_STEPS,
  RETIREMENT_SPECIAL_FLOWS,
  resolveCardRetirementFlowSummary,
  isRetirementAnkiCard,
} from '../../data/retirementTaxGuide';

interface RetirementStepFlowBannerProps {
  card: AnkiCard;
  visibleSteps: AnkiCalcStep[];
  onOpenManualModal?: () => void;
}

/**
 * Displays the exact flow (Basic 9-Step + Special Flow S1-S5) and highlights
 * the currently active steps as the user reveals each Anki step.
 */
export const RetirementStepFlowBanner: React.FC<RetirementStepFlowBannerProps> = ({
  card,
  visibleSteps,
  onOpenManualModal,
}) => {
  const [inspectStepNum, setInspectStepNum] = useState<number | null>(null);
  const summary = resolveCardRetirementFlowSummary(card, visibleSteps);
  const latestStep = visibleSteps[visibleSteps.length - 1];
  const activeStepSet = new Set(summary.activeBasicSteps);

  const inspectedStep =
    inspectStepNum !== null
      ? RETIREMENT_BASIC_STEPS.find((s) => s.stepNum === inspectStepNum) || null
      : null;

  const specialFlows = summary.flowIds
    .filter((id): id is 'S1' | 'S2' | 'S3' | 'S4' | 'S5' => id !== 'BASIC')
    .map((id) => RETIREMENT_SPECIAL_FLOWS.find((f) => f.id === id))
    .filter((f): f is NonNullable<typeof f> => Boolean(f));

  return (
    <div className="rounded-xl bg-slate-950 border border-amber-500/45 p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
            <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">使用フロー：{summary.primaryFlowLabel}</span>
          </div>
          {latestStep?.flowStepLabels && latestStep.flowStepLabels.length > 0 && (
            <div className="text-[11px] text-cyan-300 font-semibold mt-0.5">
              現在の段階：{latestStep.flowStepLabels.join(' → ')}
            </div>
          )}
        </div>
        {onOpenManualModal && (
          <button
            type="button"
            onClick={onOpenManualModal}
            className="inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer shrink-0"
          >
            <BookOpen className="w-3 h-3" />
            <span>全体攻略フロー確認</span>
          </button>
        )}
      </div>

      {/* 9-Step Progress Strip (Interactive: tap any step to inspect ①〜⑤ rule) */}
      <div className="grid grid-cols-3 sm:grid-cols-9 gap-1 text-[10px] font-mono">
        {RETIREMENT_BASIC_STEPS.map((st) => {
          const isActive = activeStepSet.has(st.stepNum);
          const isInspected = inspectStepNum === st.stepNum;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setInspectStepNum(isInspected ? null : st.stepNum)}
              title={`${st.title}（タップで手順を確認）`}
              className={`p-1.5 rounded-lg border text-center transition-colors cursor-pointer ${
                isInspected
                  ? 'bg-cyan-500/25 border-cyan-400 text-white'
                  : isActive
                  ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 font-bold'
                  : 'bg-slate-900/70 border-slate-800 text-slate-500 hover:text-slate-300'
              }`}
            >
              <div className={isActive ? 'text-amber-300 font-black' : 'text-slate-500'}>
                {st.numCircle}
              </div>
              <div className="truncate leading-tight">{st.shortTitle}</div>
            </button>
          );
        })}
      </div>

      {/* Special Flows Active Banner */}
      {specialFlows.length > 0 && (
        <div className="space-y-1.5">
          {specialFlows.map((sf) => (
            <div
              key={sf.id}
              className="p-2 rounded-lg bg-purple-950/25 border border-purple-700/50 text-[11px] space-y-0.5"
            >
              <div className="font-bold text-purple-200">{sf.title}</div>
              <div className="text-slate-300 leading-snug">{sf.keyWarning}</div>
            </div>
          ))}
        </div>
      )}

      {/* Inspected Step Quick ①〜⑤ Card */}
      {inspectedStep && (
        <div className="p-2.5 rounded-lg bg-slate-900 border border-cyan-500/50 text-[11px] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-cyan-300">{inspectedStep.title}</span>
            <button
              type="button"
              onClick={() => setInspectStepNum(null)}
              className="text-slate-400 hover:text-white text-[10px] cursor-pointer"
            >
              閉じる
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-200">
            <div><strong className="text-cyan-300">①見る：</strong>{inspectedStep.lookAt}</div>
            <div><strong className="text-amber-300">②判断：</strong>{inspectedStep.judge}</div>
            <div><strong className="text-emerald-300">③計算：</strong>{inspectedStep.compute}</div>
            <div><strong className="text-slate-300">⑤次へ：</strong>{inspectedStep.nextAction}</div>
          </div>
        </div>
      )}

      <div className="text-[10px] text-slate-400 flex items-center gap-1">
        <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
        <span>上の①〜⑨をタップすると、その段階の「何を見る・どう判断・どの数字を使う」をすぐ確認できます</span>
      </div>
    </div>
  );
};

export function guessStepLabelFromStep(step: AnkiCalcStep): string {
  const text = `${step.stage} ${step.label} ${step.formula} ${step.note || ''}`;
  if (/STEP\s*([1-9])/i.test(text)) {
    const match = text.match(/STEP\s*([1-9])/i);
    const n = match ? match[1] : '1';
    const names: Record<string, string> = {
      '1': 'STEP 1（収入金額確認・区分整理）',
      '2': 'STEP 2（勤続年数・1年未満切上）',
      '3': 'STEP 3（退職所得控除額の計算）',
      '4': 'STEP 4（手当等の種類判定：一般/特定役員/短期）',
      '5': 'STEP 5（控除後の金額算定・不足通算）',
      '6': 'STEP 6（1/2計算・300万円判定）',
      '7': 'STEP 7（退職所得の金額・千円切捨）',
      '8': 'STEP 8（住民税 県4%・市6%算定）',
      '9': 'STEP 9（百円切捨・納付税額確定）',
    };
    return names[n] || `STEP ${n}`;
  }
  if (/収入|支給額|総額|税引前/.test(text)) return 'STEP 1（収入金額確認・区分整理）';
  if (/勤続|年数|入社|退職日|切上/.test(text)) return 'STEP 2（勤続年数・1年未満切上）';
  if (/控除額|800万|70万|40万|障害/.test(text)) return 'STEP 3（退職所得控除額の計算）';
  if (/特定役員|短期|一般|役員/.test(text)) return 'STEP 4（手当等の種類判定：一般/特定役員/短期）';
  if (/控除後|残額|不足/.test(text)) return 'STEP 5（控除後の金額算定・不足通算）';
  if (/1\/2|300万|判定/.test(text)) return 'STEP 6（1/2計算・300万円判定）';
  if (/退職所得の金額|千円未満|切捨て/.test(text)) return 'STEP 7（退職所得の金額・千円切捨）';
  if (/県民税|市民税|4%|6%|所得割/.test(text)) return 'STEP 8（住民税 県4%・市6%算定）';
  if (/百円|納付額|特別徴収|普通徴収/.test(text)) return 'STEP 9（百円切捨・納付税額確定）';
  return '退職所得 完全攻略マニュアル 進行中';
}

interface RetirementStepLocationBadgeProps {
  step: AnkiCalcStep;
  card?: AnkiCard | null;
}

/**
 * Shown directly inside each revealed Anki calculation block so the learner
 * knows at a glance WHICH manual, WHICH flow, and WHICH step is being executed.
 */
export const RetirementStepLocationBadge: React.FC<RetirementStepLocationBadgeProps> = ({
  step,
  card,
}) => {
  const isRetirement = Boolean(isRetirementAnkiCard(card) || card?.tag?.includes('退職所得') || card?.id?.includes('ret'));
  const hasExplicit = Boolean(step.flowName || (step.flowStepLabels && step.flowStepLabels.length > 0));
  if (!hasExplicit && !isRetirement) return null;

  const flowName = step.flowName || '退職所得 完全攻略マニュアル（基本9ステップ ＋ 特殊フロー）';
  const stepLabels =
    step.flowStepLabels && step.flowStepLabels.length > 0
      ? step.flowStepLabels
      : [guessStepLabelFromStep(step)];

  return (
    <div className="rounded-lg bg-cyan-950/40 border border-cyan-500/50 px-3 py-2 space-y-1 text-xs shadow-sm">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-black text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/40 text-[11px] shrink-0">
          退職所得 完全攻略マニュアル現在地
        </span>
        <span className="font-semibold text-white">{flowName}</span>
        <span className="text-slate-500" aria-hidden="true">›</span>
        <span className="font-mono font-bold text-cyan-300">{stepLabels.join(' → ')}</span>
      </div>
      {step.flowAction ? (
        <div className="text-slate-200 leading-snug">{step.flowAction}</div>
      ) : (
        <div className="text-[11px] text-slate-300">
          このステップは退職所得マニュアルの指定された段階の計算・判断ルールを実行しています。
        </div>
      )}
    </div>
  );
};
