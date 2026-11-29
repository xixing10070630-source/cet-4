export interface RawWordItem {
  word: string;
  phonetic: string;
  pos: string;
  root: string;
  meaning: string;
  example: string;
  familiar: boolean;
  wrongCount: number;
  rightCount: number;
}

export interface WordEntry extends RawWordItem {
  id: number; // Stable index 0..691 in wordlist.json
  batchDay: number; // 0..11 assigned across the 12 new-word days before exam
}

export interface WordProgress {
  familiar: boolean;
  wrongCount: number;
  rightCount: number;
  streakRight: number;
  streakWrong: number;
  inWrongBook: boolean;
  wrongBookClearStreak: number; // Need 2 consecutive right answers to exit wrong book
  lastStudiedDate: string | null; // YYYY-MM-DD
  nextReviewDate: string | null; // YYYY-MM-DD
}

export interface DailyActivity {
  reviewedIds: number[];
  newLearnedIds: number[];
  correctCount: number;
  wrongCount: number;
}

export interface StudyProgressState {
  version: number;
  words: Record<number, WordProgress>;
  daily: Record<string, DailyActivity>;
  preferredMode: StudyMode;
  preferredHintLevel: HintLevel;
  preferredScope: StudyScope;
}

export type StudyMode = 'spelling' | 'flashcard';
export type HintLevel = 'full' | 'hint' | 'dictation';
export type StudyScope = 'today' | 'wrongBook' | 'all';
export type ActiveTab = 'study' | 'wrongBook' | 'library' | 'stats';

export interface RoundCardState {
  wordId: number;
  remainingDrills: number; // 1 normally; >= 2 after entering wrong book or missing
  missedInRound: boolean;
  attemptsInRound: number;
}

export interface RoundSummaryData {
  scope: StudyScope;
  mode: StudyMode;
  totalUniqueWords: number;
  firstTryRightCount: number;
  totalAttempts: number;
  wrongWordIds: number[];
  newlyEnteredWrongBookIds: number[];
  graduatedWrongBookIds: number[];
}

export interface ExamCountdownInfo {
  todayStr: string;
  examDateStr: string;
  daysRemaining: number; // 13 on 2026-11-29, 0 on 2026-12-12
  isExamDay: boolean;
  isPastExam: boolean;
  studyDayIndex: number; // 0 on 2026-11-29 .. 11 on 2026-12-10, 12 on 2026-12-11
  phaseLabel: string;
}
