import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH9: BookkeepingCalcDetail[] = [
  {
    id: 'bk-ex-ch9-1',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-1',
    title: '未着品売買―貨物代表証券受取時',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.185',
    promptLead: '次の取引の仕訳を示しなさい。',
    materials: [
      { id: 'm1', heading: '【取引】', items: [{ id: 'm1-1', text: '商品 7,650円を掛けにより発注し、貨物代表証券を受け取った。' }] },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [{ id: 'j1', label: '証券受取時', debitAccAnswer: '未着品', debitAmtAnswer: '7650', creditAccAnswer: '買掛金', creditAmtAnswer: '7650' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '貨物代表証券受取時', value: '未着品 7,650 ／ 買掛金 7,650' }],
      steps: [{ title: 'まだ手許にない商品は「未着品」勘定', detail: '貨物代表証券（船荷証券など）を受け取った時点で「実質的に仕入れた」ため、手許商品（仕入）と分けて「未着品」（資産）で処理する。' }],
      tacPoint: '証券受取時＝未着品（資産）を増やす。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['手許商品区分法の基本。「倉庫にある分＝仕入・繰越商品」「輸送中で証券だけある分＝未着品」と別管理する！'],
      commonTraps: ['借方を「仕入」にしてしまうミス。'],
      guideTopicIds: ['ch9-1'],
      companionIds: ['bk-ex-ch9-2', 'bk-wb-ch9-1'],
    },
  },
  {
    id: 'bk-ex-ch9-2',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-2',
    title: '未着品売買―現品引取時',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.185',
    promptLead: '次の取引の仕訳を示しなさい。',
    materials: [
      { id: 'm1', heading: '【取引】', items: [{ id: 'm1-1', text: '貨物代表証券のうち 2,100円について商品が到着し、現品を引き取った。' }] },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [{ id: 'j1', label: '現品引取時', debitAccAnswer: '仕入', debitAmtAnswer: '2100', creditAccAnswer: '未着品', creditAmtAnswer: '2100' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '現品引取時', value: '仕入 2,100 ／ 未着品 2,100' }],
      steps: [{ title: '到着したら「未着品」から「仕入」へ振り替える', detail: '手許の一般商品になったため、資産の未着品を減らし仕入勘定へ移す。' }],
      tacPoint: '現品引取＝仕入／未着品。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['前T/Bの「未着品」が何を表しているか（期首未着品＋当期証券受取−引取済）を読む力が総合問題で効く！'],
      commonTraps: ['到着時に「繰越商品／未着品」としてしまうミス（期中引取は必ず「仕入」）。'],
      guideTopicIds: ['ch9-1'],
      companionIds: ['bk-ex-ch9-3', 'bk-wb-ch9-1'],
    },
  },
  {
    id: 'bk-ex-ch9-3',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-3',
    title: '未着品売買―転売時（期末一括法・その都度法）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.187',
    promptLead: '次の取引について、問1（期末一括法）および問2（その都度法）における①転売時と②決算時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [{ id: 'm1-1', text: '貨物代表証券 6,000円を掛けで売り上げた（売価。原価率 0.9）。' }],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1：期末一括法 ／ 問2：その都度法',
        rows: [
          { id: 'q1-1', label: '問1 ①転売時', debitAccAnswer: '売掛金', debitAmtAnswer: '6000', creditAccAnswer: '未着品売上', creditAmtAnswer: '6000' },
          { id: 'q1-2', label: '問1 ②決算時', debitAccAnswer: '仕入', debitAmtAnswer: '5400', creditAccAnswer: '未着品', creditAmtAnswer: '5400' },
          { id: 'q2-1', label: '問2 ①転売(売上)', debitAccAnswer: '売掛金', debitAmtAnswer: '6000', creditAccAnswer: '未着品売上', creditAmtAnswer: '6000' },
          { id: 'q2-2', label: '問2 ①転売(原価)', debitAccAnswer: '仕入', debitAmtAnswer: '5400', creditAccAnswer: '未着品', creditAmtAnswer: '5400' },
          { id: 'q2-3', label: '問2 ②決算時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '未着品売上原価', value: '6,000 × 0.9 ＝ 5,400円（仕入／未着品）' }],
      steps: [{ title: '委託販売と同じ「期末一括法 vs その都度法」の構造', formula: '6,000 × 0.9 ＝ 5,400円', detail: '決算整理後残高試算表ではどちらの方法もまったく同じ金額になる！' }],
      tacPoint: '未着品売上原価の振替先は「仕入」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['Ch.8の「積送品（委託販売）」とまったく同じ構造！未着品→積送品に名前が替わっただけと思えば超シンプル。'],
      commonTraps: ['その都度法なのに決算時にも再度 5,400円を振り替えてしまう二重ミス。'],
      guideTopicIds: ['ch9-1'],
      companionIds: ['bk-wb-ch9-2'],
    },
  },
  {
    id: 'bk-ex-ch9-4',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-4',
    title: '試用販売―試送時（対照勘定法）',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.189',
    promptLead: '対照勘定法（試用未収金・試用仮売上）により、次の取引の仕訳を示しなさい。',
    materials: [
      { id: 'm1', heading: '【取引】', items: [{ id: 'm1-1', text: '試用販売のため商品 1,500円（売価。当期原価率 0.6）を試送した。' }] },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [{ id: 'j1', label: '試送時(売価)', debitAccAnswer: '試用未収金', debitAmtAnswer: '1500', creditAccAnswer: '試用仮売上', creditAmtAnswer: '1500' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '試送時', value: '試用未収金 1,500 ／ 試用仮売上 1,500' }],
      steps: [{ title: '対照勘定は必ず「売価」で備忘記録！', detail: '借方に資産っぽい名前（試用未収金）、貸方に収益っぽい名前（試用仮売上）で「お試し出荷中」をメモする。売上ではない！' }],
      tacPoint: '試送時の対照勘定は原価(900)ではなく「売価(1,500)」で記入！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「仕送った時点で原価を掛ける」は手許商品区分法のルール。対照勘定法は売価で記録する点に最大の注意！'],
      commonTraps: ['対照勘定法なのに 1,500 × 0.6 ＝ 900円 で仕訳してしまうミス。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-ex-ch9-5', 'bk-wb-ch9-3'],
    },
  },
  {
    id: 'bk-ex-ch9-5',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-5',
    title: '試用販売―買取意思表示時（対照勘定法）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.189〜190',
    promptLead: '対照勘定法（試用未収金・試用仮売上）により、次の取引の仕訳を示しなさい。',
    materials: [
      { id: 'm1', heading: '【取引】', items: [{ id: 'm1-1', text: '試送した商品のうち 1,400円（売価。前期分 500円、当期分 900円）について、得意先から買取りの意思表示を受けた。' }] },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '売上計上', debitAccAnswer: '売掛金', debitAmtAnswer: '1400', creditAccAnswer: '試用品売上', creditAmtAnswer: '1400' },
          { id: 'j2', label: '対照勘定消去', debitAccAnswer: '試用仮売上', debitAmtAnswer: '1400', creditAccAnswer: '試用未収金', creditAmtAnswer: '1400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '買取意思表示時', value: '売掛金1,400/試用品売上1,400 ＆ 試用仮売上1,400/試用未収金1,400' }],
      steps: [{ title: '売上計上＋対照勘定の逆仕訳（消去）を2本セットで行う', detail: '前期試送分でも当期試送分でも「売れた」時点で当期の試用品売上にし、メモ（対照勘定）を1,400円消す。' }],
      tacPoint: '買取意思表示があったら「2本仕訳（本売上＋対照勘定消去）」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「試用未収金」と「試用仮売上」はB/SやP/Lには載らないメモ勘定なので、決算期末残高があっても試算表からは除外して考える（ただし期末試用品の計算に超役立つ！）。'],
      commonTraps: ['対照勘定を消し忘れるミス。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-ex-ch9-6', 'bk-wb-ch9-3'],
    },
  },
  {
    id: 'bk-ex-ch9-6',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-6',
    title: '試用販売―決算時（対照勘定法）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.191〜192',
    promptLead: '次の資料に基づいて、決算時の仕訳を示しなさい（対照勘定法）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1. 期首試用品 350円（売価 500円）' },
          { id: 'm1-2', text: '2. 当期に試用販売のため商品 1,500円（売価。当期原価率 0.6）を試送し、試用品 1,400円（売価。前期分 500円、当期分 900円）について買取りの意思表示を受けた。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '決算整理仕訳',
        rows: [
          { id: 'j1', label: '期首振替', debitAccAnswer: '仕入', debitAmtAnswer: '350', creditAccAnswer: '繰越試用品', creditAmtAnswer: '350' },
          { id: 'j2', label: '期末計上', debitAccAnswer: '繰越試用品', debitAmtAnswer: '360', creditAccAnswer: '仕入', creditAmtAnswer: '360' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '期末試用品原価', value: '600円 × 0.6 ＝ 360円' }],
      steps: [
        {
          title: '試用未収金T勘定の残高＝未買取売価 600円 → ×当期原価率0.6＝360円',
          formula: '試用未収金＝前期500＋当期1,500−買取(500+900)＝600円（当期試送分） → 600×0.6＝360円',
          detail: '対照勘定法では期中仕入の中に試送分原価が混ざったままなので、決算で一般の繰越商品と同じく「しーくりくりしー（仕入／繰越試用品、繰越試用品／仕入）」を行う！',
        },
      ],
      tacPoint: '期末試用品原価 ＝ 試用未収金期末残高（売価） × 原価率（前期分・当期分の原価率違いに注意）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['なぜ対照勘定法なのに決算で「しーくりくりしー」ができるの？→期首と当期の試用品はすべて通常仕入に入っているため、手元の繰越商品とは別に「得意先の手元にある未買取在庫」を繰越試用品として抜き出す必要があるから！'],
      commonTraps: ['前期試用品の原価率（350÷500＝0.7）を使って360円ではなく420円を出してしまうミス（残った600円はすべて当期分なので0.6）。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-wb-ch9-3', 'bk-wb-ch9-4'],
    },
  },
  {
    id: 'bk-ex-ch9-7',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-7',
    title: '委託買付（甲社：委託者）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.194',
    promptLead: '委託者である甲社の立場から、(1)〜(3)の各時点の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 当社（甲社）は乙社に商品の買付を委託し、手付金 3,000円を当座預金口座から振り込んだ。' },
          { id: 'm1-2', text: '(2) 船荷証券と買付計算書（商品代金 6,000円、立替諸掛 910円、買付手数料 1,320円、合計 8,230円 − 手付金 3,000円 ＝ 請求金額 5,230円）が送付されてきた。' },
          { id: 'm1-3', text: '(3) 乙社に対する残金 5,230円を当座預金口座から振り込んだ。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '甲社（委託者）の仕訳',
        rows: [
          { id: 'j1', label: '(1) 手付金支払', debitAccAnswer: '委託買付', debitAmtAnswer: '3000', creditAccAnswer: '当座預金', creditAmtAnswer: '3000' },
          { id: 'j2', label: '(2) 証券取得時', debitAccAnswer: '未着品', debitAmtAnswer: '8230', creditAccAnswer: '委託買付', creditAmtAnswer: '8230' },
          { id: 'j3', label: '(3) 残金支払時', debitAccAnswer: '委託買付', debitAmtAnswer: '5230', creditAccAnswer: '当座預金', creditAmtAnswer: '5230' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '取得原価', value: '未着品 8,230円（商品＋諸掛＋手数料すべて原価算入）' }],
      steps: [{ title: '立替諸掛・買付手数料もすべて仕入（未着品）の取得原価に含める', detail: '相手（乙社）との債権債務はすべて「委託買付」勘定で統一。商品より先に船荷証券を受け取ったので借方は「未着品」8,230円！' }],
      tacPoint: '委託買付勘定：借方残→B/S「前渡金」、貸方残→B/S「買掛金」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['手付金だから「前払金」にしたくなるが、買付の相手との精算はすべて「委託買付」一択にまとめるルール！'],
      commonTraps: ['(2)で買付手数料1,320円を「支払手数料」で費用処理し、未着品を6,910円にしてしまうミス。'],
      guideTopicIds: ['ch9-3'],
      companionIds: ['bk-ex-ch9-8', 'bk-wb-ch9-5'],
    },
  },
  {
    id: 'bk-ex-ch9-8',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-8',
    title: '受託買付（乙社：受託者）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.195〜196',
    promptLead: '受託者である乙社の立場から、(1)〜(5)の各時点の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 当社（乙社）は甲社から商品の買付を委託され、手付金 15,000円を現金で受け取った。' },
          { id: 'm1-2', text: '(2) 受託商品を 25,000円で買い付け、代金は当座預金口座から振り込んだ。' },
          { id: 'm1-3', text: '(3) 甲社に受託買付商品を発送し、諸掛 700円を現金で立替払いした。' },
          { id: 'm1-4', text: '(4) 買付計算書（商品25,000＋立替諸掛700＋買付手数料2,450＝合計28,150 − 手付15,000 ＝ 請求13,150）を作成し甲社に送付した。' },
          { id: 'm1-5', text: '(5) 甲社から請求金額 13,150円を現金で受け取った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '乙社（受託者）の仕訳',
        rows: [
          { id: 'j1', label: '(1) 手付金受取', debitAccAnswer: '現金', debitAmtAnswer: '15000', creditAccAnswer: '受託買付', creditAmtAnswer: '15000' },
          { id: 'j2', label: '(2) 商品買付時', debitAccAnswer: '受託買付', debitAmtAnswer: '25000', creditAccAnswer: '当座預金', creditAmtAnswer: '25000' },
          { id: 'j3', label: '(3) 諸掛立替時', debitAccAnswer: '受託買付', debitAmtAnswer: '700', creditAccAnswer: '現金', creditAmtAnswer: '700' },
          { id: 'j4', label: '(4) 計算書送付', debitAccAnswer: '受託買付', debitAmtAnswer: '2450', creditAccAnswer: '受取手数料', creditAmtAnswer: '2450' },
          { id: 'j5', label: '(5) 請求額受領', debitAccAnswer: '現金', debitAmtAnswer: '13150', creditAccAnswer: '受託買付', creditAmtAnswer: '13150' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '乙社の損益', value: '受取手数料 2,450円のみ（受託買付最終残高ゼロ）' }],
      steps: [{ title: '乙社が買い付けた25,000円も「仕入」ではなくすべて「受託買付」', detail: '受託者は代理購入しているだけなので自分の商品（仕入）にしない！利益は手数料2,450円だけ。' }],
      tacPoint: '受託買付勘定：借方残→B/S「立替金」、貸方残→B/S「預り金」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['(2)で「仕入 25,000」にしてしまう人が続出するので要注意！委託者のために立て替えたお金なので全額「受託買付」。'],
      commonTraps: ['(2)を「仕入 25,000 / 当座預金 25,000」にしてしまうミス。'],
      guideTopicIds: ['ch9-3'],
      companionIds: ['bk-wb-ch9-6'],
    },
  },
  {
    id: 'bk-ex-ch9-9',
    kind: 'example',
    chapter: 9,
    chapterTitle: '特殊商品売買 2（未着品・試用販売・委託買付）',
    problemNumber: '例題 9-9',
    title: '試用販売―手許商品区分法（参考）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.197',
    promptLead: '手許商品区分法（期末一括法）により、①試送時、②買取意思表示時、③決算時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1. 期首試用品 350円（売価 500円）' },
          { id: 'm1-2', text: '2. 試用販売のため商品 900円（売価。当期原価率 0.6）を試送した。' },
          { id: 'm1-3', text: '3. 試送した商品のうち 1,400円（売価。前期分 500円、当期分 900円）について買取りの意思表示を受けた（期末未買取なし）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄（手許商品区分法・期末一括法）',
        rows: [
          { id: 'j1', label: '①試送時', debitAccAnswer: '試用品', debitAmtAnswer: '540', creditAccAnswer: '仕入', creditAmtAnswer: '540' },
          { id: 'j2', label: '②買取意思', debitAccAnswer: '売掛金', debitAmtAnswer: '1400', creditAccAnswer: '試用品売上', creditAmtAnswer: '1400' },
          { id: 'j3', label: '③決算時', debitAccAnswer: '仕入', debitAmtAnswer: '890', creditAccAnswer: '試用品', creditAmtAnswer: '890' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '試送時／決算時', value: '試送：試用品540/仕入540 ／ 決算：仕入890/試用品890' }],
      steps: [{ title: '対照勘定法と違い、試送時に「原価」で試用品へ移す', formula: '試送原価＝900×0.6＝540 ／ 決算売上原価＝期首350＋当期540−期末0＝890円', detail: '積送品（委託販売）とまったく同じ手許商品区分法の動きになる。' }],
      tacPoint: '手許商品区分法＝試送時に「原価540」で試用品／仕入。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['対照勘定法（売価で記録）と手許商品区分法（原価で振替）の2パターンを並べて区別できると、もう試用販売は怖くない！'],
      commonTraps: ['①試送時に対照勘定法の癖で売価900円を入れてしまうミス。'],
      guideTopicIds: ['ch9-2'],
      companionIds: ['bk-wb-ch9-4'],
    },
  },
];
