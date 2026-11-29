import rawWordlist from '../data/wordlist.json';
import {
  ExamCountdownInfo,
  RawWordItem,
  RoundCardState,
  StudyProgressState,
  StudyScope,
  WordEntry,
  WordProgress,
} from '../types/vocab';
import {
  addDays,
  createDefaultDailyActivity,
  createDefaultWordProgress,
} from './storage';

export const GROUP_SIZE = 10;
export const NEW_WORD_DAYS = 12;

export const WORD_BANK: WordEntry[] = (rawWordlist as RawWordItem[]).map(
  (item, idx, arr) => ({
    ...item,
    id: idx,
    batchDay: Math.min(
      NEW_WORD_DAYS - 1,
      Math.floor((idx * NEW_WORD_DAYS) / arr.length)
    ),
  })
);

export function getWordProgress(
  state: StudyProgressState,
  wordId: number
): WordProgress {
  return state.words[wordId] ?? createDefaultWordProgress();
}

export interface DailyPlanBreakdown {
  todayNewIds: number[];
  todayDueReviewIds: number[];
  wrongBookIds: number[];
  highFreqErrorIds: number[];
  todayQueueIds: number[];
  todayDoneCount: number;
  todayPendingCount: number;
  todayNewTotalForBatch: number;
  wrongBookCount: number;
  masteredCount: number;
  totalWords: number;
}

export function computeDailyPlan(
  state: StudyProgressState,
  countdown: ExamCountdownInfo
): DailyPlanBreakdown {
  const { todayStr, isExamDay, isPastExam, studyDayIndex } = countdown;
  const dailyRecord = state.daily[todayStr] ?? createDefaultDailyActivity();
  const reviewedTodaySet = new Set(dailyRecord.reviewedIds);

  const wrongBookIds: number[] = [];
  const highFreqErrorCandidates: Array<{ id: number; wrongCount: number; inWrongBook: boolean }> = [];
  const todayDueReviewIds: number[] = [];
  const todayNewIds: number[] = [];

  let masteredCount = 0;
  let todayNewTotalForBatch = 0;

  for (const w of WORD_BANK) {
    const p = getWordProgress(state, w.id);
    if (p.familiar) {
      masteredCount += 1;
    }

    const totalAttempts = p.rightCount + p.wrongCount;
    const isStudied = totalAttempts > 0 || p.familiar;

    if (w.batchDay === Math.min(studyDayIndex, NEW_WORD_DAYS - 1) && studyDayIndex < NEW_WORD_DAYS) {
      todayNewTotalForBatch += 1;
    }

    if (p.inWrongBook) {
      wrongBookIds.push(w.id);
    }

    if (p.inWrongBook || p.wrongCount > 0) {
      highFreqErrorCandidates.push({
        id: w.id,
        wrongCount: p.wrongCount,
        inWrongBook: p.inWrongBook,
      });
    }

    if (isExamDay) {
      continue;
    }

    if (p.inWrongBook) {
      // Wrong book words due for daily re-drill if not yet reviewed today
      if (!reviewedTodaySet.has(w.id)) {
        // Prioritized in todayQueueIds directly via wrongBookIds
      }
      continue;
    }

    if (isStudied) {
      if (
        p.nextReviewDate &&
        p.nextReviewDate <= todayStr &&
        !reviewedTodaySet.has(w.id)
      ) {
        todayDueReviewIds.push(w.id);
      }
    } else if (isPastExam || w.batchDay <= studyDayIndex) {
      todayNewIds.push(w.id);
    }
  }

  highFreqErrorCandidates.sort((a, b) => {
    if (a.inWrongBook !== b.inWrongBook) return a.inWrongBook ? -1 : 1;
    return b.wrongCount - a.wrongCount;
  });

  const highFreqErrorIds = highFreqErrorCandidates.map((item) => item.id);

  let todayQueueIds: number[] = [];
  if (isExamDay) {
    // Exam day (2026-12-12): focus strictly on wrong book + high-frequency error words not yet reviewed today
    const examPool = highFreqErrorIds.filter((id) => !reviewedTodaySet.has(id));
    todayQueueIds = examPool;
  } else {
    // Priority order: Wrong book due today -> Due reviews -> Today's & backlog new words
    const pendingWrongBookToday = wrongBookIds.filter(
      (id) => !reviewedTodaySet.has(id)
    );
    // Sort due reviews by wrongCount desc then nextReviewDate asc
    todayDueReviewIds.sort((a, b) => {
      const pa = getWordProgress(state, a);
      const pb = getWordProgress(state, b);
      if (pb.wrongCount !== pa.wrongCount) return pb.wrongCount - pa.wrongCount;
      return (pa.nextReviewDate ?? '').localeCompare(pb.nextReviewDate ?? '');
    });

    todayQueueIds = [
      ...pendingWrongBookToday,
      ...todayDueReviewIds,
      ...todayNewIds,
    ];
  }

  const todayDoneCount = dailyRecord.reviewedIds.length;
  const todayPendingCount = todayQueueIds.length;

  return {
    todayNewIds,
    todayDueReviewIds,
    wrongBookIds,
    highFreqErrorIds,
    todayQueueIds,
    todayDoneCount,
    todayPendingCount,
    todayNewTotalForBatch,
    wrongBookCount: wrongBookIds.length,
    masteredCount,
    totalWords: WORD_BANK.length,
  };
}

export function getPoolForScope(
  scope: StudyScope,
  state: StudyProgressState,
  plan: DailyPlanBreakdown
): number[] {
  if (scope === 'wrongBook') {
    if (plan.wrongBookIds.length > 0) {
      return [...plan.wrongBookIds];
    }
    return [...plan.highFreqErrorIds];
  }
  if (scope === 'all') {
    // Prioritize unmastered & due words, then remaining words
    const allIds = WORD_BANK.map((w) => w.id);
    allIds.sort((a, b) => {
      const pa = getWordProgress(state, a);
      const pb = getWordProgress(state, b);
      if (pa.inWrongBook !== pb.inWrongBook) return pa.inWrongBook ? -1 : 1;
      if (pa.familiar !== pb.familiar) return pa.familiar ? 1 : -1;
      return pb.wrongCount - pa.wrongCount;
    });
    return allIds;
  }
  return [...plan.todayQueueIds];
}

export function buildRoundQueue(
  wordIds: number[],
  maxSize: number = GROUP_SIZE
): RoundCardState[] {
  return wordIds.slice(0, maxSize).map((wordId) => ({
    wordId,
    remainingDrills: 1,
    missedInRound: false,
    attemptsInRound: 0,
  }));
}

export interface AttemptOutcome {
  nextState: StudyProgressState;
  enteredWrongBook: boolean;
  graduatedWrongBook: boolean;
}

export function recordWordAttempt(
  state: StudyProgressState,
  wordId: number,
  isCorrect: boolean,
  isFirstTryOnCard: boolean,
  todayStr: string
): AttemptOutcome {
  const prev = getWordProgress(state, wordId);
  const wasStudiedBefore =
    prev.rightCount + prev.wrongCount > 0 || prev.familiar;

  let nextRightCount = prev.rightCount;
  let nextWrongCount = prev.wrongCount;
  let nextStreakRight = prev.streakRight;
  let nextStreakWrong = prev.streakWrong;
  let nextInWrongBook = prev.inWrongBook;
  let nextClearStreak = prev.wrongBookClearStreak;
  let nextFamiliar = prev.familiar;
  let nextReviewDate = prev.nextReviewDate;

  let enteredWrongBook = false;
  let graduatedWrongBook = false;

  if (isCorrect) {
    nextRightCount += 1;
    nextStreakRight += 1;
    nextStreakWrong = 0;

    if (prev.inWrongBook) {
      if (isFirstTryOnCard) {
        nextClearStreak += 1;
      }
      if (nextClearStreak >= 2) {
        nextInWrongBook = false;
        nextClearStreak = 0;
        graduatedWrongBook = true;
      }
    }

    nextFamiliar = !nextInWrongBook;

    // Lightweight interval: 1 -> 3 -> 6 -> 12 days
    const intervalDays =
      nextStreakRight <= 1
        ? 1
        : nextStreakRight === 2
        ? 3
        : nextStreakRight === 3
        ? 6
        : 12;
    nextReviewDate = addDays(todayStr, intervalDays);
  } else {
    nextWrongCount += 1;
    nextStreakWrong += 1;
    nextStreakRight = 0;
    nextClearStreak = 0;
    nextFamiliar = false;
    nextReviewDate = todayStr;

    if (nextStreakWrong >= 2 && !prev.inWrongBook) {
      nextInWrongBook = true;
      enteredWrongBook = true;
    }
  }

  const prevDaily = state.daily[todayStr] ?? createDefaultDailyActivity();
  const reviewedSet = new Set(prevDaily.reviewedIds);
  reviewedSet.add(wordId);

  const newLearnedSet = new Set(prevDaily.newLearnedIds);
  if (!wasStudiedBefore) {
    newLearnedSet.add(wordId);
  }

  const nextState: StudyProgressState = {
    ...state,
    words: {
      ...state.words,
      [wordId]: {
        familiar: nextFamiliar,
        wrongCount: nextWrongCount,
        rightCount: nextRightCount,
        streakRight: nextStreakRight,
        streakWrong: nextStreakWrong,
        inWrongBook: nextInWrongBook,
        wrongBookClearStreak: nextClearStreak,
        lastStudiedDate: todayStr,
        nextReviewDate,
      },
    },
    daily: {
      ...state.daily,
      [todayStr]: {
        reviewedIds: Array.from(reviewedSet),
        newLearnedIds: Array.from(newLearnedSet),
        correctCount: prevDaily.correctCount + (isCorrect ? 1 : 0),
        wrongCount: prevDaily.wrongCount + (isCorrect ? 0 : 1),
      },
    },
  };

  return {
    nextState,
    enteredWrongBook,
    graduatedWrongBook,
  };
}
