import {
  DailyActivity,
  ExamCountdownInfo,
  StudyProgressState,
  WordProgress,
} from '../types/vocab';

export const STORAGE_KEY = 'cet4_700_vocab_progress_v1';
export const PLAN_START_DATE = '2026-11-29';
export const EXAM_DATE = '2026-12-12';

export function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

export function diffDays(fromStr: string, toStr: string): number {
  const a = parseLocalDate(fromStr);
  const b = parseLocalDate(toStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function getExamCountdown(now: Date = new Date()): ExamCountdownInfo {
  const todayStr = formatLocalDate(now);
  const rawDiff = diffDays(todayStr, EXAM_DATE);
  const daysSinceStart = diffDays(PLAN_START_DATE, todayStr);

  const isExamDay = todayStr === EXAM_DATE;
  const isPastExam = rawDiff < 0;
  const daysRemaining = Math.max(0, rawDiff);
  const studyDayIndex = Math.max(0, Math.min(12, daysSinceStart));

  let phaseLabel = '新词铺开 + 间隔复习';
  if (isExamDay) {
    phaseLabel = '考试当天 · 错词与易错词速刷';
  } else if (isPastExam) {
    phaseLabel = '自由复习模式';
  } else if (studyDayIndex === 12) {
    phaseLabel = '考前1天 · 查漏补缺冲刺';
  } else if (studyDayIndex >= 8) {
    phaseLabel = '考前冲刺 · 新词收尾与高频巩固';
  }

  return {
    todayStr,
    examDateStr: EXAM_DATE,
    daysRemaining,
    isExamDay,
    isPastExam,
    studyDayIndex,
    phaseLabel,
  };
}

export function createDefaultWordProgress(): WordProgress {
  return {
    familiar: false,
    wrongCount: 0,
    rightCount: 0,
    streakRight: 0,
    streakWrong: 0,
    inWrongBook: false,
    wrongBookClearStreak: 0,
    lastStudiedDate: null,
    nextReviewDate: null,
  };
}

export function createDefaultDailyActivity(): DailyActivity {
  return {
    reviewedIds: [],
    newLearnedIds: [],
    correctCount: 0,
    wrongCount: 0,
  };
}

export function createInitialProgressState(): StudyProgressState {
  return {
    version: 1,
    words: {},
    daily: {},
    preferredMode: 'spelling',
    preferredHintLevel: 'hint',
    preferredScope: 'today',
  };
}

export function loadProgressState(): StudyProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgressState();
    const parsed = JSON.parse(raw) as Partial<StudyProgressState>;
    return {
      version: 1,
      words: parsed.words && typeof parsed.words === 'object' ? parsed.words : {},
      daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
      preferredMode: parsed.preferredMode === 'flashcard' ? 'flashcard' : 'spelling',
      preferredHintLevel:
        parsed.preferredHintLevel === 'full' || parsed.preferredHintLevel === 'dictation'
          ? parsed.preferredHintLevel
          : 'hint',
      preferredScope:
        parsed.preferredScope === 'wrongBook' || parsed.preferredScope === 'all'
          ? parsed.preferredScope
          : 'today',
    };
  } catch {
    return createInitialProgressState();
  }
}

export function saveProgressState(state: StudyProgressState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearProgressState(): StudyProgressState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createInitialProgressState();
}
