import { AnkiCard } from '../types';
import { RESIDENT_PAST_EXAM_DETAILS } from './residentPastExams';
import { buildTacCardsFromExamDetails } from './tacExamCardBuilder';

/**
 * TAC住民税 過去問集 第5回（本試験過去問 71〜76回・全7回 45問）
 * 令和9年度税制改正統一版（令和8年中所得・令和9年度課税基準）
 */
export const TAC_VOL5_ANKI_CARDS: AnkiCard[] = buildTacCardsFromExamDetails(
  RESIDENT_PAST_EXAM_DETAILS,
  {
    volNo: 5,
    deckName: '住民税::TAC過去問集::第5回 本試験過去問（71〜76回）',
    idPrefix: 'tac5',
    tagBase: '本試験過去問',
  }
);
