import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  Volume2,
  VolumeX,
  AlertTriangle,
} from 'lucide-react';
import {
  TheoryDiffResult,
  TheoryFiveStageProgress,
  TheoryItem,
} from '../../types';
import {
  buildCumulativeTargetText,
  CumulativeLayerMode,
  diffTheoryRecall,
  extractTheoryPillars,
} from '../../utils/learningOs';

interface TheoryCumulativeTrainerProps {
  theory: TheoryItem;
  stageProgress: TheoryFiveStageProgress;
  onRecordCumulativeResult: (params: {
    passed: boolean;
    score: number;
    maxPillarIndex: number;
    layer: CumulativeLayerMode;
    isFullChainCompleted: boolean;
  }) => void;
}

const LAYER_OPTIONS: Array<{ id: CumulativeLayerMode; label: string; desc: string }> = [
  { id: 'title', label: 'タイトル', desc: '題名・番号' },
  { id: 'purpose', label: '趣旨', desc: '制度趣旨・目的' },
  { id: 'pillars', label: '柱構成', desc: '柱1→柱1・2…' },
  { id: 'requirements', label: '要件', desc: '適用条件・数字' },
  { id: 'full', label: '本文再現', desc: '一言一句暗唱' },
];

export const TheoryCumulativeTrainer: React.FC<TheoryCumulativeTrainerProps> = ({
  theory,
  stageProgress,
  onRecordCumulativeResult,
}) => {
  const pillars = useMemo(() => extractTheoryPillars(theory), [theory]);
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [layerMode, setLayerMode] = useState<CumulativeLayerMode>('pillars');
  const [hideTarget, setHideTarget] = useState<boolean>(true);
  const [userRecall, setUserRecall] = useState<string>('');
  const [interimText, setInterimText] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [diffResult, setDiffResult] = useState<TheoryDiffResult | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, number>>({});

  const recognitionRef = useRef<any>(null);

  const stopSpeechInput = () => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    recognitionRef.current = null;
    setIsListening(false);
    setInterimText('');
  };

  const stopReadAloud = () => {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {}
    setIsSpeaking(false);
  };

  useEffect(() => {
    setStepIndex(0);
    setUserRecall('');
    setDiffResult(null);
    setCompletedSteps({});
    stopSpeechInput();
    stopReadAloud();
    return () => {
      stopSpeechInput();
      stopReadAloud();
    };
  }, [theory.id]);

  const targetText = useMemo(
    () => buildCumulativeTargetText(theory, pillars, stepIndex, layerMode),
    [theory, pillars, stepIndex, layerMode]
  );

  const toggleVoiceInput = () => {
    if (isListening) {
      stopSpeechInput();
      return;
    }
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    try {
      const rec = new SpeechRecognition();
      rec.lang = 'ja-JP';
      rec.interimResults = true;
      rec.continuous = true;
      recognitionRef.current = rec;

      rec.onstart = () => setIsListening(true);
      rec.onresult = (event: any) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalChunk += piece;
          } else {
            interimChunk += piece;
          }
        }
        if (finalChunk) {
          setUserRecall((prev) => (prev ? `${prev}\n${finalChunk}` : finalChunk));
        }
        setInterimText(interimChunk);
      };
      rec.onerror = () => {
        setIsListening(false);
        setInterimText('');
      };
      rec.onend = () => {
        setIsListening(false);
        setInterimText('');
      };
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const toggleReadAloud = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      stopReadAloud();
      return;
    }
    stopReadAloud();
    const utt = new SpeechSynthesisUtterance(targetText);
    utt.lang = 'ja-JP';
    utt.rate = 1.05;
    utt.onend = () => setIsSpeaking(false);
    utt.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const handleVerifyStep = () => {
    stopSpeechInput();
    const combined = [userRecall, interimText].filter(Boolean).join('\n').trim();
    if (!combined) return;
    const result = diffTheoryRecall(targetText, combined);
    setDiffResult(result);

    const passed = result.accuracyPercent >= 80;
    const isLastPillar = stepIndex >= pillars.length - 1;

    if (passed) {
      setCompletedSteps((prev) => ({
        ...prev,
        [stepIndex]: result.accuracyPercent,
      }));
    }

    onRecordCumulativeResult({
      passed,
      score: result.accuracyPercent,
      maxPillarIndex: stepIndex,
      layer: layerMode,
      isFullChainCompleted: passed && isLastPillar,
    });
  };

  const handleAdvanceStep = () => {
    if (stepIndex < pillars.length - 1) {
      setStepIndex((prev) => prev + 1);
      setUserRecall('');
      setInterimText('');
      setDiffResult(null);
      setHideTarget(true);
    }
  };

  const currentChainLabel = pillars
    .slice(0, stepIndex + 1)
    .map((p) => p.num || `柱${p.index + 1}`)
    .join(' → ');

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Layers className="w-4 h-4" />
            <span>柱の累積暗記トレーニング（前を維持して次を積む）</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            対象チェーン: <span className="font-mono text-slate-200">{currentChainLabel}</span>
            <span className="mx-1.5 text-slate-600">·</span>
            <span className="font-mono tabular-nums">
              {stepIndex + 1}/{pillars.length}柱
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleReadAloud}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5"
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
            <span>{isSpeaking ? '音読停止' : '原文音読'}</span>
          </button>

          <button
            type="button"
            onClick={() => setHideTarget((v) => !v)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800 flex items-center gap-1.5"
          >
            {hideTarget ? <Eye className="w-3.5 h-3.5 text-amber-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
            <span>{hideTarget ? '正解を一時表示' : '原文を隠す'}</span>
          </button>
        </div>
      </div>

      {/* Cumulative Pillar Stepper */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {pillars.map((p, idx) => {
          const isCurrent = idx === stepIndex;
          const stepScore = completedSteps[idx];
          const isUnlocked =
            idx === 0 ||
            completedSteps[idx - 1] !== undefined ||
            idx <= (stageProgress.cumulativeMaxPillarIndex || 0) + 1;

          return (
            <button
              key={`${p.num}-${idx}`}
              type="button"
              onClick={() => {
                setStepIndex(idx);
                setDiffResult(null);
                setUserRecall('');
              }}
              className={`min-h-[40px] shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                isCurrent
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : stepScore !== undefined
                  ? 'bg-emerald-950/50 border-emerald-500/50 text-emerald-300'
                  : isUnlocked
                  ? 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                  : 'bg-slate-950/60 border-slate-800 text-slate-500'
              }`}
            >
              <span>{idx === 0 ? `${p.num}` : `柱1〜${idx + 1}`}</span>
              {stepScore !== undefined && (
                <span className="font-mono text-[10px] tabular-nums">{stepScore}%</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Stage-by-Stage Layer Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
        {LAYER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              setLayerMode(opt.id);
              setDiffResult(null);
            }}
            className={`min-h-[44px] px-2.5 py-1.5 rounded-xl border text-left transition ${
              layerMode === opt.id
                ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <div className="text-xs font-bold">{opt.label}</div>
            <div className="text-[10px] text-slate-400">{opt.desc}</div>
          </button>
        ))}
      </div>

      {/* Blind / Preview Target */}
      {!hideTarget ? (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
          {targetText}
        </div>
      ) : (
        <div className="bg-slate-950/70 border border-dashed border-slate-700 rounded-xl p-3.5 text-xs text-slate-400">
          原文非表示モード：先頭の柱から順番を崩さずに「{pillars.slice(0, stepIndex + 1).map((p) => p.heading).join(' → ')}」を白紙想起してください。
        </div>
      )}

      {/* Recall Input + Voice Control */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-300">
            累積アウトプット（音声または入力・句点や改行で区切ると照合精度UP）
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition ${
                isListening
                  ? 'bg-rose-600 text-white border-rose-500'
                  : 'bg-slate-950 text-slate-200 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-amber-400" />}
              <span>{isListening ? '音声入力を停止' : 'テキストを隠して音声回答'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setUserRecall('');
                setInterimText('');
                setDiffResult(null);
              }}
              className="min-h-[40px] px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>クリア</span>
            </button>
          </div>
        </div>

        <textarea
          rows={5}
          value={interimText ? `${userRecall}${userRecall ? '\n' : ''}${interimText}` : userRecall}
          onChange={(e) => setUserRecall(e.target.value)}
          placeholder="柱1から順にこれまでの全柱を音声またはタイピングで再現..."
          className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs sm:text-sm text-white focus:outline-none focus:border-amber-500 leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleVerifyStep}
            disabled={!userRecall.trim() && !interimText.trim()}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>原文と照合して達成判定（80%以上で合格）</span>
          </button>

          {diffResult && diffResult.accuracyPercent >= 80 && stepIndex < pillars.length - 1 && (
            <button
              type="button"
              onClick={handleAdvanceStep}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center gap-1.5 transition"
            >
              <span>次の柱（柱1〜{stepIndex + 2}）へ積む</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Diff Result Panel */}
      {diffResult && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span
                className={`text-lg font-mono font-bold tabular-nums ${
                  diffResult.accuracyPercent >= 80 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {diffResult.accuracyPercent}%
              </span>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                一致 {diffResult.matchedCount} · 変換ミス候補 {diffResult.sttHomophoneCount} · 抜け {diffResult.missingCount} · 誤り {diffResult.wrongCount} · 順序違い {diffResult.orderMismatchCount}
              </span>
            </div>
            <span className="text-[11px] font-bold text-slate-300">
              {diffResult.accuracyPercent >= 80
                ? stepIndex >= pillars.length - 1
                  ? '全柱累積トレーニング完了（段階③達成記録）'
                  : 'この累積ステップ合格！次の柱へ進めます'
                : '80%未満のため再想起を推奨（未完了のまま保持）'}
            </span>
          </div>

          {diffResult.sttHomophoneCount > 0 && (
            <div className="text-xs bg-cyan-950/40 border border-cyan-700/50 rounded-lg p-2.5 text-cyan-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-cyan-400 mt-0.5" />
              <span>
                音声変換の同音異義語ブレ（例: {diffResult.sttSuspectedPhrases.slice(0, 2).map((p) => `「${p.actual}」→原文「${p.expected}」`).join(' / ')}）を検出。暗記自体は合っているため、抜け・誤りと区別して評価しています。
              </span>
            </div>
          )}

          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {diffResult.segments.map((seg, idx) => (
              <div
                key={idx}
                className={`p-2 rounded-lg border text-xs ${
                  seg.kind === 'match'
                    ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-200'
                    : seg.kind === 'stt_likely'
                    ? 'bg-cyan-950/30 border-cyan-700/50 text-cyan-200'
                    : seg.kind === 'order_mismatch'
                    ? 'bg-amber-950/30 border-amber-700/50 text-amber-200'
                    : seg.kind === 'missing'
                    ? 'bg-rose-950/35 border-rose-700/60 text-rose-200'
                    : 'bg-orange-950/35 border-orange-700/60 text-orange-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>
                    {seg.kind === 'match' && '✓ 一致'}
                    {seg.kind === 'stt_likely' && '音声変換ミス候補（暗記一致）'}
                    {seg.kind === 'order_mismatch' && '順序違い'}
                    {seg.kind === 'missing' && '抜け・未想起'}
                    {seg.kind === 'wrong' && '暗記誤り'}
                  </span>
                  {seg.note && <span className="text-[10px] opacity-80">{seg.note}</span>}
                </div>
                <div className="mt-1 text-slate-200">原文: {seg.expected}</div>
                {seg.actual && seg.kind !== 'match' && (
                  <div className="mt-0.5 text-slate-400">回答: {seg.actual}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
