export type ClozeIntensity = 'normal' | 'hard' | 'extreme';

export interface ClozeSegment {
  text: string;
  isBlank: boolean;
  kind?: 'keyword' | 'number' | 'exception' | 'obligation' | 'term';
}

const NUMBER_PATTERN =
  /(?:翌年の?\d{1,2}月\d{1,2}日(?:まで(?:に)?)?|同月\d{1,2}日(?:まで(?:に)?)?|翌月\d{1,2}日(?:まで(?:に)?)?|前年\d{1,2}月\d{1,2}日|\d{1,2}月\d{1,2}日から(?:翌年?)?\d{1,2}月\d{1,2}日まで(?:の間)?|\d{1,2}月から(?:翌年?)?\d{1,2}月まで|\d{1,2}月\d{1,2}日(?:まで(?:に)?)?|\d+(?:,\d+)*(?:\.\d+)?(?:万円|万\d*円|円|%|％|割|日|か月|ヶ月|年間|年|才|歳|人|枚|箇所|度|kl|キロリットル|ミリリットル)(?:以上|以下|未満|超|以内)?|\d+分の\d+|\d+\/\d+|第?\d+[条項号])/g;

const EXCEPTION_TERMS = [
  'この限りでない',
  '適用しない',
  '課することができない',
  '徴収することができない',
  'することができない',
  '義務を負わない',
  '該当しない',
  '含まれない',
  '算入しない',
  'ものを除く',
  'を除くほか',
  'を除く',
  '除き',
  'に限る',
  'に限り',
  'ただし',
  'かかわらず',
];

const OBLIGATION_TERMS = [
  '提出しなければならない',
  '納入しなければならない',
  '納付しなければならない',
  '徴収しなければならない',
  '通知しなければならない',
  '申告しなければならない',
  '記載しなければならない',
  'しなければならない',
  '徴収して納入する義務を負う',
  '納入する義務を負う',
  '納付する義務を負う',
  '義務を負う',
  'ものとみなす',
  'とみなす',
  'みなして',
  'みなす',
  'されたものとする',
  'ものとする',
  '課することができる',
  'することができる',
  'することができない',
  'ことができる',
  'ことができない',
];

const LEGAL_PREDICATE_TERMS = [
  '該当する',
  '有しない',
  '有している',
  '有する',
  '含まれる',
  '含む',
  '超える',
  '超えない',
  '満たない',
  '異なる',
  '生じた',
  '生ずる',
  '受けている',
  '受けた',
  '受ける',
  '属する',
  '認める',
  '定める',
  '定めるところにより',
  '設けられた',
  '困難な',
  '薄弱な',
  '未到来の',
  '公私の扶助',
  '生活の本拠',
  '一人一箇所',
  '年の中途',
  '前年中',
  'その年度の初日',
  '賦課期日現在',
  '同じ割合',
  '記録されていない',
  '記録されている',
  '支払を受けるべき日現在',
  '支払を受ける',
  '支払をする',
  '計算した金額',
  '合計した額',
  '控除した金額',
  '免除',
  '減免',
  '控除',
  '算入',
  '加算',
  '減算',
  '減額',
  '還付',
  '充当',
  'あん分',
  '按分',
  '更正',
  '決定',
  '切り捨てる',
  '課さない',
  '除外',
  '以外',
];

const CORE_TAX_TERMS = [
  '個人の市町村民税',
  '個人の道府県民税',
  '市町村民税',
  '道府県民税',
  '個人住民税',
  '地方団体の徴収金',
  '地方団体',
  '市町村長',
  '道府県知事',
  '総務大臣',
  '税務署長',
  '特別徴収義務者',
  '特別徴収税額',
  '仮特別徴収税額',
  '仮徴収',
  '年金所得者',
  '年金給付',
  '給与所得者',
  '納税義務者',
  '特別徴収',
  '普通徴収',
  '申告納入',
  '納入申告書',
  '均等割',
  '所得割',
  '利子割',
  '利子割額',
  '利子割清算基準額',
  '営業所等',
  '外国所得税',
  '源泉徴収税額',
  '配当割',
  '配当割額',
  '特定配当等',
  '国外特定配当等',
  '一定の大口株主',
  '上場株式等の配当等',
  '株式等譲渡所得割',
  '株式等譲渡所得割額',
  '特定株式等譲渡所得金額',
  '特定株式等譲渡対価等',
  '源泉徴収選択口座内調整所得金額',
  '源泉徴収選択口座内配当等',
  '源泉徴収選択口座',
  '選択口座',
  '金融商品取引業者等',
  '控除不足額',
  '現年一律分離課税',
  '申告分離課税',
  '源泉分離課税',
  '分離課税',
  '損益通算',
  '繰越控除',
  '賦課課税方式',
  '申告納税方式',
  '住民基本台帳',
  '合計所得金額',
  '総所得金額等',
  '総所得金額',
  '課税総所得金額',
  '退職所得金額',
  '山林所得金額',
  '同一生計配偶者',
  '控除対象配偶者',
  '扶養親族',
  '障害者',
  '未成年者',
  '寡婦',
  'ひとり親',
  '勤労学生',
  '徴収の猶予',
  '納期限の延長',
  '酒類製造者',
  '酒類販売業者',
  '保税地域',
  '製造場',
  '未納税移出',
  '未納税引取',
  '輸出免税',
  '課税標準額',
  '課税標準',
  '税率',
  'アルコール分',
  '酒税',
  '酒類',
  'みりん',
];

// Mixed Kanji+Hiragana grammatical glue words that must NEVER be partially sliced
const PROTECTED_GLUE_PHRASES = [
  '及び',
  '並びに',
  '又は',
  '若しくは',
  'その他',
  'ところ',
  '次に掲げる',
  '掲げる',
  'に係る',
  'に関する',
  'に対する',
  'における',
  'による',
  'に伴う',
  'に基づく',
  '場合',
  'とき',
  'こと',
  'もの',
  'ため',
  'うち',
  'ほか',
  'なお',
  'また',
  'かつ',
  'その',
  'この',
  '当該',
  '規定',
  'いう',
  '同様',
  '以下同じ',
  'すべて',
];

const GLUE_STOPWORDS = new Set(PROTECTED_GLUE_PHRASES);

// Structural numbering/clause markers at start of lines that must never be hidden
const CLAUSE_PREFIX_REGEX =
  /^(?:\([0-9]+\)|（[0-9０-９]+）|\[[0-9]+\]|[①②③④⑤⑥⑦⑧⑨⑩]|【[^】]+】|[イロハニホ](?=\s)|・|\d+\.)\s*/;

/**
 * Splits a string around protected mixed Kanji-Hiragana connector words (及び, 並びに, 又は, 若しくは, その他)
 * so greedy Kanji compound regexes never swallow a single kanji like "及" from "及び".
 */
function findCleanCompoundMatches(
  text: string,
  excludeSpans: Array<{ start: number; end: number }> = []
): Array<{ start: number; end: number; text: string }> {
  // Mask protected connector spans and already-claimed spans with spaces of identical length
  const chars = Array.from(text);
  for (const sp of excludeSpans) {
    for (let i = sp.start; i < sp.end && i < chars.length; i++) {
      chars[i] = ' ';
    }
  }
  let masked = chars.join('');

  for (const phrase of PROTECTED_GLUE_PHRASES) {
    if (!/[\u4E00-\u9FFF々ヶ]/.test(phrase)) continue;
    let idx = masked.indexOf(phrase);
    while (idx !== -1) {
      masked =
        masked.slice(0, idx) +
        ' '.repeat(phrase.length) +
        masked.slice(idx + phrase.length);
      idx = masked.indexOf(phrase, idx + phrase.length);
    }
  }

  const out: Array<{ start: number; end: number; text: string }> = [];
  const compoundRegex = /[\u4E00-\u9FFF々ヶ]{2,10}|[ァ-ヶー]{2,14}/g;
  let m: RegExpExecArray | null;
  while ((m = compoundRegex.exec(masked)) !== null) {
    out.push({ start: m.index, end: m.index + m[0].length, text: m[0] });
  }
  return out;
}

/**
 * Extracts fine-grained statutory sub-terms from explicit keywords & keyPoints
 * without slicing mid-word hiragana (e.g. never splitting "その他", "及び", or "ところ").
 */
export function expandFineKeywords(rawKeywords: string[]): string[] {
  const result = new Set<string>();

  for (const raw of rawKeywords) {
    const trimmed = (raw || '').trim();
    if (trimmed.length < 2) continue;

    if (trimmed.length <= 7 && !/[、。]/.test(trimmed) && !GLUE_STOPWORDS.has(trimmed)) {
      result.add(trimmed);
      continue;
    }

    // Extract meaningful Kanji/Katakana/Numeric/Legal chunks cleanly without breaking hiragana words
    const numMatches = trimmed.match(NUMBER_PATTERN) || [];
    numMatches.forEach((m) => result.add(m));

    const legalPools = [...EXCEPTION_TERMS, ...OBLIGATION_TERMS, ...LEGAL_PREDICATE_TERMS, ...CORE_TAX_TERMS];
    for (const lt of legalPools) {
      if (trimmed.includes(lt)) result.add(lt);
    }

    const cmpMatches = findCleanCompoundMatches(trimmed);
    for (const cmp of cmpMatches) {
      if (!GLUE_STOPWORDS.has(cmp.text)) {
        result.add(cmp.text);
      }
    }
  }

  return Array.from(result);
}

interface MatchSpan {
  start: number;
  end: number;
  kind: ClozeSegment['kind'];
  priority: number;
}

function addExactMatches(
  text: string,
  terms: string[],
  kind: ClozeSegment['kind'],
  priority: number,
  spans: MatchSpan[]
) {
  for (const term of terms) {
    if (!term || term.length < 2) continue;
    let idx = text.indexOf(term);
    while (idx !== -1) {
      spans.push({ start: idx, end: idx + term.length, kind, priority });
      idx = text.indexOf(term, idx + term.length);
    }
  }
}

/**
 * Formats body with clean sentence breaks and tokenizes it into visible text + fine cloze blanks.
 */
export function tokenizeClozeText(
  rawText: string,
  clozeKeywords: string[] = [],
  keyPoints: string[] = [],
  intensity: ClozeIntensity = 'hard'
): ClozeSegment[] {
  if (!rawText) return [];

  const formattedText = rawText
    .replace(/\r\n/g, '\n')
    .replace(/(?<=。)(?![）」\)』\n]|$)/g, '\n');

  const lines = formattedText.split('\n');
  const allSegments: ClozeSegment[] = [];

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) {
      allSegments.push({ text: '\n', isBlank: false });
    }
    if (!line) return;

    // Preserve clause number/title prefix (e.g. "(1) ", "[1] ", "【本番短縮版】") visibly
    let prefix = '';
    let bodyPart = line;
    const prefixMatch = line.match(CLAUSE_PREFIX_REGEX);
    if (prefixMatch) {
      prefix = prefixMatch[0];
      bodyPart = line.slice(prefix.length);
    }
    if (prefix) {
      allSegments.push({ text: prefix, isBlank: false });
    }
    if (!bodyPart) return;

    const spans: MatchSpan[] = [];

    // 1. Highest priority: Numbers, deadlines, ratios, articles
    NUMBER_PATTERN.lastIndex = 0;
    let numMatch: RegExpExecArray | null;
    while ((numMatch = NUMBER_PATTERN.exec(bodyPart)) !== null) {
      spans.push({
        start: numMatch.index,
        end: numMatch.index + numMatch[0].length,
        kind: 'number',
        priority: 6,
      });
    }

    // 2. Exceptions & obligation endings (kept intact as clean grammatical units)
    addExactMatches(bodyPart, EXCEPTION_TERMS, 'exception', 5, spans);
    if (intensity === 'hard' || intensity === 'extreme') {
      addExactMatches(bodyPart, OBLIGATION_TERMS, 'obligation', 5, spans);
      addExactMatches(bodyPart, LEGAL_PREDICATE_TERMS, 'term', 4, spans);
      addExactMatches(bodyPart, CORE_TAX_TERMS, 'term', 4, spans);
    }

    // 3. Explicit fine-split keywords from theory clozeKeywords & section keyPoints
    const fineKeywords = expandFineKeywords([...clozeKeywords, ...keyPoints]);
    addExactMatches(bodyPart, fineKeywords, 'keyword', 4, spans);

    if (intensity === 'hard' || intensity === 'extreme') {
      // 4. Clean Substantive Kanji compounds (2+ chars) & Katakana terms (never swallowing 及び/その他 or already claimed spans)
      const cmpMatches = findCleanCompoundMatches(bodyPart, spans);
      for (const cmp of cmpMatches) {
        if (intensity === 'hard' && GLUE_STOPWORDS.has(cmp.text)) continue;
        spans.push({
          start: cmp.start,
          end: cmp.end,
          kind: 'term',
          priority: 2,
        });
      }
    }

    if (intensity === 'extreme') {
      // 5. Extreme mode: also hide glue words (場合, とき, 規定, 及び, その他, etc.) & isolated single-kanji nouns
      addExactMatches(bodyPart, PROTECTED_GLUE_PHRASES, 'term', 2, spans);
      const isolatedKanjiRegex = /(?<![\u4E00-\u9FFF々ヶ])[\u4E00-\u9FFF々ヶ](?![\u4E00-\u9FFF々ヶ])/g;
      let kMatch: RegExpExecArray | null;
      while ((kMatch = isolatedKanjiRegex.exec(bodyPart)) !== null) {
        spans.push({
          start: kMatch.index,
          end: kMatch.index + 1,
          kind: 'term',
          priority: 1,
        });
      }
    }

    if (spans.length === 0) {
      allSegments.push({ text: bodyPart, isBlank: false });
      return;
    }

    // Sort by start ASC, priority DESC, then length DESC so complete statutory endings/terms win cleanly
    spans.sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      if (a.priority !== b.priority) return b.priority - a.priority;
      return (b.end - b.start) - (a.end - a.start);
    });

    const chosen: MatchSpan[] = [];
    let cursor = 0;
    for (const sp of spans) {
      if (sp.start >= cursor) {
        const slice = bodyPart.slice(sp.start, sp.end);
        if (!/^[、。・「」（）()\s]+$/.test(slice)) {
          chosen.push(sp);
          cursor = sp.end;
        }
      }
    }

    let pos = 0;
    for (const sp of chosen) {
      if (sp.start > pos) {
        allSegments.push({ text: bodyPart.slice(pos, sp.start), isBlank: false });
      }
      allSegments.push({
        text: bodyPart.slice(sp.start, sp.end),
        isBlank: true,
        kind: sp.kind,
      });
      pos = sp.end;
    }
    if (pos < bodyPart.length) {
      allSegments.push({ text: bodyPart.slice(pos), isBlank: false });
    }
  });

  return allSegments;
}

/**
 * Computes summary stats (total blanks, masked character ratio) for a theory's sections.
 */
export function computeTheoryClozeStats(
  bodies: Array<{ body: string; keyPoints?: string[] }>,
  clozeKeywords: string[] = [],
  intensity: ClozeIntensity = 'hard'
): { blankCount: number; maskedChars: number; totalChars: number; maskedPercent: number } {
  let blankCount = 0;
  let maskedChars = 0;
  let totalChars = 0;

  for (const item of bodies) {
    const segs = tokenizeClozeText(item.body, clozeKeywords, item.keyPoints || [], intensity);
    for (const seg of segs) {
      const len = seg.text.replace(/\s+/g, '').length;
      totalChars += len;
      if (seg.isBlank) {
        blankCount++;
        maskedChars += len;
      }
    }
  }

  return {
    blankCount,
    maskedChars,
    totalChars,
    maskedPercent: totalChars > 0 ? Math.round((maskedChars / totalChars) * 100) : 0,
  };
}
