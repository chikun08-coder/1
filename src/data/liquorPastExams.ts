export type LiquorExamAvailability =
  | 'readable'
  | 'scanned_pdf_points_only'
  | 'warp_403_unavailable';

export type LiquorFrequencyTier = '頻出' | '準頻出' | '単発';
export type LiquorCalcPatternTier = '毎年の基本パターン' | '変化しやすい論点' | '近年の重点';
export type LiquorPriorityRank = 'S' | 'A' | 'B' | 'C';

export interface LiquorPastExamProductRow {
  productId: string;
  itemName: string;
  rawSummary: string;
  keyBasis: string;
  appliedRatePerKl: number | null;
  taxableMl: number | null;
  honzokuTaxYen: number | null;
  specialNotes?: string;
  isPreAmendment?: boolean;
}

export interface LiquorPastExamTheoryPart {
  label: string; // e.g. '問1(1)〜(5)'
  theme: string;
  statutes: string;
  answerStyle: string; // e.g. '要件・列挙・手続'
  mappedTheoryId?: string;
  mappedTheoryLabel?: string;
  pointsSourceRef: string;
}

export interface LiquorPastExamCreditRow {
  label: string;
  basis: string;
  deductedMl: number;
  creditYen: number;
  note?: string;
}

export interface LiquorPastExamRecord {
  id: string;
  calcId?: string; // CalculationItem id if registered
  examNo: string; // '第76回 通常'
  eraLabel: string; // '令和8年度'
  lawReferenceDate: string; // '令和8年4月1日' or '資料から確認できない'
  availability: LiquorExamAvailability;
  availabilityNote: string;
  isKumamotoReexam?: boolean;
  amendmentWarnings: string[];
  ntaUrls: {
    mondai: string;
    touan: string;
    point: string;
    portal: string;
  };
  ankiDeckPath?: string;
  q1: {
    pointsAllocated: string; // '30点' | '資料から確認できない'
    touanPages: string;
    parts: LiquorPastExamTheoryPart[];
    summary: string;
  };
  q2: {
    pointsAllocated: string; // '70点' | '資料から確認できない'
    touanSummary: string;
    taxMonthLabel: string;
    priorFySummary: string;
    art87Status: string;
    products: LiquorPastExamProductRow[];
    totalHonzokuYen: number | null;
    art87ReliefYen: number | null;
    taxAfterReliefYen: number | null;
    credits: LiquorPastExamCreditRow[];
    totalCreditYen: number | null;
    finalPayableYen: number | null;
    verificationNote: string;
  };
}

export const LIQUOR_PAST_EXAMS: LiquorPastExamRecord[] = [
  {
    id: 'liq-past-76-hon',
    calcId: 'liq-past-76-hon',
    examNo: '第76回 通常',
    eraLabel: '令和8年度',
    lawReferenceDate: '令和8年4月1日（試験問題 p.1「注意事項10」）',
    availability: 'readable',
    availabilityNote: '試験問題（9頁）・答案用紙（26頁）・出題のポイント（PDF）を全頁確認済',
    amendmentWarnings: [
      '【改正注意：R8.10.1一本化直前基準】本試験は令和8年8月分（R8.10.1完全一本化前）のため、ビールは附則36条4項により181,000円/kl、租特法87条の2は附則91条2項の読替（9度未満8万円・9度〜13度未満）が適用されています。R8.10.1以降はビール・発泡酒が一律155,000円/klへ一本化されます。',
      '【R6.4改正後・租特法87条】令和6年4月1日以降の「当年度酒税累計額（4〜7月 81,000,000円＋8月分）による累進圧縮＋前年度最大品目数量割合（G 550kl→75%）」が問われています。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2026/pdf/07.pdf',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第76回 通常（令和8年）',
    q1: {
      pointsAllocated: '30点（出題のポイント p.1 / 試験問題 p.3）',
      touanPages: '答案用紙 p.1〜5（問1⑴〜⑸、問2）',
      summary:
        '問1は①酒類等の製造場外移出・場内飲用等の納税義務成立、②酒母・もろみ製造免許不要事由、③保税地域引取時の申告納税・賦課課税、④製造場等以外の詰め替え手続、⑤災害被害者減免法7条。問2は未納税移出の事後申告・事前承認手続および移入明細書添付義務・宥恕規定。',
      parts: [
        {
          label: '問1⑴〜⑸',
          theme: '納税義務成立（みなし移出）・酒母もろみ免許例外・保税引取申告・場外詰替・災害控除要件',
          statutes: '法5条・法6条・法8条・法30条の3・法50条の2・災免法7条',
          answerStyle: '要件・列挙・手続（小問5問構成）',
          mappedTheoryId: 'liq-th-2-1',
          mappedTheoryLabel: '酒2-1 納税義務の成立・みなし移出',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント p.1',
        },
        {
          label: '問2',
          theme: '未納税移出の事後申告と事前承認・明細書の添付省略・宥恕手続',
          statutes: '法28条・令34条・令35条',
          answerStyle: '制度の相違点・手続・添付期限の例外説明',
          mappedTheoryId: 'liq-th-4-1',
          mappedTheoryLabel: '酒4-1 未納税移出（第28条）',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント p.1',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.4 / 答案用紙 p.6〜26）',
      touanSummary: '答案用紙全26頁のうちp.6〜26（品目判定8欄＋税率・課税標準・本則税額・特例税額・戻入控除・納付税額）',
      taxMonthLabel: '令和8年8月分',
      priorFySummary: 'R7年度計 1,760kl（≦3,000kl）／最大品目 G（ビール）550kl（400kl超〜1,000kl以下 → 75%）',
      art87Status:
        '4〜7月累計 81,000,000円 ＋ 8月本則税額合計 17,871,173円 ＝ 98,871,173円（≦1億円）→ 全額 8,000万円超〜1億円以下枠（5% × 75% ＝ 3.75%軽減）※1億円超枠跨ぎ有無はD(みりん2万円)判定が分水嶺',
      products: [
        {
          productId: 'A',
          itemName: 'その他の醸造酒',
          rawSummary: '清酒800L＋ぶどう果汁発酵酒類150Lをさらに発酵（11.5度）',
          keyBasis: '清酒と果実酒基酒を混和し発酵→清酒（3条7号）・果実酒（3条13号）いずれにも不該当→3条19号',
          appliedRatePerKl: 100000,
          taxableMl: 864000,
          honzokuTaxYen: 86400,
          specialNotes: '資料8：在フランス日本国大使館へ200本(144,000ml)輸出→法29条輸出免税（表6外のため加算不要）',
        },
        {
          productId: 'B',
          itemName: 'ビール',
          rawSummary: '麦芽500kg・とうもろこし100kg・こんぶ5kg・かぼちゃ5kg・ホップ30kg（5.0度）',
          keyBasis: '麦芽比率500/(500+100+5+5)=81.97%≧50%。とうもろこしは1項1号で5%枠外、こんぶ5+かぼちゃ5=10kg≦500×5%(25kg)→ビール（3条12号）',
          appliedRatePerKl: 181000,
          taxableMl: 25193000,
          honzokuTaxYen: 4559933,
          specialNotes: '資料9：食品衛生法28条1項収去20本(7,000ml)を控除（法6条の4）',
          isPreAmendment: true,
        },
        {
          productId: 'C',
          itemName: 'ブランデー',
          rawSummary: 'ぶどう1,000kg(糖200kg)+砂糖100kg(転化糖105kg)発酵物を単蒸35度(400L)＋スピリッツ20L',
          keyBasis: '果実酒（糖105≦200）を単式蒸留→ブランデー(3条15号イ)。スピリッツ混和後も400×35/(420×35)=95.24%≧10%→3条15号ホ',
          appliedRatePerKl: 370000,
          taxableMl: 6480000,
          honzokuTaxYen: 2397600,
          specialNotes: '資料10：アメリカ輸出商談会へ30本輸出→全量海外輸出目的のため法29条輸出免税（国内試飲と混同注意）',
        },
        {
          productId: 'D',
          itemName: 'みりん',
          rawSummary: '米700kg・米こうじ200kg・原料用アルコール100L(55度)・とうもろこし500kg混和こし（11.0度、エキス40.0度）',
          keyBasis: '米・米こうじ・アルコール・政令5条2項1号のとうもろこしを混和しこしたもの（15度未満・エキス40度以上）→3条11号ロ',
          appliedRatePerKl: 20000,
          taxableMl: 51840000,
          honzokuTaxYen: 1036800,
          specialNotes: '資料11：9月1日移出・同日戻入40本は翌9月分事象のため8月分無関係',
        },
        {
          productId: 'E',
          itemName: 'その他の発泡性酒類',
          rawSummary: 'みかん2,000kg(糖220kg)+砂糖200kg(転化糖210kg)発酵(15.0度)＋炭酸水（8.0度、エキス8.0度）',
          keyBasis: '元発酵酒が15.0度（15度未満不該当→甘味果実酒）＋炭酸水で発泡性付与、10度未満・ホップなし・3条18号イロ以外→3条3号ハ（80,000円/kl）',
          appliedRatePerKl: 80000,
          taxableMl: 3580000,
          honzokuTaxYen: 286400,
          specialNotes: '資料12：場内で従業員20L・見学外国人200L試飲→法5条1項みなし移出で＋220,000ml課税',
        },
        {
          productId: 'F',
          itemName: 'スピリッツ',
          rawSummary: '麦・麦こうじ単蒸55.0度（留出55度）＋米・米こうじ単蒸36.0度（45.0度）',
          keyBasis: '前者が留出45度超のため単式蒸留焼酎不該当→スピリッツ(45度)と単式蒸留焼酎の混和＝スピリッツ（45.0度→20万＋25万=45万/kl）',
          appliedRatePerKl: 450000,
          taxableMl: 8316000,
          honzokuTaxYen: 3742200,
          specialNotes: '資料13：輸出酒類販売場（措法87条の6）外国人旅行客120本(84,000ml)のみ免税、日本人30本は課税',
        },
        {
          productId: 'G',
          itemName: 'ビール',
          rawSummary: '麦芽600kg・ごま10kg・かき5kg・蜂蜜3kg・カラメル2kg・ホップ20kg（6.0度）',
          keyBasis: '1項2号（ごま10＋かき5＋蜂蜜3＝18kg≦600×5%=30kg）、カラメル2kgは1項1号。麦芽600/620=96.77%≧50%→ビール',
          appliedRatePerKl: 181000,
          taxableMl: 25200000,
          honzokuTaxYen: 4561200,
          specialNotes: '資料14：8/8移出60本のうち20本(7,000ml)が8/10製造場へ戻入（同一月戻入：9月期限申告書＝8月分申告から控除可）',
          isPreAmendment: true,
        },
        {
          productId: 'H',
          itemName: 'リキュール',
          rawSummary: '米800kg・米こうじ200kg・そば100kg発酵酒類(20.0度)＋みかん果汁250kg混和（12.0度）',
          keyBasis: 'そば使用発酵酒（その他の醸造酒）に果汁を混和・エキス分10.0度≧2度→リキュール（3条21号、12.0度＝120,000円/kl）',
          appliedRatePerKl: 120000,
          taxableMl: 10000000,
          honzokuTaxYen: 1200000,
        },
        {
          productId: 'I',
          itemName: 'リキュール（場内希釈）',
          rawSummary: '資料15：Hに水を加え6.0度・エキス5.0度（非発泡）40本×200ml',
          keyBasis: '水のみの混和は法43条みなし製造除外だが品目リキュール維持。6.0度＜9度・非発泡→措法87条の2・附則91条2項で80,000円/kl',
          appliedRatePerKl: 80000,
          taxableMl: 8000,
          honzokuTaxYen: 640,
          isPreAmendment: true,
        },
      ],
      totalHonzokuYen: 17871173,
      art87ReliefYen: 670168,
      taxAfterReliefYen: 17201005,
      credits: [
        {
          label: 'G（ビール）8/8移出・8/10戻入20本',
          basis: '法30条1項（同一月内の戻入は翌月9月以後に期限到来する8月分申告書から控除可）',
          deductedMl: 7000,
          creditYen: 1219,
          note: '7,000ml × 181,000 × (1 − 3.75%) ＝ 1,219円（1円未満切捨）',
        },
      ],
      totalCreditYen: 1219,
      finalPayableYen: 17199700,
      verificationNote:
        '国税庁は公式模範解答を非公表のため、本数値は試験問題および法令基準に基づく検証計算値です（Gの同一月戻入控除は法30条1項の「その月の翌月（9月）以後に提出期限が到来する納税申告書（8月分は9月30日期限）」に基づき8月分控除として算定）。',
    },
  },
  {
    id: 'liq-past-76-re',
    calcId: 'liq-past-76-re',
    examNo: '第76回 熊本再試験',
    eraLabel: '令和8年度（再試験）',
    lawReferenceDate: '令和8年4月1日（試験問題 p.1「注意事項10」）',
    availability: 'readable',
    availabilityNote: '試験問題（10頁）・答案用紙（26頁）・出題のポイント（PDF）を全頁確認済',
    isKumamotoReexam: true,
    amendmentWarnings: [
      '【改正注意：R8.10.1一本化直前基準】通常試験と同日の令和8年4月1日基準法令。E(ビール)・H(発泡酒)は181,000円/kl、I・Jは措法87条の2＋附則91条2項（9度未満8万円／11度＝11万円）適用。',
      '【通常試験との比較】再試験では「課税済み原料使用控除（法30条3項：特定大法人丁株式会社からの連蒸25度50L）」および「不法飲用者に対する法5条1項ただし書（非課税）」「竹炭ろ過50度（C）」が追加で問われています。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/pdf/saishiken/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/pdf/saishiken/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2026/pdf/saishiken/07.pdf',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/76/touanyoushi_saishiken.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第76回 熊本再試験（令和8年）',
    q1: {
      pointsAllocated: '30点（出題のポイント p.1 / 試験問題 p.3）',
      touanPages: '答案用紙 p.1〜5（問1⑴〜⑸、問2）',
      summary:
        '通常試験と全く同じ5小問＋問2構造をベースにしつつ、具体的な条文の当てはめ・手続・戻入れとみなし移出・担保や期限等の切り口を変えた良問。',
      parts: [
        {
          label: '問1⑴〜⑸',
          theme: '納税義務の成立・製造免許・保税地域引取・記帳/申告手続・被災減免/各種免税要件（出題のポイント照合）',
          statutes: '法5条・法7条・法28条〜30条の6・災免法7条',
          answerStyle: '要件・手続・理由説明',
          mappedTheoryId: 'liq-th-2-1',
          mappedTheoryLabel: '酒2-1 納税義務の成立・みなし移出',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント(再試験) p.1',
        },
        {
          label: '問2',
          theme: '戻入れ控除・再移出/原料使用控除または未納税移出の事例適用と手続・効果',
          statutes: '法28条・法30条',
          answerStyle: '適用要件・控除時期・効果の論述',
          mappedTheoryId: 'liq-th-4-6',
          mappedTheoryLabel: '酒4-6 酒税額の控除等',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント(再試験) p.1',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.4 / 答案用紙 p.6〜26）',
      touanSummary: '答案用紙全26頁（p.6〜26：品目判定A〜H＋税率・課税標準・本則税額・特例税額・控除・納付税額）',
      taxMonthLabel: '令和8年8月分（丙株式会社）',
      priorFySummary: 'R7年度計 1,540kl（≦3,000kl）／最大品目 B（甘味果実酒）400kl（400kl以下 → 100%）',
      art87Status: '4〜7月累計 30,000,000円 ＋ 8月本則 12,377,786円 ＝ 42,377,786円（≦5,000万円）→ 全額 20% × 100% ＝ 20%軽減',
      products: [
        {
          productId: 'A',
          itemName: 'みりん',
          rawSummary: '大麦連蒸35度150L＋米200kg・米こうじ100kg・とうもろこし200kgこした酒類（10.0度、エキス40.0度）',
          keyBasis: '大麦連蒸35度は連続式蒸留焼酎。米・米こうじ・焼酎・政令5条2項1号とうもろこしで15度未満・エキス40度以上→3条11号ロ',
          appliedRatePerKl: 20000,
          taxableMl: 4492800,
          honzokuTaxYen: 89856,
          specialNotes: '資料8：8/1に240本移出（加算＋172,800ml）、うち8/20に100本・8/30に50本計150本戻入',
        },
        {
          productId: 'B',
          itemName: '甘味果実酒',
          rawSummary: 'ぶどう400kg(糖80kg)+果糖100kg発酵350L＋洋梨連蒸50度10L（11.5度、エキス4.3度）',
          keyBasis: '果糖100kg＞ぶどう糖80kgにより果実酒(3条13号ロ)除外→甘味果実酒(3条14号イ)＝120,000円/kl（12度未満基本税率）',
          appliedRatePerKl: 120000,
          taxableMl: 8640000,
          honzokuTaxYen: 1036800,
          specialNotes: '資料9：東京輸出商談会出品35本（国内開催・国内消費のため輸出免税不可、表6から控除せず課税）',
        },
        {
          productId: 'C',
          itemName: '原料用アルコール（注：竹炭ろ過・50度）',
          rawSummary: '糖蜜400kg・米こうじ100kg発酵物を連蒸95.0度→竹炭こし→加水50.0度',
          keyBasis: '連蒸45度超で水を加えた50度＝原料用アルコール(3条16号)※しらかばの炭除外だが竹炭は政令指定外。なおスピリッツ判定でも50度税率は同額500,000円/kl',
          appliedRatePerKl: 500000,
          taxableMl: 5400000,
          honzokuTaxYen: 2700000,
        },
        {
          productId: 'D',
          itemName: 'ウイスキー',
          rawSummary: '米こうじ200kgにより小麦200kg・ライ麦100kgを糖化＋発芽大麦150kg発酵物を連蒸（35.0度）',
          keyBasis: '発芽した穀類(発芽大麦)・穀類・水を原料として95度未満で蒸留（連蒸可）→ウイスキー(3条15号／※37度未満は370,000円/kl)',
          appliedRatePerKl: 370000,
          taxableMl: 7524000,
          honzokuTaxYen: 2783880,
          specialNotes: '資料11：薬機法69条6項収去20本(36,000ml)を控除（法6条の4）',
        },
        {
          productId: 'E',
          itemName: 'ビール',
          rawSummary: '発芽大麦500kg・大麦100kg・こしょう15kg・煮詰めたかんしょ10kg・ホップ50kg（6.0度）',
          keyBasis: 'こしょう15＋煮詰めたかんしょ10＝25kg≦500×5%(25kg)、麦芽500/(500+100+25)=80%≧50%→ビール',
          appliedRatePerKl: 181000,
          taxableMl: 10080500,
          honzokuTaxYen: 1824570,
          specialNotes: '資料12：非居住者外国人旅行客に製造場内で500ml試飲→法5条1項みなし移出で＋500ml課税（輸出免税不可）',
          isPreAmendment: true,
        },
        {
          productId: 'F',
          itemName: '合成清酒',
          rawSummary: '大麦連蒸50度200L＋ぶどう糖20kg・粘ちょう材5kg・たんぱく質物5kg・無機酸5kg・水（10.0度、エキス6.0度、アミノ酸0.8、酸度1.2）',
          keyBasis: '蒸留酒類＋糖類・アミノ酸・無機酸等で清酒に類似→合成清酒（3条8号）',
          appliedRatePerKl: 100000,
          taxableMl: 1728000,
          honzokuTaxYen: 172800,
          specialNotes: '資料13：見学者が勝手にタンクから200ml飲用（製造者無過失）→法5条1項ただし書により丙社には非課税',
        },
        {
          productId: 'G',
          itemName: 'ブランデー',
          rawSummary: 'りんご・ブルーベリー・さくらんぼ単蒸60度30L＋米・米こうじ連蒸40度40L＋水（40.0度）',
          keyBasis: '果実酒を単式蒸留したブランデー(18L純アル)と連続式蒸留スピリッツ(16L純アル)を混和。混和後ブランデー純アル比率＝18/(18+16)＝52.94%≧10%のためブランデー(3条15号ホ・40度＝400,000円/kl)',
          appliedRatePerKl: 400000,
          taxableMl: 5616000,
          honzokuTaxYen: 2246400,
        },
        {
          productId: 'H',
          itemName: '発泡酒',
          rawSummary: '発芽小麦500kg・ホップ50kg発酵500L＋大麦・米こうじ連蒸25度50L（5.0度、エキス3.0度）',
          keyBasis: '発芽小麦100%ビールベース＋連続式蒸留焼酎(25度)混和→3条18号ロ（発泡酒）。ベースが麦芽50%未満でなく添加酒も焼酎(25度)のため旧23条2項3号ロ不該当→附則36条4項 181,000円/kl',
          appliedRatePerKl: 181000,
          taxableMl: 8400000,
          honzokuTaxYen: 1520400,
          isPreAmendment: true,
        },
        {
          productId: 'I',
          itemName: 'スピリッツ（炭酸・加水）',
          rawSummary: '資料10：Cに炭酸ガス＋水（11.0度、エキス0.0度）40本×350ml',
          keyBasis: '10度以上かつエキス分0度のためその他の発泡性酒類に非該当。スピリッツ（11.0度）かつ「発泡性を有する」ため措法87条の2（発泡性を有するものを除く）の特例除外→本則23条3項（37度未満 370,000円/kl）！',
          appliedRatePerKl: 370000,
          taxableMl: 14000,
          honzokuTaxYen: 5180,
          specialNotes: '【超重要トラップ】「発泡性を有する」ため措法87条の2（低アル特例 110,000円）の適用除外→本則23条3項（370,000円/kl）！',
        },
        {
          productId: 'J',
          itemName: 'スピリッツ（加水希釈）',
          rawSummary: '資料14：Gに水のみ加え8.0度・エキス0.0度（非発泡）55本×350ml',
          keyBasis: '水のみの混和・8.0度＜9度（発泡性なし）→措法87条の2・附則91条2項で80,000円/kl',
          appliedRatePerKl: 80000,
          taxableMl: 19250,
          honzokuTaxYen: 1540,
          isPreAmendment: true,
        },
      ],
      totalHonzokuYen: 12381426,
      art87ReliefYen: 2476285,
      taxAfterReliefYen: 9905141,
      credits: [
        {
          label: 'A（みりん）8/1移出→8/20・8/30戻入150本',
          basis: '法30条1項（同一月戻入・翌月9月期限申告書＝8月分申告で控除。適用後80%率）',
          deductedMl: 108000,
          creditYen: 1728,
        },
        {
          label: 'H原料使用控除（丁・特定大法人連蒸25度50L）',
          basis: '法30条3項（丁は特定大法人・経過措置届出なしのため100%税率250,000円/klで控除）',
          deductedMl: 50000,
          creditYen: 12500,
        },
      ],
      totalCreditYen: 14228,
      finalPayableYen: 9890900,
      verificationNote:
        'I（C＋炭酸ガス＋水・11.0度）は「発泡性を有する」ため措法87条の2（発泡性を有するものを除く）が適用されず、37度未満スピリッツの本則税率370,000円/klとなります（5,180円）。',
    },
  },
  {
    id: 'liq-past-75',
    calcId: 'liq-past-75',
    examNo: '第75回',
    eraLabel: '令和7年度',
    lawReferenceDate: '令和7年4月4日（試験問題 p.1）',
    availability: 'readable',
    availabilityNote: '試験問題・答案用紙（25頁）・出題のポイント（HTML）を全頁確認済',
    amendmentWarnings: [
      '【改正注意：R8.10.1一本化前】発泡酒（H：麦芽25%〜50%未満）は附則36条5項1号の155,000円/kl、発泡酒（C・J：3条18号ロ・旧3号イロ不該当）は181,000円/klです。',
      '【着色料特例・そば5%上限・もろみ飲用】施行規則3条（黄色5号許容）、施行令6条1項2号（そば16kg＞15.5kg）、法5条2項（もろみ100ml飲用）など細目条文の網羅度が高い回です。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/75/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/75/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2025/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/75/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第75回（令和7年）',
    q1: {
      pointsAllocated: '30点（試験問題 p.3 / 出題のポイント）',
      touanPages: '答案用紙 p.1〜4',
      summary: '酒類の製造・販売業免許、納税義務、免税・控除周りの基本論点を中心に出題のポイントが示されています。',
      parts: [
        {
          label: '問1⑴〜⑸・問2',
          theme: '製造免許・販売業免許・未納税移出・戻入控除等の基本体系（詳細は第75回問題・出題ポイント参照）',
          statutes: '法7条・法9条・法28条・法30条等',
          answerStyle: '趣旨・要件・手続・比較',
          mappedTheoryId: 'liq-th-4-1',
          mappedTheoryLabel: '酒4-1 未納税移出／酒4-6 控除等',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント(R7)',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.4 / 答案用紙 p.5〜25）',
      touanSummary: '答案用紙25頁中 p.5〜25（品目判定8欄＋税率・課税標準・本則・特例・控除・納付税額）',
      taxMonthLabel: '令和7年8月分',
      priorFySummary: 'R6年度計 1,250kl（≦3,000kl）／最大品目 C（発泡酒）300kl（400kl以下 → 100%）',
      art87Status: '4〜7月累計 55,000,000円 ＋ 8月本則 15,126,856円 ＝ 70,126,856円（5,000万超〜8,000万円以下）→ 全額 10% × 100% ＝ 10%軽減',
      products: [
        {
          productId: 'A',
          itemName: 'ウイスキー',
          rawSummary: '麦芽1,000kg糖化発酵単蒸50度150L＋スピリッツ50度500L（50.0度）',
          keyBasis: 'ウイスキー150×50 / (150×50 + 500×50) ＝ 23.08% ≧ 10% → ウイスキー（3条15号ニ：50度＝500,000円/kl）',
          appliedRatePerKl: 500000,
          taxableMl: 4896000,
          honzokuTaxYen: 2448000,
          specialNotes: '資料8：8/9移出200本(＋144,000ml)、8/10に5本・8/11に15本計20本戻入',
        },
        {
          productId: 'B',
          itemName: '連続式蒸留焼酎',
          rawSummary: '麦440kg・麦こうじ130kg連蒸80度＋食用黄色五号0.2kg＋水（35.0度）',
          keyBasis: '食用黄色五号は施行規則3条で許容される着色料！35.0度＜36度→連続式蒸留焼酎（350,000円/kl）',
          appliedRatePerKl: 350000,
          taxableMl: 11760000,
          honzokuTaxYen: 4116000,
          specialNotes: '資料9：輸出販売場未許可（資料4）のため国内外国人販売80本も全額課税（免税不可）',
        },
        {
          productId: 'C',
          itemName: '発泡酒',
          rawSummary: '麦芽100kg・麦50kg・ホップ10kg発酵＋大麦連蒸40度スピリッツ（6.0度）',
          keyBasis: 'ベース麦芽100/160=62.5%≧50%（ビール）にスピリッツ混和→3条18号ロ。旧23条2項3号ロ（麦芽50%未満発泡酒）不該当→181,000円/kl',
          appliedRatePerKl: 181000,
          taxableMl: 16800000,
          honzokuTaxYen: 3040800,
          isPreAmendment: true,
        },
        {
          productId: 'D',
          itemName: '清酒',
          rawSummary: '米・米こうじ・清酒かす40・ぶどう糖10発酵こし後に清酒かす20・ぶどう糖5・水を加えてこした（12.0度）',
          keyBasis: 'ぶどう糖15kg≦米総量295kgの50%、こす前に副原料追加して再ろ過（3条7号ハ・令2条）→清酒（100,000円/kl）',
          appliedRatePerKl: 100000,
          taxableMl: 23760000,
          honzokuTaxYen: 2376000,
        },
        {
          productId: 'E',
          itemName: '甘味果実酒',
          rawSummary: 'ぶどう160kg(糖32kg)+ぶどう糖10kg発酵後＋ブランデー5L＋ぶどう糖40kg再発酵（14.0度）',
          keyBasis: '合計ぶどう糖50kg＞ぶどう糖類32kg→果実酒除外、甘味果実酒（14度：12万＋2万=140,000円/kl）',
          appliedRatePerKl: 140000,
          taxableMl: 8400000,
          honzokuTaxYen: 1176000,
          specialNotes: '資料11：タンク破損200L滅失（届出済）は移出・飲用がないため非課税',
        },
        {
          productId: 'F',
          itemName: 'その他の醸造酒',
          rawSummary: 'ぶどう糖60kg・麦20kg・ホップ5kg・カラメル・コリアンダー・蜂蜜発酵（発泡性を有しない・5.0度）',
          keyBasis: '発泡性を有しないため発泡性酒類除外、清酒・果実酒不該当→その他の醸造酒（100,000円/kl）',
          appliedRatePerKl: 100000,
          taxableMl: 10920000,
          honzokuTaxYen: 1092000,
        },
        {
          productId: 'G',
          itemName: 'リキュール',
          rawSummary: '清酒原酒（米・米こうじ・清酒かす・原料用アルコール等）＋炭酸ガス＋水あめ5kg（10.0度、発泡性）',
          keyBasis: '10.0度（10度未満不該当）かつ発泡性を有するが清酒除外→リキュール。発泡性ありで87条の2除外→120,000円/kl',
          appliedRatePerKl: 120000,
          taxableMl: 2635200,
          honzokuTaxYen: 316224,
          specialNotes: '資料13：8/28移出60本(＋43,200ml)、9/3戻入は9月分控除（8月分には全量課税）',
        },
        {
          productId: 'H',
          itemName: '発泡酒',
          rawSummary: '麦芽310kg・麦100kg・ホップ30kg・とうもろこし100kg・ばれいしょ90kg＋そば16kg（5.5度）',
          keyBasis: 'そば16kg＞310×5%(15.5kg)によりビール除外。麦芽310/646=47.98%（25〜50%未満）→附則36条5項1号 155,000円/kl',
          appliedRatePerKl: 155000,
          taxableMl: 3603000,
          honzokuTaxYen: 558465,
          specialNotes: '資料14：国内輸出商談会へ20本持出し・5本持ち帰り（実質消費15本=3,000ml課税）',
          isPreAmendment: true,
        },
        {
          productId: 'I',
          itemName: 'その他の醸造酒（もろみ飲用）',
          rawSummary: '資料10：もろみI 100mlを製造工程確認のため場内試飲',
          keyBasis: '法5条2項により酒母・もろみの場内飲用は「その他の醸造酒」とみなされ移出課税（100ml＝10円）',
          appliedRatePerKl: 100000,
          taxableMl: 100,
          honzokuTaxYen: 10,
        },
        {
          productId: 'J',
          itemName: '発泡酒（F＋炭酸水）',
          rawSummary: '資料12：発泡性を有しないFに炭酸水を加え発泡性を付与（3.0度、エキス2.0度）53本×350ml',
          keyBasis: 'ホップ使用の発泡性20度未満→3条18号ロ（発泡酒）。麦・蜂蜜・炭酸水のため旧3号イ不該当→181,000円/kl',
          appliedRatePerKl: 181000,
          taxableMl: 18550,
          honzokuTaxYen: 3357,
          isPreAmendment: true,
        },
      ],
      totalHonzokuYen: 15126856,
      art87ReliefYen: 1512685,
      taxAfterReliefYen: 13614171,
      credits: [
        {
          label: 'A（ウイスキー）8/9移出→8/10・11戻入20本',
          basis: '法30条1項（同一月戻入・8月分申告＝9月期限で控除可、10%軽減後90%適用）',
          deductedMl: 14400,
          creditYen: 6480,
        },
      ],
      totalCreditYen: 6480,
      finalPayableYen: 13607600,
      verificationNote: '試験問題・出題のポイントに基づく検証値です（特にDの再ろ過清酒、Hのそば5%超・155,000円、Iのもろみ飲用、Jの3条18号ロが重要論点）。',
    },
  },
  {
    id: 'liq-past-74',
    calcId: 'liq-past-74',
    examNo: '第74回',
    eraLabel: '令和6年度',
    lawReferenceDate: '令和6年4月5日（試験問題 p.1）',
    availability: 'readable',
    availabilityNote: '試験問題・答案用紙（25頁）・出題のポイント（HTML）を全頁確認済',
    amendmentWarnings: [
      '【R6.4租特法87条改正初年度】累進枠（4〜7月累計5,200万円＋8月分）×最大品目B 500kl（75%圧縮＝7.5%軽減）が初出題された回です。',
      '【改正注意：R8.10.1一本化前】発泡酒Fは麦芽44.44%(<50%)＋大麦連蒸40度のため旧23条2項3号ロに該当し、附則36条5項2号 134,250円/klが適用されています。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/74/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/74/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2024/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/74/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第74回（令和6年）',
    q1: {
      pointsAllocated: '30点（試験問題 p.3）',
      touanPages: '答案用紙 p.1〜4',
      summary: '酒税の納税義務、みなし移出・みなし製造、免税及び控除等の重要基本論点。',
      parts: [
        {
          label: '問1・問2',
          theme: '納税義務・課税物件・製造免許・保税関係等の基本問題（第74回問題・出題ポイント参照）',
          statutes: '酒税法基本規定全般',
          answerStyle: '趣旨・要件・区分説明',
          mappedTheoryId: 'liq-th-6-2',
          mappedTheoryLabel: '酒6-2 みなし製造／酒1-1 定義分類',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント(R6)',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.4 / 答案用紙 p.5〜25）',
      touanSummary: '答案用紙25頁中 p.5〜25（R6.4改正後初の6区分フォーマット）',
      taxMonthLabel: '令和6年8月分',
      priorFySummary: 'R5年度計 1,240kl（≦3,000kl）／最大品目 B（リキュール）500kl（400kl超〜1,000kl以下 → 75%）',
      art87Status: '4〜7月累計 52,000,000円 ＋ 8月本則 20,336,321円 ＝ 72,336,321円（5,000万超〜8,000万以下）→ 全額 10% × 75% ＝ 7.5%軽減',
      products: [
        {
          productId: 'A',
          itemName: 'ビール',
          rawSummary: '麦芽600・ホップ50・でん粉20・カラメル10・レモン5・カモミール5（5.5度）',
          keyBasis: 'レモン5+カモミール5=10kg≦600×5%=30kg。麦芽600/640=93.75%≧50%→ビール',
          appliedRatePerKl: 181000,
          taxableMl: 1685600,
          honzokuTaxYen: 305093,
          specialNotes: '資料7：公的品質評価機関へ任意送付12本(＋4,200ml)＋うち4本戻入後製造場試飲(＋1,400ml)',
          isPreAmendment: true,
        },
        {
          productId: 'B',
          itemName: 'リキュール',
          rawSummary: '米・米こうじ・原アル・有機酸発酵後に炭酸水＋ぶどう糖10・くえん酸5同時混和（10.0度）',
          keyBasis: '10.0度のためその他の発泡性酒類不該当、清酒除外、発泡性リキュール→87条の2除外で120,000円/kl',
          appliedRatePerKl: 120000,
          taxableMl: 29700000,
          honzokuTaxYen: 3564000,
          specialNotes: '資料8：8/27輸出目的移出300本(9/2輸出済)を−540,000ml控除（法29条）',
        },
        {
          productId: 'C',
          itemName: 'スピリッツ',
          rawSummary: '麦芽300kg糖化発酵を連続式蒸留機で95.0度蒸留＋オークチップ浸出＋加水35.0度',
          keyBasis: 'ウイスキー・ブランデーは「95度未満の蒸留」が要件。95.0度は95度未満でないためスピリッツ（370,000円/kl）',
          appliedRatePerKl: 370000,
          taxableMl: 12960000,
          honzokuTaxYen: 4795200,
        },
        {
          productId: 'D',
          itemName: '発泡酒',
          rawSummary: 'りんご果汁発泡性酒類900L＋ブランデー50度10L＋ホップ浸出（6.5度）',
          keyBasis: 'ホップ成分を浸出させた発泡性20度未満→3条18号ロ（発泡酒）。ブランデー混合により旧3号ロ不該当→181,000円/kl',
          appliedRatePerKl: 181000,
          taxableMl: 648000,
          honzokuTaxYen: 117288,
          specialNotes: '資料10：原料ブランデー10Lは特定大法人から7/15課税済移入→8/1使用（法30条3項で50度500k×10L=5,000円控除）',
          isPreAmendment: true,
        },
        {
          productId: 'E',
          itemName: 'その他の醸造酒',
          rawSummary: 'とうもろこし連蒸90度加水500L＋米300・米こうじ100・水発酵（13.0度）',
          keyBasis: '清酒は蒸留酒を発酵原料不可（発酵後添加のみ）、よってその他の醸造酒（100,000円/kl）',
          appliedRatePerKl: 100000,
          taxableMl: 6044400,
          honzokuTaxYen: 604440,
          specialNotes: '資料11：食品衛生法28条1項収去5本(−3,600ml)控除',
        },
        {
          productId: 'F',
          itemName: '発泡酒',
          rawSummary: '麦芽200・麦130・とうもろこし100・ホップ20発酵＋大麦連蒸80度→40度加水（6.0度）',
          keyBasis: 'ベース麦芽200/450=44.44%＜50%の発泡酒＋大麦由来スピリッツ(40度)→3条18号ロかつ旧23条2項3号ロ該当＝134,250円/kl',
          appliedRatePerKl: 134250,
          taxableMl: 9513000,
          honzokuTaxYen: 1277120,
          specialNotes: '資料12：販売促進無償提供300本(＋105,000ml)課税',
          isPreAmendment: true,
        },
        {
          productId: 'G',
          itemName: 'スピリッツ',
          rawSummary: '麦400・麦こうじ250・くり400単蒸50.0度＋水・分蜜砂糖（30.0度、エキス1.0度）',
          keyBasis: '留出50度（＞45度）かつ分蜜砂糖添加（単式蒸留焼酎除外）、エキス2度未満→スピリッツ（370,000円/kl）',
          appliedRatePerKl: 370000,
          taxableMl: 8676000,
          honzokuTaxYen: 3210120,
          specialNotes: '資料13：在日米国大使館への50本送付(＋36,000ml)は国内移出のため輸出免税不適用',
        },
        {
          productId: 'H',
          itemName: 'スピリッツ',
          rawSummary: 'フルーツトマト単蒸60.0度蒸留時にジュニパーベリー蒸気浸出（43.0度、エキス0.1度）',
          keyBasis: 'フルーツトマト単蒸60度留出中にジュニパーベリーを蒸気抽出して香り付けしたスピリッツ（43.0度→430,000円/kl）',
          appliedRatePerKl: 430000,
          taxableMl: 15030000,
          honzokuTaxYen: 6462900,
          specialNotes: '資料14：8/6に30本移出(＋30,000ml)、うち5本が8/7戻入(9/3廃棄)',
        },
        {
          productId: 'I',
          itemName: 'その他の発泡性酒類（試料試飲）',
          rawSummary: '資料9：C（スピリッツ）＋炭酸水で発泡性9.0度・エキス0.0度 2L場内試飲',
          keyBasis: '法5条1項みなし移出・ホップなし10度未満発泡性→その他の発泡性酒類（80,000円/kl × 2,000ml ＝ 160円）',
          appliedRatePerKl: 80000,
          taxableMl: 2000,
          honzokuTaxYen: 160,
        },
      ],
      totalHonzokuYen: 20336321,
      art87ReliefYen: 1525224,
      taxAfterReliefYen: 18811097,
      credits: [
        {
          label: 'A（ビール）8/15移出→8/29戻入4本',
          basis: '法30条1項（1,400ml × 181,000 × 92.5%）',
          deductedMl: 1400,
          creditYen: 234,
        },
        {
          label: 'D原料使用控除（特定大法人ブランデー10L）',
          basis: '法30条3項（10,000ml × 500,000 × 100%）',
          deductedMl: 10000,
          creditYen: 5000,
        },
        {
          label: 'H（スピリッツ）8/6移出→8/7戻入5本',
          basis: '法30条1項（5,000ml × 430,000 × 92.5%）',
          deductedMl: 5000,
          creditYen: 1988,
        },
      ],
      totalCreditYen: 7222,
      finalPayableYen: 18803800,
      verificationNote: '第74回問題・法令基準に基づく検証値です。R6.4改正の租特法87条・R5.10改正の発泡酒区分（134,250 vs 181,000）を網羅しています。',
    },
  },
  {
    id: 'liq-past-73',
    calcId: 'liq-past-73',
    examNo: '第73回',
    eraLabel: '令和5年度',
    lawReferenceDate: '令和5年4月7日（試験問題 p.1「注意事項10」）',
    availability: 'readable',
    availabilityNote: '試験問題（12頁）・答案用紙（26頁）・出題のポイント（PDF）を全頁確認済',
    amendmentWarnings: [
      '【改正注意：R5.10.1発泡酒再編・R6.4租特法87条改正前】G（旧3号ロ）は108,000円/kl、ビールCは200,000円/kl、果実酒Bは90,000円/kl、その他醸造酒Hは120,000円/klの旧税率期です。',
      '【旧租特法87条不適用トラップ】前年度課税移出数量合計 5,500kl ＞ 旧法上限1,300kl のため、中小製造者特例が不適用となります。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/73/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/73/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2023/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/73/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第73回（令和5年・改正注意）',
    q1: {
      pointsAllocated: '30点（問1:15点 / 問2:15点、試験問題 p.3）',
      touanPages: '答案用紙 p.1〜5',
      summary: '問1は場内飲用、酒母もろみ免許不要3事由、保税引取申告、場外詰替届出、災免法7条。問2は特例輸入者 vs それ以外の納期限延長の相違点。',
      parts: [
        {
          label: '問1⑴〜⑸',
          theme: '場内飲用・酒母もろみ免許例外3つ・保税引取申告・場外詰替届出・被災酒類控除要件',
          statutes: '法5条1項2項・法8条・法30条の3・法50条の2・災免法7条',
          answerStyle: '列挙（3つ）・要件・手続説明（76回問1と酷似構造！）',
          mappedTheoryId: 'liq-th-2-1',
          mappedTheoryLabel: '酒2-1 納税義務の成立・みなし移出',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント p.1',
        },
        {
          label: '問2',
          theme: '納期限の延長：特例輸入者 vs 非特例輸入者の相違点',
          statutes: '法30条の6',
          answerStyle: '相違点の比較対照',
          pointsSourceRef: '試験問題 p.3 / 出題のポイント p.1',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.4 / 答案用紙 p.6〜26）',
      touanSummary: '答案用紙26頁（旧法5区分：適用税率〜納付税額）',
      taxMonthLabel: '令和5年8月分（旧法適用）',
      priorFySummary: 'R4年度計 5,500kl ＞ 旧法上限 1,300kl',
      art87Status: '【改正注意】前年度5,500kl＞旧法1,300klにより旧租特法87条不適用',
      products: [
        { productId: 'A', itemName: 'スピリッツ', rawSummary: '麦400・米こうじ200・なつめやし500単蒸45度', keyBasis: 'なつめやし使用＋施行令3条の2対象外→スピリッツ（45度=450,000円/kl）、食品表示法8条1項収去5本控除', appliedRatePerKl: 450000, taxableMl: 172796400, honzokuTaxYen: 77758380 },
        { productId: 'B', itemName: '果実酒', rawSummary: '濃縮りんご果汁(糖180)+ぶどう糖30発酵900L＋煮詰めぶどう単蒸10L(40度)', keyBasis: 'ブランデーアルコール比率400/10,300=3.88%≦10%→果実酒（旧90,000円/kl）', appliedRatePerKl: 90000, taxableMl: 105000000, honzokuTaxYen: 9450000, isPreAmendment: true },
        { productId: 'C', itemName: 'ビール', rawSummary: '麦芽1,000・ホップ180・こうりゃん50・カラメル50・かぼちゃ20・みそ20', keyBasis: 'かぼちゃ20+みそ20=40kg≦50kg(5%)→ビール（旧200,000円/kl）、公的検査送付10本加算', appliedRatePerKl: 200000, taxableMl: 172807200, honzokuTaxYen: 34561440, isPreAmendment: true },
        { productId: 'D', itemName: 'スピリッツ', rawSummary: '麦500・麦こうじ200・麦芽100単蒸留出50度→加水46度', keyBasis: '留出45度超＋最終46度超のため単式蒸留焼酎除外→スピリッツ（460,000円/kl）、無過失盗難100本は非課税', appliedRatePerKl: 460000, taxableMl: 172800000, honzokuTaxYen: 79488000 },
        { productId: 'E', itemName: '合成清酒', rawSummary: '発酵液(米・清酒かす等)に麦・麦こうじ・とうもろこし＋水（14度・清酒類似）', keyBasis: '蒸留酒不使用でも清酒類似酒類規定（米等原料の清酒類似）→合成清酒（100,000円/kl）、過失滅失2,000ml非課税', appliedRatePerKl: 100000, taxableMl: 21000000, honzokuTaxYen: 2100000 },
        { productId: 'F', itemName: 'リキュール', rawSummary: 'かぼちゃ・麦こうじ連蒸75度加水44度470kg＋もち米900・米こうじ400・原アル80kg等（10度）', keyBasis: '蒸留酒470+原アル80=550kgとその他固形分等で清酒・みりん除外→リキュール（120,000円/kl）、8/1(10cs)＋8/3(10cs)両移出', appliedRatePerKl: 120000, taxableMl: 31542000, honzokuTaxYen: 3785040 },
        { productId: 'G', itemName: 'その他の発泡性酒類', rawSummary: '麦芽10・糖類1,000・たんぱく質分解物300・ホップ30等発泡酒＋大麦連蒸80度→40度（8.0度）', keyBasis: '【旧法】発泡酒（麦芽<25%）＋スピリッツ(40度)＝旧23条2項3号ロ（附則36条2項3号 108,000円/kl）。輸出販売場100本免税、1,000ml試飲課税', appliedRatePerKl: 108000, taxableMl: 207288000, honzokuTaxYen: 22387104, isPreAmendment: true },
        { productId: 'H', itemName: 'その他の醸造酒', rawSummary: '米400・米こうじ110・ぶどう糖200発酵こし後、米及び清酒かすを加えてさらにこした（14度）', keyBasis: 'こす際に清酒原料外の「米」を追加→清酒不該当→その他の醸造酒（旧120,000円/kl）、輸出100本免税', appliedRatePerKl: 120000, taxableMl: 17280000, honzokuTaxYen: 2073600, isPreAmendment: true },
        { productId: 'I', itemName: 'その他の発泡性酒類（東京商談会）', rawSummary: '資料14：果実酒＋炭酸（9.0度、エキス2.0度）10本東京商談会→7本外国人飲用・3本持ち帰り', keyBasis: '国内開催のため7本(5,250ml)のみ場外消費相当／製造場移出（持帰3本は法30条1項または移出取消? ※通常10本移出−3本戻入も同一結果、7本=5,250ml × 80,000＝420円）', appliedRatePerKl: 80000, taxableMl: 5250, honzokuTaxYen: 420 },
      ],
      totalHonzokuYen: 231603984,
      art87ReliefYen: 0,
      taxAfterReliefYen: 231603984,
      credits: [
        { label: 'F（リキュール）8/1移出10ケース全量同日戻入', basis: '法30条1項（同一月戻入・8月分は9月期限申告書で控除可）', deductedMl: 21000, creditYen: 2520 },
      ],
      totalCreditYen: 2520,
      finalPayableYen: 231601400,
      verificationNote: '第73回問題（旧法令和5年4月7日基準）に基づく検証値です（Iは10本移出−3本戻入控除240円と整理しても同額420円相当になります）。',
    },
  },
  {
    id: 'liq-past-72',
    calcId: undefined,
    examNo: '第72回',
    eraLabel: '令和4年度',
    lawReferenceDate: '資料から確認できない（試験問題PDFは画像スキャンのためテキスト抽出不可・令和4年度試験）',
    availability: 'scanned_pdf_points_only',
    availabilityNote: '試験問題・答案用紙PDFは画像スキャン（テキスト層なし）のため商品A〜H個別数値・条文基準日の詳細は「資料から確認できない」。国税庁HTML版「出題のポイント」のみ完全読取済。',
    amendmentWarnings: [
      '【改正注意】令和4年度試験（令和5年10月・令和6年4月・令和8年10月改正前）。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/72/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/72/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2022/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/72/touanyoushi.htm',
    },
    q1: {
      pointsAllocated: '資料から確認できない（出題のポイントに第一問問1〜問4構成の記載あり）',
      touanPages: '答案用紙はスキャンPDFのため詳細確認不可',
      summary: '未納税移出のフルコース回！問1：制度の趣旨、問2：事後申告制度（移入明細書＋未納税移入申告書）、問3：継続移入特例、問4：原料用酒類移入明細書の添付宥恕（3月以内届出／3月経過後承認）。',
      parts: [
        {
          label: '問1〜問4',
          theme: '未納税移出の趣旨・事後申告手続・継続移入特例・添付遅延の宥恕手続',
          statutes: '法28条・令34条・令35条',
          answerStyle: '趣旨・手続・特例要件の4問網羅',
          mappedTheoryId: 'liq-th-4-1',
          mappedTheoryLabel: '酒4-1 未納税移出（第28条）',
          pointsSourceRef: '出題のポイント(R4 HTML)',
        },
      ],
    },
    q2: {
      pointsAllocated: '資料から確認できない（出題のポイントに「製造方法等による分類・税率計算・課税標準/輸出免税/場内飲用・租特法特例・戻入/原料使用控除」と記載）',
      touanSummary: 'スキャンPDFのため個別欄詳細は資料から確認できない',
      taxMonthLabel: '資料から確認できない',
      priorFySummary: '資料から確認できない',
      art87Status: '資料から確認できない（出題のポイントで租特法の税率特例の出題に言及）',
      products: [],
      totalHonzokuYen: null,
      art87ReliefYen: null,
      taxAfterReliefYen: null,
      credits: [],
      totalCreditYen: null,
      finalPayableYen: null,
      verificationNote: '第72回は問題PDFにテキスト層が存在しないため、個別商品A〜Hや最終税額は「資料から確認できない」として推測補完を行っていません。公式PDFリンクから直接問題を確認できます。',
    },
  },
  {
    id: 'liq-past-71',
    calcId: 'liq-past-71',
    examNo: '第71回',
    eraLabel: '令和3年度',
    lawReferenceDate: '令和3年4月2日（試験問題 p.1「注意事項10」）',
    availability: 'readable',
    availabilityNote: '試験問題（9頁）・答案用紙（26頁）・出題のポイント（HTML）を全頁確認済',
    amendmentWarnings: [
      '【改正注意：R5.10前・R6.4前・R8.10前】ビール・発泡酒の旧税率、果実酒90,000円/kl、その他醸造酒120,000円/kl、旧租特法87条1,300kl基準が適用されます。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/71/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/71/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2021/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/71/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第71回（令和3年・改正注意）',
    q1: {
      pointsAllocated: '30点（問1・問2⑴〜⑶、試験問題 p.2）',
      touanPages: '答案用紙 p.1〜5',
      summary: '問1：自ら輸出（輸出免税）vs 輸出業者経由（未納税移出）の免除手続。問2：販売業免許の趣旨・免許不要販売（製造場販売・酒場等）＋R2改正の個人販売業の全部譲渡承継手続。',
      parts: [
        {
          label: '問1',
          theme: '輸出免税（自ら輸出）vs 未納税移出（輸出業者経由）の手続（R2改正含む）',
          statutes: '法28条・法29条',
          answerStyle: '手続比較・効果説明',
          mappedTheoryId: 'liq-th-4-1',
          mappedTheoryLabel: '酒4-1 未納税移出',
          pointsSourceRef: '試験問題 p.2 / 出題のポイント(R3)',
        },
        {
          label: '問2⑴〜⑶',
          theme: '販売業免許の趣旨・免許不要事由・R2改正による事業譲渡承継手続と効果',
          statutes: '法9条・法19条',
          answerStyle: '趣旨・要件・手続・法律効果',
          pointsSourceRef: '試験問題 p.2 / 出題のポイント(R3)',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.3 / 答案用紙 p.6〜26）',
      touanSummary: '答案用紙26頁（p.6〜26）',
      taxMonthLabel: '令和3年8月分（旧法適用）',
      priorFySummary: 'R2年度計 5,600kl ＞ 旧法上限 1,300kl',
      art87Status: '【改正注意】前年度5,600kl＞1,300klにより旧租特法87条不適用',
      products: [
        { productId: 'A', itemName: 'その他の醸造酒', rawSummary: '米900・米こうじ320・ぶどう糖500・りんご果汁100L（20度）', keyBasis: 'りんご果汁使用により清酒除外、果実主原料でないためその他の醸造酒（120,000円/kl）。輸出販売場試飲30L加算', appliedRatePerKl: 120000, taxableMl: 77790000, honzokuTaxYen: 9334800, isPreAmendment: true },
        { productId: 'B', itemName: 'リキュール', rawSummary: '米400・米こうじ160・原アル190L・有機酸5発酵こし＋蜂蜜75kg＋水（13.0度）', keyBasis: 'みりん・清酒以外、エキス7度≧2度・13度→リキュール（130,000円/kl）。海外輸出商談会20本全量輸出免税', appliedRatePerKl: 130000, taxableMl: 51840000, honzokuTaxYen: 6739200 },
        { productId: 'C', itemName: 'リキュール', rawSummary: '粉末酒50kg水溶解(14度)＋粉末酒30kg水溶解(10度)混和（12.0度、エキス2.0度）', keyBasis: '粉末酒を水で溶解・混和した液状（エキス2度以上）→リキュール（12.0度のため措法87条の2対象外＝本則120,000円/kl）', appliedRatePerKl: 120000, taxableMl: 25200000, honzokuTaxYen: 3024000 },
        { productId: 'D', itemName: '果実酒', rawSummary: 'ぶどう500kg発酵＋杉チップ10kg浸出（15.0度、エキス6.0度）', keyBasis: '果実酒に施行令で許容された木片（杉チップ）浸出→果実酒（90,000円/kl、他社X混和Y分を含む）', appliedRatePerKl: 90000, taxableMl: 99000000, honzokuTaxYen: 8910000, isPreAmendment: true },
        { productId: 'E', itemName: '発泡酒', rawSummary: '麦芽800・ホップ135・麦720・ばれいしょ75発酵＋麦150追加発酵（6.0度）', keyBasis: '追加発酵の麦150kgも原料重量に含めるため、麦芽比率＝800/(800+720+75+150)＝45.85%＜50%→「発泡酒（25〜50%未満）」167,125円/kl（ビール誤認トラップ）', appliedRatePerKl: 167125, taxableMl: 67200000, honzokuTaxYen: 11230800, isPreAmendment: true },
        { productId: 'F', itemName: '清酒', rawSummary: '米1,000・米こうじ420・清酒かす700発酵こし＋清酒かす50こし（13.0度）', keyBasis: '清酒（3条7号ハ：110,000円/kl）。観光客場内試飲5本(＋3,600ml)課税＋試作Z(水280ml希釈9.4度)1,000ml課税', appliedRatePerKl: 110000, taxableMl: 17283600, honzokuTaxYen: 1901196, isPreAmendment: true },
        { productId: 'G', itemName: 'ビール', rawSummary: '発芽大麦1,000・米100・とうもろこし340・カラメル60・ホップ60＋保存用寒天10kg（6.0度）', keyBasis: '寒天10kgは清澄剤/保存用物品（または1項2号10≦50kg）、麦芽1000/1510=66.2%→ビール（200,000円/kl）。輸出中止9/2戻入300本は8月輸出不可のため課税＋105,000ml', appliedRatePerKl: 200000, taxableMl: 42105000, honzokuTaxYen: 8421000, isPreAmendment: true },
        { productId: 'H', itemName: 'スピリッツ', rawSummary: '米500・米こうじ260・清酒かす300単蒸45度＋食用青色一号1kg＋水（30.0度）', keyBasis: '単式蒸留焼酎に許容されない青色一号添加→スピリッツ（370,000円/kl）', appliedRatePerKl: 370000, taxableMl: 86400000, honzokuTaxYen: 31968000 },
        { productId: 'X・Y・Z', itemName: '再移出X(30L)・混和Y(20L)・試作Z(1L)', rawSummary: '資料9・11：他社X移入200L→80L+D80L=Y→X30L・Y20L移出、試作Z(9.4度)1L場内飲用', keyBasis: 'X・Yともに果実酒(90,000円/kl)、試作ZはFの水希釈のみで清酒(110,000円/kl)かつ法5条1項課税', appliedRatePerKl: 90000, taxableMl: 51000, honzokuTaxYen: 4610, isPreAmendment: true },
      ],
      totalHonzokuYen: 81533606,
      art87ReliefYen: 0,
      taxAfterReliefYen: 81533606,
      credits: [
        { label: 'E（発泡酒）7/20移出→8/2製造場100本・8/5丙蔵置所20本', basis: '法30条1項（自己蔵置所戻入可・乙販売場50本は対象外）。42,000ml×167,125円/kl', deductedMl: 42000, creditYen: 7019 },
        { label: 'X再移出控除(30L)＋Y混和原料使用控除(80L)', basis: '法30条3項（110,000ml × 90,000円/kl）', deductedMl: 110000, creditYen: 9900 },
      ],
      totalCreditYen: 16919,
      finalPayableYen: 81516600,
      verificationNote: '第71回問題（令和3年4月2日基準）に基づく検証値です。Eは追加麦150kgにより麦芽比率が50%未満（45.85%）に落ちる発泡酒トラップです。',
    },
  },
  {
    id: 'liq-past-70',
    calcId: 'liq-past-70',
    examNo: '第70回',
    eraLabel: '令和2年度',
    lawReferenceDate: '令和2年4月3日（試験問題 p.1「注意事項9」）',
    availability: 'readable',
    availabilityNote: '試験問題（8頁）・答案用紙（26頁）・出題のポイント（HTML）を全頁確認済',
    amendmentWarnings: [
      '【改正注意：R2.10.1第1段階改正前】ビール/発泡性基本220,000円/kl・清酒120,000円/kl・果実酒80,000円/kl・醸造酒類140,000円/kl・混成酒20度超1万1千円加算など、現行と大きく異なる旧税率体系です。',
      '【特例制度の希少出題】第一問問2で「構造改革特別区域法第27条（清酒製造体験特例）」が出題されています。',
    ],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/70/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/70/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2020/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/70/touanyoushi.htm',
    },
    ankiDeckPath: '酒税法::本試験過去問::第70回（令和2年・改正注意）',
    q1: {
      pointsAllocated: '30点（問1・問2、試験問題 p.2）',
      touanPages: '答案用紙 p.1〜5',
      summary: '問1：法10条欠格要件（もろみ共通除く）＋法7条2項最低製造数量の適用関係。問2：構造改革特別区域法27条9項の趣旨・非適用時現存酒類の課税関係。',
      parts: [
        {
          label: '問1⑴⑵',
          theme: '法10条製造免許欠格要件（もろみ共通以外）と法7条2項最低製造数量（試験製造・もろみ）',
          statutes: '法7条・法10条',
          answerStyle: '網羅列挙・事例適用（A/B/C製造場）',
          pointsSourceRef: '試験問題 p.2 / 出題のポイント(R2)',
        },
        {
          label: '問2⑴⑵',
          theme: '構造改革特別区域法27条9項の趣旨及び承認失効時・非適用時現存酒類の課税関係',
          statutes: '構造改革特別区域法27条・酒税法5条',
          answerStyle: '趣旨・法的効果説明',
          mappedTheoryId: 'liq-th-2-1',
          mappedTheoryLabel: '酒2-1 納税義務の成立・現存みなし移出',
          pointsSourceRef: '試験問題 p.2 / 出題のポイント(R2)',
        },
      ],
    },
    q2: {
      pointsAllocated: '70点（試験問題 p.3 / 答案用紙 p.6〜26）',
      touanSummary: '答案用紙26頁（p.6〜26：旧税率体系）',
      taxMonthLabel: '令和2年8月分（R2.10改正前）',
      priorFySummary: 'H31/R1年度計 8,400kl ＞ 旧法上限 1,300kl',
      art87Status: '【改正注意】前年度8,400kl＞1,300klにより旧租特法87条不適用',
      products: [
        { productId: 'A', itemName: 'その他の発泡性酒類', rawSummary: 'ぶどう糖・ホップ・大豆たんぱく質物分解物・酵母エキス発酵（5.0度、エキス4.0度）', keyBasis: '糖類＋ホップ＋政令20条物品で発酵（エキス≧2度）→旧23条2項3号イ（80,000円/kl）', appliedRatePerKl: 80000, taxableMl: 25200000, honzokuTaxYen: 2016000, isPreAmendment: true },
        { productId: 'B', itemName: 'みりん', rawSummary: '米1,000・米こうじ500・原アル100L・とうもろこし250（10度・エキス45度）＋ごま単蒸45度（14度、エキス40度）', keyBasis: 'みりん＋単式蒸留焼酎→みりん（3条11号ハ：20,000円/kl、20度換算4,000kgは合成清酒との混同用ダミー）', appliedRatePerKl: 20000, taxableMl: 24000000, honzokuTaxYen: 480000 },
        { productId: 'C', itemName: 'その他の発泡性酒類', rawSummary: '麦芽940・小麦310・ホップ60・でん粉30・かつお節20発酵(ビール)＋小麦スピリッツ(30度)（9.0度）', keyBasis: 'かつお節20≦940×5%=47kg、麦芽940/1300=72.3%＝ビール＋スピリッツのため旧3号ロ除外→基本220,000円/kl', appliedRatePerKl: 220000, taxableMl: 42000000, honzokuTaxYen: 9240000, isPreAmendment: true },
        { productId: 'D', itemName: '清酒', rawSummary: '米400・米こうじ230・原アル160L・有機酸35発酵こし＋単式蒸留焼酎150L（19.0度）', keyBasis: '清酒に単式蒸留焼酎混和（アルコール20度換算重量内）→清酒（旧120,000円/kl）', appliedRatePerKl: 120000, taxableMl: 25920000, honzokuTaxYen: 3110400, isPreAmendment: true },
        { productId: 'E', itemName: '果実酒', rawSummary: 'ぶどう果汁(糖150)+ぶどう糖120発酵(17度)→加水14度＋オーク小片浸出（14.0度）', keyBasis: 'ぶどう糖120≦150かつ最終＜15度＋オーク浸出可→果実酒（旧80,000円/kl）。資料9：8/31輸出移出500本(9/3輸出済)免税', appliedRatePerKl: 80000, taxableMl: 36000000, honzokuTaxYen: 2880000, isPreAmendment: true },
        { productId: 'F', itemName: '発泡酒', rawSummary: '発芽大麦700・小麦200・とうもろこし500・ホップ5・ココア5（4度）＋蜂蜜30kg（3.0度）', keyBasis: '蜂蜜30kg＋ココア5kg＝35kg＝700×5%だが後工程発酵時追加等で要検討：発泡酒（麦芽700/1435=48.78%＜50%→25〜50%未満＝178,125円/kl）', appliedRatePerKl: 178125, taxableMl: 33600000, honzokuTaxYen: 5985000, isPreAmendment: true },
        { productId: 'G', itemName: 'リキュール', rawSummary: 'みりん＋みりんかす(みりん)に連蒸焼酎＋酒石酸混和物を加えた（13.0度、エキス40.0度）', keyBasis: '酒石酸添加により連蒸焼酎がスピリッツ化→みりん＋スピリッツ＝リキュール（13度＝130,000円/kl）', appliedRatePerKl: 130000, taxableMl: 30240000, honzokuTaxYen: 3931200 },
        { productId: 'H', itemName: 'スピリッツ', rawSummary: '煮つめたりんご150kg・なつめやし250kg発酵単蒸50度→加水12.0度', keyBasis: '留出50度（焼酎除外）・なつめやし（ブランデー除外）→スピリッツ12.0度（370,000円/kl）', appliedRatePerKl: 370000, taxableMl: 48600000, honzokuTaxYen: 17982000 },
        { productId: 'I・J・L', itemName: '粉末酒I(5kg)・もろみJ(180ml)・混和L(50L)', rawSummary: '資料6(粉末酒承認通知9/11＞8/30移出→0.73L換算)・資料7(もろみ180ml/こしたもの0.5度は酒類外)・資料10(L37度50L)', keyBasis: 'I:5×0.73=3,650ml×390k=1,423円 / J:180ml×140k=25円 / L:50,000ml×370k=18,500円', appliedRatePerKl: 370000, taxableMl: 53830, honzokuTaxYen: 19948, isPreAmendment: true },
      ],
      totalHonzokuYen: 45644548,
      art87ReliefYen: 0,
      taxAfterReliefYen: 45644548,
      credits: [
        { label: 'D（清酒）7/10移出→8/3製造場戻入10本', basis: '法30条1項（7,200ml×120k=864円 ※丙販売場への返品30本は他販売場のため控除対象外）', deductedMl: 7200, creditYen: 864 },
        { label: 'L原料使用控除（8/19使用 課税済原料用アルコール60度2L）', basis: '法30条3項（2,000ml × 600,000円/kl＝1,200円）', deductedMl: 2000, creditYen: 1200 },
      ],
      totalCreditYen: 2064,
      finalPayableYen: 45642400,
      verificationNote: '第70回問題（R2.10改正前の旧税率期）に基づく検証値です。粉末酒承認通知到達時期や丙販売場への返品除外など重要論点が豊富です。',
    },
  },
  {
    id: 'liq-past-69',
    calcId: undefined,
    examNo: '第69回',
    eraLabel: '令和元年度',
    lawReferenceDate: '資料から確認できない（試験問題・答案用紙PDFが画像スキャンのためテキスト抽出不可）',
    availability: 'scanned_pdf_points_only',
    availabilityNote: '試験問題・答案用紙PDFは画像スキャン（テキスト層なし）のため数値・原料詳細は「資料から確認できない」。国税庁HTML版「出題のポイント」のみ読取済。',
    amendmentWarnings: ['【改正注意】令和元年度試験（R2.10・R5.10・R6.4・R8.10改正前）。'],
    ntaUrls: {
      mondai: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/69/pdf/mondai_shuzei.pdf',
      touan: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/69/pdf/touan_shuzei.pdf',
      point: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/point2019/07.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/shikenkekka/69/touanyoushi.htm',
    },
    q1: {
      pointsAllocated: '資料から確認できない（出題のポイントより免税制度概要＆みなし製造適用除外の要件を出題）',
      touanPages: 'スキャンPDFのため詳細不明',
      summary: '出題のポイント（HTML）より、①酒類に係る酒税の免税制度の概要、②みなし製造の適用除外要件の理解を問う出題であることが確認できます。',
      parts: [
        {
          label: '第一問',
          theme: '酒類に係る酒税の免税制度の概要等／みなし製造の適用除外の要件',
          statutes: '法28条〜29条・法43条',
          answerStyle: '概要・適用除外要件（詳細設問は画像PDFのため確認不可）',
          mappedTheoryId: 'liq-th-6-2',
          mappedTheoryLabel: '酒6-2 みなし製造／酒4-1 未納税移出',
          pointsSourceRef: '出題のポイント(R1 HTML)',
        },
      ],
    },
    q2: {
      pointsAllocated: '資料から確認できない',
      touanSummary: 'スキャンPDFのため解答欄詳細は資料から確認できない',
      taxMonthLabel: '資料から確認できない',
      priorFySummary: '資料から確認できない',
      art87Status: '資料から確認できない',
      products: [],
      totalHonzokuYen: null,
      art87ReliefYen: null,
      taxAfterReliefYen: null,
      credits: [],
      totalCreditYen: null,
      finalPayableYen: null,
      verificationNote: '第69回は問題PDFが画像スキャンのため、具体的な数値・商品構成は「資料から確認できない」として推測補完を行っていません。',
    },
  },
  {
    id: 'liq-past-68',
    calcId: undefined,
    examNo: '第68回',
    eraLabel: '平成30年度',
    lawReferenceDate: '資料から確認できない（国立国会図書館WARPアーカイブがHTTP 403のためアクセス不可）',
    availability: 'warp_403_unavailable',
    availabilityNote: '国立国会図書館WARPアーカイブがHTTP 403を返したため、試験問題・答案用紙・出題のポイントはすべて「資料から確認できない」。',
    amendmentWarnings: ['【改正注意】平成30年度試験のため現行法令と異なる。'],
    ntaUrls: {
      mondai: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      touan: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      point: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
    },
    q1: {
      pointsAllocated: '資料から確認できない',
      touanPages: '資料から確認できない',
      summary: 'WARPアーカイブがHTTP 403のため資料から確認できない。',
      parts: [],
    },
    q2: {
      pointsAllocated: '資料から確認できない',
      touanSummary: '資料から確認できない',
      taxMonthLabel: '資料から確認できない',
      priorFySummary: '資料から確認できない',
      art87Status: '資料から確認できない',
      products: [],
      totalHonzokuYen: null,
      art87ReliefYen: null,
      taxAfterReliefYen: null,
      credits: [],
      totalCreditYen: null,
      finalPayableYen: null,
      verificationNote: '資料から確認できない。',
    },
  },
  {
    id: 'liq-past-67',
    calcId: undefined,
    examNo: '第67回',
    eraLabel: '平成29年度',
    lawReferenceDate: '資料から確認できない（国立国会図書館WARPアーカイブがHTTP 403のためアクセス不可）',
    availability: 'warp_403_unavailable',
    availabilityNote: '国立国会図書館WARPアーカイブがHTTP 403を返したため、試験問題・答案用紙・出題のポイントはすべて「資料から確認できない」。',
    amendmentWarnings: ['【改正注意】平成29年度試験のため現行法令と異なる。'],
    ntaUrls: {
      mondai: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      touan: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      point: 'https://warp.da.ndl.go.jp/info:ndljp/pid/11373864/www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
      portal: 'https://www.nta.go.jp/taxes/zeirishi/zeirishishiken/zeirishi.htm',
    },
    q1: {
      pointsAllocated: '資料から確認できない',
      touanPages: '資料から確認できない',
      summary: 'WARPアーカイブがHTTP 403のため資料から確認できない。',
      parts: [],
    },
    q2: {
      pointsAllocated: '資料から確認できない',
      touanSummary: '資料から確認できない',
      taxMonthLabel: '資料から確認できない',
      priorFySummary: '資料から確認できない',
      art87Status: '資料から確認できない',
      products: [],
      totalHonzokuYen: null,
      art87ReliefYen: null,
      taxAfterReliefYen: null,
      credits: [],
      totalCreditYen: null,
      finalPayableYen: null,
      verificationNote: '資料から確認できない。',
    },
  },
];

export interface LiquorTheoryFrequencyRow {
  theme: string;
  tier: LiquorFrequencyTier;
  confirmedCountNote: string;
  recentYears: string;
  mappedTheoryId?: string;
  mappedTheoryLabel: string;
  studyCore: string;
}

export const LIQUOR_THEORY_FREQUENCY: LiquorTheoryFrequencyRow[] = [
  {
    theme: '未納税移出（事後申告・事前承認・宥恕・輸出業者経由）',
    tier: '頻出',
    confirmedCountNote: '確認可能8回中 少なくとも4回（69, 71, 72, 76通常 ※76再試験も免税/控除系統）',
    recentYears: '第76回通常(問2), 第72回(全問), 第71回(問1), 第69回',
    mappedTheoryId: 'liq-th-4-1',
    mappedTheoryLabel: '酒4-1 未納税移出（第28条）',
    studyCore: '趣旨（二重課税・消費地課税・未転嫁防止）＋事後申告(移入明細書・移入申告書)と事前承認の切分け＋継続移入特例＋3月以内/3月超宥恕',
  },
  {
    theme: '納税義務の成立・みなし移出（場内飲用・現存）・酒母もろみ免許例外',
    tier: '頻出',
    confirmedCountNote: '確認可能回で少なくとも3〜4回（70, 73, 76通常, 76再試験）',
    recentYears: '第76回通常・再試験(問1), 第73回(問1), 第70回(問2⑵)',
    mappedTheoryId: 'liq-th-2-1',
    mappedTheoryLabel: '酒2-1 納税義務の成立及び移出等とみなす場合',
    studyCore: '移出時・引取時課税の趣旨＋場内飲用（不法侵入者は飲用者を製造者とみなし直ちに賦課徴収）＋免許消滅時現存＋酒母もろみ免許不要3事由',
  },
  {
    theme: '輸出免税・輸出酒類販売場（法29条・措法87条の6）・災害減免法7条',
    tier: '頻出',
    confirmedCountNote: '確認可能回で少なくとも4回（69, 71, 73, 76通常・再試験）',
    recentYears: '第76回通常・再試験(問1), 第73回(問1⑸), 第71回(問1), 第69回',
    mappedTheoryId: 'liq-th-4-1',
    mappedTheoryLabel: '酒4-1 周辺・免税/災免法7条（未収録支柱は追加強化推奨）',
    studyCore: '輸出免税の証明保存（R2改正）と輸出業者経由未納税の切分け、災免法7条（販売所持・災害亡失・保険補てん控除・500円未満不適用・翌月以後控除/還付）',
  },
  {
    theme: '製造免許・販売業免許（欠格要件法10条・最低製造数量・不要販売・譲渡承継）',
    tier: '準頻出',
    confirmedCountNote: '確認2回（70回問1, 71回問2）＋75回関連',
    recentYears: '第71回(問2), 第70回(問1)',
    mappedTheoryLabel: '免許制度柱（現在LIQUOR_THEORIES未収録のため要追加）',
    studyCore: '法7条2項最低製造数量（試験製造・もろみ特例）、法10条欠格事由、法9条販売業免許例外（製造場販売・酒場料飲店）と個人全部譲渡のみなし免許手続',
  },
  {
    theme: '保税地域引取の申告納税・特例輸入者の納期限延長・場外詰替届出（手続系）',
    tier: '準頻出',
    confirmedCountNote: '確認2回（73回問1・問2, 76通常問1⑶⑷）',
    recentYears: '第76回通常(問1⑶⑷), 第73回(問1⑶⑷・問2)',
    mappedTheoryLabel: '保税申告・納期限延長・詰替届出柱（未収録）',
    studyCore: '保税引取＝申告納税（原則：引取前申告／特例輸入者：翌月末特例申告）と賦課課税（携帯品等）の対比、法30条の6担保有無と期限延長比較',
  },
  {
    theme: 'みなし製造の原則・適用除外／戻入れ控除／構造改革特区法27条（清酒体験特例）',
    tier: '単発',
    confirmedCountNote: 'みなし製造69回・特区法70回問2・戻入/原料使用控除76再試験問2',
    recentYears: '第76回再試験(問2), 第70回(問2), 第69回',
    mappedTheoryId: 'liq-th-6-2',
    mappedTheoryLabel: '酒6-2 みなし製造／酒4-6 控除等',
    studyCore: '法43条（消費直前混和・自家用梅酒等の4大要件）、法30条（戻入れ控除・みなし戻入・再移出/原料使用控除）、特区法27条9項（承認取消失効時の継続製造承認と不適用時課税）',
  },
];

export interface LiquorCalcPatternRow {
  topic: string;
  tier: LiquorCalcPatternTier;
  frequency: string;
  keyCheckpoints: string;
}

export const LIQUOR_CALC_PATTERNS: LiquorCalcPatternRow[] = [
  {
    topic: '原料・製法からの8〜10品目判定＆判定理由記述（A〜H＋I/J）',
    tier: '毎年の基本パターン',
    frequency: '確認全7回（70〜76再試験）100%出題・最重要得点源',
    keyCheckpoints:
      '麦芽比率（ホップ・水以外分母）＋施行令6条1項2号の5%枠 / 単蒸45度超＆連蒸36度超 / ウイスキー95度未満＆10%比率 / ぶどう糖類＞果実糖の甘味果実酒判定 / みりん40度エキス・とうもろこし',
  },
  {
    topic: '移出数量の加減算（輸出免税・輸出酒類販売場・収去・場内試飲・国内商談会・戻入時期）',
    tier: '毎年の基本パターン',
    frequency: '確認全7回 100%出題（資料7〜14/15で毎年6〜8項目）',
    keyCheckpoints:
      '法6条の4（食品衛生法28①・薬機法69⑥・食品表示法8①収去＝非課税 vs 任意品質検査＝課税）/ 在外日本大使館＝輸出免税 vs 在日外国大使館＝課税 / 海外商談会＝輸出免税 vs 東京商談会＝課税 / 場内見学試飲＝みなし移出課税 vs 不法侵入飲用・無過失盗難＝非課税',
  },
  {
    topic: '発泡酒・第3のビールの変遷（3条18号イ/ロ・旧23条2項3号イ/ロ・R8.10一本化）',
    tier: '変化しやすい論点',
    frequency: '70回〜76回再試験まで毎年連続出題（法令改正により税率区分が頻繁に変化）',
    keyCheckpoints:
      'R5.10〜R8.9は「ベース麦芽＜50%の発泡酒＋スピリッツ」のみ134,250円/kl、麦芽50%以上や焼酎25度混和は181,000円/kl。R8.10.1以降は155,000円/klへ完全一本化！',
  },
  {
    topic: '工場内希釈・炭酸混和・粉末酒（法43条みなし製造除外＆措法87条の2低アル特例）',
    tier: '近年の重点',
    frequency: '74回(I)・75回(J)・76通常(I)・76再試験(I・J)と4回連続出題',
    keyCheckpoints:
      '「水のみ混和」はみなし製造外で元品目を維持。低アル特例（87条の2）は「発泡性を有するものを除く」ため、76再試験I(11度発泡)や75G(10度発泡)は特例除外に要注意！',
  },
  {
    topic: 'R6.4改正 租税特別措置法87条（累進圧縮＋最大品目数量割合＋特定大法人原料使用控除）',
    tier: '近年の重点',
    frequency: '74回・75回・76通常・76再試験（R6.4以降4回すべて出題）',
    keyCheckpoints:
      '①前年度計≦3,000kl ②最大品目（≦400kl:100% / ≦1,000kl:75%） ③当年度4〜7月累計＋8月本則税額の3区分（5,000万以下20% / 8,000万以下10% / 1億以下5%／枠跨ぎ按分注意！） ④特定大法人（丁等）からの課税済原料使用は100%税率で控除',
  },
];

export interface LiquorNormalVsReexamRow {
  axis: string;
  normal76: string;
  kumamoto76: string;
  takeaway: string;
}

export const LIQUOR_76_NORMAL_VS_REEXAM: LiquorNormalVsReexamRow[] = [
  {
    axis: '第一問（理論・30点）構成',
    normal76: '問1⑴〜⑸（納税義務成立・酒母もろみ免許例外・保税引取・場外詰替・災免法7条）＋問2（未納税移出の事後申告/承認/宥恕）',
    kumamoto76: '同型の「問1⑴〜⑸＋問2」構成を採用しつつ、戻入れ・原料使用控除等へ軸足をシフト',
    takeaway: '第73回・第76回通常・第76回再試験ともに「小問5連発（問1）＋重要手続・比較（問2）」の型が定着',
  },
  {
    axis: '第二問・品目判定の焦点',
    normal76: 'みりん(D・とうもろこし)、ブランデー(C・果実酒蒸留＋スピリッツ)、ビール2種(B・Gの1項2号5%枠)、単蒸55度超(F)',
    kumamoto76: 'みりん(A・連蒸焼酎＋とうもろこし)、甘味果実酒(B)、竹炭95度→50度(C)、ウイスキー連蒸(D)、合成清酒(F)、発泡酒H（小麦麦芽100%＋焼酎25度）',
    takeaway: 'どちらも「みりん(エキス40度＋とうもろこし)」「5%上限」「蒸留酒の度数・ろ過・原材料要件」を濃密に検証',
  },
  {
    axis: '資料（免税・収去・試飲・控除）',
    normal76: '在外日本大使館(免)・食品衛生法収去(非課)・アメリカ商談会(免)・9/1戻入(無関係)・輸出販売場(外免/日課)・8/8→8/10同一月戻入',
    kumamoto76: '東京商談会(課)・薬機法収去(非課)・工場内外国人試飲(課)・不法侵入勝手飲用(非課・無過失)・同一月戻入(A)・特定大法人からの原料使用控除(H:50L×25万)',
    takeaway: '通常と再試験で「同テーマの表裏（海外商談会vs国内商談会／食品衛生法vs薬機法／任意盗難vs不法飲用／戻入のみvs特定大法人原料使用控除）」が対になっています',
  },
  {
    axis: '租特法87条の計算ポイント',
    normal76: '4〜7月累計 8,100万円＋8月 1,787万円＝9,887万円（≦1億、G 550kl→75%圧縮で3.75%軽減）※Dみりん誤認で1億超え罠',
    kumamoto76: '4〜7月累計 3,000万円＋8月 1,238万円＝4,238万円（≦5,000万、B 400kl→100%で20%軽減）＋特定大法人の100%控除対比',
    takeaway: '枠跨ぎ・枠上限手前設定、かつ戻入控除時は軽減後実効税率・原料使用控除時は供給元税率(100%)を正確に使い分ける設計',
  },
];

export interface LiquorCrossYearHapposhuRow {
  exam: string;
  product: string;
  ingredients: string;
  legalBasis: string;
  appliedRate: string;
  reformImpactR810: string;
}

export const LIQUOR_HAPPOSHU_CROSS_YEAR: LiquorCrossYearHapposhuRow[] = [
  {
    exam: '第70回 (R2.8)',
    product: '商品A / F / C',
    ingredients: 'A:糖類+ホップ+大豆分解 / F:発芽大麦48.8% / C:ビール+小麦スピリッツ(9度)',
    legalBasis: 'A:旧23条2項3号イ / F:麦芽25〜50%未満 / C:ビールベースのため旧3号ロ除外',
    appliedRate: 'A:80,000 / F:178,125 / C:220,000 円/kl',
    reformImpactR810: 'R8.10.1以降はA・F・Cのすべて（10度未満・発泡性）が発泡酒/ビール155,000円/kl圏内へ統合（※Cはビール＋スピリッツ＝発泡酒3条18号ロで155,000円/kl）',
  },
  {
    exam: '第71回 (R3.8)',
    product: '商品E / G',
    ingredients: 'E:麦芽800+麦870+ばれいしょ75(45.8%) / G:発芽大麦1,000(66.2%)+寒天10kg',
    legalBasis: 'E:麦芽25〜50%未満発泡酒 / G:寒天許容・麦芽50%超→ビール',
    appliedRate: 'E:167,125 / G:200,000 円/kl',
    reformImpactR810: 'R8.10.1以降はどちらも155,000円/klへ一本化',
  },
  {
    exam: '第73回 (R5.8)',
    product: '商品C / G',
    ingredients: 'C:ビール(かぼちゃ20+みそ20≦5%) / G:麦芽10(<25%)発泡酒+大麦連蒸スピリッツ40度',
    legalBasis: 'C:ビール / G:旧23条2項3号ロ（附則36条2項3号・新ジャンル）',
    appliedRate: 'C:200,000 / G:108,000 円/kl',
    reformImpactR810: 'R5.10に新ジャンルが発泡酒へ統合(134,250円)、さらにR8.10に155,000円/klへ完全一本化',
  },
  {
    exam: '第74回 (R6.8)',
    product: '商品A / D / F',
    ingredients: 'A:ビール(レモン・カモミール≦5%) / D:りんご発泡+ブランデー+ホップ / F:麦芽44.4%発泡酒+大麦連蒸40度',
    legalBasis: 'D:3条18号ロ(181k) / F:3条18号ロかつ旧3号ロ該当(附則36条5項2号)',
    appliedRate: 'A:181,000 / D:181,000 / F:134,250 円/kl',
    reformImpactR810: 'R8.10.1以降はA・D・Fいずれも155,000円/klへ一本化（麦芽比率・旧3号ロ判定による税率差消滅、ただし品目判定「ビール vs 発泡酒」は依然必須！）',
  },
  {
    exam: '第75回 (R7.8)',
    product: '商品C / H / J',
    ingredients: 'C:麦芽62.5%+大麦スピリッツ40度 / H:麦芽47.98%+そば16kg(>5%) / J:F(非発泡)+炭酸水',
    legalBasis: 'C:ベース50%超→旧3号ロ除外 / H:3条18号イ(25〜50%未満) / J:3条18号ロ(炭酸水・麦・蜂蜜)',
    appliedRate: 'C:181,000 / H:155,000 / J:181,000 円/kl',
    reformImpactR810: 'R8.10.1以降はC・H・Jすべて155,000円/kl（R7年度時点の複雑な181k vs 155k vs 134.25kの分岐が完全解消）',
  },
  {
    exam: '第76回 通常・再 (R8.8)',
    product: '通常 B・E・G / 再 H',
    ingredients: '通常B・G:ビール / 通常E:みかん甘味果実外+炭酸8度 / 再H:発芽小麦100%+大麦連蒸焼酎25度',
    legalBasis: '通常E:ホップなし・10度未満→3条3号ハ / 再H:ベース50%超＋添加酒が焼酎→181,000円',
    appliedRate: '通常B・G・再H:181,000 / 通常E:80,000 円/kl',
    reformImpactR810: 'R8.10.1以降はビール・発泡酒（通常B・G・再H）155,000円/kl、その他の発泡性酒類（通常E）は100,000円/kl（80,000円特例期間R8.9.30終了に注意！）',
  },
];

export interface LiquorStudyPriorityItem {
  rank: LiquorPriorityRank;
  title: string;
  targetSide: '理論（第一問）' | '計算（第二問）' | '理論・計算横断';
  evidenceBasis: string;
  uncertaintyNote: string;
  concreteAction: string;
  linkedTheoryId?: string;
  linkedAnkiDeck?: string;
}

export const LIQUOR_STUDY_PRIORITIES: LiquorStudyPriorityItem[] = [
  {
    rank: 'S',
    title: '品目分類（4分類17品目＋施行令6条5%枠・蒸留酒度数・みりん）',
    targetSide: '計算（第二問）',
    evidenceBasis: '出題実績：読取可能全7回(100%)でA〜Hの品目＆判定理由が出題。直近性：76通常・再とも配点中核。現行法上：R8.10以降も税率適用前提として品目判定は不変の根幹。',
    uncertaintyNote: '「特定原料（こんぶ・そば等）が次回も出る」とは断定できませんが、条文構造上、麦芽比率・副原料5%・蒸留機/留出度数・糖類比較の4軸判定は出題形式上ほぼ不可避です。',
    concreteAction: '問題用紙余白に「①発泡性有無 ②麦芽比率(1項2号5%上限) ③蒸留機・留出度数 ④糖類vs果汁糖類」の4行を即メモしてから判定に入る',
    linkedTheoryId: 'liq-th-1-1',
    linkedAnkiDeck: '酒税法::本試験過去問::発泡酒・法改正横断対策',
  },
  {
    rank: 'S',
    title: '課税標準数量の加減算（収去・輸出免税・輸出販売場・場内飲用・戻入時期）',
    targetSide: '理論・計算横断',
    evidenceBasis: '出題実績：全7回で資料7〜14/15として毎年5〜7論点出題。直近76通常・再では「海外vs国内商談会」「不法侵入無過失vs場内外国人試飲」が対で出題。現行法上も恒久規定。',
    uncertaintyNote: 'どの個別事由（収去の根拠法等）が選ばれるかは年度により変わりますが、法5条（みなし移出）・法6条の4（収去）・法29条（輸出）・措法87の6の判断枠組は安定しています。',
    concreteAction: 'Anki演習で76通常・76再試験・75・74の「資料カード」を1日5分回転し、特に「9/1移出」「8/28→9/3戻入」「在日外国大使館」の即答力を仕上げる',
    linkedTheoryId: 'liq-th-2-1',
    linkedAnkiDeck: '酒税法::本試験過去問::第76回 通常（令和8年）',
  },
  {
    rank: 'S',
    title: 'R6.4改正 租税特別措置法87条＋R8.10.1以降の最新税率体系',
    targetSide: '計算（第二問）',
    evidenceBasis: '出題実績：R6(74回)・R7(75回)・R8(76通常・76再)の改正後4回すべてで出題。現行法上、第77回以降は令和8年10月1日施行の一本化税率（ビール系155,000円/kl、その他発泡性100,000円/kl、87条の2の原則10万円復帰等）が基準となるため最重要。',
    uncertaintyNote: '過去問（76回以前）の数字を丸暗記するとR8.10以降の税率（例：ビール181k→155k、87条の2の8万円→10万円）で失点するリスクがあります。必ず問題文末尾の【参考資料】を読む習慣とセットで対策してください。',
    concreteAction: '過去問を解く際は「①前年度3,000kl・最大品目圧縮率(100%/75%/50%/0%)」「②4〜7月累計枠跨ぎ」「③87条の2発泡性除外」「④R8.10後の税率差」をセットで確認する',
    linkedAnkiDeck: '酒税法::本試験過去問::発泡酒・法改正横断対策',
  },
  {
    rank: 'A',
    title: '未納税移出（28条）・輸出免税（29条）・戻入れ/原料使用控除（30条）',
    targetSide: '理論・計算横断',
    evidenceBasis: '出題実績：69・71・72・76通常・76再試験の第一問で繰返し登場し、第二問の控除欄でも70・71・73・74・75・76通常・76再すべてで出題。',
    uncertaintyNote: '76通常で28条、76再試験で控除関連が出題された直後のため、次回まったく同じ問い方が出る保証はありません（連続出題も間隔空けも両方あり得ます）。手続・宥恕・控除時期の正確さで差がつきます。',
    concreteAction: '酒4-1・酒4-6の5段階暗記と合わせ、特定大法人からの課税済原料使用控除（100%税率）vs 自己戻入控除（軽減後実効税率）の計算パターンを定着させる',
    linkedTheoryId: 'liq-th-4-1',
    linkedAnkiDeck: '酒税法::本試験過去問::第76回 熊本再試験（令和8年）',
  },
  {
    rank: 'A',
    title: '納税義務の成立・みなし移出（法5条）・酒母もろみ免許例外・災免法7条',
    targetSide: '理論（第一問）',
    evidenceBasis: '出題実績：70回・73回・76通常・76再試験で「問1の小問形式」として高い確率で組み込まれています。',
    uncertaintyNote: '問1が小問5問形式になると1問あたりの配点が小さく（各3点前後）、列挙漏れや要件の詰め甘さがダイレクトに失点に直結します。',
    concreteAction: '酒2-1を中核に、災免法7条（500円未満・保険補てん・翌月以後）や酒母・もろみ免許不要3事由を小問カード化して即答できるようにする',
    linkedTheoryId: 'liq-th-2-1',
  },
  {
    rank: 'B',
    title: '保税地域引取・納期限延長（30条の6）・詰替届出・販売業免許（譲渡承継）',
    targetSide: '理論（第一問）',
    evidenceBasis: '出題実績：71回（販売業免許・譲渡）、73回（保税引取・納期限延長・詰替）、76通常（問1⑶⑷で再出題）と準頻出サイクル（約2〜3年おき）。',
    uncertaintyNote: '76通常問1で保税・詰替が出た直後のため次回の出題確率は未確定ですが、手続規定は知識がないと白紙になりやすい領域です。',
    concreteAction: '特例輸入者 vs 非特例輸入者の比較表（申告期限・担保・延長期間）と販売業免許不要事由・譲渡承継を整理する',
  },
  {
    rank: 'C',
    title: 'みなし製造（法43条）単体論述・構造改革特区法27条・個別特別規定',
    targetSide: '理論・計算横断',
    evidenceBasis: '出題実績：69回（みなし製造）、70回問2（構造改革特区法27条）など単発寄り。ただし計算資料9/14/15（水希釈・炭酸混和）では法43条が実務判断の前提になります。',
    uncertaintyNote: '特区法のような単発論点は出題予測の確度が低いため、深追いせず参考資料条文の読み取りと法43条（酒6-2）の適用除外4要件の確実な維持に留めるのが効率的です。',
    concreteAction: '酒6-2（消費直前混和・自家用特例）を落とさず、水のみ混和が法43条のみなし製造に該当しないことのみ計算で即応できるようにする',
    linkedTheoryId: 'liq-th-6-2',
  },
];

export const LIQUOR_STANDARD_6_STEPS = [
  {
    step: 'Ⅰ 品目判定・判定理由',
    checklist: [
      '発泡性の有無（炭酸ガス・アルコール分10度未満か）',
      'ビール5%枠：施行令6条1項2号のみ麦芽重量の5%上限、1項1号（とうもろこし・米・でん粉・カラメル等）は分母算入のみ',
      '蒸留酒：連蒸36度未満・単蒸45度以下（留出時＆最終）、ウイスキー/ブランデーは95度未満蒸留＆アルコール総量10%以上',
      '果実酒・みりん：加糖量≦果実含有糖類重量＆15度未満／みりん15度未満＆エキス分40度以上',
    ],
  },
  {
    step: 'Ⅱ 課税標準数量（ml）',
    checklist: [
      '「表に含まれている」→ 収去（法6条の4：食衛法28①・薬機法69⑥・食表法8①）／輸出免税（法29条・在外大使館等）／輸出酒類販売場（措法87の6・非居住者のみ）を控除',
      '「表のほか」→ 場内試飲・見学試飲（法5条1項）／国内商談会消費／無償提供／公的検査機関への任意送付／在日外国大使館／輸出中止で未輸出（71G）を加算',
      '非課税：不法侵入者の無過失飲用（法5条1項ただし書）・無過失盗難・過失滅失（移出/飲用なし）・翌月9月移出事象',
    ],
  },
  {
    step: 'Ⅲ 適用税率・本則税額',
    checklist: [
      'R8.10.1以降はビール系155,000円/kl、その他発泡性100,000円/kl、87条の2（非発泡性・9度未満等）は問題文末尾【参考資料】の適用時点条文で必ず最終確認！',
      '措法87条の2の低アル特例は「発泡性を有するものを除く」（75G・76再Iは除外トラップ）',
      '1品目（区分）ごとに「課税標準数量(ml) ÷ 1,000,000 × 適用税率」を算出し、1円未満切捨て',
    ],
  },
  {
    step: 'Ⅳ 特例税額（措法87条）',
    checklist: [
      '前年度課税移出数量合計 ≦ 3,000kl 確認（旧法73回以前は1,300kl）',
      '前年度最大品目数量による乗数確認（≦400kl:100% / ≦1,000kl:75% / ≦1,500kl:50% / 1,500kl超:0%）',
      '4〜7月累計＋8月本則合計で3段階枠（5,000万以下20% / 8,000万以下10% / 1億以下5%）の枠跨ぎを確認し、軽減額を計算（1円未満切捨て）',
    ],
  },
  {
    step: 'Ⅴ 戻入・移入控除（法30条）',
    checklist: [
      '戻入れ（30条1項）：自己製造場または自己蔵置所への戻入れのみ対象（他販売場・丙販売場への返品は除外！）',
      '同一月内の移出・戻入：8月移出→8月戻入は「翌月9月以後に期限到来する申告書（＝8月分申告書は9/30期限）」で控除対象。控除税率は適用後実効税率',
      '原料使用・再移出控除（30条3項）：他社（特に特定大法人）からの課税済移入酒類を原料使用・再移出した場合、供給元負担税率（特定大法人＝100%）で控除',
    ],
  },
  {
    step: 'Ⅵ 納付すべき酒税額',
    checklist: [
      '「④ 課税標準数量に対する酒税額（軽減後） − ⑤ 控除を受けようとする酒税額」を算定',
      '最終納付税額は国税通則法に基づき「100円未満切捨て」して解答欄に転記する',
    ],
  },
];
