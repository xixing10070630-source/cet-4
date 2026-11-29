import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Keyboard,
  Layers,
  Sparkles,
} from 'lucide-react';
import { FlashcardView } from './components/FlashcardView';
import { RoundSummary } from './components/RoundSummary';
import { SpellingCard } from './components/SpellingCard';
import { StatsView } from './components/StatsView';
import { TopStatsBar } from './components/TopStatsBar';
import { WordLibraryView } from './components/WordLibraryView';
import { WrongBookView } from './components/WrongBookView';
import {
  ActiveTab,
  HintLevel,
  RoundCardState,
  RoundSummaryData,
  StudyMode,
  StudyProgressState,
  StudyScope,
} from './types/vocab';
import {
  buildRoundQueue,
  computeDailyPlan,
  getPoolForScope,
  getWordProgress,
  GROUP_SIZE,
  recordWordAttempt,
  WORD_BANK,
} from './utils/scheduler';
import {
  clearProgressState,
  getExamCountdown,
  loadProgressState,
  saveProgressState,
} from './utils/storage';

interface ActiveRoundTracker {
  uniqueWordIds: number[];
  wrongSet: Set<number>;
  firstTryRightSet: Set<number>;
  resolvedOnceSet: Set<number>;
  enteredWrongBookSet: Set<number>;
  graduatedWrongBookSet: Set<number>;
  totalAttempts: number;
}

function createTracker(ids: number[]): ActiveRoundTracker {
  return {
    uniqueWordIds: ids,
    wrongSet: new Set(),
    firstTryRightSet: new Set(),
    resolvedOnceSet: new Set(),
    enteredWrongBookSet: new Set(),
    graduatedWrongBookSet: new Set(),
    totalAttempts: 0,
  };
}

export default function App() {
  const [progress, setProgress] = useState<StudyProgressState>(() =>
    loadProgressState()
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('study');
  const [mode, setMode] = useState<StudyMode>(() => progress.preferredMode);
  const [hintLevel, setHintLevel] = useState<HintLevel>(
    () => progress.preferredHintLevel
  );
  const [scope, setScope] = useState<StudyScope>(() => progress.preferredScope);

  // Recompute countdown dynamically (updates on date change or focus)
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const onFocus = () => setNowTick(Date.now());
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(() => setNowTick(Date.now()), 60_000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, []);

  const countdown = useMemo(
    () => getExamCountdown(new Date(nowTick)),
    [nowTick]
  );

  // Persist progress to localStorage whenever state updates
  useEffect(() => {
    saveProgressState(progress);
  }, [progress]);

  const plan = useMemo(
    () => computeDailyPlan(progress, countdown),
    [progress, countdown]
  );

  // Current 10-word round state
  const [queue, setQueue] = useState<RoundCardState[]>(() => {
    const initialPlan = computeDailyPlan(progress, countdown);
    const pool = getPoolForScope(progress.preferredScope, progress, initialPlan);
    return buildRoundQueue(pool, GROUP_SIZE);
  });
  const [tracker, setTracker] = useState<ActiveRoundTracker>(() =>
    createTracker(queue.map((c) => c.wordId))
  );
  const [turnCounter, setTurnCounter] = useState(0);
  const [roundSummary, setRoundSummary] = useState<RoundSummaryData | null>(
    null
  );
  const [completedGroupCount, setCompletedGroupCount] = useState(0);

  const startNewRound = useCallback(
    (
      targetScope: StudyScope,
      stateToUse: StudyProgressState,
      customIds?: number[]
    ) => {
      const latestPlan = computeDailyPlan(stateToUse, countdown);
      const pool =
        customIds && customIds.length > 0
          ? customIds
          : getPoolForScope(targetScope, stateToUse, latestPlan);
      const nextQueue = buildRoundQueue(pool, GROUP_SIZE);
      setQueue(nextQueue);
      setTracker(createTracker(nextQueue.map((c) => c.wordId)));
      setRoundSummary(null);
      setTurnCounter((c) => c + 1);
    },
    [countdown]
  );

  const handleChangeScope = (nextScope: StudyScope) => {
    setScope(nextScope);
    setProgress((prev) => ({ ...prev, preferredScope: nextScope }));
    startNewRound(nextScope, progress);
  };

  const handleChangeMode = (nextMode: StudyMode) => {
    setMode(nextMode);
    setProgress((prev) => ({ ...prev, preferredMode: nextMode }));
  };

  const handleChangeHintLevel = (nextHint: HintLevel) => {
    setHintLevel(nextHint);
    setProgress((prev) => ({ ...prev, preferredHintLevel: nextHint }));
  };

  const handleResetProgress = () => {
    const fresh = clearProgressState();
    setProgress(fresh);
    setMode(fresh.preferredMode);
    setHintLevel(fresh.preferredHintLevel);
    setScope(fresh.preferredScope);
    setCompletedGroupCount(0);
    startNewRound(fresh.preferredScope, fresh);
  };

  const currentCard = queue[0] ?? null;
  const currentWord = currentCard ? WORD_BANK[currentCard.wordId] : null;

  const handleCardResult = useCallback(
    (isCorrect: boolean, isFirstTryOnCard: boolean) => {
      if (!currentCard) {
        return { enteredWrongBook: false, graduatedWrongBook: false };
      }
      const wordId = currentCard.wordId;

      const outcome = recordWordAttempt(
        progress,
        wordId,
        isCorrect,
        isFirstTryOnCard,
        countdown.todayStr
      );
      setProgress(outcome.nextState);

      const updatedWordProgress = getWordProgress(outcome.nextState, wordId);

      // Update tracker
      setTracker((prev) => {
        const nextWrong = new Set(prev.wrongSet);
        const nextFirstRight = new Set(prev.firstTryRightSet);
        const nextResolved = new Set(prev.resolvedOnceSet);
        const nextEntered = new Set(prev.enteredWrongBookSet);
        const nextGraduated = new Set(prev.graduatedWrongBookSet);

        if (!isCorrect) {
          nextWrong.add(wordId);
        } else if (!nextResolved.has(wordId)) {
          if (isFirstTryOnCard && !nextWrong.has(wordId)) {
            nextFirstRight.add(wordId);
          }
          nextResolved.add(wordId);
        }

        if (outcome.enteredWrongBook) {
          nextEntered.add(wordId);
        }
        if (outcome.graduatedWrongBook) {
          nextGraduated.add(wordId);
        }

        return {
          ...prev,
          wrongSet: nextWrong,
          firstTryRightSet: nextFirstRight,
          resolvedOnceSet: nextResolved,
          enteredWrongBookSet: nextEntered,
          graduatedWrongBookSet: nextGraduated,
          totalAttempts: prev.totalAttempts + 1,
        };
      });

      // Update current queue card drill requirement
      setQueue((prevQueue) => {
        if (prevQueue.length === 0) return prevQueue;
        const head = { ...prevQueue[0] };
        head.attemptsInRound += 1;

        if (!isCorrect) {
          head.missedInRound = true;
          // Spelling mode stays on current card until solved, THEN still re-drills >= 2 times before round ends if in wrong book (or >=1 otherwise)
          // Flashcard mode advances immediately on Unknown, so remainingDrills = 2 or 3 gives 1 or 2 future re-drills
          const minFutureDrills = updatedWordProgress.inWrongBook ? 2 : 1;
          // +1 because onAdvance decrements remainingDrills by 1
          head.remainingDrills = Math.max(
            head.remainingDrills,
            minFutureDrills + 1
          );
        }

        return [head, ...prevQueue.slice(1)];
      });

      return {
        enteredWrongBook: outcome.enteredWrongBook,
        graduatedWrongBook: outcome.graduatedWrongBook,
      };
    },
    [currentCard, progress, countdown.todayStr]
  );

  const handleAdvance = useCallback(() => {
    setQueue((prevQueue) => {
      if (prevQueue.length === 0) return prevQueue;
      const head = { ...prevQueue[0] };
      const rest = prevQueue.slice(1);
      head.remainingDrills -= 1;

      if (head.remainingDrills > 0) {
        const insertIndex = Math.min(2, rest.length);
        const nextQueue = [
          ...rest.slice(0, insertIndex),
          head,
          ...rest.slice(insertIndex),
        ];
        return nextQueue;
      }

      if (rest.length === 0) {
        // Round complete! Build inline summary
        setCompletedGroupCount((n) => n + 1);
        setTracker((latestTracker) => {
          setRoundSummary({
            scope,
            mode,
            totalUniqueWords: latestTracker.uniqueWordIds.length,
            firstTryRightCount: latestTracker.firstTryRightSet.size,
            totalAttempts: latestTracker.totalAttempts,
            wrongWordIds: Array.from(latestTracker.wrongSet),
            newlyEnteredWrongBookIds: Array.from(
              latestTracker.enteredWrongBookSet
            ),
            graduatedWrongBookIds: Array.from(
              latestTracker.graduatedWrongBookSet
            ),
          });
          return latestTracker;
        });
      }

      return rest;
    });
    setTurnCounter((c) => c + 1);
  }, [scope, mode]);

  const handleStartWrongDrill = (customIds?: number[]) => {
    setActiveTab('study');
    setScope('wrongBook');
    setProgress((prev) => ({ ...prev, preferredScope: 'wrongBook' }));
    startNewRound('wrongBook', progress, customIds);
  };

  const handleRemoveFromWrongBook = (wordId: number) => {
    setProgress((prev) => {
      const p = getWordProgress(prev, wordId);
      return {
        ...prev,
        words: {
          ...prev.words,
          [wordId]: {
            ...p,
            inWrongBook: false,
            wrongBookClearStreak: 0,
          },
        },
      };
    });
  };

  const handleToggleFamiliar = (wordId: number) => {
    setProgress((prev) => {
      const p = getWordProgress(prev, wordId);
      const nextFam = !p.familiar;
      return {
        ...prev,
        words: {
          ...prev.words,
          [wordId]: {
            ...p,
            familiar: nextFam,
            inWrongBook: nextFam ? false : p.inWrongBook,
          },
        },
      };
    });
  };

  const remainingInScope = useMemo(
    () => getPoolForScope(scope, progress, plan),
    [scope, progress, plan]
  );

  // Desktop vs mobile layout container
  const roundDoneUnique = queue.length === 0
    ? tracker.uniqueWordIds.length
    : tracker.uniqueWordIds.length - new Set(queue.map((c) => c.wordId)).size;

  return (
    <div className="app-root">
      <TopStatsBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        countdown={countdown}
        plan={plan}
        onResetProgress={handleResetProgress}
      />

      <main className="main-container">
        {activeTab === 'study' && (
          <div className="study-workspace">
            {/* Exam Day Banner */}
            {countdown.isExamDay && (
              <div className="exam-day-banner" role="status">
                <Sparkles size={18} aria-hidden="true" />
                <div>
                  <strong>12月12日 四级考试当天</strong>
                  <span>
                    今日计划已自动切换为「错词本 + 高频易错词」快速过一遍，祝你考试顺利！
                  </span>
                </div>
              </div>
            )}

            {/* Workspace Toolbar: Scope & Mode Switch */}
            <div className="workspace-toolbar">
              <div className="toolbar-group">
                <span className="toolbar-label">学习范围</span>
                <div className="seg-group" role="tablist" aria-label="学习范围">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scope === 'today'}
                    className={`seg-btn ${scope === 'today' ? 'is-active' : ''}`}
                    onClick={() => handleChangeScope('today')}
                  >
                    今日任务 ({plan.todayPendingCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scope === 'wrongBook'}
                    className={`seg-btn ${
                      scope === 'wrongBook' ? 'is-active' : ''
                    }`}
                    onClick={() => handleChangeScope('wrongBook')}
                  >
                    只刷错词 ({plan.wrongBookCount || plan.highFreqErrorIds.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scope === 'all'}
                    className={`seg-btn ${scope === 'all' ? 'is-active' : ''}`}
                    onClick={() => handleChangeScope('all')}
                  >
                    自由复习
                  </button>
                </div>
              </div>

              <div className="toolbar-group">
                <span className="toolbar-label">学习模式</span>
                <div className="seg-group" role="tablist" aria-label="学习模式">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'spelling'}
                    className={`seg-btn ${mode === 'spelling' ? 'is-active' : ''}`}
                    onClick={() => handleChangeMode('spelling')}
                  >
                    <Keyboard size={14} aria-hidden="true" />
                    <span>拼写默写</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'flashcard'}
                    className={`seg-btn ${
                      mode === 'flashcard' ? 'is-active' : ''
                    }`}
                    onClick={() => handleChangeMode('flashcard')}
                  >
                    <Layers size={14} aria-hidden="true" />
                    <span>闪卡记忆</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Group Progress Line */}
            {!roundSummary && currentWord && (
              <div className="group-status-bar">
                <span className="group-status-text tabular-nums">
                  第 {completedGroupCount + 1} 组 · 本组进度{' '}
                  {Math.max(0, roundDoneUnique)} / {tracker.uniqueWordIds.length}{' '}
                  词（剩余队列 {queue.length} 项）
                </span>
                <div className="group-mini-track">
                  <div
                    className="group-mini-fill"
                    style={{
                      width: `${
                        tracker.uniqueWordIds.length > 0
                          ? Math.round(
                              (Math.max(0, roundDoneUnique) /
                                tracker.uniqueWordIds.length) *
                                100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Main Card / Summary / Empty State */}
            {roundSummary ? (
              <RoundSummary
                summary={roundSummary}
                hasNextGroup={remainingInScope.length > 0}
                onNextGroup={() => startNewRound(scope, progress)}
                onDrillMistakes={(ids) => handleStartWrongDrill(ids)}
                onSwitchToToday={() => handleChangeScope('today')}
              />
            ) : currentWord && currentCard ? (
              mode === 'spelling' ? (
                <SpellingCard
                  word={currentWord}
                  progress={getWordProgress(progress, currentWord.id)}
                  roundCard={currentCard}
                  cardTurnKey={`${currentWord.id}-${turnCounter}`}
                  hintLevel={hintLevel}
                  onChangeHintLevel={handleChangeHintLevel}
                  onResult={handleCardResult}
                  onAdvance={handleAdvance}
                />
              ) : (
                <FlashcardView
                  word={currentWord}
                  progress={getWordProgress(progress, currentWord.id)}
                  roundCard={currentCard}
                  cardTurnKey={`${currentWord.id}-${turnCounter}`}
                  onResult={handleCardResult}
                  onAdvance={handleAdvance}
                />
              )
            ) : (
              <section className="study-card empty-task-card">
                {scope === 'wrongBook' ? (
                  <>
                    <CheckCircle2
                      size={36}
                      className="text-success"
                      aria-hidden="true"
                    />
                    <h2>太棒了，当前没有待刷错词！</h2>
                    <p>
                      你可以切换到「今日任务」继续推进新词，或进入「自由复习」巩固全库。
                    </p>
                    <div className="empty-actions">
                      <button
                        type="button"
                        className="btn-primary-md"
                        onClick={() => handleChangeScope('today')}
                      >
                        回到今日任务
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-md"
                        onClick={() => handleChangeScope('all')}
                      >
                        自由复习全库
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <CheckCircle2
                      size={36}
                      className="text-success"
                      aria-hidden="true"
                    />
                    <h2>
                      {countdown.isExamDay
                        ? '考前错词与易错词已全部过完！'
                        : '今日复习与新词任务已全部完成！'}
                    </h2>
                    <p>
                      今日已完成 {plan.todayDoneCount} 词。保持节奏，明天到期词会自动排入任务队列。
                    </p>
                    <div className="empty-actions">
                      {plan.wrongBookCount > 0 && (
                        <button
                          type="button"
                          className="btn-primary-md"
                          onClick={() => handleChangeScope('wrongBook')}
                        >
                          <AlertTriangle size={16} aria-hidden="true" />
                          <span>再刷一遍错词本 ({plan.wrongBookCount})</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-secondary-md"
                        onClick={() => handleChangeScope('all')}
                      >
                        <BookOpen size={16} aria-hidden="true" />
                        <span>自由复习全库</span>
                      </button>
                    </div>
                  </>
                )}
              </section>
            )}
          </div>
        )}

        {activeTab === 'wrongBook' && (
          <WrongBookView
            state={progress}
            wrongBookIds={plan.wrongBookIds}
            highFreqErrorIds={plan.highFreqErrorIds}
            onStartWrongDrill={handleStartWrongDrill}
            onRemoveFromWrongBook={handleRemoveFromWrongBook}
          />
        )}

        {activeTab === 'library' && (
          <WordLibraryView
            state={progress}
            countdown={countdown}
            onToggleFamiliar={handleToggleFamiliar}
          />
        )}

        {activeTab === 'stats' && (
          <StatsView state={progress} countdown={countdown} plan={plan} />
        )}
      </main>
    </div>
  );
}
