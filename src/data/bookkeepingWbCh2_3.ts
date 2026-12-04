import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH2_3: BookkeepingCalcDetail[] = [
  // =========================================================================
  // Chapter 2: 一般商品売買 1 (問1〜問7)
  // =========================================================================
  {
    id: 'bk-wb-ch2-1',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-1',
    title: '原価率(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.2 / 解答 p.42-43 / 答案 p.2',
    promptLead: '下記の【資料】に基づいて、問1〜問4に答えなさい（問1・問2は決算整理仕訳及び決算整理後残高試算表を示すこと）。',
    materials: [
      {
        id: 'm1',
        heading: '問1〜問4 共通資料 (1)',
        tables: [
          {
            title: '決算整理前残高試算表',
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '32,500', '売上', '305,000'],
              ['仕入', '249,000', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '各問の条件',
        items: [
          { id: 'm2-q1', text: '【問1】(2) 期末商品棚卸高：各自推定 円 ／ (3) 売価は原価率が80%となるように設定している。' },
          { id: 'm2-q2', text: '【問2】(2) 期末商品棚卸高：各自推定 円 ／ (3) 売価は原価の25%増しになるように設定している。' },
          { id: 'm2-q3', text: '【問3】(2) 期末商品棚卸高 37,500円 → 原価率を算定しなさい。' },
          { id: 'm2-q4', text: '【問4】(2) 期末商品棚卸高 37,500円 → 利益加算率を算定しなさい。' },
        ],
      },
    ],
    answerSheetNote: '後T/Bに「仕入」があるため、売上原価は仕入勘定で算定する（し・く・り・く・し）。',
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'q1-j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '32500', creditAccAnswer: '繰越商品', creditAmtAnswer: '32500' },
          { id: 'q1-j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '37500', creditAccAnswer: '仕入', creditAmtAnswer: '37500' },
        ],
      },
      {
        kind: 'table',
        title: '問1 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          {
            id: 'q1-tb1',
            cells: [
              { value: '繰越商品' },
              { isBlank: true, answer: '37500', align: 'right' },
              { value: '売上' },
              { value: '305,000', align: 'right' },
            ],
          },
          {
            id: 'q1-tb2',
            cells: [
              { value: '仕入' },
              { isBlank: true, answer: '244000', align: 'right' },
              { value: '' },
              { value: '' },
            ],
          },
        ],
      },
      {
        kind: 'journal',
        title: '問2 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'q2-j1', label: '①', debitAccAnswer: '仕入', debitAmtAnswer: '32500', creditAccAnswer: '繰越商品', creditAmtAnswer: '32500' },
          { id: 'q2-j2', label: '②', debitAccAnswer: '繰越商品', debitAmtAnswer: '37500', creditAccAnswer: '仕入', creditAmtAnswer: '37500' },
        ],
      },
      {
        kind: 'table',
        title: '問2 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          {
            id: 'q2-tb1',
            cells: [
              { value: '繰越商品' },
              { isBlank: true, answer: '37500', align: 'right' },
              { value: '売上' },
              { value: '305,000', align: 'right' },
            ],
          },
          {
            id: 'q2-tb2',
            cells: [
              { value: '仕入' },
              { isBlank: true, answer: '244000', align: 'right' },
              { value: '' },
              { value: '' },
            ],
          },
        ],
      },
      {
        kind: 'kv_list',
        title: '問3・問4',
        items: [
          { id: 'q3', prompt: '問3 原価率', suffix: '%', answer: '80' },
          { id: 'q4', prompt: '問4 利益加算率', suffix: '%', answer: '25' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1・問2 期末商品／売上原価', value: '繰越商品 37,500円 ／ 仕入（売上原価）244,000円' },
        { label: '問3 原価率', value: '80%' },
        { label: '問4 利益加算率', value: '25%' },
      ],
      journals: [
        {
          subLabel: '問1・問2 決算整理仕訳',
          lines: [
            { debitAcc: '仕入', debitAmt: '32,500', creditAcc: '繰越商品', creditAmt: '32,500' },
            { debitAcc: '繰越商品', debitAmt: '37,500', creditAcc: '仕入', creditAmt: '37,500' },
          ],
        },
      ],
      steps: [
        {
          title: '問1 原価率(80%)から売上原価→期末商品を逆算',
          formula: '売上 305,000 × 0.8 = 244,000円（売上原価）',
          detail: '期末商品 = 期首 32,500 + 仕入 249,000 − 売上原価 244,000 = 37,500円。',
        },
        {
          title: '問2 利益加算率(25%増し)から売上原価を逆算',
          formula: '売上 305,000 ÷ (1 + 0.25) = 244,000円（売上原価）',
          detail: '原価の25%増し＝売価は原価の1.25倍。よって「売価 ÷ 1.25」で原価を戻す（×0.75としないこと！）。',
        },
        {
          title: '問3・問4 率の算定',
          formula: '原価率 = 244,000 ÷ 305,000 = 0.8 (80%) ／ 利益加算率 = 305,000 ÷ 244,000 − 1 = 0.25 (25%)',
          detail: '原価率＝売上原価÷売上、利益加算率＝売上利益÷売上原価（＝売上÷売上原価−1）。',
        },
      ],
      diagrams: [
        {
          title: '原価ボックスと率の方向',
          content: '原価 244,000 ──×(1+0.25)──▶ 売価 305,000\n原価 244,000 ◀────×0.8──── 売価 305,000',
        },
      ],
      tacPoint: '原価率と利益加算率の違いを、必ず分母（売価基準か原価基準か）で整理しよう。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「原価の25%増し」は売価＝1.25×原価という意味。売価から25%を引く(×0.75)のは誤りで、必ず「÷1.25」で割り返す。',
        '後T/Bに「繰越商品」と「仕入」が並んでいるので、売上原価は「仕入」勘定で算定（売上原価勘定ではない）と判断する。',
      ],
      commonTraps: ['利益加算率25%を見て「売上×0.75」としてしまうミス。'],
      guideTopicIds: ['ch2-1'],
      companionIds: ['bk-ex-ch2-1', 'bk-ex-ch2-2', 'bk-ex-ch2-3'],
    },
  },
  {
    id: 'bk-wb-ch2-2',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-2',
    title: '原価率(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.3 / 解答 p.44-46 / 答案 p.3',
    promptLead: '問1〜問3について、決算整理後残高試算表（問2は決算整理前残高試算表）の空欄を推定しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '問1',
        items: [
          { id: 'm1-1', text: '前T/B（単位：千円）：繰越商品 12,000 ／ 仕入 440,000 ／ 売上 540,000' },
          { id: 'm1-2', text: '【資料2】(1) 当期の利益率は20%である。 (2) 期末商品：各自推定 千円' },
        ],
      },
      {
        id: 'm2',
        heading: '問2',
        items: [
          { id: 'm2-1', text: '後T/B（単位：千円）：繰越商品 600 ／ 仕入 各自推定 ／ 売上 11,800' },
          { id: 'm2-2', text: '【資料2】(1) 当期の原価率は70%である。 (2) 期首商品 1,000千円' },
        ],
      },
      {
        id: 'm3',
        heading: '問3',
        items: [
          { id: 'm3-1', text: '前T/B（単位：千円）：繰越商品 750 ／ 仕入 6,000 ／ 売上 各自推定' },
          { id: 'm3-2', text: '【資料2】(1) 売上原価率は80%である。 (2) 期末商品 450千円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '問1 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'q1-1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '20000', align: 'right' }, { value: '売上' }, { value: '540,000', align: 'right' }] },
          { id: 'q1-2', cells: [{ value: '仕入' }, { isBlank: true, answer: '432000', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問2 決算整理前残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'q2-1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '1000', align: 'right' }, { value: '売上' }, { value: '11,800', align: 'right' }] },
          { id: 'q2-2', cells: [{ value: '仕入' }, { isBlank: true, answer: '7860', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問3 決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'q3-1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '450', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '7875', align: 'right' }] },
          { id: 'q3-2', cells: [{ value: '仕入' }, { isBlank: true, answer: '6300', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1（後T/B）', value: '繰越商品 20,000千円 ／ 仕入 432,000千円' },
        { label: '問2（前T/B）', value: '繰越商品 1,000千円 ／ 仕入 7,860千円' },
        { label: '問3（後T/B）', value: '繰越商品 450千円 ／ 仕入 6,300千円 ／ 売上 7,875千円' },
      ],
      steps: [
        {
          title: '問1 利益率20%→原価率80%',
          formula: '売上原価 = 540,000 × (1 − 0.2) = 432,000千円 ／ 期末 = 12,000 + 440,000 − 432,000 = 20,000千円',
          detail: '利益率と原価率は補数関係（合計1.0）。',
        },
        {
          title: '問2 後T/Bから前T/B仕入を逆算',
          formula: '売上原価 = 11,800 × 0.7 = 8,260千円 ／ 当期仕入 = 8,260 + 期末600 − 期首1,000 = 7,860千円',
          detail: '前T/Bの繰越商品＝期首商品1,000千円。後T/Bの繰越商品600千円＝期末商品。',
        },
        {
          title: '問3 売上原価から売上を逆算',
          formula: '売上原価 = 750 + 6,000 − 450 = 6,300千円 ／ 売上 = 6,300 ÷ 0.8 = 7,875千円',
          detail: '「売上×0.8＝売上原価」を逆に解いて「売上原価÷0.8」。',
        },
      ],
      tacPoint: '仕入勘定T字（または原価ボックス）を書いて、前T/Bと後T/Bのどの位置に数値が入るか確認する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '前T/B「繰越商品」＝期首商品、前T/B「仕入」＝当期仕入高。後T/B「繰越商品」＝期末商品、後T/B「仕入」＝売上原価！',
        '問2のように後→前へ逆算するときは、T字勘定に数字を置いて差額で求めると符号ミスしない。',
      ],
      commonTraps: ['問2で期首1,000と期末600の足し引きを逆にしてしまうミス。'],
      guideTopicIds: ['ch2-1'],
      companionIds: ['bk-ex-ch2-1', 'bk-ex-ch2-2'],
    },
  },
  {
    id: 'bk-wb-ch2-3',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-3',
    title: '返品等',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.4 / 解答 p.46-47 / 答案 p.3',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を作成しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：千円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '3,620', '売上', '37,800'],
              ['仕入', '31,160', '仕入戻し', '400'],
              ['売上戻り', '500', '仕入値引・割戻', '280'],
              ['売上値引・割戻', '340', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項等',
        items: [
          { id: 'm2-1', text: '(1) 商品の返品・値引き・割戻し：期中は独立勘定で処理（七分法）。決算整理において仕入勘定・売上勘定から減額処理を行う。' },
          { id: 'm2-2', text: '(2) 期末商品実地棚卸高：4,500千円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：千円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '4500', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '36960', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '29600', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰越商品', value: '4,500千円' },
        { label: '仕入（売上原価）', value: '29,600千円' },
        { label: '売上（純売上高）', value: '36,960千円' },
      ],
      journals: [
        {
          subLabel: '決算整理仕訳（参考・単位：千円）',
          lines: [
            { debitAcc: '売上', debitAmt: '500', creditAcc: '売上戻り', creditAmt: '500' },
            { debitAcc: '売上', debitAmt: '340', creditAcc: '売上値引・割戻', creditAmt: '340' },
            { debitAcc: '仕入戻し', debitAmt: '400', creditAcc: '仕入', creditAmt: '400' },
            { debitAcc: '仕入値引・割戻', debitAmt: '280', creditAcc: '仕入', creditAmt: '280' },
            { debitAcc: '仕入', debitAmt: '3,620', creditAcc: '繰越商品', creditAmt: '3,620' },
            { debitAcc: '繰越商品', debitAmt: '4,500', creditAcc: '仕入', creditAmt: '4,500' },
          ],
        },
      ],
      steps: [
        {
          title: '純売上高の算定',
          formula: '37,800 − 500 − 340 = 36,960千円',
          detail: '売上戻り・売上値引・割戻は売上のマイナス。',
        },
        {
          title: '純仕入高と売上原価の算定',
          formula: '純仕入 = 31,160 − 400 − 280 = 30,480千円 ／ 売上原価 = 3,620 + 30,480 − 4,500 = 29,600千円',
          detail: '独立勘定（七分法）から本勘定へ振り替えたうえで、し・く・り・く・し。',
        },
      ],
      tacPoint: '前T/Bに独立勘定で返品・値引・割戻があるときは、決算時に仕入・売上へ振り替えて消滅させる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「七分法」＝繰越商品・仕入・仕入戻し・仕入値引割戻・売上・売上戻り・売上値引割戻の7勘定で期中記帳する方法。期末には返品等を本勘定へ振り替えるため後T/Bは3勘定になる。',
      ],
      commonTraps: ['仕入戻し(貸方)を仕入に足してしまう符号ミス。戻しは仕入のマイナス！'],
      guideTopicIds: ['ch2-2'],
      companionIds: ['bk-ex-ch2-4'],
    },
  },
  {
    id: 'bk-wb-ch2-4',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-4',
    title: '割引',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 2,
    pageRef: '問題集 p.4 / 解答 p.48 / 答案 p.3',
    promptLead: '次の取引について仕訳を示しなさい（1年以内決済のため重要な金融要素の調整なし）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 買掛金72,000円の決済を行ったが、支払期日前に支払ったため、720円の割引を受け残額は現金で支払った。' },
          { id: 'm1-2', text: '(2) 売掛金25,000円に対して1%の割引を行い、残額は現金で受け取った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '買掛金', debitAmtAnswer: '72000', creditAccAnswer: '現金/仕入割引', creditAmtAnswer: '71280/720', rowHint: '貸方：現金 71,280 / 仕入割引 720' },
          { id: 'j2', label: '(2)', debitAccAnswer: '現金/売上', debitAmtAnswer: '24750/250', creditAccAnswer: '売掛金', creditAmtAnswer: '25000', rowHint: '借方：現金 24,750 / 売上 250' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 仕入割引', value: '（借）買掛金 72,000 ／（貸）現金 71,280・仕入割引 720' },
        { label: '(2) 売上割引', value: '（借）現金 24,750・売上 250 ／（貸）売掛金 25,000' },
      ],
      journals: [
        {
          subLabel: '(1)',
          lines: [
            { debitAcc: '買掛金', debitAmt: '72,000', creditAcc: '現金', creditAmt: '71,280' },
            { debitAcc: '', debitAmt: '', creditAcc: '仕入割引', creditAmt: '720' },
          ],
        },
        {
          subLabel: '(2)',
          lines: [
            { debitAcc: '現金', debitAmt: '24,750', creditAcc: '売掛金', creditAmt: '25,000' },
            { debitAcc: '売上', debitAmt: '250', creditAcc: '', creditAmt: '' },
          ],
        },
      ],
      steps: [
        {
          title: '仕入割引と売上割引の会計処理の違い（超重要改正論点）',
          detail: '仕入割引は営業外収益（仕入割引勘定）だが、売上割引は収益認識基準により「変動対価」として「売上」の減額処理（営業外費用ではない！）を行う。',
        },
      ],
      tacPoint: '仕入割引は「仕入割引（収益）」、売上割引は「売上（収益の減額）」で処理する非対称性を確実に押さえる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '昔の2級テキストでは「売上割引＝営業外費用」だったが、新収益認識基準により「売上割引勘定は使わず『売上』を直接減額する」に統一された！最重要ひっかけ論点。',
      ],
      commonTraps: ['借方に「売上割引 250」と書いてしまう旧基準ミス。正解は「売上 250」。'],
      guideTopicIds: ['ch2-2'],
      companionIds: ['bk-ex-ch2-5'],
    },
  },
  {
    id: 'bk-wb-ch2-5',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-5',
    title: '返品等と原価率',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.4-5 / 解答 p.49-51 / 答案 p.4',
    promptLead: '下記の【資料】に基づいて、決算整理後残高試算表を完成しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '60,000', '売上', '683,000'],
              ['仕入', '599,200', '', ''],
              ['販売費', '13,500', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項等',
        items: [
          { id: 'm2-1', text: '1 仕入勘定から仕入戻し3,500円、仕入値引・割戻5,500円、仕入割引800円が控除されており、売上勘定から売上戻り10,000円、売上値引・割戻7,000円が控除されている。' },
          { id: 'm2-2', text: '2 期末商品帳簿棚卸高：各自推定 円' },
          { id: 'm2-3', text: '3 売価は原価の15%増しに設定している。' },
          { id: 'm2-4', text: '4 売上の対価に関して、重要な金融要素の影響はない。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '60000', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '683000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '600000', align: 'right' }, { value: '仕入割引' }, { isBlank: true, answer: '800', align: 'right' }] },
          { id: 'tb3', cells: [{ value: '販売費' }, { isBlank: true, answer: '13500', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰越商品', value: '60,000円' },
        { label: '仕入（売上原価）', value: '600,000円' },
        { label: '売上', value: '683,000円' },
        { label: '仕入割引', value: '800円' },
        { label: '販売費', value: '13,500円' },
      ],
      steps: [
        {
          title: '1. 仕入割引800円の修正（仕入から控除しない！）',
          formula: '（借）仕入 800 ／（貸）仕入割引 800 → 純仕入高 = 599,200 + 800 = 600,000円',
          detail: '仕入戻し・仕入値引・割戻は仕入から控除してよいが、仕入割引800円は営業外収益なので仕入に戻す。',
        },
        {
          title: '2. 原価率算定上の売上高（ここが最大の山場！）',
          formula: '原価率算定上の売上 = 純売上 683,000 + 売上値引・割戻 7,000 = 690,000円',
          detail: '値引・割戻は「数量は減らず単価だけ下がった」ため、元の定価ベース（値引・割戻を足し戻し、戻り10,000円は足し戻さない）で原価率を適用する！',
        },
        {
          title: '3. 売上原価と期末商品棚卸高の算定',
          formula: '売上原価 = 690,000 ÷ 1.15 = 600,000円 ／ 期末 = 60,000 + 600,000 − 600,000 = 60,000円',
          detail: '利益加算率15%なので1.15で割る。',
        },
      ],
      tacPoint: '原価率算定に使う売上高は「売上戻り控除後・売上値引・割戻控除前」の売上高であることに注意！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '【絶対暗記ルール】原価率を掛ける売上高＝「返品(戻り)だけは引く、値引・割戻は引かない(足し戻す)」。理由：返品はモノが戻ってきたが、値引・割戻はモノが客先に出たままで原価は減っていないから！',
        '仕入割引は財務収益なので仕入勘定から抜く(+800)のも忘れない。',
      ],
      commonTraps: ['683,000÷1.15や700,000÷1.15で計算してしまうミス。値引・割戻7,000円だけ戻す！'],
      guideTopicIds: ['ch2-3'],
      companionIds: ['bk-ex-ch2-6'],
    },
  },
  {
    id: 'bk-wb-ch2-6',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-6',
    title: '他勘定振替(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.5 / 解答 p.51-52 / 答案 p.4',
    promptLead: '次の取引について仕訳を示しなさい。なお、商品売買取引については三分法を採用している。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 原価1,500円の商品が火災により焼失した。なお、火災保険は付していない。' },
          { id: 'm1-2', text: '(2) 原価7,000円の商品を備品として使用することとした。' },
          { id: 'm1-3', text: '(3) 原価10,000円の商品が盗難にあった。' },
          { id: 'm1-4', text: '(4) 原価8,000円の商品を試供品・見本品として提供した（見本品として提供した）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '火災損失', debitAmtAnswer: '1500', creditAccAnswer: '仕入', creditAmtAnswer: '1500' },
          { id: 'j2', label: '(2)', debitAccAnswer: '備品', debitAmtAnswer: '7000', creditAccAnswer: '仕入', creditAmtAnswer: '7000' },
          { id: 'j3', label: '(3)', debitAccAnswer: '商品盗難損', debitAmtAnswer: '10000', creditAccAnswer: '仕入', creditAmtAnswer: '10000' },
          { id: 'j4', label: '(4)', debitAccAnswer: '見本品費', debitAmtAnswer: '8000', creditAccAnswer: '仕入', creditAmtAnswer: '8000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1)', value: '火災損失 1,500 ／ 仕入 1,500' },
        { label: '(2)', value: '備品 7,000 ／ 仕入 7,000' },
        { label: '(3)', value: '商品盗難損 10,000 ／ 仕入 10,000' },
        { label: '(4)', value: '見本品費 8,000 ／ 仕入 8,000' },
      ],
      steps: [
        {
          title: '三分法の他勘定振替',
          detail: '三分法では当期仕入分がすべて「仕入」に入っているため、販売以外の目的で商品が出たら、貸方は「仕入」を減額し、借方は原因に応じた勘定（火災損失・備品・商品盗難損・見本品費など）を計上する。',
        },
      ],
      tacPoint: '他勘定振替高は、仕入勘定から原因に応じた勘定へ振り替える。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'なぜ貸方が「繰越商品」ではなく「仕入」なのか？ → 売上原価＝期首＋仕入−他勘定振替−期末。仕入から抜いておかないと、売れてもいないのに売上原価に含まれてしまうため！',
      ],
      commonTraps: ['貸方に「繰越商品」と書いてしまうミス（三分法の他勘定振替の貸方は必ず「仕入」）。'],
      guideTopicIds: ['ch2-4'],
      companionIds: ['bk-ex-ch2-7', 'bk-wb-ch2-7'],
    },
  },
  {
    id: 'bk-wb-ch2-7',
    kind: 'workbook',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '問題 2-7',
    title: '他勘定振替(2)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.5 / 解答 p.52-53 / 答案 p.4',
    promptLead: '下記の【資料】に基づいて、(1)決算整理仕訳及び(2)決算整理後残高試算表を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [
              ['繰越商品', '8,620', '売上', '143,000'],
              ['仕入', '112,500', '', ''],
            ],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項等',
        items: [
          { id: 'm2-1', text: '(1) 期中に商品倉庫に火災が発生し、在庫商品2,350円（原価）が焼失したが、未処理となっている。なお、火災保険は付していない。' },
          { id: 'm2-2', text: '(2) 期末商品実地棚卸高 12,800円' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 決算整理仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①', debitAccAnswer: '火災損失', debitAmtAnswer: '2350', creditAccAnswer: '仕入', creditAmtAnswer: '2350' },
          { id: 'j2', label: '②', debitAccAnswer: '仕入', debitAmtAnswer: '8620', creditAccAnswer: '繰越商品', creditAmtAnswer: '8620' },
          { id: 'j3', label: '③', debitAccAnswer: '繰越商品', debitAmtAnswer: '12800', creditAccAnswer: '仕入', creditAmtAnswer: '12800' },
        ],
      },
      {
        kind: 'table',
        title: '(2) 決算整理後残高試算表',
        unitNote: '単位：円',
        headers: ['借方科目', '金額', '貸方科目', '金額'],
        rows: [
          { id: 'tb1', cells: [{ value: '繰越商品' }, { isBlank: true, answer: '12800', align: 'right' }, { value: '売上' }, { value: '143,000', align: 'right' }] },
          { id: 'tb2', cells: [{ value: '仕入' }, { isBlank: true, answer: '105970', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'tb3', cells: [{ value: '火災損失' }, { isBlank: true, answer: '2350', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '繰越商品', value: '12,800円' },
        { label: '仕入（売上原価）', value: '105,970円' },
        { label: '火災損失', value: '2,350円' },
      ],
      steps: [
        {
          title: '未処理の火災損失を振り替えてから売上原価算定',
          formula: '純仕入 = 112,500 − 2,350 = 110,150円 ／ 売上原価 = 8,620 + 110,150 − 12,800 = 105,970円',
          detail: '「未処理」なので前T/B仕入112,500には焼失分が含まれている。仕入から2,350を引いて火災損失に振り替える。',
        },
      ],
      tacPoint: '「未処理」＝前T/Bの仕入勘定にそのまま含まれている（＝当期仕入高）点を見抜く。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '損益計算書(P/L)では純仕入高(110,150)は書かず「当期商品仕入高 112,500 − 他勘定振替高 2,350」と表示するが、後T/Bの仕入勘定残高は「105,970円」になる！',
      ],
      commonTraps: ['火災損失を二重に引いてしまうミスや、112,500から2,350を引き忘れるミス。'],
      guideTopicIds: ['ch2-4'],
      companionIds: ['bk-ex-ch2-7', 'bk-wb-ch2-6'],
    },
  },

  // =========================================================================
  // Chapter 3: 一般商品売買 2 (問1〜問3)
  // =========================================================================
  {
    id: 'bk-wb-ch3-1',
    kind: 'workbook',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '問題 3-1',
    title: '分記法(1)・売上原価対立法(1)・三分法',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.6 / 解答 p.54-56 / 答案 p.5-6',
    promptLead: '下記の【資料】に基づいて、問1〜問4の各記帳法における決算整理仕訳及び各残高試算表を示しなさい。仕訳が不要な場合は借方科目欄に「仕訳不要」と記入すること。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['項目', '原価', '売価'],
            rows: [
              ['① 期首商品', '1,200円', '―'],
              ['② 当期仕入高', '24,000円', '―'],
              ['③ 当期売上高', '―', '30,400円'],
              ['④ 期末商品', '880円', '―'],
            ],
          },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'table',
        title: '問1 分記法（前T/B・決算整理・後T/B）',
        unitNote: '単位：円',
        headers: ['区分', '借方項目', '借方金額', '貸方項目', '貸方金額'],
        rows: [
          { id: 'q1-pre', cells: [{ value: '整理前残高試算表' }, { value: '商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '商品販売益' }, { isBlank: true, answer: '6080', align: 'right' }] },
          { id: 'q1-adj', cells: [{ value: '決算整理' }, { isBlank: true, answer: '仕訳不要', placeholder: '科目 or 仕訳不要' }, { isBlank: true, answer: '' }, { isBlank: true, answer: '' }, { isBlank: true, answer: '' }] },
          { id: 'q1-post', cells: [{ value: '整理後残高試算表' }, { value: '商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '商品販売益' }, { isBlank: true, answer: '6080', align: 'right' }] },
        ],
      },
      {
        kind: 'table',
        title: '問2 売上原価対立法',
        unitNote: '単位：円',
        headers: ['区分', '借方項目', '借方金額', '貸方項目', '貸方金額'],
        rows: [
          { id: 'q2-pre1', cells: [{ value: '整理前残高試算表①' }, { value: '商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q2-pre2', cells: [{ value: '整理前残高試算表②' }, { value: '売上原価' }, { isBlank: true, answer: '24320', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'q2-adj', cells: [{ value: '決算整理' }, { isBlank: true, answer: '仕訳不要' }, { isBlank: true, answer: '' }, { isBlank: true, answer: '' }, { isBlank: true, answer: '' }] },
          { id: 'q2-post1', cells: [{ value: '整理後残高試算表①' }, { value: '商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q2-post2', cells: [{ value: '整理後残高試算表②' }, { value: '売上原価' }, { isBlank: true, answer: '24320', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問3 三分法（売上原価を仕入勘定で算定）',
        unitNote: '単位：円',
        headers: ['区分', '借方項目', '借方金額', '貸方項目', '貸方金額'],
        rows: [
          { id: 'q3-pre1', cells: [{ value: '整理前①' }, { value: '繰越商品' }, { isBlank: true, answer: '1200', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q3-pre2', cells: [{ value: '整理前②' }, { value: '仕入' }, { isBlank: true, answer: '24000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'q3-adj1', cells: [{ value: '決算整理①' }, { isBlank: true, answer: '仕入' }, { isBlank: true, answer: '1200', align: 'right' }, { isBlank: true, answer: '繰越商品' }, { isBlank: true, answer: '1200', align: 'right' }] },
          { id: 'q3-adj2', cells: [{ value: '決算整理②' }, { isBlank: true, answer: '繰越商品' }, { isBlank: true, answer: '880', align: 'right' }, { isBlank: true, answer: '仕入' }, { isBlank: true, answer: '880', align: 'right' }] },
          { id: 'q3-post1', cells: [{ value: '整理後①' }, { value: '繰越商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q3-post2', cells: [{ value: '整理後②' }, { value: '仕入' }, { isBlank: true, answer: '24320', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
      {
        kind: 'table',
        title: '問4 三分法（売上原価を売上原価勘定で算定）',
        unitNote: '単位：円',
        headers: ['区分', '借方項目', '借方金額', '貸方項目', '貸方金額'],
        rows: [
          { id: 'q4-pre1', cells: [{ value: '整理前①' }, { value: '繰越商品' }, { isBlank: true, answer: '1200', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q4-pre2', cells: [{ value: '整理前②' }, { value: '仕入' }, { isBlank: true, answer: '24000', align: 'right' }, { value: '' }, { value: '' }] },
          { id: 'q4-adj1', cells: [{ value: '決算整理①' }, { isBlank: true, answer: '売上原価' }, { isBlank: true, answer: '1200', align: 'right' }, { isBlank: true, answer: '繰越商品' }, { isBlank: true, answer: '1200', align: 'right' }] },
          { id: 'q4-adj2', cells: [{ value: '決算整理②' }, { isBlank: true, answer: '売上原価' }, { isBlank: true, answer: '24000', align: 'right' }, { isBlank: true, answer: '仕入' }, { isBlank: true, answer: '24000', align: 'right' }] },
          { id: 'q4-adj3', cells: [{ value: '決算整理③' }, { isBlank: true, answer: '繰越商品' }, { isBlank: true, answer: '880', align: 'right' }, { isBlank: true, answer: '売上原価' }, { isBlank: true, answer: '880', align: 'right' }] },
          { id: 'q4-post1', cells: [{ value: '整理後①' }, { value: '繰越商品' }, { isBlank: true, answer: '880', align: 'right' }, { value: '売上' }, { isBlank: true, answer: '30400', align: 'right' }] },
          { id: 'q4-post2', cells: [{ value: '整理後②' }, { value: '売上原価' }, { isBlank: true, answer: '24320', align: 'right' }, { value: '' }, { value: '' }] },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '売上原価 ／ 商品販売益', value: '24,320円 ／ 6,080円' },
        { label: '分記法', value: '前・後とも 商品 880 / 商品販売益 6,080（決算整理仕訳不要）' },
        { label: '売上原価対立法', value: '前・後とも 商品 880 / 売上 30,400 / 売上原価 24,320（決算整理仕訳不要）' },
      ],
      steps: [
        {
          title: '売上原価と販売益の算定',
          formula: '売上原価 = 1,200 + 24,000 − 880 = 24,320円 ／ 商品販売益 = 30,400 − 24,320 = 6,080円',
          detail: '分記法と売上原価対立法は「売る都度」商品を減らし利益/原価を計上するため、決算整理仕訳が原則不要！前T/Bの「商品」がすでに期末棚卸高880円を表している。',
        },
      ],
      tacPoint: '各方法の勘定科目と「前T/Bが何を表しているか（期首か期末か）」の違いを横断整理する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級では三分法だけだが、税理士簿記論では「前T/Bの科目名から記帳法を自力で見抜く」のが必須スキル！',
        '前T/Bに「商品」「商品販売益」→分記法。「商品」「売上」「売上原価」→売上原価対立法。「繰越商品」「仕入」「売上」→三分法。',
      ],
      commonTraps: ['分記法や売上原価対立法でも「し・く・り・く・し」をしてしまい二重計算になるミス。'],
      guideTopicIds: ['ch3-1', 'ch3-2'],
      companionIds: ['bk-ex-ch3-1', 'bk-ex-ch3-2', 'bk-wb-ch3-2'],
    },
  },
  {
    id: 'bk-wb-ch3-2',
    kind: 'workbook',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '問題 3-2',
    title: '分記法(2)・売上原価対立法(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 10,
    pageRef: '問題集 p.6-7 / 解答 p.57-59 / 答案 p.7',
    promptLead: '下記の【資料】に基づいて、分記法・売上原価対立法それぞれの前T/B空欄A〜D及び決算整理仕訳を答えなさい（商品の売買はすべて掛け）。',
    materials: [
      {
        id: 'm1',
        heading: '問1 空欄箇所',
        items: [
          { id: 'm1-1', text: '① 分記法の前T/B：商品 [ A ] ／ 商品販売益 [ B ]' },
          { id: 'm1-2', text: '② 売上原価対立法の前T/B：商品 [ C ] ／ 売上原価 [ D ] ／ 売上（記載省略）' },
        ],
      },
      {
        id: 'm2',
        heading: '【資料】商品売買に関する事項（商品有高帳）',
        tables: [
          {
            unitNote: '単位：千円',
            headers: ['日付/取引', '摘要', '受入金額', '払出金額', '残高', '売上金額'],
            rows: [
              ['4/1', '前期繰越', '200,000', '―', '200,000', '―'],
              ['(1)', '仕入', '1,235,000', '―', '1,435,000', '―'],
              ['(2)', '売上', '―', '1,300,000', '135,000', '1,625,000'],
              ['(3)', '仕入', '1,150,000', '―', '1,285,000', '―'],
              ['(4)', '仕入', '856,000', '―', '2,141,000', '―'],
              ['(5)', '売上', '―', '2,000,000', '141,000', '2,500,000'],
            ],
          },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '問1 前T/Bの金額',
        unitNote: '単位：千円',
        items: [
          { id: 'a', prompt: 'A（分記法・商品）', suffix: '千円', answer: '141000' },
          { id: 'b', prompt: 'B（分記法・商品販売益）', suffix: '千円', answer: '825000' },
          { id: 'c', prompt: 'C（対立法・商品）', suffix: '千円', answer: '141000' },
          { id: 'd', prompt: 'D（対立法・売上原価）', suffix: '千円', answer: '3300000' },
        ],
      },
      {
        kind: 'journal',
        title: '問2 決算整理仕訳（不要なら「仕訳不要」）',
        unitNote: '単位：千円',
        rows: [
          { id: 'j1', label: '① 分記法', debitAccAnswer: '仕訳不要', debitAmtAnswer: '', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j2', label: '② 売上原価対立法', debitAccAnswer: '仕訳不要', debitAmtAnswer: '', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: 'A・C（商品＝期末残高）', value: '141,000千円' },
        { label: 'B（商品販売益）', value: '825,000千円' },
        { label: 'D（売上原価）', value: '3,300,000千円' },
        { label: '問2 決算整理仕訳', value: '①②ともに「仕訳不要」' },
      ],
      steps: [
        {
          title: '払出金額の合計＝売上原価',
          formula: '1,300,000 + 2,000,000 = 3,300,000千円（＝D）',
          detail: '商品有高帳の「払出金額」は原価で記帳されている。最終残高141,000千円が期末商品（＝A・C）。',
        },
        {
          title: '売上合計と商品販売益',
          formula: '売上合計 = 1,625,000 + 2,500,000 = 4,125,000千円 ／ 商品販売益 B = 4,125,000 − 3,300,000 = 825,000千円',
          detail: '分記法も対立法も払出都度記帳しているため決算整理仕訳不要。',
        },
      ],
      tacPoint: '商品有高帳の「残高欄＝期末商品」「払出欄合計＝売上原価」を瞬時に読み取る。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '商品有高帳の最後の行「残高 141,000」がそのまま期末商品棚卸高！三分法なら決算整理しないと商品残高が出ないが、分記法・対立法は常に残高141,000が商品勘定に残っている。',
      ],
      commonTraps: ['受入金額(期首含む3,441,000)をそのまま仕入と混同するミス。'],
      guideTopicIds: ['ch3-1', 'ch3-2'],
      companionIds: ['bk-wb-ch3-1'],
    },
  },
  {
    id: 'bk-wb-ch3-3',
    kind: 'workbook',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '問題 3-3',
    title: '総記法',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 8,
    pageRef: '問題集 p.7 / 解答 p.60-61 / 答案 p.7',
    promptLead: '下記の【資料】に基づいて、商品販売益及び期首商品棚卸高の金額を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料1】決算整理前残高試算表',
        tables: [
          {
            unitNote: '単位：円',
            headers: ['借方科目', '金額', '貸方科目', '金額'],
            rows: [['', '', '商品', '11,400']],
          },
        ],
      },
      {
        id: 'm2',
        heading: '【資料2】決算整理事項等',
        items: [
          { id: 'm2-1', text: '1 当期商品仕入高は60,000円である。' },
          { id: 'm2-2', text: '2 期末商品棚卸高は7,320円である。' },
          { id: 'm2-3', text: '3 当期の売上利益率は25%である。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'profit', prompt: '商品販売益', suffix: '円', answer: '18720' },
          { id: 'beg', prompt: '期首商品棚卸高', suffix: '円', answer: '3480' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '商品販売益', value: '18,720円' },
        { label: '期首商品棚卸高', value: '3,480円' },
      ],
      journals: [
        {
          subLabel: '決算整理仕訳（参考）',
          lines: [{ debitAcc: '商品', debitAmt: '18,720', creditAcc: '商品販売益', creditAmt: '18,720' }],
        },
      ],
      steps: [
        {
          title: '1. 前T/Bが貸方残高のときの商品販売益',
          formula: '商品販売益 = 期末棚卸高 7,320 + 前T/B商品(貸方) 11,400 = 18,720円',
          detail: '商品勘定T字：借方に「期首＋当期仕入」、貸方に「売上高」が入る。つまり「売上高 − (期首＋仕入) ＝ 前T/B貸方11,400」。ここに期末7,320を加えると「売上＋期末−期首−仕入＝商品販売益」！',
        },
        {
          title: '2. 売上利益率25%から売上高→期首商品を逆算',
          formula: '売上高 = 18,720 ÷ 0.25 = 74,880円 ／ 期首 = 74,880 + 7,320 − 60,000 − 18,720 = 3,480円',
          detail: '商品T字の借方合計（期首＋仕入60,000＋販売益18,720）＝貸方合計（売上74,880＋期末7,320＝82,200）。よって期首＝82,200−78,720＝3,480円！',
        },
      ],
      diagrams: [
        {
          title: '総記法 商品T字勘定（単位：円）',
          content: '         商    品\n──────────┬──────────\n期首  (3,480) │ 売上  74,880\n仕入  60,000  │\n販売益 18,720 │ 期末   7,320\n合計  82,200  │ 合計  82,200',
        },
      ],
      tacPoint: '総記法は商品勘定の貸方に「売価」がそのまま入るため、前T/B商品≠期末商品！必ずT字を書く。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級でも2級でも出題が減った「総記法」だが、税理士簿記論では推定問題の定番！',
        '覚え方：総記法の「商品」T字は、借方が【期首・仕入・販売益】、貸方が【売上・期末】。貸方に売価が混じるのが特徴！',
      ],
      commonTraps: ['11,400円から7,320円を引いて4,080円にしてしまう符号ミス（貸方残高のときは足す！）。'],
      guideTopicIds: ['ch3-3'],
      companionIds: ['bk-ex-ch3-3', 'bk-ex-ch3-4'],
    },
  },
];
