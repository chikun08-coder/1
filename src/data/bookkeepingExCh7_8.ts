import { BookkeepingCalcDetail } from './bookkeepingProfitLossTypes';

export const BOOKKEEPING_EX_CH7_8: BookkeepingCalcDetail[] = [
  // Chapter 7 Examples (7)
  {
    id: 'bk-ex-ch7-1',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-1',
    title: '契約資産',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.135〜136',
    promptLead: '次の取引について、(1)製品Xの引渡時および(2)製品Yの引渡時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社はA社に製品X（独立価格12,000円）と製品Y（独立価格8,000円）を合計20,000円で販売する契約を締結。ただし、製品XとYの「両方を引き渡すこと」が代金請求の条件となっている。' },
          { id: 'm1-2', text: '(1) 製品XをA社に引き渡した。' },
          { id: 'm1-3', text: '(2) 製品YをA社に引き渡し、代金請求の権利が確定した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X引渡時', debitAccAnswer: '契約資産', debitAmtAnswer: '12000', creditAccAnswer: '売上', creditAmtAnswer: '12000' },
          { id: 'j2', label: '(2) Y引渡時', debitAccAnswer: '売掛金', debitAmtAnswer: '20000', creditAccAnswer: '契約資産', creditAmtAnswer: '12000', rowHint: '貸方2行:契約資産12,000／売上8,000' },
          { id: 'j3', label: '(2) Y売上', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '売上', creditAmtAnswer: '8000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) X引渡時', value: '契約資産 12,000 ／ 売上 12,000' },
        { label: '(2) Y引渡時', value: '売掛金 20,000 ／ 契約資産 12,000・売上 8,000' },
      ],
      steps: [
        {
          title: '「単なる時間経過以外」の条件（Yの引渡し）が残っている間は契約資産',
          detail: 'Xを引き渡した段階では履行義務は果たしたので売上12,000は立つが、「Yも渡さないと請求できない」ため売掛金ではなく「契約資産」を使う。Yを引渡して条件を満たした瞬間に契約資産→売掛金へ振り替える。',
        },
      ],
      tacPoint: '「無条件＝売掛金」「他の条件あり＝契約資産」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['2級までの「売上＝相手は必ず売掛金」という固定観念をアップデート。他の製品の引渡完了が支払条件なら最初は「契約資産」！'],
      commonTraps: ['(1)で「売掛金 12,000 / 売上 12,000」にしてしまうミス。'],
      guideTopicIds: ['ch7-1'],
      companionIds: ['bk-wb-ch7-1'],
    },
  },
  {
    id: 'bk-ex-ch7-2',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-2',
    title: '企業が本人に該当する場合',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.138〜139',
    promptLead: '次の取引について、当社の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '旅行会社である当社は、あらかじめ航空会社から航空券を1枚 3,600円（掛け）で買い入れ（売れ残っても返品不可）、顧客への販売価格を自ら決定して 4,000円（現金）で販売した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '当社の仕訳（本人＝総額表示）',
        rows: [
          { id: 'j1', label: '収益計上', debitAccAnswer: '現金', debitAmtAnswer: '4000', creditAccAnswer: '営業収益', creditAmtAnswer: '4000' },
          { id: 'j2', label: '原価計上', debitAccAnswer: '営業費用', debitAmtAnswer: '3600', creditAccAnswer: '買掛金', creditAmtAnswer: '3600' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '本人（総額）', value: '現金4,000/営業収益4,000 ＆ 営業費用3,600/買掛金3,600' }],
      steps: [
        {
          title: '在庫リスク・価格決定権を負っているため「本人」＝総額表示',
          detail: '自ら買い取って在庫リスクを負い値段も決めているため、顧客からの受取総額4,000円を収益、仕入原価3,600円を費用として総額計上する。',
        },
      ],
      tacPoint: '主たる責任・在庫リスク・価格決定権あり → 本人（総額）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['問題文に「営業収益・営業費用」か「売上・仕入」かの勘定指定がないか必ずチェック（本問はサービス業前提で営業収益・営業費用）。'],
      commonTraps: ['差額の400円だけを純額計上してしまうミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-ex-ch7-3', 'bk-wb-ch7-2'],
    },
  },
  {
    id: 'bk-ex-ch7-3',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-3',
    title: '企業が代理人に該当する場合',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.139〜140',
    promptLead: '次の取引について、当社の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社が運営するWebサイト上で、顧客がB社の製品Xを 4,000円で購入した。' },
          { id: 'm1-2', text: '当社は在庫を持たず製品の手配や瑕疵責任も負わず、B社から売買代金の 10%を手数料として受け取る（代金回収はB社が直接行う、当社分はB社に対する売掛金）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '当社の仕訳（代理人＝純額表示）',
        rows: [
          { id: 'j1', label: '手数料のみ', debitAccAnswer: '売掛金', debitAmtAnswer: '400', creditAccAnswer: '営業収益', creditAmtAnswer: '400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '代理人（純額）', value: '売掛金 400 ／ 営業収益 400' }],
      steps: [
        {
          title: '在庫リスクなし・手配のみのため「代理人」＝手数料400円だけ収益',
          formula: '4,000円 × 10% ＝ 400円',
          detail: '他の当事者（B社）が財を提供するよう手配しているだけなので、純額（手数料のみ）を収益計上する。',
        },
      ],
      tacPoint: '代理人＝手数料（純額）のみが収益。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['ECモールやチケット仲介など、自分で在庫リスクを負わない取引は純額表示（400円のみ）になる。'],
      commonTraps: ['4,000円を売上にして3,600円を仕入にしてしまうミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-ex-ch7-4', 'bk-wb-ch7-3'],
    },
  },
  {
    id: 'bk-ex-ch7-4',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-4',
    title: '消化仕入契約',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.141〜142',
    promptLead: '次の取引について、A社（百貨店）の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: 'A社はB社の商品を店舗で販売する契約（売れた分だけ仕入計上し、販売価格もB社が決定、売れ残りは返品＝A社は代理人に該当）を結んでいる。' },
          { id: 'm1-2', text: '顧客にB社商品 10,000円を現金で販売し、B社への支払額は売価の 80%（後日支払うため買掛金）である。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: 'A社（代理人）の販売時仕訳',
        rows: [
          { id: 'j1', label: '純額売上＋預り', debitAccAnswer: '現金', debitAmtAnswer: '10000', creditAccAnswer: '買掛金', creditAmtAnswer: '8000', rowHint: '貸方2行:買掛金8,000／売上2,000' },
          { id: 'j2', label: '手数料(売上)', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '売上', creditAmtAnswer: '2000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '消化仕入（代理人）', value: '現金 10,000 ／ 買掛金 8,000・売上 2,000' }],
      steps: [
        {
          title: '現金は10,000円受け取るが、売上になるのは手数料分2,000円だけ！',
          detail: '昔の百貨店の消化仕入は「売上10,000／仕入8,000」で総額表示できたが、収益認識基準では在庫リスク・価格決定権がB社にあるなら代理人＝純額（売上2,000円、B社へ渡す8,000円は買掛金）となる！',
        },
      ],
      tacPoint: '「現金10,000円をもらったが、8,000円は他人の分」→貸方に買掛金8,000と売上2,000。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['本問は2027年向け簿記論で超頻出の論点！従来通りの総額「売上10,000 / 仕入8,000」にするとアウト。'],
      commonTraps: ['仕入8,000 / 買掛8,000と売上10,000を総額計上してしまうミス。'],
      guideTopicIds: ['ch7-2'],
      companionIds: ['bk-wb-ch7-4'],
    },
  },
  {
    id: 'bk-ex-ch7-5',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-5',
    title: '自社ポイントを付与する場合',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.144〜145',
    promptLead: '次の取引について、(1)X1年度の販売時、(2)X1年度の交換時、(3)X2年度の交換時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度：商品 50,000円を現金販売し、自社ポイント 15,000pt（1pt＝1円相当、将来12,500pt使用見込み＝独立販売価格12,500円、商品の独立販売価格50,000円）を付与した。' },
          { id: 'm1-2', text: '(2) X1年度末までに 5,500ptが使用され、5,500円分の商品と交換された（原価・商品払出仕訳は省略）。' },
          { id: 'm1-3', text: '(3) X2年度中に 6,400ptが使用され、累計使用数は 11,900ptとなった。なおX2年度に見積使用ポイント数を 14,000ptに見直した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) X1販売', debitAccAnswer: '現金', debitAmtAnswer: '50000', creditAccAnswer: '売上', creditAmtAnswer: '40000', rowHint: '貸方2行:売上40,000／契約負債10,000' },
          { id: 'j2', label: '(1) ポイント', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '契約負債', creditAmtAnswer: '10000' },
          { id: 'j3', label: '(2) X1使用', debitAccAnswer: '契約負債', debitAmtAnswer: '4400', creditAccAnswer: '売上', creditAmtAnswer: '4400' },
          { id: 'j4', label: '(3) X2使用', debitAccAnswer: '契約負債', debitAmtAnswer: '4100', creditAccAnswer: '売上', creditAmtAnswer: '4100' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '(1) 販売時', value: '現金50,000 ／ 売上40,000・契約負債10,000' },
        { label: '(2) X1／(3) X2', value: 'X1：4,400円 ／ X2：4,100円' },
      ],
      steps: [
        {
          title: '① 独立販売価格の比（50,000 : 12,500 ＝ 4 : 1）で50,000円を配分',
          formula: '商品＝50,000 × 50,000÷62,500 ＝ 40,000円 ／ ポイント(契約負債)＝50,000 × 12,500÷62,500 ＝ 10,000円',
          detail: '12,500ptを「見込使用数」として独立価格に使うのがコツ（15,000ptではない！）。',
        },
        {
          title: '② 使用実績に応じて契約負債を取り崩す（見積変更時は累計計算！）',
          formula: 'X1：10,000 × (5,500 ÷ 12,500) ＝ 4,400円\nX2：10,000 × (11,900 ÷ 14,000) − 4,400 ＝ 8,500 − 4,400 ＝ 4,100円',
          detail: 'X2は必ず「累計11,900 ÷ 新見込14,000」で累計額8,500を出してから、前期認識済4,400を引く！',
        },
      ],
      tacPoint: '見積変更があるときは「累計額 − 過年度累計額」＝当期戻入額（工事進行基準と同じ思考！）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: [
        '昔あった「ポイント引当金（費用計上）」は廃止され、現在は「ポイントも商品のひとつ（別の履行義務）とみなして売上を2つに分ける」処理になった！',
      ],
      commonTraps: ['(1)で15,000ptを使って65,000円で按分してしまうミス、(3)で6,400÷14,000をそのまま掛けてしまうミス。'],
      guideTopicIds: ['ch7-3'],
      companionIds: ['bk-wb-ch7-5'],
    },
  },
  {
    id: 'bk-ex-ch7-6',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-6',
    title: '他社ポイントを付与する場合',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.146〜147',
    promptLead: '次の取引について、当社の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '当社は商品 10,000円を現金で販売し、B社が運営する共通ポイント 100pt（1pt＝1円をB社へ支払う義務あり）を付与した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '販売時の仕訳',
        rows: [
          { id: 'j1', label: '売上＋B社未払', debitAccAnswer: '現金', debitAmtAnswer: '10000', creditAccAnswer: '売上', creditAmtAnswer: '9900', rowHint: '貸方2行:売上9,900／未払金100' },
          { id: 'j2', label: 'B社分未払金', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '未払金', creditAmtAnswer: '100' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '他社ポイント', value: '現金 10,000 ／ 売上 9,900・未払金 100' }],
      steps: [
        {
          title: '自社ポイント＝契約負債（後で自社売上）、他社ポイント＝未払金（第三者のために回収）',
          detail: 'B社への支払100円は第三者（B社）のために回収する額なので、自社売上から差し引いて「未払金」で処理し、按分計算は不要！',
        },
      ],
      tacPoint: '自社pt→独立価格で按分して「契約負債」、他社pt→100円そのまま引いて「未払金」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['自社ptと他社pt（楽天やVポイント等）の決定的な違い：他社ptは後から自社の売上には戻ってこないため契約負債ではなく「未払金」！'],
      commonTraps: ['他社ptなのに10,000 : 100で按分したり、契約負債にしてしまうミス。'],
      guideTopicIds: ['ch7-3'],
      companionIds: ['bk-wb-ch7-5'],
    },
  },
  {
    id: 'bk-ex-ch7-7',
    kind: 'example',
    chapter: 7,
    chapterTitle: '契約資産・契約負債・本人と代理人',
    problemNumber: '例題 7-7',
    title: '商品券等（非行使部分の処理）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.148〜149',
    promptLead: '次の取引について、(1)X1年度の商品券発行時および(2)X1年度末の商品券利用時の仕訳を示しなさい（単位：千円）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) X1年度中に商品券（額面 100千円）を発行し、現金預金 100千円を受け取った。過去の実績から、商品券の 10%（10千円）は権利行使されない（使われない）と見込まれる。' },
          { id: 'm1-2', text: '(2) X1年度において、額面 27千円分の商品券が利用された。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄（単位：千円）',
        rows: [
          { id: 'j1', label: '(1) 発行時', debitAccAnswer: '現金預金', debitAmtAnswer: '100', creditAccAnswer: '契約負債', creditAmtAnswer: '100' },
          { id: 'j2', label: '(2) 利用分', debitAccAnswer: '契約負債', debitAmtAnswer: '27', creditAccAnswer: '売上', creditAmtAnswer: '27' },
          { id: 'j3', label: '(2) 非行使比例', debitAccAnswer: '契約負債', debitAmtAnswer: '3', creditAccAnswer: '売上', creditAmtAnswer: '3' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: 'X1年度合計売上', value: '30千円（利用27＋非行使比例3）' }],
      steps: [
        {
          title: '非行使見込額10千円を、行使予定額90千円（100−10）の行使進捗で収益化',
          formula: '非行使部分の認識額 ＝ 10千円 × (27千円 ÷ 90千円) ＝ 3千円 → 合計 27＋3 ＝ 30千円（契約負債残 70千円）',
          detail: '分母は発行額100ではなく「使われる見込みの90」である点に超注意！',
        },
      ],
      tacPoint: '非行使収益 ＝ 非行使見込総額 × (実際利用額 ÷ 行使見込総額)。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['3級では「商品券＝使うまでずっと負債、失効したら雑益」だったが、簿記論では「どうせ1割は使われない」なら、他の人の利用ペース（27/90＝30%）に合わせて売上にしていく！'],
      commonTraps: ['分母を100千円にして「10 × 27/100 ＝ 2.7」にしてしまうミス。'],
      guideTopicIds: ['ch7-3'],
      companionIds: [],
    },
  },
  // Chapter 8 Examples (7)
  {
    id: 'bk-ex-ch8-1',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-1',
    title: '割賦販売―販売基準',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.157',
    promptLead: '次の取引の仕訳を示しなさい（勘定科目は割賦売掛金・割賦売上を用いる）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 商品 900円を割賦販売契約により引き渡した。' },
          { id: 'm1-2', text: '(2) 上記の割賦代金のうち 400円を現金で回収した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) 引渡時', debitAccAnswer: '割賦売掛金', debitAmtAnswer: '900', creditAccAnswer: '割賦売上', creditAmtAnswer: '900' },
          { id: 'j2', label: '(2) 回収時', debitAccAnswer: '現金', debitAmtAnswer: '400', creditAccAnswer: '割賦売掛金', creditAmtAnswer: '400' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '基本処理', value: '引渡時に全額を割賦売上で計上（重要な金融要素なしの場合）' }],
      steps: [
        {
          title: '収益認識基準により、割賦販売も引渡時に販売基準で収益認識するのが原則',
          detail: 'かつての「回収基準」「回収期限到来基準」は廃止され、通常の掛販売と同じように引渡時に収益を計上する。',
        },
      ],
      tacPoint: '割賦＝販売基準が原則（利息相当が大きい場合のみ金融要素を区分）。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['昔の2級で出ていた「未実現利益繰延法（対照勘定・未実現利益控除）」はすでに廃止されているため安心！引渡時に全額売上。'],
      commonTraps: ['回収額400円だけ売上計上してしまう昔の回収基準との混同。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-wb-ch8-1'],
    },
  },
  {
    id: 'bk-ex-ch8-2',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-2',
    title: '掛けによる商品販売（重要な金融要素）',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.158〜159',
    promptLead: '次の取引について、(1)原則処理（利息区分）および(2)容認処理による①〜③の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '① 商品（現金販売価格 980円、掛売価 1,000円）を掛けで販売した。' },
          { id: 'm1-2', text: '② 支払期日に現金 1,000円を回収した。' },
          { id: 'm1-3', text: '③ （②の代わりに）期日前に早期回収したため、未経過利息 10円を割引（免除）し、現金 990円を受け取った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '(1) 原則処理 ／ (2) 容認処理',
        rows: [
          { id: 'p1', label: '原則①販売', debitAccAnswer: '売掛金', debitAmtAnswer: '980', creditAccAnswer: '売上', creditAmtAnswer: '980' },
          { id: 'p2', label: '原則②利息', debitAccAnswer: '売掛金', debitAmtAnswer: '20', creditAccAnswer: '受取利息', creditAmtAnswer: '20' },
          { id: 'p3', label: '原則②回収', debitAccAnswer: '現金', debitAmtAnswer: '1000', creditAccAnswer: '売掛金', creditAmtAnswer: '1000' },
          { id: 'p4', label: '原則③利息', debitAccAnswer: '売掛金', debitAmtAnswer: '10', creditAccAnswer: '受取利息', creditAmtAnswer: '10' },
          { id: 'p5', label: '原則③回収', debitAccAnswer: '現金', debitAmtAnswer: '990', creditAccAnswer: '売掛金', creditAmtAnswer: '990' },
          { id: 'y1', label: '容認①販売', debitAccAnswer: '売掛金', debitAmtAnswer: '1000', creditAccAnswer: '売上', creditAmtAnswer: '1000' },
          { id: 'y2', label: '容認②回収', debitAccAnswer: '現金', debitAmtAnswer: '1000', creditAccAnswer: '売掛金', creditAmtAnswer: '1000' },
          { id: 'y3', label: '容認③早期', debitAccAnswer: '現金', debitAmtAnswer: '990', creditAccAnswer: '売掛金', creditAmtAnswer: '1000', rowHint: '借方2行:現金990・売上10' },
          { id: 'y4', label: '容認③減額', debitAccAnswer: '売上', debitAmtAnswer: '10', creditAccAnswer: '', creditAmtAnswer: '' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '原則処理', value: '980円で売上、満期なら利息20／早期なら利息10' },
        { label: '容認処理', value: '1,000円で売上、早期割引10は「売上」を減額' },
      ],
      steps: [
        {
          title: '原則と容認で同じ現金990円回収でも損益の内訳が変わる',
          detail: '原則：売上980＋受取利息10＝純額990。容認：売上(1,000−10)＝990。',
        },
      ],
      tacPoint: 'Ch.6で学んだ金融要素を掛販売の復習として定着させる。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['問題文に「重要な金融要素を考慮する（原則）」か「1年以内なので調整しない（容認）」かの指示を最初に確認しよう。'],
      commonTraps: ['容認③で旧来の「売上割引 10」を書いてしまうミス。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-wb-ch8-2'],
    },
  },
  {
    id: 'bk-ex-ch8-3',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-3',
    title: '割賦販売（重要な金融要素）',
    difficulty: '例題',
    targetMinutes: 3,
    pageRef: '教科書 p.160',
    promptLead: '次の取引の仕訳を示しなさい（利息額は各回均等とする）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 現金販売価格 1,800円の商品について、割賦価格 2,000円（1回 100円 × 20回払い、重要な金融要素を含む）で引き渡した。' },
          { id: 'm1-2', text: '(2) 第1回目の割賦代金 100円を現金で回収した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '(1) 引渡時', debitAccAnswer: '割賦売掛金', debitAmtAnswer: '1800', creditAccAnswer: '売上', creditAmtAnswer: '1800' },
          { id: 'j2', label: '(2) 1回目回収', debitAccAnswer: '現金', debitAmtAnswer: '100', creditAccAnswer: '割賦売掛金', creditAmtAnswer: '90', rowHint: '貸方2行:割賦売掛金90／受取利息10' },
          { id: 'j3', label: '(2) 利息部分', debitAccAnswer: '', debitAmtAnswer: '', creditAccAnswer: '受取利息', creditAmtAnswer: '10' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '1回目回収', value: '現金 100 ／ 割賦売掛金 90・受取利息 10' }],
      steps: [
        {
          title: '元本部分と利息部分（総額200円÷20回＝10円/回）に分けて回収',
          formula: '元本：1,800÷20回＝90円/回 ／ 利息：(2,000−1,800)÷20回＝10円/回',
          detail: '販売時に1,800円だけ割賦売掛金に立てているので、毎回90円ずつ元本が減り、10円ずつ受取利息が計上される。',
        },
      ],
      tacPoint: '均等払いの問題は「1回あたり元本＝1,800÷20＝90円」「利息＝200÷20＝10円」。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['20回払いのような長期割賦は1年超なので重要な金融要素の区分が必須になる典型例。'],
      commonTraps: ['(1)で割賦価格2,000円で割賦売掛金を立ててしまい、回収時に100円減らしてしまうミス。'],
      guideTopicIds: ['ch8-1'],
      companionIds: ['bk-wb-ch8-3'],
    },
  },
  {
    id: 'bk-ex-ch8-4',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-4',
    title: '委託販売―積送時',
    difficulty: '例題',
    targetMinutes: 2,
    pageRef: '教科書 p.164',
    promptLead: '次の取引の仕訳を示しなさい（三分法・手許商品区分法）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [{ id: 'm1-1', text: '販売を委託するため、原価 6,000円の商品を受託者A社へ発送（積送）した。' }],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '積送時の仕訳',
        rows: [
          { id: 'j1', label: '積送振替', debitAccAnswer: '積送品', debitAmtAnswer: '6000', creditAccAnswer: '仕入', creditAmtAnswer: '6000' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '積送時', value: '積送品 6,000 ／ 仕入 6,000' }],
      steps: [
        {
          title: 'まだ売れていない！手元の在庫（仕入）から相手先の在庫（積送品）へ移すだけ',
          detail: '受託者に商品を送った時点では収益認識しない（支配が顧客に移っていない）。原価で「積送品」勘定へ振り替える。',
        },
      ],
      tacPoint: '積送しただけでは売上にならない！勘定振替のみ。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['倉庫から委託先へ「場所を移しただけ」なので利益はゼロ。借方「積送品（資産）」・貸方「仕入（原価抜出し）」。'],
      commonTraps: ['積送時に売価で仕訳したり売上計上してしまうミス。'],
      guideTopicIds: ['ch8-2'],
      companionIds: ['bk-ex-ch8-5', 'bk-wb-ch8-4'],
    },
  },
  {
    id: 'bk-ex-ch8-5',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-5',
    title: '委託販売―販売時及び決算時',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.166〜167',
    promptLead: '次の取引について、問1（期末一括法）および問2（その都度法）による①販売時（売上計算書到達時）と②決算時の仕訳を示しなさい。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '受託者A社より、積送品（売価 8,250円、原価率 0.6）を掛けで販売した旨の売上計算書を受け取った。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '問1：期末一括法 ／ 問2：その都度法',
        rows: [
          { id: 'q1-1', label: '問1 ①販売時', debitAccAnswer: '積送売掛金', debitAmtAnswer: '8250', creditAccAnswer: '積送売上', creditAmtAnswer: '8250' },
          { id: 'q1-2', label: '問1 ②決算時', debitAccAnswer: '仕入', debitAmtAnswer: '4950', creditAccAnswer: '積送品', creditAmtAnswer: '4950' },
          { id: 'q2-1', label: '問2 ①販売(売上)', debitAccAnswer: '積送売掛金', debitAmtAnswer: '8250', creditAccAnswer: '積送売上', creditAmtAnswer: '8250' },
          { id: 'q2-2', label: '問2 ①販売(原価)', debitAccAnswer: '仕入', debitAmtAnswer: '4950', creditAccAnswer: '積送品', creditAmtAnswer: '4950' },
          { id: 'q2-3', label: '問2 ②決算時', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '積送品売上原価', value: '8,250 × 0.6 ＝ 4,950円（振替タイミングのみ違う）' }],
      steps: [
        {
          title: '売れた分の原価 4,950円を「いつ」積送品→仕入へ戻すかの違い',
          formula: '売上原価 ＝ 8,250円 × 0.6 ＝ 4,950円',
          detail: '期末一括法は決算にまとめて「仕入 4,950 / 積送品 4,950」、その都度法は売上計上の瞬間に振り替えるため決算仕訳はなし！',
        },
      ],
      tacPoint: '「その都度法」のときはすでに仕入へ戻っているので、決算整理で二重に振り替えないこと！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['総合問題の「前T/Bの積送品残高」の意味を把握しよう：その都度法なら「前T/B積送品＝すでに期末在庫」、期末一括法なら「期首＋当期積送の合計」が入っている！'],
      commonTraps: ['その都度法なのに決算整理でまた積送品から仕入へ振替えてしまう二重計上ミス。'],
      guideTopicIds: ['ch8-2'],
      companionIds: ['bk-wb-ch8-4', 'bk-wb-ch8-5'],
    },
  },
  {
    id: 'bk-ex-ch8-6',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-6',
    title: '発送諸掛と販売諸掛（積送諸掛費勘定・期末一括法）',
    difficulty: '例題',
    targetMinutes: 5,
    pageRef: '教科書 p.170〜171',
    promptLead: '次の取引について、①積送時、②販売時（売上計算書到着時）、③決算時（期末一括法）の仕訳を示しなさい（積送品売上原価の積送諸掛は期末一括調整し、積送販売の販売諸掛も積送諸掛費勘定で処理する）。',
    materials: [
      {
        id: 'm1',
        heading: '【資料】',
        items: [
          { id: 'm1-1', text: '期首積送品：購入原価 480円 ／ 発送諸掛 24円（繰延積送諸掛）' },
          { id: 'm1-2', text: '① 積送時：商品（原価 4,800円）を積送し、発送諸掛 240円を現金で支払った。' },
          { id: 'm1-3', text: '② 販売時：売上計算書（売上高 6,600円 − 保管雑費 120円 − 手数料 660円 ＝ 差引手取 5,820円）を受け取った。' },
          { id: 'm1-4', text: '③ 決算時：期末積送品は購入原価 1,320円 ／ 発送諸掛 66円である（売上原価＝480＋4,800−1,320＝3,960円）。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '仕訳欄',
        rows: [
          { id: 'j1', label: '①積送(品)', debitAccAnswer: '積送品', debitAmtAnswer: '4800', creditAccAnswer: '仕入', creditAmtAnswer: '4800' },
          { id: 'j2', label: '①積送(諸掛)', debitAccAnswer: '積送諸掛費', debitAmtAnswer: '240', creditAccAnswer: '現金', creditAmtAnswer: '240' },
          { id: 'j3', label: '②販売時', debitAccAnswer: '積送諸掛費', debitAmtAnswer: '780', creditAccAnswer: '積送品売上', creditAmtAnswer: '6600', rowHint: '借方2行:積送諸掛費780(雑費120+手数料660)・積送売掛金5,820' },
          { id: 'j4', label: '②差引債権', debitAccAnswer: '積送売掛金', debitAmtAnswer: '5820', creditAccAnswer: '', creditAmtAnswer: '' },
          { id: 'j5', label: '③決算(原価)', debitAccAnswer: '仕入', debitAmtAnswer: '3960', creditAccAnswer: '積送品', creditAmtAnswer: '3960' },
          { id: 'j6', label: '③期首諸掛', debitAccAnswer: '積送諸掛費', debitAmtAnswer: '24', creditAccAnswer: '繰延積送諸掛', creditAmtAnswer: '24' },
          { id: 'j7', label: '③期末諸掛', debitAccAnswer: '繰延積送諸掛', debitAmtAnswer: '66', creditAccAnswer: '積送諸掛費', creditAmtAnswer: '66' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [
        { label: '② 販売時手取', value: '積送諸掛費 780・積送売掛金 5,820 ／ 積送品売上 6,600' },
        { label: '③ 決算諸掛', value: '期首24戻入 ＆ 期末66繰延' },
      ],
      steps: [
        {
          title: '「発送諸掛」は在庫分を繰り延べ、「販売諸掛」は当期費用！',
          formula: '当期売上分原価＝480＋4,800−1,320＝3,960円 ／ 販売諸掛＝120＋660＝780円（全額費用、繰延不可）',
          detail: '委託先へ送る送料（発送諸掛）は商品の取得原価の一部なので期末残66円を「繰延積送諸掛」として資産計上する。一方、売上計算書から引かれる保管費・販売手数料は販売費なので繰り延べない！',
        },
      ],
      tacPoint: '売上高は必ず「手取5,820」ではなく「総額6,600（総額主義）」で計上する！',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['「売上計算書の差引手取額5,820円をそのまま売上にする」のは典型的な誤り！必ず販売諸掛780円を戻して総額6,600円を売上にすること。'],
      commonTraps: ['①販売時売上を5,820円にしてしまうミス、②販売諸掛780円まで期末繰延の計算対象に入れてしまうミス。'],
      guideTopicIds: ['ch8-3'],
      companionIds: ['bk-wb-ch8-6'],
    },
  },
  {
    id: 'bk-ex-ch8-7',
    kind: 'example',
    chapter: 8,
    chapterTitle: '特殊商品売買 1（割賦販売・委託販売・受託販売）',
    problemNumber: '例題 8-7',
    title: '受託販売',
    difficulty: '例題',
    targetMinutes: 4,
    pageRef: '教科書 p.173〜174',
    promptLead: '受託者である甲社の立場から、(1)〜(5)の取引の仕訳を示しなさい（債権債務は「受託販売」勘定で統一処理する）。',
    materials: [
      {
        id: 'm1',
        heading: '【取引】',
        items: [
          { id: 'm1-1', text: '(1) 乙社（委託者）から仕入原価 7,200円の商品を受託販売のため受け取った。' },
          { id: 'm1-2', text: '(2) 上記商品を 9,900円で現金販売した。' },
          { id: 'm1-3', text: '(3) 保管に伴う諸雑費 180円を乙社に代わって現金で立て替えた。' },
          { id: 'm1-4', text: '(4) 売上の 10%（990円）を受託手数料として計上し、売上計算書を作成した。' },
          { id: 'm1-5', text: '(5) 上記の精算残金 8,730円を現金で乙社へ送付した。' },
        ],
      },
    ],
    answerSheet: [
      {
        kind: 'journal',
        title: '甲社（受託者）の仕訳',
        rows: [
          { id: 'j1', label: '(1) 商品受取', debitAccAnswer: '仕訳なし', debitAmtAnswer: '0', creditAccAnswer: '仕訳なし', creditAmtAnswer: '0' },
          { id: 'j2', label: '(2) 現金販売', debitAccAnswer: '現金', debitAmtAnswer: '9900', creditAccAnswer: '受託販売', creditAmtAnswer: '9900' },
          { id: 'j3', label: '(3) 雑費立替', debitAccAnswer: '受託販売', debitAmtAnswer: '180', creditAccAnswer: '現金', creditAmtAnswer: '180' },
          { id: 'j4', label: '(4) 手数料', debitAccAnswer: '受託販売', debitAmtAnswer: '990', creditAccAnswer: '受取手数料', creditAmtAnswer: '990' },
          { id: 'j5', label: '(5) 残金送付', debitAccAnswer: '受託販売', debitAmtAnswer: '8730', creditAccAnswer: '現金', creditAmtAnswer: '8730' },
        ],
      },
    ],
    solution: {
      summaryAnswers: [{ label: '受託者の損益', value: '受取手数料 990円のみ（受託販売T/B最終残高ゼロ）' }],
      steps: [
        {
          title: '受託販売勘定は「乙社への預り金／立替金」の精算BOX',
          formula: '乙社へ渡すべき9,900 − 立替180 − 手数料990 ＝ 精算残高 8,730円',
          detail: '受託者は他人の商品を預かって売っているだけなので、(1)の商品受取に仕訳は一切なく、(2)でも「売上」にはせず「受託販売（預り債務）」とする。',
        },
      ],
      tacPoint: '受託販売＝借方残なら「立替金」、貸方残なら「預り金」としてB/S表示する。',
    },
    pedagogy: {
      bridgeTitle: '簿記3級→2級60点 基礎補足＆落とし穴',
      bridgePoints: ['委託者（積送する側）と受託者（預かって売る側）の勘定科目を混同しない！受託者は自分の売上は「受取手数料990円」だけ。'],
      commonTraps: ['(1)で仕入7,200円を立ててしまったり、(2)で貸方を「売上」にしてしまうミス。'],
      guideTopicIds: ['ch8-4'],
      companionIds: ['bk-wb-ch8-7'],
    },
  },
];
