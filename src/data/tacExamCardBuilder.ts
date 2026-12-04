import {
  AnkiCalcStep,
  AnkiCard,
  AnkiStepTone,
  PastExamProcessBlock,
  PastExamProcessStep,
  PastExamTaxpayerSection,
  ResidentPastExamDetail,
} from '../types';
import { getPersonTimeBudgetMinutes, normalizeTaxpayerName } from './residentPastExams';

function mapProcessStage(sectionLabel: string, label: string): string {
  const s = (sectionLabel || '').trim();
  if (/^Ⅰ/.test(s)) return 'Ⅰ 各種所得の金額';
  if (/^Ⅱ/.test(s)) return 'Ⅱ 課税標準';
  if (/^Ⅲ/.test(s)) return 'Ⅲ 所得控除';
  if (/^Ⅳ/.test(s)) return 'Ⅳ 課税総所得金額';
  if (/^Ⅴ/.test(s) || /現年分離/.test(s) || /非課税の判定/.test(s)) return 'Ⅴ 納付税額';
  if (/所得控除/.test(label)) return 'Ⅲ 所得控除';
  if (/課税/.test(label)) return 'Ⅳ 課税総所得金額';
  return 'Ⅰ 各種所得の金額';
}

function formatMaterialLines(mat: PastExamTaxpayerSection['materials'][number]): string[] {
  const lines: string[] = [];
  if (mat.text) {
    mat.text.split('\n').forEach((line) => {
      const trimmed = line.trim();
      if (trimmed) lines.push(trimmed);
    });
  }
  if (mat.table) {
    const cleanUnit = (mat.table.unitNote || '').replace(/[()（）]/g, '').trim();
    const headers = mat.table.headers;
    mat.table.rows.forEach((row) => {
      const head = row[0] || '明細';
      const pairs = headers
        .slice(1)
        .map((h, i) => `${h} ${row[i + 1] ?? ''}`.trim())
        .filter(Boolean)
        .join(' ／ ');
      lines.push(`　・${head}${cleanUnit ? `（${cleanUnit}）` : ''}：${pairs}`);
    });
  }
  if (mat.notes && mat.notes.length > 0) {
    mat.notes.forEach((n) => {
      const trimmed = n.trim();
      if (trimmed) lines.push(`　${trimmed}`);
    });
  }
  return lines;
}

function buildCompactPremises(exam: ResidentPastExamDetail): string {
  const joined = (exam.preconditions || []).join(' ');
  const prefCityMatch = exam.promptLead.match(/([A-ZＡ-Ｚ]県[A-ZＡ-Ｚ]市)/);
  const place = prefCityMatch ? prefCityMatch[1] : 'X県・Y市';
  const has3521 = /35万円.*21万円|35万.*21万/.test(joined);
  const parts = [
    `${place}とも所得割・均等割は標準税率`,
    has3521 ? '均等割非課税基準：基本35万円＋加算21万円（軽減なし）' : '',
    '政令市非該当・森林環境税は非考慮',
    '令和9年度税制改正統一版（令和8年中所得→令和9年度課税）',
  ].filter(Boolean);
  return parts.join('／');
}

function extractRoleKeywords(rawName: string): string[] {
  const clean = normalizeTaxpayerName(rawName);
  const keywords = new Set<string>([clean]);
  if (clean.startsWith('甲の')) {
    keywords.add(clean.slice(2));
  }
  if (clean === '甲の妻') keywords.add('妻');
  if (clean === '甲の長男') keywords.add('長男');
  if (clean === '甲の次男') keywords.add('次男');
  if (clean === '甲の長女') keywords.add('長女');
  if (clean === '甲の次女') keywords.add('次女');
  if (clean === '甲の父') keywords.add('父');
  if (clean === '甲の母') keywords.add('母');
  if (clean === '甲の弟') keywords.add('弟');
  if (clean === '甲の兄') keywords.add('兄');
  if (clean === '甲の姉') keywords.add('姉');
  if (clean === '甲の妹') keywords.add('妹');
  if (clean === '甲の祖母') keywords.add('祖母');
  if (clean === '甲の祖父') keywords.add('祖父');
  if (clean.includes('長男の子')) keywords.add('孫');
  return Array.from(keywords).filter((k) => k.length > 0);
}

function findReferencedFamilyMembers(
  exam: ResidentPastExamDetail,
  targetTp: PastExamTaxpayerSection,
  block: PastExamProcessBlock
): PastExamTaxpayerSection[] {
  const selfName = normalizeTaxpayerName(targetTp.name);
  const selfKeywords = extractRoleKeywords(targetTp.name);

  const selfTextCorpus = [
    targetTp.relationNote || '',
    ...targetTp.materials.flatMap((m) => [m.text || '', ...(m.notes || [])]),
    ...block.steps.flatMap((s) => [s.label || '', s.formula || '']),
  ].join('\n');

  return exam.taxpayers.filter((other) => {
    const otherName = normalizeTaxpayerName(other.name);
    if (otherName === selfName) return false;

    const otherKeywords = extractRoleKeywords(other.name);
    const otherOwnCorpus = [
      other.relationNote || '',
      ...other.materials.flatMap((m) => [m.text || '', ...(m.notes || [])]),
    ].join('\n');

    // Check if self mentions other (specifically look for longer/full role names first)
    const mentionedInSelf = otherKeywords.some((kw) => {
      if (kw === '甲') return false; // Almost everyone's relationNote mentions 甲
      return selfTextCorpus.includes(kw);
    });

    // Check if other explicitly declares being a dependent/spouse of self (e.g. 母 mentions 父の確定申告書, or 妻 mentions 配偶者)
    const declaredInOtherForSelf =
      otherOwnCorpus.includes(`${selfName}の確定申告書`) ||
      otherOwnCorpus.includes(`${selfName}の配偶者控除`) ||
      otherOwnCorpus.includes(`${selfName}の扶養親族`) ||
      (selfName !== '甲' && selfKeywords.some((kw) => kw !== '甲' && otherOwnCorpus.includes(kw)));

    // Special household check: when solving 甲, include direct spouse/children/parents who share residence & relationNote with 甲 and affect deductions
    const directSpouseForSelf =
      (selfName === '甲' && otherName === '甲の妻' && /甲の/.test(selfTextCorpus + (other.relationNote || ''))) ||
      (selfName === '甲の妻' && otherName === '甲' && /配偶者|折半|1\/2/.test(selfTextCorpus));

    return mentionedInSelf || declaredInOtherForSelf || directSpouseForSelf;
  });
}

function matchTopicHint(
  taxpayer: PastExamTaxpayerSection,
  labelCompact: string,
  formula: string
): string | undefined {
  const stepText = `${labelCompact} ${formula}`;
  const topicMatchers: Array<[RegExp, RegExp]> = [
    [/給与/, /給与|74万|最低保障|調整控除/],
    [/退職/, /退職|勤続|特徴/],
    [/配当/, /配当|株式|分離|総合/],
    [/譲渡/, /譲渡|土地|家屋|株式|絵画|骨董|書画|生活用動産|30万|優良|低未利用|3,000万|3000万/],
    [/山林/, /山林|概算経費|5分5乗/],
    [/一時/, /一時|宝くじ/],
    [/雑所得/, /雑所得|年金|原稿|さし絵|障害年金/],
    [/事業/, /事業|青色|専従者|家内労働|69万/],
    [/不動産/, /不動産|アパート|賃貸/],
    [/雑損/, /雑損|雪下ろし|災害/],
    [/医療/, /医療|セルフメディケーション|人間ドック|予防接種|補てん|折半/],
    [/生命保険/, /生命保険|新一般|旧一般|個人年金|介護医療/],
    [/地震保険/, /地震|長期損害|一の契約/],
    [/特定親族/, /特定親族/],
    [/配偶者/, /配偶者/],
    [/扶養/, /扶養|特定親族|年少/],
    [/障害/, /障害/],
    [/寡婦|ひとり親/, /寡婦|ひとり親/],
    [/勤労学生/, /勤労学生|89万/],
    [/寄附|ふるさと/, /寄附|ふるさと|ワンストップ|日赤|88万|84\.895/],
    [/住宅/, /住宅|5%|7%|136,500|97,500/],
    [/利子/, /利子/],
  ];

  for (const [stepRe, matRe] of topicMatchers) {
    if (stepRe.test(stepText)) {
      const hit = taxpayer.materials.find(
        (m) => m.hintText && (matRe.test(m.text) || matRe.test(m.hintText))
      );
      if (hit?.hintText) return hit.hintText;
    }
  }
  return undefined;
}

function classifyStepNote(
  step: PastExamProcessStep,
  taxpayer: PastExamTaxpayerSection,
  exam: ResidentPastExamDetail
): { note: string; noteTone: AnkiStepTone } {
  const stage = mapProcessStage(step.sectionLabel, step.label);
  const labelCompact = (step.label || '').replace(/[\s　]+/g, '');
  const combined = `${step.sectionLabel} ${labelCompact} ${step.formula} ${step.amountText}`;
  const personName = normalizeTaxpayerName(taxpayer.name);
  const topicHint = matchTopicHint(taxpayer, labelCompact, step.formula || '');

  const reformMatch = (exam.taxReformDiffs || []).find((d) => {
    const impacted = d.impactedPerson || '';
    const hitsPerson = impacted.includes(personName) || impacted === '全員';
    if (!hitsPerson) return false;
    if (/給与/.test(labelCompact) && /給与/.test(d.topic)) return true;
    if (/特定親族/.test(combined) && /特定親族/.test(d.topic)) return true;
    if (/配偶者/.test(labelCompact) && /配偶者/.test(d.topic)) return true;
    if (/扶養/.test(labelCompact) && /扶養|特定/.test(d.topic)) return true;
    if (/勤労学生/.test(combined) && /勤労学生/.test(d.topic)) return true;
    if (/寄附/.test(labelCompact) && /寄附|ワンストップ/.test(d.topic)) return true;
    if (/総所得|非課税/.test(combined) && /非課税/.test(d.topic)) return true;
    return false;
  });

  if (step.isReformedHighlight || reformMatch) {
    const baseReform = reformMatch
      ? `${reformMatch.topic}（旧：${reformMatch.oldValue} → R9：${reformMatch.newValue}）。`
      : '';
    const noteText =
      baseReform ||
      topicHint ||
      step.omitTip ||
      '令和9年度改正ライン（給与最低74万円・扶養62万円以下・配特95万円上限・特定親族62万超〜123万円等）に連動する論点です。';
    return { note: noteText, noteTone: 'reform' };
  }

  if (stage === 'Ⅴ 納付税額') {
    if (/現年分離/.test(step.sectionLabel)) {
      return {
        note:
          topicHint ||
          step.omitTip ||
          '退職所得（現年分離課税分）は令和8年中の支給時に特別徴収されるため、令和8年度分の特別徴収税額として県民税4%・市民税6%を算出します。',
        noteTone: 'result',
      };
    }
    if (/非課税の判定/.test(step.sectionLabel) || /非課税/.test(step.formula || '')) {
      return {
        note:
          topicHint ||
          '所得割・均等割の非課税基準（単身45万円以下／障害者・未成年者・寡婦・ひとり親は135万円以下／扶養ありは35万×(本人+配偶者+扶養親族数)+32万 or 21万）により非課税となります。',
        noteTone: 'result',
      };
    }
    if (/利子割|配当割|株式等譲渡所得割/.test(labelCompact)) {
      return {
        note:
          topicHint ||
          '特別徴収された県民税利子割（5%）や、申告選択した上場配当・特定口座譲渡に係る配当割・株式等譲渡所得割（5%＝県2/5・市3/5）を算出します。',
        noteTone: 'result',
      };
    }
    return {
      note:
        step.omitTip ||
        '算出所得割額から税額控除（調整・配当・住宅・寄附・配当株割等）を順に控除し、所得割の100円未満切捨て後に均等割（標準：県1,000円・市3,000円）を加算して確定します。',
      noteTone: 'result',
    };
  }

  if (
    /通算不可|生活に通常必要でない|30万円以下|非課税|宝くじ|人間ドック|予防接種|補てん|年少扶養|同居特別障害|重複|短期退職|概算経費|2,400万|2,500万|10%/.test(
      combined
    )
  ) {
    return {
      note:
        topicHint ||
        step.omitTip ||
        '非課税所得・生活用動産30万円以下の損益不考慮、医療費補てんの差し引き範囲、年少扶養と障害者控除の区別など、試験で誤りやすい点に注意して算定します。',
      noteTone: 'trap',
    };
  }

  if (stage === 'Ⅲ 所得控除' || stage === 'Ⅳ 課税総所得金額') {
    const ruleFallback =
      stage === 'Ⅳ 課税総所得金額'
        ? '課税標準から所得控除合計を差し引き、1,000円未満を切り捨てて課税総所得金額等を確定します。'
        : /生命保険/.test(labelCompact)
        ? '新・旧契約の区分（一般・介護医療・個人年金）ごとに控除額を算定し、同一区分に新旧ある場合は有利選択の上で合計上限70,000円以内で適用します。'
        : /地震/.test(labelCompact)
        ? '地震保険料控除（支払額×1/2・上限25,000円）と旧長期損害保険料（上限15,000円）が同一契約の場合は有利な一方のみを選択します。'
        : /医療費/.test(labelCompact)
        ? '保険補てん金を差し引いた対象医療費から「10万円」と「総所得金額等の合計額×5%」のいずれか少ない方を控除して算定します。'
        : /社会保険|小規模/.test(labelCompact)
        ? '前年中に支払った全額を所得控除として算入します。'
        : '各種人的控除の適用要件・所得要件および控除額を確認して算定します。';
    return {
      note: topicHint || step.omitTip || ruleFallback,
      noteTone: 'rule',
    };
  }

  const reasonFallback =
    stage === 'Ⅱ 課税標準'
      ? '総合課税所得（一時所得・総合長期譲渡所得の1/2加算を含む）と分離課税所得を区分し、損益通算後の課税標準を集計します。'
      : /給与/.test(labelCompact)
      ? '2か所以上の給与は合算後に給与所得控除（R9最低保障74万円・850万円超上限195万円）及び該当する所得金額調整控除を適用します。'
      : /譲渡/.test(labelCompact)
      ? '総合課税（短期・長期）と分離課税（土地建物・株式等）を区分し、取得費・譲渡費用・特別控除を正確に控除します。'
      : /年金|雑/.test(labelCompact)
      ? '公的年金等（65歳未満／65歳以上の年齢・他の所得区分に応じた控除）や雑所得の実額経費を整理して算定します。'
      : '資料の収入金額・必要経費・特別控除を整理して各種所得の金額を算定します。';

  return {
    note: topicHint || step.omitTip || reasonFallback,
    noteTone: 'reason',
  };
}

export function buildTacCardsFromExamDetails(
  exams: ResidentPastExamDetail[],
  options: {
    volNo: 5 | 6;
    deckName: string;
    idPrefix: string;
    tagBase: string;
  }
): AnkiCard[] {
  const totalCount = exams.reduce((sum, ex) => sum + (ex.processBlocks?.length || 0), 0);
  let seq = 0;

  return exams.flatMap((exam) => {
    const blocks = exam.processBlocks || [];
    const examShortNo = exam.examNo.replace(/（.*?）/g, (m) => {
      if (m.includes('本試験')) return '本試験';
      if (m.includes('再試験')) return '再試験';
      return '';
    }).trim();
    const sourceExamLabel = `${examShortNo} (${blocks.length}問)`;
    const premises = buildCompactPremises(exam);

    return blocks.map((block, blockIdx) => {
      seq += 1;
      const cleanPerson = normalizeTaxpayerName(block.personName);
      const taxpayer =
        exam.taxpayers.find((t) => normalizeTaxpayerName(t.name) === cleanPerson) ||
        exam.taxpayers[blockIdx];

      const seqStr = String(seq).padStart(2, '0');
      const examSlug = exam.id.replace(/^res-(?:past|sim)-/, '');
      const cardId = `${options.idPrefix}-${examSlug}-${String(blockIdx + 1).padStart(2, '0')}`;
      const minutes = getPersonTimeBudgetMinutes(exam, block.personName);

      const header = `【第${options.volNo}回 ${seqStr}/${totalCount}｜${examShortNo}｜${taxpayer?.name || block.personName}${
        taxpayer?.dobOrAge ? `（${taxpayer.dobOrAge}）` : ''
      }】`;

      const frontLines: string[] = [header, `前提：${premises}`];
      if (taxpayer?.relationNote) {
        frontLines.push(`世帯関係：${taxpayer.relationNote}`);
      }
      frontLines.push('【対象者の資料】');
      if (taxpayer) {
        taxpayer.materials.forEach((mat) => {
          frontLines.push(...formatMaterialLines(mat));
        });
      }

      const relatedMembers = taxpayer ? findReferencedFamilyMembers(exam, taxpayer, block) : [];
      if (relatedMembers.length > 0) {
        frontLines.push('【家族・関連者の資料（控除・非課税判定等）】');
        relatedMembers.forEach((rel) => {
          frontLines.push(
            `■ ${rel.name}（${rel.dobOrAge}）${rel.relationNote ? `〔${rel.relationNote}〕` : ''}`
          );
          rel.materials.forEach((m) => {
            frontLines.push(...formatMaterialLines(m));
          });
        });
      }

      frontLines.push(
        '令和9年度分の県民税・市民税（該当がある場合は令和8年度分の特別徴収税額）を、Ⅰ〜Ⅴの計算過程を示して算出しなさい。'
      );

      const front = frontLines.join('\n');

      const steps: AnkiCalcStep[] = (block.steps || []).map((rawStep) => {
        const mappedStage = mapProcessStage(rawStep.sectionLabel, rawStep.label);
        const isSeparate = /現年分離/.test(rawStep.sectionLabel);
        const isExemptStage = /非課税の判定/.test(rawStep.sectionLabel);
        const displayLabel = isSeparate
          ? `【現年分離】${rawStep.label}`
          : isExemptStage
          ? `【非課税判定】${rawStep.label}`
          : rawStep.label;
        const cleanFormula = (rawStep.formula || '').trim() || `${rawStep.label}：${rawStep.amountText}`;
        const { note, noteTone } = taxpayer
          ? classifyStepNote(rawStep, taxpayer, exam)
          : { note: rawStep.omitTip || 'TAC計算過程に基づき算出します。', noteTone: 'reason' as const };

        return {
          stage: mappedStage,
          label: displayLabel,
          amountText: rawStep.amountText ? `${rawStep.amountText}${/円|確定|非課税/.test(rawStep.amountText) ? '' : '円'}` : undefined,
          formula: cleanFormula,
          note,
          noteTone,
        };
      });

      const back = steps
        .map((s) => `[${s.stage}] ${s.label}：${s.amountText || ''}\n${s.formula}`)
        .join('\n\n');

      const summary = (exam.answerSummary || []).find(
        (a) => normalizeTaxpayerName(a.name) === cleanPerson
      );

      let commuteBack = '';
      if (summary?.isExempt) {
        commuteBack = `非課税（県 0円 / 市 0円）。${summary.note || '非課税基準を満たすため所得割・均等割ともに非課税。'}`;
      } else if (summary) {
        const sepText =
          summary.specialCollectedTotal > 0
            ? ` ／ 特別徴収（R8分）：県 ${summary.specialCollectedPref.toLocaleString()}円・市 ${summary.specialCollectedMuni.toLocaleString()}円`
            : '';
        commuteBack = `県民税 ${summary.prefTotal.toLocaleString()}円 ／ 市民税 ${summary.muniTotal.toLocaleString()}円${sepText}`;
      } else {
        commuteBack =
          steps
            .filter((s) => s.stage === 'Ⅴ 納付税額')
            .map((s) => `${s.label}：${s.amountText || ''}`)
            .join(' ／ ') || 'TAC計算過程を確認';
      }

      const personReform = (exam.taxReformDiffs || []).find((d) =>
        (d.impactedPerson || '').includes(cleanPerson)
      );
      const keyHint = taxpayer?.materials.map((m) => m.hintText).find(Boolean);
      const keyPoint = personReform
        ? `R9改正：${personReform.topic}（${personReform.newValue}）`
        : keyHint || block.expectedPointsNote || summary?.note || `${examShortNo} ${cleanPerson}の論点整理・端数処理を確認！`;

      return {
        id: cardId,
        subjectId: 'resident' as const,
        deckName: options.deckName,
        sourceExam: sourceExamLabel,
        estimatedMinutes: minutes,
        front,
        back,
        steps,
        commuteFront: front,
        commuteBack,
        keyPoint,
        tag: `第${options.volNo}回,${options.tagBase},${examShortNo},${cleanPerson},R9改正`,
        intervalDays: 1,
        repetitions: 0,
        easeFactor: 2.5,
        lapses: 0,
        nextReviewDate: '2026-11-03',
      };
    });
  });
}
