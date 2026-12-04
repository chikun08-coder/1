import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH2_3: BookkeepingCalcDetail[] = [
  // Chapter 2 Examples (7)
  {
    id: 'bk-ex-ch2-1',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-1',
    title: '原価率と利益率',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.14',
    promptLead: '次の資料に基づいて、当期の利益率と原価率を求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 2,800 ／ 仕入 37,200 ／ 売上 48,500' },
          { id: 'm1-2', text: '期末商品棚卸高は 1,200円である。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'profit-rate', prompt: '利益率', suffix: '%', answer: '20' },
          { id: 'cost-rate', prompt: '原価率', suffix: '%', answer: '80' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '利益率 ／ 原価率', value: '20% ／ 80%' },
      ],
      steps: [
        {
          title: '売上原価を求めて売上で割る',
          formula: '売上原価 = 2,800 + 37,200 − 1,200 = 38,800円 → 原価率 = 38,800 ÷ 48,500 = 0.8 (80%)、利益率 = (48,500−38,800) ÷ 48,500 = 0.2 (20%)',
          detail: '原価率と利益率の分母はどちらも「売価（売上高）」！合計すると必ず1.0（100%）になる。',
        },
      ],
      tacPoint: '原価率＋利益率＝1（100%）。分母が売価であることを押さえる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '3級では「売上総利益＝売上−売上原価」まで。簿記論では比率(原価率80%・利益率20%)から逆に金額を推定させる問題が超定番！',
      ],
      commonTraps: ['分母を売上原価38,800にして利益加算率25%を出してしまうミス。'],
      guideTopicIds: ['ch2-1'],
      companionIds: ['bk-wb-ch2-1', 'bk-wb-ch2-2'],
    },
  },
  {
    id: 'bk-ex-ch2-2',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-2',
    title: '利益加算率',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.15',
    promptLead: '当社は、4,000円で仕入れた商品Aを5,000円で販売している。商品Aの利益加算率を求めなさい。',
    materials: [
      { id: 'm1', heading: '【資料】', items: [{ id: 'm1-1', text: '売上原価 4,000円 ／ 売上 5,000円' }] },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [{ id: 'markup', prompt: '利益加算率', suffix: '%', answer: '25' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '利益加算率', value: '25%' }],
      steps: [
        {
          title: '原価を1(100%)としたときの上乗せ割合',
          formula: '(5,000 − 4,000) ÷ 4,000 = 0.25 (25%)',
          detail: '利益率(1,000÷5,000=20%)と混同しないこと！原価に何%乗せたかが利益加算率。',
        },
      ],
      tacPoint: '利益加算率＝利益÷原価（分母が原価）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['同じ商品(原価4,000・売価5,000)でも「利益率は20%、利益加算率は25%」と数字が変わる！問題文がどちらの言葉を使っているか厳密にチェック。'],
      commonTraps: ['利益1,000を売価5,000で割って20%と答えてしまうミス。'],
      guideTopicIds: ['ch2-1'],
      companionIds: ['bk-wb-ch2-1'],
    },
  },
  {
    id: 'bk-ex-ch2-3',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-3',
    title: '原価率と利益加算率',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.16',
    promptLead: '次の資料に基づいて、(1)原価率80%の場合と(2)利益加算率25%の場合の期末商品棚卸高を求めなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [{ id: 'm1-1', text: '前T/B（単位：円）：繰越商品 45,500 ／ 仕入 348,600 ／ 売上 427,000' }],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [
          { id: 'c1', prompt: '(1) 原価率80%の場合 期末商品棚卸高', suffix: '円', answer: '52500' },
          { id: 'c2', prompt: '(2) 利益加算率25%の場合 期末商品棚卸高', suffix: '円', answer: '52500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '(1)(2) 期末商品棚卸高', value: 'ともに 52,500円' }],
      steps: [
        {
          title: '売上原価を求めて期首＋仕入から引く',
          formula: '(1) 427,000 × 0.8 = 341,600円 ／ (2) 427,000 ÷ 1.25 = 341,600円 → 期末 = 45,500 + 348,600 − 341,600 = 52,500円',
          detail: '原価率80%＝利益加算率25%は同じ状態（原価4：利益1：売価5）。',
        },
      ],
      tacPoint: '「原価率＝売上×率」「利益加算率＝売上÷(1+率)」の使い分け。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「原価の25%増し」のとき、電卓では「427000 ÷ 1.25 =」と叩く。「× 0.75」は絶対NG！'],
      commonTraps: ['(2)で427,000×0.75を計算してしまうミス。'],
      guideTopicIds: ['ch2-1'],
      companionIds: ['bk-wb-ch2-1'],
    },
  },
  {
    id: 'bk-ex-ch2-4',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-4',
    title: '返品等の処理',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.18',
    promptLead: '次の各取引の仕訳を示しなさい（三分法）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 掛けで仕入れた商品のうち 300円を返品した。' },
          { id: 'm1-2', text: '(2) 掛けで売り上げた商品について 210円の返品を受けた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '買掛金', debitAmtAnswer: '300', creditAccAnswer: '仕入', creditAmtAnswer: '300' },
          { id: 'j2', label: '(2)', debitAccAnswer: '売上', debitAmtAnswer: '210', creditAccAnswer: '売掛金', creditAmtAnswer: '210' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 仕入戻し', value: '買掛金 300 ／ 仕入 300' },
        { label: '(2) 売上戻り', value: '売上 210 ／ 売掛金 210' },
      ],
      steps: [{ title: '逆仕訳で取り消す', detail: '値引・割戻も同じように仕入・売上の逆仕訳で取り消す（独立勘定を使う指示がある場合は「仕入戻し」「売上戻り」等）。' }],
      tacPoint: '返品・値引・割戻は、原則として仕入・売上の直接逆仕訳。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級でも学ぶ基本逆仕訳。ただし後の「割引（例題2-5）」と混同しないよう、これはあくまで「品違い・不良・大量購入リベート」の話！'],
      commonTraps: ['仕入割引と混ぜてしまうミス。'],
      guideTopicIds: ['ch2-2'],
      companionIds: ['bk-wb-ch2-3'],
    },
  },
  {
    id: 'bk-ex-ch2-5',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-5',
    title: '割引の処理',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.19',
    promptLead: '次の各取引の仕訳を示しなさい（1年以内決済のため金融要素容認処理）。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 買掛金 500円を現金で支払った。決済期日前の支払いであったため 50円の割引を受けた。' },
          { id: 'm1-2', text: '(2) 売掛金 300円を現金で受け取った。決済期日前の受取りであったため 10円の割引を行った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1)', debitAccAnswer: '買掛金', debitAmtAnswer: '500', creditAccAnswer: '現金/仕入割引', creditAmtAnswer: '450/50', rowHint: '貸方：現金 450 / 仕入割引 50' },
          { id: 'j2', label: '(2)', debitAccAnswer: '現金/売上', debitAmtAnswer: '290/10', creditAccAnswer: '売掛金', creditAmtAnswer: '300', rowHint: '借方：現金 290 / 売上 10' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 仕入割引', value: '買掛金 500 ／ 現金 450・仕入割引 50' },
        { label: '(2) 売上割引', value: '現金 290・売上 10 ／ 売掛金 300' },
      ],
      steps: [{ title: '売上割引は「売上」を減額する', detail: '仕入割引＝営業外収益「仕入割引」。売上割引＝「売上」の直接減額（営業外費用にはしない）。' }],
      tacPoint: '仕入割引と売上割引の処理が非対称（仕入割引は収益勘定、売上割引は売上減額）である点に注意！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「売上割引」という費用勘定は今は使わない！必ず借方「売上」と書く！'],
      commonTraps: ['借方「売上割引 10」と書いてしまう旧基準ミス。'],
      guideTopicIds: ['ch2-2'],
      companionIds: ['bk-wb-ch2-4'],
    },
  },
  {
    id: 'bk-ex-ch2-6',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-6',
    title: '返品等と原価率の関係',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.21-22',
    promptLead: '次の資料に基づいて、当期の原価率を計算しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '前T/B（単位：円）：繰越商品 960 ／ 仕入 9,840 ／ 売上 11,400' },
          { id: 'm1-2', text: '1 期末商品棚卸高 1,200円。 2 仕入勘定から仕入割戻 120円が控除されている。' },
          { id: 'm1-3', text: '3 売上勘定から売上戻り 1,200円、売上値引 240円、売上割戻 360円が控除されている。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [{ id: 'rate', prompt: '当期の原価率', suffix: '%', answer: '80' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '当期の原価率', value: '80%（0.8）' }],
      steps: [
        {
          title: '原価率算定上の売上高＝純売上に「売上値引・売上割戻」を足し戻す！',
          formula: '売上原価 = 960 + 9,840 − 1,200 = 9,600円 ／ 原価率算定上の売上 = 11,400 + 240 + 360 = 12,000円 → 9,600 ÷ 12,000 = 0.8 (80%)',
          detail: '「売上戻り1,200円」は商品自体が帰ってきたので足し戻さない。「値引240・割戻360」は数量変わらず値段だけ下げたので足し戻す！',
        },
      ],
      tacPoint: '「事前原価率＝売上原価÷(総売上−売上戻り)」。純売上が与えられたら値引・割戻を足し戻す！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['仕入割戻120円はすでに前T/B仕入9,840から引かれて「純仕入」になっており、そのまま使ってOK（二重に引かない！）。'],
      commonTraps: ['11,400からさらに120を引いたり、戻り1,200まで足し戻してしまうミス。'],
      guideTopicIds: ['ch2-3'],
      companionIds: ['bk-wb-ch2-5'],
    },
  },
  {
    id: 'bk-ex-ch2-7',
    kind: 'example',
    chapter: 2,
    chapterTitle: '一般商品売買 1',
    problemNumber: '例題 2-7',
    title: '他勘定振替高',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.24-25',
    promptLead: '次の資料に基づいて、①仕入時、②見本品提供時、③決算時の仕訳を示しなさい（三分法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 期首商品棚卸高 19,500円 ／ 2 商品 150,000円を掛け仕入。' },
          { id: 'm1-2', text: '3 2で仕入れた商品のうち 600円を見本品として提供。 ／ 4 期末商品棚卸高 22,500円。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '仕入', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2', label: '②見本品', debitAccAnswer: '見本品費', debitAmtAnswer: '600', creditAccAnswer: '仕入', creditAmtAnswer: '600' },
          { id: 'j3a', label: '③決算①', debitAccAnswer: '仕入', debitAmtAnswer: '19500', creditAccAnswer: '繰越商品', creditAmtAnswer: '19500' },
          { id: 'j3b', label: '③決算②', debitAccAnswer: '繰越商品', debitAmtAnswer: '22500', creditAccAnswer: '仕入', creditAmtAnswer: '22500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '後T/B残高', value: '繰越商品 22,500 ／ 仕入 146,400 ／ 見本品費 600' }],
      steps: [
        {
          title: '仕入勘定から見本品費へ振り替える',
          formula: '19,500 + (150,000 − 600) − 22,500 = 146,400円（売上原価）',
          detail: '三分法では他勘定振替の貸方は必ず「仕入」。',
        },
      ],
      tacPoint: '他勘定振替高が処理済みのとき、前T/Bの仕入(149,400)は「当期総仕入−他勘定振替」になっている。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「見本品として提供した」＝販売以外の減少＝他勘定振替！期中に処理済みなら前T/Bに「見本品費 600」が出ているし、未処理なら決算で仕入から抜く。'],
      commonTraps: ['見本品提供時の貸方を「繰越商品」にしてしまうミス。'],
      guideTopicIds: ['ch2-4'],
      companionIds: ['bk-wb-ch2-6', 'bk-wb-ch2-7'],
    },
  },

  // Chapter 3 Examples (6)
  {
    id: 'bk-ex-ch3-1',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-1',
    title: '分記法',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.29-30',
    promptLead: '次の資料に基づいて、①仕入時、②売上時、③決算時の仕訳を示しなさい（分記法・不要は「仕訳なし」）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 期首商品 19,500円 ／ 2 商品 150,000円を掛け仕入。' },
          { id: 'm1-2', text: '3 商品 183,750円（原価 147,000円）を掛け売上。 ／ 4 期末商品 22,500円。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（分記法）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '商品', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2', label: '②売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '183750', creditAccAnswer: '商品/商品販売益', creditAmtAnswer: '147000/36750', rowHint: '貸方：商品 147,000 / 商品販売益 36,750' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '②売上時', value: '売掛金 183,750 ／ 商品 147,000・商品販売益 36,750（③決算仕訳なし）' }],
      steps: [{ title: '販売のつど利益を分離するから決算整理不要', detail: '前T/Bの「商品」がすでに期末商品棚卸高22,500円、「商品販売益」が36,750円を示す。' }],
      tacPoint: '分記法＝「商品」と「商品販売益」の2勘定。決算整理不要！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['簿記3級の超初期に少し習う分記法。「売るたびに商品減らして利益を出すから、期末に何もするな（仕訳なし）！」と覚える。'],
      commonTraps: ['決算でし・く・り・く・しをしてしまうミス。'],
      guideTopicIds: ['ch3-1'],
      companionIds: ['bk-wb-ch3-1', 'bk-wb-ch3-2'],
    },
  },
  {
    id: 'bk-ex-ch3-2',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-2',
    title: '売上原価対立法',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.32',
    promptLead: '次の資料に基づいて、①仕入時、②売上時、③決算時の仕訳を示しなさい（売上原価対立法・不要は「仕訳なし」）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 期首 19,500円 ／ 2 商品 150,000円を掛け仕入 ／ 3 商品 183,750円（原価 147,000円）を掛け売上 ／ 4 期末 22,500円。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（売上原価対立法）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '商品', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2a', label: '②売上時(売価)', debitAccAnswer: '売掛金', debitAmtAnswer: '183750', creditAccAnswer: '売上', creditAmtAnswer: '183750' },
          { id: 'j2b', label: '②売上時(原価)', debitAccAnswer: '売上原価', debitAmtAnswer: '147000', creditAccAnswer: '商品', creditAmtAnswer: '147000' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '②売上時（2本立て）', value: '売掛金 183,750 / 売上 183,750 ＆ 売上原価 147,000 / 商品 147,000（③決算仕訳なし）' }],
      steps: [{ title: '売上と同時に原価を「商品→売上原価」に振り替えるから決算不要', detail: '結果として「売上 183,750 − 売上原価 147,000 ＝ 36,750（分記法と同額）」、商品残高 22,500円。' }],
      tacPoint: '売上原価対立法＝「商品」「売上」「売上原価」の3勘定。決算整理不要！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['現代のPOSレジ連動会計に一番近いのがこの売上原価対立法。2級の収益認識基準の設問でも頻出！'],
      commonTraps: ['三分法と混同し、仕入時を「仕入」と書いてしまうミス。'],
      guideTopicIds: ['ch3-2'],
      companionIds: ['bk-wb-ch3-1', 'bk-wb-ch3-2'],
    },
  },
  {
    id: 'bk-ex-ch3-3',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-3',
    title: '総記法―貸方残高の場合',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.34-35',
    promptLead: '次の資料に基づいて、①仕入時、②売上時、③決算時の仕訳を示しなさい（総記法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [{ id: 'm1-1', text: '1 期首 19,500円 ／ 2 仕入 150,000円（掛け）／ 3 売上 183,750円（原価 147,000円、掛け）／ 4 期末 22,500円。' }],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（総記法）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '商品', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2', label: '②売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '183750', creditAccAnswer: '商品', creditAmtAnswer: '183750' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '商品', debitAmtAnswer: '36750', creditAccAnswer: '商品販売益', creditAmtAnswer: '36750' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '③決算整理仕訳', value: '商品 36,750 ／ 商品販売益 36,750' }],
      steps: [
        {
          title: '売上時に「売価」のまま商品勘定(貸方)に入れているので、利益36,750だけ借方に足して調整！',
          formula: '183,750 − 147,000 = 36,750円（又は 期末22,500 ＋ 前T/B貸方残14,250 ＝ 36,750円）',
          detail: '前T/B商品の貸方残高 14,250円に期末22,500円を加えることで商品勘定の借方残高が22,500円に正しく修正される。',
        },
      ],
      tacPoint: '貸方残高のとき：商品販売益＝期末商品棚卸高＋前T/B商品（貸方残高）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「仕入＝原価で借方」「売上＝売価で貸方」と1つの箱に原価と売価をごちゃ混ぜに入れるのが総記法！だから期末に「利益の分だけ借方に補充する」と覚えておけばOK。'],
      commonTraps: ['決算仕訳を商品販売益36,750／商品36,750と逆にしてしまうミス。'],
      guideTopicIds: ['ch3-3'],
      companionIds: ['bk-wb-ch3-3', 'bk-ex-ch3-4'],
    },
  },
  {
    id: 'bk-ex-ch3-4',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-4',
    title: '総記法―借方残高の場合',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.36-37',
    promptLead: '次の資料に基づいて、①仕入時、②売上時、③決算時の仕訳を示しなさい（総記法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [{ id: 'm1-1', text: '1 期首 19,500円 ／ 2 仕入 150,000円（掛け）／ 3 売上 120,000円（原価 96,000円、掛け）／ 4 期末 73,500円。' }],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（総記法・借方残高）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '商品', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2', label: '②売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '120000', creditAccAnswer: '商品', creditAmtAnswer: '120000' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '商品', debitAmtAnswer: '24000', creditAccAnswer: '商品販売益', creditAmtAnswer: '24000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '③決算整理仕訳', value: '商品 24,000 ／ 商品販売益 24,000' }],
      steps: [
        {
          title: '前T/Bが借方残高(49,500)でも仕訳の向きは同じ！',
          formula: '120,000 − 96,000 = 24,000円（又は 期末73,500 − 前T/B借方残49,500 ＝ 24,000円）',
          detail: '仕入が多く残っているときは前T/Bが借方残高になる。公式「期末−借方残＝24,000」で求める。',
        },
      ],
      tacPoint: '借方残高のとき：商品販売益＝期末商品棚卸高−前T/B商品（借方残高）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['暗記不要！T字を書いて「左＝期首+仕入+販売益、右＝売上+期末」に当てはめれば借方残でも貸方残でも絶対に間違えない！'],
      commonTraps: ['借方残高49,500を期末73,500に足してしまうミス。'],
      guideTopicIds: ['ch3-3'],
      companionIds: ['bk-wb-ch3-3', 'bk-ex-ch3-3'],
    },
  },
  {
    id: 'bk-ex-ch3-5',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-5',
    title: '返品等の処理（分記法・売上原価対立法・総記法）',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.38-40',
    promptLead: '次の(1)〜(4)について、問1 分記法、問2 売上原価対立法、問3 総記法それぞれの仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '取引資料',
        items: [
          { id: 'm1-1', text: '(1) 掛け仕入商品 600円を返品 ／ (2) 掛け仕入商品について 2,000円の値引' },
          { id: 'm1-2', text: '(3) 掛け売上商品 4,000円（原価 2,800円）が返品 ／ (4) 掛け売上商品について 500円の値引' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1 分記法 / 問2 売上原価対立法 / 問3 総記法 の重要仕訳(3)(4)',
        unitNote: '単位：円',
        rows: [
          { id: 'b1-3', label: '分記法(3)売上返品', debitAccAnswer: '商品/商品販売益', debitAmtAnswer: '2800/1200', creditAccAnswer: '売掛金', creditAmtAnswer: '4000', rowHint: '借方：商品 2,800・商品販売益 1,200' },
          { id: 'b1-4', label: '分記法(4)売上値引', debitAccAnswer: '商品販売益', debitAmtAnswer: '500', creditAccAnswer: '売掛金', creditAmtAnswer: '500' },
          { id: 't2-3a', label: '対立法(3)売価', debitAccAnswer: '売上', debitAmtAnswer: '4000', creditAccAnswer: '売掛金', creditAmtAnswer: '4000' },
          { id: 't2-3b', label: '対立法(3)原価', debitAccAnswer: '商品', debitAmtAnswer: '2800', creditAccAnswer: '売上原価', creditAmtAnswer: '2800' },
          { id: 't2-4', label: '対立法(4)売上値引', debitAccAnswer: '売上', debitAmtAnswer: '500', creditAccAnswer: '売掛金', creditAmtAnswer: '500' },
          { id: 's3-3', label: '総記法(3)売上返品', debitAccAnswer: '商品', debitAmtAnswer: '4000', creditAccAnswer: '売掛金', creditAmtAnswer: '4000' },
          { id: 's3-4', label: '総記法(4)売上値引', debitAccAnswer: '商品', debitAmtAnswer: '500', creditAccAnswer: '売掛金', creditAmtAnswer: '500' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1)(2) 仕入返品・値引', value: '3法すべて「買掛金 ／ 商品」で共通！' },
        { label: '(3) 売上返品（重要）', value: '分記法：商品+販売益 ／ 対立法：売上取消＋商品戻し ／ 総記法：売価4,000で商品！' },
      ],
      steps: [
        {
          title: '各法での「売上時の逆仕訳」をそのまま切る！',
          detail: '分記法の売上値引(4)は商品は動かないので「商品販売益 500」だけを取り消す。総記法は売上時（貸）商品 売価 の逆なので（借）商品 売価(4,000や500)で処理！',
        },
      ],
      tacPoint: '総記法の売上返品・値引は「売価」で商品勘定の借方に戻す点に注意。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['返品＝「販売したときの仕訳をひっくり返す」、値引＝「モノは戻らないので商品勘定(原価)はいじらない（総記法のみ商品＝売価を減らす）」とスッキリ整理！'],
      commonTraps: ['総記法の(3)で原価2,800円を使ってしまうミス（総記法の売上の相手は売価4,000！）。'],
      guideTopicIds: ['ch3-4'],
      companionIds: ['bk-wb-ch3-1'],
    },
  },
  {
    id: 'bk-ex-ch3-6',
    kind: 'example',
    chapter: 3,
    chapterTitle: '一般商品売買 2',
    problemNumber: '例題 3-6',
    title: '二分法',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.41-42',
    promptLead: '次の資料に基づいて、①仕入時、②売上時、③決算時の仕訳を示しなさい（二分法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [{ id: 'm1-1', text: '1 期首 19,500円 ／ 2 仕入 150,000円（掛け）／ 3 売上 183,750円（原価 147,000円、掛け）／ 4 期末 22,500円。' }],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳（二分法）',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①仕入時', debitAccAnswer: '商品', debitAmtAnswer: '150000', creditAccAnswer: '買掛金', creditAmtAnswer: '150000' },
          { id: 'j2', label: '②売上時', debitAccAnswer: '売掛金', debitAmtAnswer: '183750', creditAccAnswer: '売上', creditAmtAnswer: '183750' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '売上原価', debitAmtAnswer: '147000', creditAccAnswer: '商品', creditAmtAnswer: '147000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '③決算整理仕訳', value: '売上原価 147,000 ／ 商品 147,000' }],
      steps: [{ title: '「商品」と「売上」の2勘定＋期末に一括で売上原価へ振替', detail: '三分法の「繰越商品・仕入」を1本の「商品」にまとめ、期末一括で売上原価を出す方法。' }],
      tacPoint: '二分法＝商品勘定と売上勘定。決算整理は（借）売上原価／（貸）商品。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['試験では重要度低だが、前T/Bに「商品」と「売上」だけあって「売上原価」がまだ無いときに「あ、二分法だ！」と気づく教養として知っておこう。'],
      commonTraps: ['売上原価対立法と混同し売上時に原価を切ってしまうミス。'],
      guideTopicIds: ['ch3-4'],
      companionIds: ['bk-ex-ch3-2'],
    },
  },
];
