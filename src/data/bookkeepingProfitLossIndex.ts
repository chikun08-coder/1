import { CalculationItem } from '../types';

export type BookkeepingModuleKey =
  | 'wb_ch2_3'
  | 'wb_ch4a'
  | 'wb_ch4b_5'
  | 'wb_ch6_7'
  | 'wb_ch8_9'
  | 'wb_ch10_11'
  | 'wb_ch12'
  | 'ex_ch2_3'
  | 'ex_ch4_5'
  | 'ex_ch6'
  | 'ex_ch7_8'
  | 'ex_ch9'
  | 'ex_ch10'
  | 'ex_ch11'
  | 'ex_ch12';

export interface BookkeepingIndexEntry {
  id: string;
  kind: 'workbook' | 'example';
  chapter: number;
  problemNumber: string;
  title: string;
  rank?: 'A' | 'B' | 'C';
  targetMinutes: number;
  moduleKey: BookkeepingModuleKey;
  firstGuideId?: string;
  firstExampleId?: string;
}

export const BOOKKEEPING_PL_INDEX: BookkeepingIndexEntry[] = [
  {
    "id": "bk-wb-ch2-1",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-1",
    "title": "原価率(1)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-1",
    "firstExampleId": "bk-ex-ch2-1"
  },
  {
    "id": "bk-wb-ch2-2",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-2",
    "title": "原価率(2)",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-1",
    "firstExampleId": "bk-ex-ch2-1"
  },
  {
    "id": "bk-wb-ch2-3",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-3",
    "title": "返品等",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-2",
    "firstExampleId": "bk-ex-ch2-4"
  },
  {
    "id": "bk-wb-ch2-4",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-4",
    "title": "割引",
    "rank": "A",
    "targetMinutes": 2,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-2",
    "firstExampleId": "bk-ex-ch2-5"
  },
  {
    "id": "bk-wb-ch2-5",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-5",
    "title": "返品等と原価率",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-3",
    "firstExampleId": "bk-ex-ch2-6"
  },
  {
    "id": "bk-wb-ch2-6",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-6",
    "title": "他勘定振替(1)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-4",
    "firstExampleId": "bk-ex-ch2-7"
  },
  {
    "id": "bk-wb-ch2-7",
    "kind": "workbook",
    "chapter": 2,
    "problemNumber": "問題 2-7",
    "title": "他勘定振替(2)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch2-4",
    "firstExampleId": "bk-ex-ch2-7"
  },
  {
    "id": "bk-wb-ch3-1",
    "kind": "workbook",
    "chapter": 3,
    "problemNumber": "問題 3-1",
    "title": "分記法(1)・売上原価対立法(1)・三分法",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch3-1",
    "firstExampleId": "bk-ex-ch3-1"
  },
  {
    "id": "bk-wb-ch3-2",
    "kind": "workbook",
    "chapter": 3,
    "problemNumber": "問題 3-2",
    "title": "分記法(2)・売上原価対立法(2)",
    "rank": "A",
    "targetMinutes": 10,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch3-1"
  },
  {
    "id": "bk-wb-ch3-3",
    "kind": "workbook",
    "chapter": 3,
    "problemNumber": "問題 3-3",
    "title": "総記法",
    "rank": "B",
    "targetMinutes": 8,
    "moduleKey": "wb_ch2_3",
    "firstGuideId": "ch3-3",
    "firstExampleId": "bk-ex-ch3-3"
  },
  {
    "id": "bk-wb-ch4-1",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-1",
    "title": "払出単価の決定方法（先入先出法）",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-1",
    "firstExampleId": "bk-ex-ch4-1"
  },
  {
    "id": "bk-wb-ch4-2",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-2",
    "title": "期末商品の評価(1)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-2",
    "firstExampleId": "bk-ex-ch4-2"
  },
  {
    "id": "bk-wb-ch4-3",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-3",
    "title": "期末商品の評価(2)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-2"
  },
  {
    "id": "bk-wb-ch4-4",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-4",
    "title": "期末商品の評価(3)・商品有高帳",
    "rank": "A",
    "targetMinutes": 12,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-1",
    "firstExampleId": "bk-ex-ch4-1"
  },
  {
    "id": "bk-wb-ch4-5",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-5",
    "title": "期末商品の評価(4)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-2"
  },
  {
    "id": "bk-wb-ch4-6",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-6",
    "title": "期末商品の評価(5)・他勘定振替",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-3",
    "firstExampleId": "bk-ex-ch4-3"
  },
  {
    "id": "bk-wb-ch4-7",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-7",
    "title": "期末商品の評価(6)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4a",
    "firstGuideId": "ch4-3",
    "firstExampleId": "bk-ex-ch4-3"
  },
  {
    "id": "bk-wb-ch4-8",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-8",
    "title": "売価還元法(1)",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-4",
    "firstExampleId": "bk-ex-ch4-4"
  },
  {
    "id": "bk-wb-ch4-9",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-9",
    "title": "売価還元法(2)",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-4",
    "firstExampleId": "bk-ex-ch4-5"
  },
  {
    "id": "bk-wb-ch4-10",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-10",
    "title": "売価還元法(3)・他勘定振替",
    "rank": "B",
    "targetMinutes": 5,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-4",
    "firstExampleId": "bk-ex-ch4-6"
  },
  {
    "id": "bk-wb-ch4-11",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-11",
    "title": "仕入諸掛",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-5",
    "firstExampleId": "bk-ex-ch4-7"
  },
  {
    "id": "bk-wb-ch4-12",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-12",
    "title": "仕入・売上の計上基準(1)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-6",
    "firstExampleId": "bk-ex-ch4-10"
  },
  {
    "id": "bk-wb-ch4-13",
    "kind": "workbook",
    "chapter": 4,
    "problemNumber": "問題 4-13",
    "title": "仕入・売上の計上基準(2)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch4-6",
    "firstExampleId": "bk-ex-ch4-10"
  },
  {
    "id": "bk-wb-ch5-1",
    "kind": "workbook",
    "chapter": 5,
    "problemNumber": "問題 5-1",
    "title": "収益認識基準（5ステップの適用）",
    "rank": "A",
    "targetMinutes": 10,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch5-1",
    "firstExampleId": "bk-ex-ch5-1"
  },
  {
    "id": "bk-wb-ch5-2",
    "kind": "workbook",
    "chapter": 5,
    "problemNumber": "問題 5-2",
    "title": "収益認識基準（収益を認識するための5ステップ）",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch4b_5",
    "firstGuideId": "ch5-1",
    "firstExampleId": "bk-ex-ch5-1"
  },
  {
    "id": "bk-wb-ch6-1",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-1",
    "title": "収益認識基準（数量値引きの見積り）",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-1",
    "firstExampleId": "bk-ex-ch6-1"
  },
  {
    "id": "bk-wb-ch6-2",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-2",
    "title": "返品権付の販売",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-1",
    "firstExampleId": "bk-ex-ch6-2"
  },
  {
    "id": "bk-wb-ch6-3",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-3",
    "title": "重要な金融要素(1)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-2",
    "firstExampleId": "bk-ex-ch6-3"
  },
  {
    "id": "bk-wb-ch6-4",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-4",
    "title": "重要な金融要素(2)",
    "rank": "A",
    "targetMinutes": 7,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-2"
  },
  {
    "id": "bk-wb-ch6-5",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-5",
    "title": "重要な金融要素（容認）",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-2",
    "firstExampleId": "bk-ex-ch6-4"
  },
  {
    "id": "bk-wb-ch6-6",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-6",
    "title": "顧客に支払われる対価（売主が顧客に対価を支払う場合）",
    "rank": "B",
    "targetMinutes": 5,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-3",
    "firstExampleId": "bk-ex-ch6-5"
  },
  {
    "id": "bk-wb-ch6-7",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-7",
    "title": "取引価格の配分(1)",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-4",
    "firstExampleId": "bk-ex-ch6-7"
  },
  {
    "id": "bk-wb-ch6-8",
    "kind": "workbook",
    "chapter": 6,
    "problemNumber": "問題 6-8",
    "title": "取引価格の配分(2)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch6-4",
    "firstExampleId": "bk-ex-ch6-8"
  },
  {
    "id": "bk-wb-ch7-1",
    "kind": "workbook",
    "chapter": 7,
    "problemNumber": "問題 7-1",
    "title": "契約資産",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch7-1",
    "firstExampleId": "bk-ex-ch7-1"
  },
  {
    "id": "bk-wb-ch7-2",
    "kind": "workbook",
    "chapter": 7,
    "problemNumber": "問題 7-2",
    "title": "本人と代理人（本人の場合）",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch7-2",
    "firstExampleId": "bk-ex-ch7-2"
  },
  {
    "id": "bk-wb-ch7-3",
    "kind": "workbook",
    "chapter": 7,
    "problemNumber": "問題 7-3",
    "title": "本人と代理人（代理人の場合）",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch7-2",
    "firstExampleId": "bk-ex-ch7-3"
  },
  {
    "id": "bk-wb-ch7-4",
    "kind": "workbook",
    "chapter": 7,
    "problemNumber": "問題 7-4",
    "title": "消化仕入（代理人の場合）",
    "rank": "A",
    "targetMinutes": 4,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch7-2",
    "firstExampleId": "bk-ex-ch7-4"
  },
  {
    "id": "bk-wb-ch7-5",
    "kind": "workbook",
    "chapter": 7,
    "problemNumber": "問題 7-5",
    "title": "ポイント制度",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch6_7",
    "firstGuideId": "ch7-3",
    "firstExampleId": "bk-ex-ch7-5"
  },
  {
    "id": "bk-wb-ch8-1",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-1",
    "title": "割賦販売",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-1",
    "firstExampleId": "bk-ex-ch8-1"
  },
  {
    "id": "bk-wb-ch8-2",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-2",
    "title": "重要な金融要素の調整(1)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-1",
    "firstExampleId": "bk-ex-ch8-2"
  },
  {
    "id": "bk-wb-ch8-3",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-3",
    "title": "重要な金融要素の調整(2)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-1",
    "firstExampleId": "bk-ex-ch8-3"
  },
  {
    "id": "bk-wb-ch8-4",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-4",
    "title": "委託販売(1)",
    "rank": "A",
    "targetMinutes": 2,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-2",
    "firstExampleId": "bk-ex-ch8-5"
  },
  {
    "id": "bk-wb-ch8-5",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-5",
    "title": "委託販売(2)",
    "rank": "A",
    "targetMinutes": 4,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-2",
    "firstExampleId": "bk-ex-ch8-5"
  },
  {
    "id": "bk-wb-ch8-6",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-6",
    "title": "委託販売(3)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-3",
    "firstExampleId": "bk-ex-ch8-6"
  },
  {
    "id": "bk-wb-ch8-7",
    "kind": "workbook",
    "chapter": 8,
    "problemNumber": "問題 8-7",
    "title": "受託販売",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch8-4",
    "firstExampleId": "bk-ex-ch8-7"
  },
  {
    "id": "bk-wb-ch9-1",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-1",
    "title": "未着品売買(1)",
    "rank": "A",
    "targetMinutes": 10,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-1",
    "firstExampleId": "bk-ex-ch9-1"
  },
  {
    "id": "bk-wb-ch9-2",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-2",
    "title": "未着品売買(2)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-1"
  },
  {
    "id": "bk-wb-ch9-3",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-3",
    "title": "試用販売(1)",
    "rank": "B",
    "targetMinutes": 5,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-2",
    "firstExampleId": "bk-ex-ch9-6"
  },
  {
    "id": "bk-wb-ch9-4",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-4",
    "title": "試用販売(2)",
    "rank": "B",
    "targetMinutes": 5,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-2",
    "firstExampleId": "bk-ex-ch9-6"
  },
  {
    "id": "bk-wb-ch9-5",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-5",
    "title": "委託買付",
    "rank": "B",
    "targetMinutes": 5,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-3",
    "firstExampleId": "bk-ex-ch9-7"
  },
  {
    "id": "bk-wb-ch9-6",
    "kind": "workbook",
    "chapter": 9,
    "problemNumber": "問題 9-6",
    "title": "受託買付",
    "rank": "B",
    "targetMinutes": 6,
    "moduleKey": "wb_ch8_9",
    "firstGuideId": "ch9-3",
    "firstExampleId": "bk-ex-ch9-8"
  },
  {
    "id": "bk-wb-ch10-1",
    "kind": "workbook",
    "chapter": 10,
    "problemNumber": "問題 10-1",
    "title": "工事契約(1)",
    "rank": "A",
    "targetMinutes": 10,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch10-1",
    "firstExampleId": "bk-ex-ch10-2"
  },
  {
    "id": "bk-wb-ch10-2",
    "kind": "workbook",
    "chapter": 10,
    "problemNumber": "問題 10-2",
    "title": "工事契約(2)",
    "rank": "A",
    "targetMinutes": 5,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch10-3",
    "firstExampleId": "bk-ex-ch10-6"
  },
  {
    "id": "bk-wb-ch10-3",
    "kind": "workbook",
    "chapter": 10,
    "problemNumber": "問題 10-3",
    "title": "工事損失引当金",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch10-3",
    "firstExampleId": "bk-ex-ch10-7"
  },
  {
    "id": "bk-wb-ch11-1",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-1",
    "title": "租税公課",
    "rank": "A",
    "targetMinutes": 4,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-1",
    "firstExampleId": "bk-ex-ch11-1"
  },
  {
    "id": "bk-wb-ch11-2",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-2",
    "title": "消費税等(1)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-2"
  },
  {
    "id": "bk-wb-ch11-3",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-3",
    "title": "消費税等(2)",
    "rank": "A",
    "targetMinutes": 4,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-3"
  },
  {
    "id": "bk-wb-ch11-4",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-4",
    "title": "消費税等(3)",
    "rank": "A",
    "targetMinutes": 6,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-5"
  },
  {
    "id": "bk-wb-ch11-5",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-5",
    "title": "消費税等(4)",
    "rank": "B",
    "targetMinutes": 6,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-8"
  },
  {
    "id": "bk-wb-ch11-6",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-6",
    "title": "法人税等",
    "rank": "A",
    "targetMinutes": 4,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-3",
    "firstExampleId": "bk-ex-ch11-6"
  },
  {
    "id": "bk-wb-ch11-7",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-7",
    "title": "源泉所得税等(1)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-3",
    "firstExampleId": "bk-ex-ch11-7"
  },
  {
    "id": "bk-wb-ch11-8",
    "kind": "workbook",
    "chapter": 11,
    "problemNumber": "問題 11-8",
    "title": "源泉所得税等(2)",
    "rank": "A",
    "targetMinutes": 3,
    "moduleKey": "wb_ch10_11",
    "firstGuideId": "ch11-3",
    "firstExampleId": "bk-ex-ch11-7"
  },
  {
    "id": "bk-wb-ch12-1",
    "kind": "workbook",
    "chapter": 12,
    "problemNumber": "問題 12-1",
    "title": "税務調整",
    "rank": "B",
    "targetMinutes": 2,
    "moduleKey": "wb_ch12",
    "firstGuideId": "ch12-1"
  },
  {
    "id": "bk-wb-ch12-2",
    "kind": "workbook",
    "chapter": 12,
    "problemNumber": "問題 12-2",
    "title": "税効果会計(1)",
    "rank": "A",
    "targetMinutes": 2,
    "moduleKey": "wb_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-5"
  },
  {
    "id": "bk-wb-ch12-3",
    "kind": "workbook",
    "chapter": 12,
    "problemNumber": "問題 12-3",
    "title": "税効果会計(2)",
    "rank": "A",
    "targetMinutes": 8,
    "moduleKey": "wb_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-1"
  },
  {
    "id": "bk-wb-ch12-4",
    "kind": "workbook",
    "chapter": 12,
    "problemNumber": "問題 12-4",
    "title": "税効果会計(3)",
    "rank": "A",
    "targetMinutes": 10,
    "moduleKey": "wb_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-5"
  },
  {
    "id": "bk-ex-ch2-1",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-1",
    "title": "原価率と利益率",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-1"
  },
  {
    "id": "bk-ex-ch2-2",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-2",
    "title": "利益加算率",
    "targetMinutes": 2,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-1"
  },
  {
    "id": "bk-ex-ch2-3",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-3",
    "title": "原価率と利益加算率",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-1"
  },
  {
    "id": "bk-ex-ch2-4",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-4",
    "title": "返品等の処理",
    "targetMinutes": 2,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-2"
  },
  {
    "id": "bk-ex-ch2-5",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-5",
    "title": "割引の処理",
    "targetMinutes": 2,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-2"
  },
  {
    "id": "bk-ex-ch2-6",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-6",
    "title": "返品等と原価率の関係",
    "targetMinutes": 4,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-3"
  },
  {
    "id": "bk-ex-ch2-7",
    "kind": "example",
    "chapter": 2,
    "problemNumber": "例題 2-7",
    "title": "他勘定振替高",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch2-4"
  },
  {
    "id": "bk-ex-ch3-1",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-1",
    "title": "分記法",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-1"
  },
  {
    "id": "bk-ex-ch3-2",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-2",
    "title": "売上原価対立法",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-2"
  },
  {
    "id": "bk-ex-ch3-3",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-3",
    "title": "総記法―貸方残高の場合",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-3",
    "firstExampleId": "bk-ex-ch3-4"
  },
  {
    "id": "bk-ex-ch3-4",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-4",
    "title": "総記法―借方残高の場合",
    "targetMinutes": 3,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-3",
    "firstExampleId": "bk-ex-ch3-3"
  },
  {
    "id": "bk-ex-ch3-5",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-5",
    "title": "返品等の処理（分記法・売上原価対立法・総記法）",
    "targetMinutes": 5,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-4"
  },
  {
    "id": "bk-ex-ch3-6",
    "kind": "example",
    "chapter": 3,
    "problemNumber": "例題 3-6",
    "title": "二分法",
    "targetMinutes": 2,
    "moduleKey": "ex_ch2_3",
    "firstGuideId": "ch3-4",
    "firstExampleId": "bk-ex-ch3-2"
  },
  {
    "id": "bk-ex-ch4-1",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-1",
    "title": "払出単価の決定方法",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-1"
  },
  {
    "id": "bk-ex-ch4-2",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-2",
    "title": "期末商品の評価",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-2"
  },
  {
    "id": "bk-ex-ch4-3",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-3",
    "title": "期末商品の評価―原価処理を行う場合",
    "targetMinutes": 4,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-3"
  },
  {
    "id": "bk-ex-ch4-4",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-4",
    "title": "売価還元法",
    "targetMinutes": 4,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-4"
  },
  {
    "id": "bk-ex-ch4-5",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-5",
    "title": "売価還元法―収益性の低下①（通常＋正味売却価額）",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-4"
  },
  {
    "id": "bk-ex-ch4-6",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-6",
    "title": "売価還元法―収益性の低下②（特例処理：売価還元低価法）",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-4"
  },
  {
    "id": "bk-ex-ch4-7",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-7",
    "title": "仕入諸掛",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-5",
    "firstExampleId": "bk-ex-ch4-8"
  },
  {
    "id": "bk-ex-ch4-8",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-8",
    "title": "仕入諸掛の按分計算",
    "targetMinutes": 4,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-5"
  },
  {
    "id": "bk-ex-ch4-9",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-9",
    "title": "仕入の計上基準",
    "targetMinutes": 4,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-6"
  },
  {
    "id": "bk-ex-ch4-10",
    "kind": "example",
    "chapter": 4,
    "problemNumber": "例題 4-10",
    "title": "売上の計上基準",
    "targetMinutes": 5,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch4-6"
  },
  {
    "id": "bk-ex-ch5-1",
    "kind": "example",
    "chapter": 5,
    "problemNumber": "例題 5-1",
    "title": "5ステップの適用",
    "targetMinutes": 4,
    "moduleKey": "ex_ch4_5",
    "firstGuideId": "ch5-1"
  },
  {
    "id": "bk-ex-ch6-1",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-1",
    "title": "変動対価（数量値引き・割戻し）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-1"
  },
  {
    "id": "bk-ex-ch6-2",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-2",
    "title": "収益認識基準（返品権付きの販売）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-1"
  },
  {
    "id": "bk-ex-ch6-3",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-3",
    "title": "重要な金融要素（原則処理）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-2",
    "firstExampleId": "bk-ex-ch6-4"
  },
  {
    "id": "bk-ex-ch6-4",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-4",
    "title": "重要な金融要素（容認処理：1年以内）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-2"
  },
  {
    "id": "bk-ex-ch6-5",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-5",
    "title": "顧客に支払われる対価",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-3"
  },
  {
    "id": "bk-ex-ch6-6",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-6",
    "title": "履行義務全体に値引きを配分する場合",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-4",
    "firstExampleId": "bk-ex-ch6-7"
  },
  {
    "id": "bk-ex-ch6-7",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-7",
    "title": "特定の履行義務に値引きを配分する場合",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-4",
    "firstExampleId": "bk-ex-ch6-8"
  },
  {
    "id": "bk-ex-ch6-8",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-8",
    "title": "残余アプローチ",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-4"
  },
  {
    "id": "bk-ex-ch6-9",
    "kind": "example",
    "chapter": 6,
    "problemNumber": "例題 6-9",
    "title": "一定期間にわたり充足される履行義務（月額保守契約）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch6",
    "firstGuideId": "ch6-5"
  },
  {
    "id": "bk-ex-ch7-1",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-1",
    "title": "契約資産",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-1"
  },
  {
    "id": "bk-ex-ch7-2",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-2",
    "title": "企業が本人に該当する場合",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-2",
    "firstExampleId": "bk-ex-ch7-3"
  },
  {
    "id": "bk-ex-ch7-3",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-3",
    "title": "企業が代理人に該当する場合",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-2",
    "firstExampleId": "bk-ex-ch7-4"
  },
  {
    "id": "bk-ex-ch7-4",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-4",
    "title": "消化仕入契約",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-2"
  },
  {
    "id": "bk-ex-ch7-5",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-5",
    "title": "自社ポイントを付与する場合",
    "targetMinutes": 5,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-3"
  },
  {
    "id": "bk-ex-ch7-6",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-6",
    "title": "他社ポイントを付与する場合",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-3"
  },
  {
    "id": "bk-ex-ch7-7",
    "kind": "example",
    "chapter": 7,
    "problemNumber": "例題 7-7",
    "title": "商品券等（非行使部分の処理）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch7-3"
  },
  {
    "id": "bk-ex-ch8-1",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-1",
    "title": "割賦販売―販売基準",
    "targetMinutes": 2,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-1"
  },
  {
    "id": "bk-ex-ch8-2",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-2",
    "title": "掛けによる商品販売（重要な金融要素）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-1"
  },
  {
    "id": "bk-ex-ch8-3",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-3",
    "title": "割賦販売（重要な金融要素）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-1"
  },
  {
    "id": "bk-ex-ch8-4",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-4",
    "title": "委託販売―積送時",
    "targetMinutes": 2,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-2",
    "firstExampleId": "bk-ex-ch8-5"
  },
  {
    "id": "bk-ex-ch8-5",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-5",
    "title": "委託販売―販売時及び決算時",
    "targetMinutes": 4,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-2"
  },
  {
    "id": "bk-ex-ch8-6",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-6",
    "title": "発送諸掛と販売諸掛（積送諸掛費勘定・期末一括法）",
    "targetMinutes": 5,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-3"
  },
  {
    "id": "bk-ex-ch8-7",
    "kind": "example",
    "chapter": 8,
    "problemNumber": "例題 8-7",
    "title": "受託販売",
    "targetMinutes": 4,
    "moduleKey": "ex_ch7_8",
    "firstGuideId": "ch8-4"
  },
  {
    "id": "bk-ex-ch9-1",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-1",
    "title": "未着品売買―貨物代表証券受取時",
    "targetMinutes": 2,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-1",
    "firstExampleId": "bk-ex-ch9-2"
  },
  {
    "id": "bk-ex-ch9-2",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-2",
    "title": "未着品売買―現品引取時",
    "targetMinutes": 2,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-1",
    "firstExampleId": "bk-ex-ch9-3"
  },
  {
    "id": "bk-ex-ch9-3",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-3",
    "title": "未着品売買―転売時（期末一括法・その都度法）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-1"
  },
  {
    "id": "bk-ex-ch9-4",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-4",
    "title": "試用販売―試送時（対照勘定法）",
    "targetMinutes": 2,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-2",
    "firstExampleId": "bk-ex-ch9-5"
  },
  {
    "id": "bk-ex-ch9-5",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-5",
    "title": "試用販売―買取意思表示時（対照勘定法）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-2",
    "firstExampleId": "bk-ex-ch9-6"
  },
  {
    "id": "bk-ex-ch9-6",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-6",
    "title": "試用販売―決算時（対照勘定法）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-2"
  },
  {
    "id": "bk-ex-ch9-7",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-7",
    "title": "委託買付（甲社：委託者）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-3",
    "firstExampleId": "bk-ex-ch9-8"
  },
  {
    "id": "bk-ex-ch9-8",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-8",
    "title": "受託買付（乙社：受託者）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-3"
  },
  {
    "id": "bk-ex-ch9-9",
    "kind": "example",
    "chapter": 9,
    "problemNumber": "例題 9-9",
    "title": "試用販売―手許商品区分法（参考）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch9",
    "firstGuideId": "ch9-2"
  },
  {
    "id": "bk-ex-ch10-1",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-1",
    "title": "工事原価の会計処理（未成工事支出金T勘定）",
    "targetMinutes": 6,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-1",
    "firstExampleId": "bk-ex-ch10-2"
  },
  {
    "id": "bk-ex-ch10-2",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-2",
    "title": "進捗度に基づき収益を認識する方法",
    "targetMinutes": 5,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-2",
    "firstExampleId": "bk-ex-ch10-3"
  },
  {
    "id": "bk-ex-ch10-3",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-3",
    "title": "完全に履行義務を充足した時点で収益を認識する方法",
    "targetMinutes": 3,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-2"
  },
  {
    "id": "bk-ex-ch10-4",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-4",
    "title": "原価回収基準",
    "targetMinutes": 3,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-2"
  },
  {
    "id": "bk-ex-ch10-5",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-5",
    "title": "工事収益総額の変更",
    "targetMinutes": 4,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-3",
    "firstExampleId": "bk-ex-ch10-6"
  },
  {
    "id": "bk-ex-ch10-6",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-6",
    "title": "見積工事原価総額の変更",
    "targetMinutes": 4,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-3"
  },
  {
    "id": "bk-ex-ch10-7",
    "kind": "example",
    "chapter": 10,
    "problemNumber": "例題 10-7",
    "title": "工事損失引当金",
    "targetMinutes": 5,
    "moduleKey": "ex_ch10",
    "firstGuideId": "ch10-3"
  },
  {
    "id": "bk-ex-ch11-1",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-1",
    "title": "租税公課（固定資産税・収入印紙と切手）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-1"
  },
  {
    "id": "bk-ex-ch11-2",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-2",
    "title": "税抜方式の会計処理",
    "targetMinutes": 5,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-8"
  },
  {
    "id": "bk-ex-ch11-3",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-3",
    "title": "返品等（消費税・税抜方式）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-2"
  },
  {
    "id": "bk-ex-ch11-4",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-4",
    "title": "貸倒れ（消費税・税抜方式）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-2"
  },
  {
    "id": "bk-ex-ch11-5",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-5",
    "title": "有形固定資産の買換え（消費税・税抜方式）",
    "targetMinutes": 5,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-2"
  },
  {
    "id": "bk-ex-ch11-6",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-6",
    "title": "法人税等（一勘定制・二勘定制）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-3"
  },
  {
    "id": "bk-ex-ch11-7",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-7",
    "title": "源泉所得税等",
    "targetMinutes": 3,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-3"
  },
  {
    "id": "bk-ex-ch11-8",
    "kind": "example",
    "chapter": 11,
    "problemNumber": "例題 11-8",
    "title": "税込方式の会計処理（参考）",
    "targetMinutes": 4,
    "moduleKey": "ex_ch11",
    "firstGuideId": "ch11-2",
    "firstExampleId": "bk-ex-ch11-2"
  },
  {
    "id": "bk-ex-ch12-1",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-1",
    "title": "税効果会計―棚卸資産（商品評価損）",
    "targetMinutes": 3,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-2"
  },
  {
    "id": "bk-ex-ch12-2",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-2",
    "title": "税効果会計―貸倒引当金繰入限度超過額",
    "targetMinutes": 3,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-5"
  },
  {
    "id": "bk-ex-ch12-3",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-3",
    "title": "税効果会計―賞与引当金繰入限度超過額",
    "targetMinutes": 3,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-5"
  },
  {
    "id": "bk-ex-ch12-4",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-4",
    "title": "税効果会計―減価償却限度超過額",
    "targetMinutes": 4,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-2",
    "firstExampleId": "bk-ex-ch12-5"
  },
  {
    "id": "bk-ex-ch12-5",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-5",
    "title": "将来減算一時差異のまとめ（後T/B作成）",
    "targetMinutes": 8,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-2"
  },
  {
    "id": "bk-ex-ch12-6",
    "kind": "example",
    "chapter": 12,
    "problemNumber": "例題 12-6",
    "title": "税効果会計―税率の変更",
    "targetMinutes": 4,
    "moduleKey": "ex_ch12",
    "firstGuideId": "ch12-3"
  }
];

export const BOOKKEEPING_PL_INDEX_MAP = new Map<string, BookkeepingIndexEntry>(
  BOOKKEEPING_PL_INDEX.map((entry) => [entry.id, entry])
);

export function getBookkeepingIndexEntry(id: string | undefined): BookkeepingIndexEntry | undefined {
  if (!id) return undefined;
  return BOOKKEEPING_PL_INDEX_MAP.get(id);
}

export function isBookkeepingProfitLossId(id: string | undefined): boolean {
  if (!id) return false;
  return BOOKKEEPING_PL_INDEX_MAP.has(id);
}

function toCalculationItem(entry: BookkeepingIndexEntry): CalculationItem {
  const rankBadge = entry.rank ? `・Rank ${entry.rank}` : '';
  const kindLabel = entry.kind === 'workbook' ? '問題集' : '教科書例題';
  return {
    id: entry.id,
    subjectId: 'bookkeeping',
    title: `【損益 Ch.${entry.chapter} ${entry.problemNumber}】${entry.title}`,
    category: `損益会計・${kindLabel}（Ch.${entry.chapter}${rankBadge}）`,
    targetMinutes: entry.targetMinutes,
    bestTimeSeconds: 0,
    consecutiveCorrect: 0,
    logs: [],
  };
}

export const BOOKKEEPING_PL_CALC_ITEMS: CalculationItem[] =
  BOOKKEEPING_PL_INDEX.map(toCalculationItem);

export const BOOKKEEPING_PL_CHAPTER_META = [
  {
    "chapter": 1,
    "title": "損益会計の全体像（財務諸表と複式簿記）",
    "workbookCount": 0,
    "exampleCount": 0
  },
  {
    "chapter": 2,
    "title": "一般商品売買 1",
    "workbookCount": 7,
    "exampleCount": 7
  },
  {
    "chapter": 3,
    "title": "一般商品売買 2",
    "workbookCount": 3,
    "exampleCount": 6
  },
  {
    "chapter": 4,
    "title": "商品有高帳と期末商品の評価",
    "workbookCount": 13,
    "exampleCount": 10
  },
  {
    "chapter": 5,
    "title": "収益認識基準の基礎",
    "workbookCount": 2,
    "exampleCount": 1
  },
  {
    "chapter": 6,
    "title": "収益認識基準の会計処理",
    "workbookCount": 8,
    "exampleCount": 9
  },
  {
    "chapter": 7,
    "title": "契約資産・契約負債・本人と代理人",
    "workbookCount": 5,
    "exampleCount": 7
  },
  {
    "chapter": 8,
    "title": "特殊商品売買 1（割賦・委託・受託）",
    "workbookCount": 7,
    "exampleCount": 7
  },
  {
    "chapter": 9,
    "title": "特殊商品売買 2（未着品・試用・委託買付）",
    "workbookCount": 6,
    "exampleCount": 9
  },
  {
    "chapter": 10,
    "title": "工事契約",
    "workbookCount": 3,
    "exampleCount": 7
  },
  {
    "chapter": 11,
    "title": "税金",
    "workbookCount": 8,
    "exampleCount": 8
  },
  {
    "chapter": 12,
    "title": "税効果会計",
    "workbookCount": 4,
    "exampleCount": 6
  }
];
