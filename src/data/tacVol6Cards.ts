import { AnkiCard } from '../types';
import { RESIDENT_SIM_EXAM_DETAILS } from './residentPastExams';
import { buildTacCardsFromExamDetails } from './tacExamCardBuilder';

/**
 * TAC住民税 過去問集 第6回（予想類題 ①〜⑩・全10回 60問）
 * 令和9年度税制改正統一版（令和8年中所得・令和9年度課税基準）
 */
export const TAC_VOL6_ANKI_CARDS: AnkiCard[] = buildTacCardsFromExamDetails(
  RESIDENT_SIM_EXAM_DETAILS,
  {
    volNo: 6,
    deckName: '住民税::TAC過去問集::第6回 予想類題（①〜⑩）',
    idPrefix: 'tac6',
    tagBase: '予想類題',
  }
);
