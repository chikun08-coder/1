import { AnkiCard } from '../types';
import { TAC_VOL1_ANKI_CARDS } from './tacVol1Cards';
import { TAC_VOL2_ANKI_CARDS } from './tacVol2Cards';
import { TAC_VOL3_ANKI_CARDS } from './tacVol3Cards';
import { TAC_VOL4_ANKI_CARDS } from './tacVol4Cards';
import { TAC_VOL5_ANKI_CARDS } from './tacVol5Cards';
import { TAC_VOL6_ANKI_CARDS } from './tacVol6Cards';

export const TAC_PAST_EXAM_ANKI_CARDS: AnkiCard[] = [
  ...TAC_VOL1_ANKI_CARDS,
  ...TAC_VOL2_ANKI_CARDS,
  ...TAC_VOL3_ANKI_CARDS,
  ...TAC_VOL4_ANKI_CARDS,
  ...TAC_VOL5_ANKI_CARDS,
  ...TAC_VOL6_ANKI_CARDS,
];
