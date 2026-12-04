import React from 'react';

interface FormattedTheoryBodyProps {
  body: string;
  keywords?: string[];
  compact?: boolean;
}

type TokenKind = 'plain' | 'keyword' | 'exception' | 'number' | 'obligation';

interface TextToken {
  text: string;
  kind: TokenKind;
}

const EXCEPTION_TERMS = [
  'この限りでない',
  '適用しない',
  '課することができない',
  '義務を負わない',
  'ただし、',
  'ただし',
  'ものを除く',
  'を除く',
  'に限る',
  'に限り',
  '除き、',
  '除く。',
  '除く',
];

const OBLIGATION_TERMS = [
  '提出しなければならない',
  '納入しなければならない',
  '徴収しなければならない',
  '通知しなければならない',
  '徴収して納入する義務を負う',
  'しなければならない',
  'ものとみなす',
  'とみなす',
  'することができる',
  'ものとする',
];

const NUMBER_PATTERN =
  /(?:翌年の?\d{1,2}月\d{1,2}日(?:まで(?:に)?)?|同月\d{1,2}日(?:まで(?:に)?)?|翌月\d{1,2}日(?:まで(?:に)?)?|前年\d{1,2}月\d{1,2}日|\d{1,2}月\d{1,2}日から(?:翌年?)?\d{1,2}月\d{1,2}日まで(?:の間)?|\d{1,2}月から(?:翌年?)?\d{1,2}月まで|\d+(?:,\d+)*(?:\.\d+)?(?:万円|万\d*円|円|%|％|割|日|か月|ヶ月|年間|年|才|歳|人|枚|箇所|度|kl|キロリットル)(?:以上|以下|未満|超|以内)?|\d+分の\d+|\d+\/\d+)/g;

function tokenizeSentence(sentence: string, keywords: string[]): TextToken[] {
  if (!sentence) return [];

  const cleanKeywords = Array.from(
    new Set(
      keywords
        .map((k) => k.trim())
        .filter((k) => k.length >= 2 && sentence.includes(k))
    )
  ).sort((a, b) => b.length - a.length);

  interface MatchSpan {
    start: number;
    end: number;
    kind: TokenKind;
    priority: number;
  }

  const spans: MatchSpan[] = [];

  // 1. Keywords (highest priority)
  for (const kw of cleanKeywords) {
    let idx = sentence.indexOf(kw);
    while (idx !== -1) {
      spans.push({ start: idx, end: idx + kw.length, kind: 'keyword', priority: 4 });
      idx = sentence.indexOf(kw, idx + kw.length);
    }
  }

  // 2. Exception / limitation terms
  for (const term of EXCEPTION_TERMS) {
    let idx = sentence.indexOf(term);
    while (idx !== -1) {
      spans.push({ start: idx, end: idx + term.length, kind: 'exception', priority: 3 });
      idx = sentence.indexOf(term, idx + term.length);
    }
  }

  // 3. Numbers / deadlines / percentages / fractions
  NUMBER_PATTERN.lastIndex = 0;
  let numMatch: RegExpExecArray | null;
  while ((numMatch = NUMBER_PATTERN.exec(sentence)) !== null) {
    spans.push({
      start: numMatch.index,
      end: numMatch.index + numMatch[0].length,
      kind: 'number',
      priority: 2,
    });
  }

  // 4. Obligation / deeming verbs
  for (const term of OBLIGATION_TERMS) {
    let idx = sentence.indexOf(term);
    while (idx !== -1) {
      spans.push({ start: idx, end: idx + term.length, kind: 'obligation', priority: 1 });
      idx = sentence.indexOf(term, idx + term.length);
    }
  }

  if (spans.length === 0) {
    return [{ text: sentence, kind: 'plain' }];
  }

  // Sort by start asc, then priority desc, then length desc
  spans.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.priority !== b.priority) return b.priority - a.priority;
    return (b.end - b.start) - (a.end - a.start);
  });

  // Resolve overlaps greedily
  const chosen: MatchSpan[] = [];
  let cursor = 0;
  for (const sp of spans) {
    if (sp.start >= cursor) {
      chosen.push(sp);
      cursor = sp.end;
    }
  }

  const tokens: TextToken[] = [];
  let pos = 0;
  for (const sp of chosen) {
    if (sp.start > pos) {
      tokens.push({ text: sentence.slice(pos, sp.start), kind: 'plain' });
    }
    tokens.push({ text: sentence.slice(sp.start, sp.end), kind: sp.kind });
    pos = sp.end;
  }
  if (pos < sentence.length) {
    tokens.push({ text: sentence.slice(pos), kind: 'plain' });
  }

  return tokens;
}

const CLAUSE_MARKER_REGEX =
  /^((?:（[0-9０-９]+）|\([0-9]+\)|[①②③④⑤⑥⑦⑧⑨⑩]|\[[0-9]+\]|（[イロハニホ]）|\([イロハニホ]\)|【[^】]+】|[イロハ](?=\s)|・))\s*(.*)$/;

function splitBodyIntoBlocks(body: string): string[] {
  const normalized = body.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Insert breaks before inline clause markers when preceded by sentence end or whitespace
  const withInlineBreaks = normalized.replace(
    /(?<=[。\s])(?=(?:（[0-9０-９]+）|\([0-9]+\)|[①②③④⑤⑥⑦⑧⑨⑩]|\[[0-9]+\]|【[^】]+】|・)(?!の|に|を|が|で|と|は|も|から|まで|より|、|。|）|\)))/g,
    '\n'
  );

  return withInlineBreaks
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitBlockIntoSentences(block: string): string[] {
  // Break cleanly after '。' unless followed by closing bracket/quote or end of string
  return block
    .split(/(?<=。)(?![）」\)』\s]*$|[）」\)』])/g)
    .map((s) => s.trim())
    .filter(Boolean);
}

interface ParsedSentence {
  isExceptionSentence: boolean;
  tokens: TextToken[];
}

interface ParsedBlock {
  marker: string | null;
  isExceptionBlock: boolean;
  sentences: ParsedSentence[];
}

const PARSED_BODY_CACHE = new Map<string, ParsedBlock[]>();
const MAX_PARSED_BODY_CACHE = 240;

function parseBodyCached(body: string, keywordsKey: string, keywords: string[]): ParsedBlock[] {
  const cacheKey = `${keywordsKey}\n@@\n${body}`;
  const cached = PARSED_BODY_CACHE.get(cacheKey);
  if (cached) return cached;

  const blocks = splitBodyIntoBlocks(body);
  const parsed: ParsedBlock[] = blocks.map((block) => {
    const markerMatch = block.match(CLAUSE_MARKER_REGEX);
    const marker = markerMatch ? markerMatch[1] : null;
    const content = markerMatch ? markerMatch[2] : block;
    const sentencesRaw = splitBlockIntoSentences(content || block);
    const isExceptionBlock =
      block.startsWith('ただし') || block.startsWith('※') || block.startsWith('（注');

    const sentences: ParsedSentence[] = sentencesRaw.map((sentence) => ({
      isExceptionSentence:
        sentence.startsWith('ただし、') ||
        sentence.startsWith('ただし') ||
        sentence.startsWith('この場合において、') ||
        sentence.startsWith('なお、'),
      tokens: tokenizeSentence(sentence, keywords),
    }));

    return {
      marker,
      isExceptionBlock,
      sentences,
    };
  });

  if (PARSED_BODY_CACHE.size >= MAX_PARSED_BODY_CACHE) {
    const firstKey = PARSED_BODY_CACHE.keys().next().value;
    if (firstKey !== undefined) PARSED_BODY_CACHE.delete(firstKey);
  }
  PARSED_BODY_CACHE.set(cacheKey, parsed);
  return parsed;
}

export const TheoryColorLegend: React.FC<{ className?: string }> = React.memo(({ className = '' }) => (
  <div className={`flex items-center flex-wrap gap-2 text-[10px] text-slate-400 ${className}`}>
    <span className="font-bold text-slate-500">色分け凡例:</span>
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-200 border border-amber-500/30 font-bold">
      重要語句
    </span>
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-700/40 font-bold">
      数字・期限
    </span>
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-700/40 font-bold">
      ただし書・例外
    </span>
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-950/60 text-sky-300 border border-sky-700/40 font-semibold">
      義務・みなし
    </span>
  </div>
));

const FormattedTheoryBodyInner: React.FC<FormattedTheoryBodyProps> = ({
  body,
  keywords = [],
  compact = false,
}) => {
  const keywordsKey = React.useMemo(() => keywords.join('\u0001'), [keywords]);
  const parsedBlocks = React.useMemo(
    () => parseBodyCached(body, keywordsKey, keywords),
    [body, keywordsKey]
  );

  return (
    <div
      className={`rounded-xl bg-[#0B1222] border border-slate-800/90 ${
        compact ? 'p-2.5' : 'p-3 sm:p-3.5'
      } space-y-2.5 shadow-inner`}
    >
      {parsedBlocks.map((block, bIdx) => (
        <div
          key={bIdx}
          className={`${
            bIdx > 0 ? 'pt-2.5 border-t border-dashed border-slate-800/90' : ''
          } ${
            block.isExceptionBlock
              ? 'pl-2.5 border-l-2 border-rose-500/70 bg-rose-950/15 rounded-r-lg py-1 pr-2'
              : block.marker
              ? 'pl-2.5 border-l-2 border-indigo-500/60'
              : 'pl-1'
          }`}
        >
          <div className="space-y-1.5">
            {block.sentences.map((sentence, sIdx) => (
              <div
                key={sIdx}
                className={`text-[12px] sm:text-[13px] leading-[1.85] font-sans ${
                  sIdx > 0 && sentence.isExceptionSentence
                    ? 'mt-1.5 pl-2.5 border-l-2 border-rose-500/60 bg-rose-950/15 rounded-r py-1 pr-1.5'
                    : ''
                }`}
              >
                {sIdx === 0 && block.marker && (
                  <span className="inline-flex items-center px-1.5 py-0.5 mr-1.5 rounded bg-indigo-950/90 text-indigo-300 border border-indigo-700/60 font-mono font-bold text-[10px] align-baseline">
                    {block.marker}
                  </span>
                )}
                {sentence.tokens.map((tok, tIdx) => {
                  if (tok.kind === 'keyword') {
                    return (
                      <span
                        key={tIdx}
                        className="bg-amber-500/15 text-amber-200 font-bold px-1 py-0.5 mx-0.5 rounded border-b border-amber-400/60"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  if (tok.kind === 'exception') {
                    return (
                      <span
                        key={tIdx}
                        className="text-rose-300 font-bold bg-rose-950/50 px-0.5 rounded"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  if (tok.kind === 'number') {
                    return (
                      <span
                        key={tIdx}
                        className="text-emerald-300 font-bold bg-emerald-950/40 px-0.5 rounded"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  if (tok.kind === 'obligation') {
                    return (
                      <span
                        key={tIdx}
                        className="text-sky-300 font-semibold underline decoration-sky-500/40 underline-offset-4"
                      >
                        {tok.text}
                      </span>
                    );
                  }
                  return (
                    <span key={tIdx} className="text-slate-200">
                      {tok.text}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export const FormattedTheoryBody = React.memo(FormattedTheoryBodyInner, (prev, next) => {
  if (prev.body !== next.body || prev.compact !== next.compact) return false;
  const pKw = prev.keywords || [];
  const nKw = next.keywords || [];
  if (pKw === nKw) return true;
  if (pKw.length !== nKw.length) return false;
  for (let i = 0; i < pKw.length; i++) {
    if (pKw[i] !== nKw[i]) return false;
  }
  return true;
});
