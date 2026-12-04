import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_WB_CH6_7: BookkeepingCalcDetail[] = [
  // =========================================================================
  // Chapter 6: 収益認識基準 2 (問1〜問8)
  // =========================================================================
  {
    id: 'bk-wb-ch6-1',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-1',
    title: '収益認識基準（数量値引きの見積り）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.17 / 解答 p.96-98 / 答案 p.18',
    promptLead: '下記の【資料】に基づいて、答案用紙に示した各時点の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】取引経緯（乙社・3月決算）',
        items: [
          { id: 'm1-1', text: '1 製品A（@250円/個）を販売する契約をX1年4月1日に締結。X2年3月31日までに3,000個超を購入する場合、価格を遡及的に@200円/個に減額する。' },
          { id: 'm1-2', text: '2 X1/6/30（1Q）：製品A 400個を掛け販売。3,000個を超えないと判断。3 著しい減額が生じない可能性が高いと判断。' },
          { id: 'm1-3', text: '4 X1/9/30（2Q）：追加1,500個を掛け販売。他社企業買収により年間3,000個を超えると見積り変更（@200円へ遡及減額が必要と判断）。' },
          { id: 'm1-4', text: '5 X1/12/31（3Q）：製品A 600個を掛け販売。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各四半期末の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) X1/6/30', debitAccAnswer: '売掛金', debitAmtAnswer: '100000', creditAccAnswer: '売上', creditAmtAnswer: '100000' },
          { id: 'j2', label: '(2) X1/9/30', debitAccAnswer: '売掛金', debitAmtAnswer: '375000', creditAccAnswer: '売上/返金負債', creditAmtAnswer: '280000/95000', rowHint: '貸方：売上 280,000 / 返金負債 95,000' },
          { id: 'j3', label: '(3) X1/12/31', debitAccAnswer: '売掛金', debitAmtAnswer: '150000', creditAccAnswer: '売上/返金負債', creditAmtAnswer: '120000/30000', rowHint: '貸方：売上 120,000 / 返金負債 30,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 1Q', value: '売掛金 100,000 ／ 売上 100,000' },
        { label: '(2) 2Q', value: '売掛金 375,000 ／ 売上 280,000・返金負債 95,000' },
        { label: '(3) 3Q', value: '売掛金 150,000 ／ 売上 120,000・返金負債 30,000' },
      ],
      steps: [
        {
          title: '2Qが最大の山場！新規分(75,000)＋1Q既販分(20,000)＝返金負債95,000',
          formula: '新規1,500個×@200＝売上300,000、差額1,500×@50＝返金負債75,000。さらに1Qの400個も遡及値下げになるため（借）売上20,000／（貸）返金負債20,000を合算→売上280,000・返金負債95,000！',
          detail: '売掛金は常に請求額(@250)で計上し、将来返金する見込額(@50)を「返金負債」にプールする。',
        },
      ],
      tacPoint: '取引価格の見積りが変わったら、過去の充足済み履行義務(1Qの400個)に配分されていた収益もその期に一括修正する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「売上を取り消すとき、売掛金(@250)を減らさないの？」→ まだ3,000個に達する前は顧客への債権は@250の権利のまま！だから借方は売掛金375,000(@250)で、値引予定分を負債「返金負債」で管理する。',
      ],
      commonTraps: ['2Qで1Q販売400個分の調整(20,000円)を忘れて売上300,000・返金負債75,000としてしまうミス。'],
      guideTopicIds: ['ch6-1'],
      companionIds: ['bk-ex-ch6-1'],
    },
  },
  {
    id: 'bk-wb-ch6-2',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-2',
    title: '返品権付の販売',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.17 / 解答 p.99-100 / 答案 p.19',
    promptLead: '返品権付で販売(総額計上済)したA品に関する決算日の訂正仕訳を示しなさい（三分法を採用）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: 'A品（売価 3,000円/個、原価 2,000円/個）を200個掛け販売し、販売総額600,000円で売上に計上済。' },
          { id: 'm1-2', text: '決算日に返品を10個と見積もった。予想される返品高は帳簿上控除的評価勘定で処理し、当社は三分法を採用している。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '訂正仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①売価側', prefilledDebitAmt: '30000', prefilledCreditAmt: '30000', debitAccAnswer: '売上', debitAmtAnswer: '30000', creditAccAnswer: '返金負債', creditAmtAnswer: '30000' },
          { id: 'j2', label: '②原価側', debitAccAnswer: '返品資産', debitAmtAnswer: '20000', creditAccAnswer: '仕入', creditAmtAnswer: '20000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '① 収益の修正', value: '売上 30,000 ／ 返金負債 30,000（@3,000 × 10個）' },
        { label: '② 原価の修正（三分法）', value: '返品資産 20,000 ／ 仕入 20,000（@2,000 × 10個）' },
      ],
      steps: [
        {
          title: '三分法 vs 売上原価対立法の勘定科目に注意！',
          detail: '三分法では当期仕入原価が「仕入」勘定に入っているため、返品見込10個分の原価20,000円を売上原価から抜くため貸方は「仕入」を使う（「商品」ではない！）。',
        },
      ],
      tacPoint: '問題文の「三分法を採用している」から、返品資産の相手勘定が「仕入」になることを素早く判定する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '返品権付き販売は「①売上(売価)を返金負債に逃がす」「②返品資産(原価)を資産計上し、売上原価(三分法は仕入・対立法は売上原価)を減らす」の2本立て！',
      ],
      commonTraps: ['三分法なのに貸方を「商品」や「売上原価」にしてしまうミス。'],
      guideTopicIds: ['ch6-1'],
      companionIds: ['bk-ex-ch6-2', 'bk-wb-ch6-5'],
    },
  },
  {
    id: 'bk-wb-ch6-3',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-3',
    title: '重要な金融要素(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.18 / 解答 p.100-101 / 答案 p.19',
    promptLead: '下記の【資料】に基づいて、解答欄の各時点の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 X1/4/1：商品10,000円（現金販売価格 9,070円、利息相当額 930円）の掛け販売契約を締結し引き渡した。決済はX3/3/31に10,000円現金払い。' },
          { id: 'm1-2', text: '2 重要な金融要素（信用供与の重要な便益）が含まれると認められる（債権金額から利息を控除して売掛金を計上する原則処理）。' },
          { id: 'm1-3', text: '3 X2/3/31：利息相当額 455円を対価の調整として行った。' },
          { id: 'm1-4', text: '4 X2/10/31：売掛金が早期決済され、対価の2%（10,000×2%＝200円）の売上割引を行った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各時点の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) X1/4/1', debitAccAnswer: '売掛金', debitAmtAnswer: '9070', creditAccAnswer: '売上', creditAmtAnswer: '9070' },
          { id: 'j2', label: '(2) X2/3/31', debitAccAnswer: '売掛金', debitAmtAnswer: '455', creditAccAnswer: '受取利息', creditAmtAnswer: '455' },
          { id: 'j3a', label: '(3) X2/10/31利息', debitAccAnswer: '売掛金', debitAmtAnswer: '275', creditAccAnswer: '受取利息', creditAmtAnswer: '275' },
          { id: 'j3b', label: '(3) X2/10/31回収', debitAccAnswer: '現金', debitAmtAnswer: '9800', creditAccAnswer: '売掛金', creditAmtAnswer: '9800' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) X1/4/1', value: '売掛金 9,070 ／ 売上 9,070' },
        { label: '(2) X2/3/31', value: '売掛金 455 ／ 受取利息 455' },
        { label: '(3) X2/10/31', value: '売掛金 275 ／ 受取利息 275、現金 9,800 ／ 売掛金 9,800' },
      ],
      steps: [
        {
          title: 'X2/10/31（早期決済）の利息調整 275円の計算',
          formula: '2年分の利息 930円 − 1年目 455円 − 早期決済売上割引 200円 ＝ 275円',
          detail: '早期返済されたため「残りの期間の未経過利息相当200円(売上割引)」は発生せず、差し引き275円だけ受取利息として計上すると売掛金が9,070+455+275＝9,800円となり回収現金9,800円と一致する！',
        },
      ],
      tacPoint: '重要な金融要素の原則法では、販売時に現金販売価格(9,070円)で売上・売掛金を立て、時の経過で受取利息を売掛金に加算していく。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '1年超の長期的掛け売りは「実質的に商品売り＋お金の貸し付け」！だから元本9,070円だけを売上にし、2年間の金利930円は「売上」ではなく「受取利息」にする！',
      ],
      commonTraps: ['早期回収時に「売上割引200円」を仕訳してしまい、2年目の受取利息を475円にしてしまうミス。'],
      guideTopicIds: ['ch6-2'],
      companionIds: ['bk-ex-ch6-3', 'bk-wb-ch6-4'],
    },
  },
  {
    id: 'bk-wb-ch6-4',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-4',
    title: '重要な金融要素(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 7,
    pageRef: '問題集 p.18 / 解答 p.102-103 / 答案 p.20',
    promptLead: '商品（現金販売価格980円、掛売上高1,000円）を掛けで売り上げた場合の①〜③の仕訳を完成させなさい（評価勘定「利息未決算」を使用）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】条件',
        items: [
          { id: 'm1-1', text: '掛売上の金利は重要な金融要素。債権管理のため売掛金は債権金額(1,000円)で計上し、未経過利息部分は評価勘定「利息未決算」を用いる。' },
          { id: 'm1-2', text: '① 販売時 ② 回収期日に掛代金回収時 ③ 回収期日より早く回収したとき（金利10円を減額する）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '①〜③ 仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①販売時', prefilledDebitAcc: '売掛金', prefilledCreditAcc: '売上/利息未決算', debitAccAnswer: '売掛金', debitAmtAnswer: '1000', creditAccAnswer: '売上/利息未決算', creditAmtAnswer: '980/20', rowHint: '売掛金 1,000 / 売上 980・利息未決算 20' },
          { id: 'j2', label: '②回収時', prefilledDebitAcc: '利息未決算/現金', prefilledCreditAcc: '受取利息/売掛金', debitAccAnswer: '利息未決算/現金', debitAmtAnswer: '20/1000', creditAccAnswer: '受取利息/売掛金', creditAmtAnswer: '20/1000', rowHint: '利息未決算 20・現金 1,000 / 受取利息 20・売掛金 1,000' },
          { id: 'j3', label: '③早期回収', prefilledDebitAcc: '利息未決算/現金', prefilledCreditAcc: '受取利息/売掛金', debitAccAnswer: '利息未決算/現金', debitAmtAnswer: '20/990', creditAccAnswer: '受取利息/売掛金', creditAmtAnswer: '10/1000', rowHint: '利息未決算 20・現金 990 / 受取利息 10・売掛金 1,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '① 販売時', value: '売掛金 1,000 ／ 売上 980・利息未決算 20' },
        { label: '② 回収時', value: '利息未決算 20・現金 1,000 ／ 受取利息 20・売掛金 1,000' },
        { label: '③ 早期回収', value: '利息未決算 20・現金 990 ／ 受取利息 10・売掛金 1,000' },
      ],
      steps: [
        {
          title: '評価勘定「利息未決算」の働き',
          detail: '売掛金を名目額1,000円で管理したい場合に使う対照・評価勘定（売掛金のマイナス項目）。回収時は未発生金利10円を減額した上で、利息未決算20円を全額取り崩す！',
        },
      ],
      tacPoint: '「利息未決算」方式では、販売時は満額で売掛金を立てて利息を「利息未決算」に置き、回収時に残高ゼロに消す。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '問題6-3（控除方式：売掛金9,070）と問題6-4（評価勘定方式：売掛金1,000＋利息未決算20）の2パターンを比較して完全にマスターしよう！B/S上の純額はどちらも980円（または9,070円）で同じになる。',
      ],
      commonTraps: ['③早期回収で借方の利息未決算を10円しか消さないミス（20円全額取り崩さないと残ってしまう！）。'],
      guideTopicIds: ['ch6-2'],
      companionIds: ['bk-wb-ch6-3', 'bk-wb-ch8-3'],
    },
  },
  {
    id: 'bk-wb-ch6-5',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-5',
    title: '重要な金融要素（容認）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.18 / 解答 p.103-105 / 答案 p.21',
    promptLead: '下記の【資料】に基づいて、各時点の仕訳を示しなさい（売上原価対立法を採用）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 顧客に対し商品（1個売価 3,000円、原価 2,500円）400個を掛け販売（1か月以内未使用は全額返金）。過去実績より350個は返品されないと見込む（50個返品見込）。' },
          { id: 'm1-2', text: '2 上記売掛金のうち商品100個分の売掛金が早期決済されたため2%の売上割引を行い現金回収した。' },
          { id: 'm1-3', text: '3 決済期間が1年以内であるため、重要な金融要素の影響は調整しない（容認処理）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1a', label: '(1)収益', debitAccAnswer: '売掛金', debitAmtAnswer: '1200000', creditAccAnswer: '売上/返金負債', creditAmtAnswer: '1050000/150000', rowHint: '貸方：売上 1,050,000 / 返金負債 150,000' },
          { id: 'j1b', label: '(1)原価', debitAccAnswer: '売上原価/返品資産', debitAmtAnswer: '875000/125000', creditAccAnswer: '商品', creditAmtAnswer: '1000000', rowHint: '借方：売上原価 875,000・返品資産 125,000' },
          { id: 'j2', label: '(2)早期決済', debitAccAnswer: '現金/売上', debitAmtAnswer: '294000/6000', creditAccAnswer: '売掛金', creditAmtAnswer: '300000', rowHint: '借方：現金 294,000・売上 6,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 収益', value: '売掛金 1,200,000 ／ 売上 1,050,000・返金負債 150,000' },
        { label: '(1) 原価（対立法）', value: '売上原価 875,000・返品資産 125,000 ／ 商品 1,000,000' },
        { label: '(2) 早期決済', value: '現金 294,000・売上 6,000 ／ 売掛金 300,000' },
      ],
      steps: [
        {
          title: '売上原価対立法×返品権付販売＋1年以内金融要素容認',
          detail: '1年以内なので販売時は利息控除せず総額1,200,000円で処理。原価は対立法なので「商品 1,000,000」から売上原価(350個分)と返品資産(50個分)に分ける。早期決済の割引6,000円は「売上」減額。',
        },
      ],
      tacPoint: '問題文の「1年以内」「容認」と「売上原価対立法」のキーワードを読み落とさない。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '問題6-2(三分法)では返品資産の相手が「仕入」だったが、本問(売上原価対立法)では商品販売時に「商品」から直接振り替えるため貸方が「商品」になる！',
      ],
      commonTraps: ['1年以内の容認処理なのに金融要素を計算しようとする／売上割引を営業外費用にするミス。'],
      guideTopicIds: ['ch6-2', 'ch6-1'],
      companionIds: ['bk-ex-ch6-4', 'bk-wb-ch6-2'],
    },
  },
  {
    id: 'bk-wb-ch6-6',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-6',
    title: '顧客に支払われる対価（売主が顧客に対価を支払う場合）',
    difficulty: '基礎',
    rank: 'B',
    targetMinutes: 5,
    pageRef: '問題集 p.19 / 解答 p.105-106 / 答案 p.21',
    promptLead: '下記の【資料】に基づいて、X4年4月1日及びX4年4月10日の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '(1) 甲社はチョコ（@250円/個）をX4/4/1〜1年間最低20,000,000円購入する契約を乙社と締結し、取引開始日に陳列棚変更補償として現金200,000円を支払った。' },
          { id: 'm1-2', text: '(2)(3) 別個の財・サービスの対価ではないため、取引価格から減額する（最低購入額20,000,000円に対する割合で販売の都度減額）。' },
          { id: 'm1-3', text: 'X4/4/10：チョコ400個（100,000円）を乙社へ掛け販売した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '各時点の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '① X4/4/1', debitAccAnswer: '前渡金', debitAmtAnswer: '200000', creditAccAnswer: '現金', creditAmtAnswer: '200000' },
          { id: 'j2', label: '② X4/4/10', debitAccAnswer: '売掛金', debitAmtAnswer: '100000', creditAccAnswer: '前渡金/売上', creditAmtAnswer: '1000/99000', rowHint: '貸方：前渡金 1,000 / 売上 99,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '① X4/4/1', value: '前渡金 200,000 ／ 現金 200,000' },
        { label: '② X4/4/10', value: '売掛金 100,000 ／ 前渡金 1,000・売上 99,000' },
      ],
      steps: [
        {
          title: '前払リベート＝「前渡金」を立てて販売の都度売上から相殺',
          formula: '減額率 = 200,000 ÷ 20,000,000 = 1% → 販売100,000 × 1% = 1,000円（前渡金取崩・売上減額）',
          detail: 'スーパー等への陳列棚変更費(リベート)を先に払うときは費用(販売費)ではなく「前渡金」とし、売上計上のつど「売上」を減額する！',
        },
      ],
      tacPoint: '買主から別個の財・サービスを購入するのではなく、実質的な値引きなら支払時に「前渡金」、販売時に売上から減額。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級には無かった論点！売主が顧客に払うリベート・協賛金は「広告宣伝費」ではなく原則として「売上のマイナス」！販売前に先払いするからいったん資産「前渡金」で受け止めるのが超合理的。',
      ],
      commonTraps: ['①X4/4/1の借方を「支払手数料」や「販売促進費」などの費用にしてしまうミス。'],
      guideTopicIds: ['ch6-3'],
      companionIds: ['bk-ex-ch6-5'],
    },
  },
  {
    id: 'bk-wb-ch6-7',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-7',
    title: '取引価格の配分(1)',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.19 / 解答 p.106-107 / 答案 p.22',
    promptLead: '下記の【資料】の取引を会計処理した場合、A社が当期に計上する売上高の金額を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】独立販売価格と引渡済数量',
        tables: [
          {
            headers: ['製品', '独立販売価格', '引渡数量'],
            rows: [
              ['X', '200円', '50個'],
              ['Y', '300円', '30個'],
              ['Z', '200円', '40個'],
            ],
          },
        ],
        items: [
          { id: 'm1-1', text: '2 通常、XとYを組み合わせて400円で販売している（単独計500円から100円値引き）。' },
          { id: 'm1-2', text: '3 X, Y, Z各1個で1セット600円の契約を50セット締結（引渡済は上表）。1セットの値引額100円は製品Xと製品Yの販売のみに係るものである。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '解答欄',
        items: [{ id: 'sales', prompt: '売上高の金額', suffix: '円', answer: '23200' }],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '当期売上高', value: '23,200円（X:8,000 ＋ Y:7,200 ＋ Z:8,000）' }],
      steps: [
        {
          title: '特定の履行義務(XとYのみ)への値引き配分',
          formula: 'X値引 = 100×(200/500) = 40円 → X単価160円。Y値引 = 100×(300/500) = 60円 → Y単価240円。Z単価＝200円(値引なし)。',
          detail: '売上高 = 160×50個(8,000) + 240×30個(7,200) + 200×40個(8,000) = 23,200円。',
        },
      ],
      tacPoint: '値引きがどの製品の組合せから生じているかを読み取り、該当する履行義務だけに比例配分する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        'セット600円だからといってX・Y・Zの全部(計700円)で値引き100円を割らない！「XとYの組み合わせ400円」という証拠があるので、値引き100円はXとYだけで分け合い、Zは定価200円のまま売る！',
      ],
      commonTraps: ['Zも含めた独立価格合計700円で値引100円を按分してしまうミス。'],
      guideTopicIds: ['ch6-4'],
      companionIds: ['bk-ex-ch6-7', 'bk-wb-ch6-8'],
    },
  },
  {
    id: 'bk-wb-ch6-8',
    kind: 'workbook',
    chapter: 6,
    chapterTitle: '収益認識基準 2',
    problemNumber: '問題 6-8',
    title: '取引価格の配分(2)',
    difficulty: '応用',
    rank: 'A',
    targetMinutes: 8,
    pageRef: '問題集 p.20 / 解答 p.107-109 / 答案 p.22',
    promptLead: '下記の【資料】に基づいて、問1（TT社）及び問2（RR社）の製品ごとの売上高を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '問1・問2の条件と独立販売価格',
        tables: [
          {
            unitNote: '単位：円/個',
            headers: ['製品', '製品A', '製品B', '製品C', '製品D', '製品E'],
            rows: [['独立販売価格', '2,000', '2,500', '1,500', '800', '変動(750〜2,000)']],
          },
        ],
        items: [
          { id: 'm1-1', text: '問1 TT社：A,B,C,Dを1セット5,600円×10セット契約。引渡済：A 10個、C 5個、D 4個（Bは未引渡）。A,B,Cの3種セットでは独立計から1,200円値引いている観察可能な証拠がある。' },
          { id: 'm1-2', text: '問2 RR社：B,C,Eを1セット5,000円×8セット契約。引渡済：B 8個、E 6個。A,B,Cのうちいずれか2種の組合せは独立計から400円引き。Eは独立販売価格が大きく変動するため残余アプローチを検討。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'kv_list',
        title: '問1 製品別売上高',
        items: [
          { id: 'q1-a', prompt: '製品A', suffix: '円', answer: '16000' },
          { id: 'q1-c', prompt: '製品C', suffix: '円', answer: '6000' },
          { id: 'q1-d', prompt: '製品D', suffix: '円', answer: '3200' },
        ],
      },
      {
        kind: 'kv_list',
        title: '問2 製品別売上高',
        items: [
          { id: 'q2-b', prompt: '製品B', suffix: '円', answer: '18000' },
          { id: 'q2-e', prompt: '製品E', suffix: '円', answer: '8400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '問1（A, C, D）', value: 'A 16,000円 ／ C 6,000円 ／ D 3,200円' },
        { label: '問2（B, E）', value: 'B 18,000円 ／ E 8,400円（残余アプローチ単価 1,400円）' },
      ],
      steps: [
        {
          title: '問1：A, B, Cに値引1,200円を配分（Dは800円のまま）',
          formula: 'A,B,C独立計 = 2,000+2,500+1,500 = 6,000 → 値引率20% → A 1,600円(×10=16,000)、B 2,000円(未引渡0)、C 1,200円(×5=6,000)、D 800円(×4=3,200)',
          detail: '値引きの配分後に残余アプローチを適用するのがルール！',
        },
        {
          title: '問2：BとCに値引400円を配分してから、残余アプローチでEを算出',
          formula: 'B,C独立計 = 2,500+1,500 = 4,000 → 値引率10% → B 2,250円(×8=18,000)、C 1,350円。残額 E = 5,000 − (2,250+1,350) = 1,400円(750〜2,000の範囲内で合理的！) → 1,400×6=8,400円',
          detail: '先に「観察可能なB・Cへの値引き配分」を済ませ、その残額をEに割り当てる順番が絶対に重要！',
        },
      ],
      tacPoint: '残余アプローチと特定の履行義務への値引配分が組み合わさるときは「先に値引配分→後に残余アプローチ」の順で解く！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「残余アプローチ」＝値段のバラつきが激しくて定価が決められない製品Eについて、セット価格5,000円から他の安定商品(B2,250+C1,350)を引いた残り(1,400円)をEの売価にする技！',
      ],
      commonTraps: ['問2でBを2,500円・Cを1,500円のまま引いてEを1,000円にしてしまうミス（値引配分が先！）。'],
      guideTopicIds: ['ch6-4'],
      companionIds: ['bk-ex-ch6-8', 'bk-wb-ch6-7'],
    },
  },

  // =========================================================================
  // Chapter 7: 収益認識基準 3 (問1〜問5)
  // =========================================================================
  {
    id: 'bk-wb-ch7-1',
    kind: 'workbook',
    chapter: 7,
    chapterTitle: '収益認識基準 3',
    problemNumber: '問題 7-1',
    title: '契約資産',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 5,
    pageRef: '問題集 p.21 / 解答 p.110-111 / 答案 p.23',
    promptLead: '以下の取引について、(1)商品Aの引渡時、(2)商品Bの引渡時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1 X社と商品A及び商品Bを合わせて40,000円で販売する契約を締結。まず商品Aを引き渡すが、Aの対価支払は商品Bの引渡しを条件とする（AB両方引渡し後に支払われる）。' },
          { id: 'm1-2', text: '2 独立販売価格：商品A 25,000円 ／ 商品B 15,000円（計40,000円）。支配移転時にそれぞれ収益認識する。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) A引渡時', debitAccAnswer: '契約資産', debitAmtAnswer: '25000', creditAccAnswer: '売上', creditAmtAnswer: '25000' },
          { id: 'j2', label: '(2) B引渡時', debitAccAnswer: '売掛金', debitAmtAnswer: '40000', creditAccAnswer: '契約資産/売上', creditAmtAnswer: '25000/15000', rowHint: '貸方：契約資産 25,000 / 売上 15,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 商品A引渡時', value: '契約資産 25,000 ／ 売上 25,000' },
        { label: '(2) 商品B引渡時', value: '売掛金 40,000 ／ 契約資産 25,000・売上 15,000' },
      ],
      steps: [
        {
          title: '契約資産 vs 売掛金（無条件の権利かどうか）',
          detail: '商品A引渡時点では「Bを引き渡さなければ請求できない」条件付きなので「売掛金」ではなく「契約資産」。B引渡しで無条件請求権になった瞬間に「売掛金」へ振り替える！',
        },
      ],
      tacPoint: '時の経過以外に支払い条件（別商品の引渡し等）があるときは「契約資産」、無条件なら「売掛金」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '2級では「商品引き渡したら全部『売掛金』」と習うが、税理士簿記論では「まだ他の義務(Bの引渡し)を残しているせいで請求書を出せない段階」を『契約資産』と区別する！',
      ],
      commonTraps: ['(1)の借方を「売掛金 25,000」にしてしまうミス。'],
      guideTopicIds: ['ch7-1'],
      companionIds: ['bk-ex-ch7-1'],
    },
  },
  {
    id: 'bk-wb-ch7-2',
    kind: 'workbook',
    chapter: 7,
    chapterTitle: '収益認識基準 3',
    problemNumber: '問題 7-2',
    title: '本人と代理人（本人の場合）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.21 / 解答 p.111-112 / 答案 p.23',
    promptLead: 'A社が鉄道会社から4,200円で購入した特急券を現金5,000円で顧客に販売した日におけるA社の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】本人判定要素',
        items: [
          { id: 'm1-1', text: '1〜4：A社は特急券を販売できなくても鉄道会社に代金を支払う義務（在庫リスク）を有し、販売価格もA社が自ら決定している。' },
          { id: 'm1-2', text: '5：鉄道サービスのクレーム対応はA社、運行責任は鉄道会社。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '販売日の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '①収益', debitAccAnswer: '現金', debitAmtAnswer: '5000', creditAccAnswer: '営業収益', creditAmtAnswer: '5000' },
          { id: 'j2', label: '②費用', debitAccAnswer: '営業費用', debitAmtAnswer: '4200', creditAccAnswer: '買掛金', creditAmtAnswer: '4200' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '本人＝総額計上', value: '現金 5,000 ／ 営業収益 5,000、営業費用 4,200 ／ 買掛金 4,200' },
      ],
      steps: [
        {
          title: '在庫リスクあり・価格決定権あり → 「本人」＝総額処理',
          detail: '特急券の在庫リスクを負い自ら価格決定しているため、顧客に提供される前に権利を支配している（＝本人）。受取5,000円を総額で「営業収益」、仕入原価4,200円を「営業費用」とする。',
        },
      ],
      tacPoint: '本人＝主たる責任・在庫リスク・価格決定権あり → 収益は「総額」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「本人」なら普段の商品売買と同じ総額処理（5,000円を売上にし、4,200円を費用にする）。問題は「代理人（問題7-3, 7-4）」との違いを見抜けるか！',
      ],
      commonTraps: ['差額800円だけ純額で営業収益にしてしまうミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-ex-ch7-2', 'bk-wb-ch7-3'],
    },
  },
  {
    id: 'bk-wb-ch7-3',
    kind: 'workbook',
    chapter: 7,
    chapterTitle: '収益認識基準 3',
    problemNumber: '問題 7-3',
    title: '本人と代理人（代理人の場合）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 3,
    pageRef: '問題集 p.21-22 / 解答 p.112 / 答案 p.23',
    promptLead: '顧客が百貨店（A社）を通じて製品Xを現金6,000円で購入した日におけるA社の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】代理人判定要素',
        items: [
          { id: 'm1-1', text: '1〜4：A社は百貨店運営。消化仕入契約に基づきB社製品Xの販売価格の15%を手数料として得る。販売価格はB社が決定し、A社に在庫リスクはない。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '購入日の仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '仕訳', debitAccAnswer: '現金', debitAmtAnswer: '6000', creditAccAnswer: '営業収益/買掛金', creditAmtAnswer: '900/5100', rowHint: '貸方：営業収益 900 / 買掛金 5,100' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '代理人＝純額計上', value: '現金 6,000 ／ 営業収益 900・買掛金 5,100' }],
      steps: [
        {
          title: '在庫リスクなし・価格決定権なし → 「代理人」＝純額(手数料)のみ収益',
          formula: '手数料収益 = 6,000 × 15% = 900円 ／ B社への支払義務(買掛金) = 6,000 − 900 = 5,100円',
          detail: '「消化仕入」であっても、所有権・在庫リスクがB社にある場合は「手配するだけ＝代理人」と判定され、手数料900円だけを純額で収益認識する！',
        },
      ],
      tacPoint: '代理人＝収益は「純額（手数料のみ）」。営業費用は立たない！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '百貨店の「消化仕入（売上と同時に仕入れたことにする契約）」は、かつて売上6,000／仕入5,100の総額表示だったが、収益認識基準によって「代理人＝純額900円だけ売上」に激変した超頻出論点！',
      ],
      commonTraps: ['6,000円を営業収益にして5,100円を営業費用にしてしまう旧来の総額ミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-ex-ch7-3', 'bk-wb-ch7-4'],
    },
  },
  {
    id: 'bk-wb-ch7-4',
    kind: 'workbook',
    chapter: 7,
    chapterTitle: '収益認識基準 3',
    problemNumber: '問題 7-4',
    title: '消化仕入（代理人の場合）',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 4,
    pageRef: '問題集 p.22 / 解答 p.113 / 答案 p.24',
    promptLead: '次の【資料】の消化仕入取引を会計処理した場合、X社の仕訳を答えなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '1〜3：小売業X社は仕入先Z社と消化仕入契約を締結（所有権・在庫リスク・価格決定権はZ社にあり、X社は代理人）。販売代金の70%をZ社へ支払う。' },
          { id: 'm1-2', text: '4 X社はX1年6月28日に消化仕入契約の商品Bを150,000円で顧客に現金販売し、同時にZ社への買掛金105,000円（150,000×70%）を計上した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '仕訳', debitAccAnswer: '現金', debitAmtAnswer: '150000', creditAccAnswer: '買掛金/営業収益', creditAmtAnswer: '105000/45000', rowHint: '貸方：買掛金 105,000 / 営業収益 45,000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X社(代理人)の仕訳', value: '現金 150,000 ／ 買掛金 105,000・営業収益 45,000' }],
      steps: [
        {
          title: '純額45,000円（30%分）のみを営業収益に計上',
          formula: '150,000 − 105,000 = 45,000円',
          detail: '問題7-3と全く同じ考え方。問題文から本人か代理人か（所有権・在庫リスク・価格決定権）を確認すること。',
        },
      ],
      tacPoint: '消化仕入であっても、代理人に該当する場合は純額で手数料収入を計上する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '「買掛金 105,000」という単語に釣られて借方に「仕入 105,000」と書きそうになるがグッと我慢！代理人なので仕入(営業費用)は立てず、現金150,000のうち預かり分105,000が買掛金、差額45,000が営業収益になる。',
      ],
      commonTraps: ['借方「仕入 105,000」と「営業収益 150,000」を立ててしまうミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-ex-ch7-4', 'bk-wb-ch7-3'],
    },
  },
  {
    id: 'bk-wb-ch7-5',
    kind: 'workbook',
    chapter: 7,
    chapterTitle: '収益認識基準 3',
    problemNumber: '問題 7-5',
    title: 'ポイント制度',
    difficulty: '基礎',
    rank: 'A',
    targetMinutes: 6,
    pageRef: '問題集 p.22-23 / 解答 p.114-115 / 答案 p.24',
    promptLead: '次の【資料】に基づいて、(1)当社の商品販売時、(2)X1年度末、(3)X2年度末の仕訳を示しなさい（円未満四捨五入）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】自社ポイント制度',
        items: [
          { id: 'm1-1', text: '1〜2：X1年度中に商品80,000円（独立販売価格）を現金販売し、4,000ポイントを付与（1pt=1円値引き）。' },
          { id: 'm1-2', text: '3：販売時点で将来3,200ポイントが使用されると見込み、1ポイント当たり独立販売価格を0.8円と見積もった（4,000pt×0.8円＝3,200円）。' },
          { id: 'm1-3', text: '4：X1年度末までに使用されたポイント＝2,000ポイント。' },
          { id: 'm1-4', text: '5：X2年度末までに使用されたポイント(X2年度分)＝800ポイント（累計2,800pt）。また、X2年度末に使用見込総数を3,600ポイントに変更。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳',
        unitNote: '単位：円',
        rows: [
          { id: 'j1', label: '(1) 販売時', debitAccAnswer: '現金', debitAmtAnswer: '80000', creditAccAnswer: '売上/契約負債', creditAmtAnswer: '76923/3077', rowHint: '貸方：売上 76,923 / 契約負債 3,077' },
          { id: 'j2', label: '(2) X1年度末', debitAccAnswer: '契約負債', debitAmtAnswer: '1923', creditAccAnswer: '売上', creditAmtAnswer: '1923' },
          { id: 'j3', label: '(3) X2年度末', debitAccAnswer: '契約負債', debitAmtAnswer: '470', creditAccAnswer: '売上', creditAmtAnswer: '470' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 販売時', value: '現金 80,000 ／ 売上 76,923・契約負債 3,077' },
        { label: '(2) X1年度末', value: '契約負債 1,923 ／ 売上 1,923' },
        { label: '(3) X2年度末', value: '契約負債 470 ／ 売上 470' },
      ],
      steps: [
        {
          title: '(1) 販売時：商品80,000とポイント3,200の独立販売価格比で配分',
          formula: '商品売上 = 80,000 × (80,000 ÷ 83,200) ＝ 76,923円 ／ 契約負債 = 80,000 × (3,200 ÷ 83,200) ＝ 3,077円',
          detail: '資料の「1ポイント当たり0.8円」はすでに使用可能性(3,200÷4,000=80%)を加味した金額（4,000pt×0.8円＝3,200円）。',
        },
        {
          title: '(2)(3) 各年度末：累計使用割合で累積収益を計算して前期までを引く！',
          formula: 'X1：3,077 × (2,000 ÷ 3,200) = 1,923円。X2：3,077 × (累計2,800 ÷ 変更後3,600) = 2,393円 → 当期分 = 2,393 − 1,923 = 470円！',
          detail: '見積変更があったX2年度は「必ず累積使用数÷新見込総数」で累計売上を出し、前期計上分1,923円を差し引く（プロラタ累積修正法）！',
        },
      ],
      tacPoint: 'ポイントの使用見込総数が変更されたら、当期使用分800だけで割らず、必ず「累計使用数÷変更後見込総数」から累計売上を計算する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '昔あった「ポイント引当金」は現在廃止され、売上の先送り＝『契約負債』になった！',
        '【絶対覚える式】使用ポイント収益 ＝ 契約負債当初額 × (累計使用pt ÷ 最新見込pt) − 前期までの累計収益。これさえ覚えれば見積り変更も怖くない！',
      ],
      commonTraps: ['(3)で800pt÷3,600ptを計算してしまうミス（必ず累計2,800ptを使う！）。'],
      guideTopicIds: ['ch7-3'],
      companionIds: ['bk-ex-ch7-5'],
    },
  },
];
