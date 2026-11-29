import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  HintLevel,
  RoundCardState,
  WordEntry,
  WordProgress,
} from '../types/vocab';
import { checkSpeechAvailability, speakWord } from '../utils/speech';
import { OnScreenKeyboard } from './OnScreenKeyboard';

interface SpellingCardProps {
  word: WordEntry;
  progress: WordProgress;
  roundCard: RoundCardState;
  cardTurnKey: string;
  hintLevel: HintLevel;
  onChangeHintLevel: (level: HintLevel) => void;
  onResult: (
    isCorrect: boolean,
    isFirstTryOnCard: boolean
  ) => { enteredWrongBook: boolean; graduatedWrongBook: boolean };
  onAdvance: () => void;
}

type CardPhase = 'typing' | 'correcting' | 'solved';
type SlotState = 'empty' | 'correct' | 'hinted' | 'wrong';

export const SpellingCard: React.FC<SpellingCardProps> = ({
  word,
  progress,
  roundCard,
  cardTurnKey,
  hintLevel,
  onChangeHintLevel,
  onResult,
  onAdvance,
}) => {
  const target = word.word.trim();
  const targetChars = useMemo(() => target.split(''), [target]);
  const targetLower = useMemo(() => target.toLowerCase(), [target]);

  const [phase, setPhase] = useState<CardPhase>('typing');
  const [freeText, setFreeText] = useState('');
  const [slots, setSlots] = useState<string[]>([]);
  const [lockedMask, setLockedMask] = useState<boolean[]>([]);
  const [slotStates, setSlotStates] = useState<SlotState[]>([]);
  const [wrongPreview, setWrongPreview] = useState<string[]>([]);
  const [activeSlot, setActiveSlot] = useState<number>(0);

  const [hadErrorOnCard, setHadErrorOnCard] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [speechSupported, setSpeechSupported] = useState<boolean>(true);
  const [showDictationFallback, setShowDictationFallback] = useState<boolean>(false);

  const initModeBuffers = useCallback(
    (level: HintLevel) => {
      const len = targetChars.length;
      const initSlots = new Array<string>(len).fill('');
      const initLocked = new Array<boolean>(len).fill(false);
      const initStates = new Array<SlotState>(len).fill('empty');

      if (level === 'hint' && len > 0) {
        initSlots[0] = targetChars[0];
        initLocked[0] = true;
        initStates[0] = 'hinted';
      }

      setFreeText('');
      setSlots(initSlots);
      setLockedMask(initLocked);
      setSlotStates(initStates);
      setWrongPreview(new Array<string>(len).fill(''));
      setActiveSlot(level === 'hint' && len > 1 ? 1 : 0);
    },
    [targetChars]
  );

  // Reset card state whenever a new card turn starts
  useEffect(() => {
    setPhase('typing');
    setHadErrorOnCard(false);
    setFeedbackMsg('');
    setStatusNotice('');
    setShowDictationFallback(false);
    initModeBuffers(hintLevel);

    const avail = checkSpeechAvailability();
    setSpeechSupported(avail.supported);

    if (hintLevel === 'dictation') {
      const ok = speakWord(target);
      if (!ok || !avail.supported) {
        setShowDictationFallback(true);
      }
    }
  }, [cardTurnKey, target, initModeBuffers]);

  // Re-initialize buffers if user switches hint level before solving or correcting
  const handleSwitchHintLevel = (nextLevel: HintLevel) => {
    onChangeHintLevel(nextLevel);
    if (phase === 'typing') {
      initModeBuffers(nextLevel);
      if (nextLevel === 'dictation') {
        const ok = speakWord(target);
        if (!ok || !speechSupported) {
          setShowDictationFallback(true);
        }
      }
    }
  };

  const usesSlotEditor = phase === 'correcting' || hintLevel === 'hint';

  const findNextEditableSlot = useCallback(
    (startIndex: number, currentSlots: string[], currentLocked: boolean[]) => {
      for (let i = startIndex; i < targetChars.length; i++) {
        if (!currentLocked[i] && !currentSlots[i]) return i;
      }
      for (let i = 0; i < startIndex; i++) {
        if (!currentLocked[i] && !currentSlots[i]) return i;
      }
      for (let i = startIndex; i < targetChars.length; i++) {
        if (!currentLocked[i]) return i;
      }
      return -1;
    },
    [targetChars.length]
  );

  const handleCharInput = useCallback(
    (ch: string) => {
      if (phase === 'solved') return;
      const clean = ch.toLowerCase();
      if (!/^[a-z]$/.test(clean)) return;

      if (!usesSlotEditor) {
        setFreeText((prev) => (prev.length < 32 ? prev + clean : prev));
        return;
      }

      setSlots((prevSlots) => {
        const nextSlots = [...prevSlots];
        let idx = activeSlot;
        if (idx < 0 || idx >= targetChars.length || lockedMask[idx]) {
          idx = findNextEditableSlot(0, nextSlots, lockedMask);
        }
        if (idx === -1) return prevSlots;

        nextSlots[idx] = clean;
        const nextIdx = findNextEditableSlot(idx + 1, nextSlots, lockedMask);
        setActiveSlot(nextIdx !== -1 ? nextIdx : idx);
        return nextSlots;
      });
    },
    [phase, usesSlotEditor, activeSlot, targetChars.length, lockedMask, findNextEditableSlot]
  );

  const handleBackspace = useCallback(() => {
    if (phase === 'solved') return;

    if (!usesSlotEditor) {
      setFreeText((prev) => prev.slice(0, -1));
      return;
    }

    setSlots((prevSlots) => {
      const nextSlots = [...prevSlots];
      // If activeSlot is editable and currently has a char, clear it; otherwise find previous filled editable slot
      if (
        activeSlot >= 0 &&
        activeSlot < targetChars.length &&
        !lockedMask[activeSlot] &&
        nextSlots[activeSlot]
      ) {
        nextSlots[activeSlot] = '';
        return nextSlots;
      }
      for (let i = Math.min(activeSlot, targetChars.length - 1); i >= 0; i--) {
        if (!lockedMask[i] && nextSlots[i]) {
          nextSlots[i] = '';
          setActiveSlot(i);
          return nextSlots;
        }
      }
      for (let i = targetChars.length - 1; i >= 0; i--) {
        if (!lockedMask[i] && nextSlots[i]) {
          nextSlots[i] = '';
          setActiveSlot(i);
          return nextSlots;
        }
      }
      return prevSlots;
    });
  }, [phase, usesSlotEditor, activeSlot, targetChars.length, lockedMask]);

  const handleHintLetter = useCallback(() => {
    if (phase === 'solved') return;

    // If user is in full/dictation typing mode, switch buffers into slot mode revealing first + 1 letter
    if (!usesSlotEditor) {
      const len = targetChars.length;
      const nextSlots = new Array<string>(len).fill('');
      const nextLocked = new Array<boolean>(len).fill(false);
      const nextStates = new Array<SlotState>(len).fill('empty');

      const typed = freeText.trim().toLowerCase();
      for (let i = 0; i < len; i++) {
        if (typed[i] && typed[i] === targetLower[i]) {
          nextSlots[i] = targetChars[i];
          nextLocked[i] = true;
          nextStates[i] = 'correct';
        }
      }
      // Reveal first unrevealed letter
      const revealIdx = nextLocked.findIndex((locked) => !locked);
      if (revealIdx !== -1) {
        nextSlots[revealIdx] = targetChars[revealIdx];
        nextLocked[revealIdx] = true;
        nextStates[revealIdx] = 'hinted';
      }

      onChangeHintLevel('hint');
      setSlots(nextSlots);
      setLockedMask(nextLocked);
      setSlotStates(nextStates);
      setActiveSlot(findNextEditableSlot(0, nextSlots, nextLocked));
      return;
    }

    // Reveal one unrevealed slot (prefer activeSlot if empty/unlocked)
    let revealIdx =
      activeSlot >= 0 && activeSlot < targetChars.length && !lockedMask[activeSlot]
        ? activeSlot
        : -1;
    if (revealIdx === -1) {
      revealIdx = lockedMask.findIndex((locked) => !locked);
    }
    if (revealIdx === -1) return;

    const nextSlots = [...slots];
    const nextLocked = [...lockedMask];
    const nextStates = [...slotStates];

    nextSlots[revealIdx] = targetChars[revealIdx];
    nextLocked[revealIdx] = true;
    nextStates[revealIdx] = 'hinted';

    setSlots(nextSlots);
    setLockedMask(nextLocked);
    setSlotStates(nextStates);
    setActiveSlot(findNextEditableSlot(revealIdx + 1, nextSlots, nextLocked));
  }, [
    phase,
    usesSlotEditor,
    targetChars,
    targetLower,
    freeText,
    onChangeHintLevel,
    activeSlot,
    lockedMask,
    slots,
    slotStates,
    findNextEditableSlot,
  ]);

  const handleSubmit = useCallback(() => {
    if (phase === 'solved') {
      onAdvance();
      return;
    }

    const candidateRaw = usesSlotEditor ? slots.join('') : freeText;
    const candidate = candidateRaw.trim().toLowerCase();

    if (!candidate) {
      setFeedbackMsg('请先输入单词拼写后再提交');
      return;
    }

    if (candidate === targetLower) {
      const isFirstTry = !hadErrorOnCard;
      const outcome = onResult(true, isFirstTry);
      setPhase('solved');
      setFeedbackMsg(
        isFirstTry
          ? '拼写正确'
          : '订正正确，继续保持！'
      );
      if (outcome.graduatedWrongBook) {
        setStatusNotice('已连续拼对 2 次，该词已移出错词本');
      } else if (progress.inWrongBook && isFirstTry) {
        setStatusNotice('错词本连对 1/2 次，再对 1 次即可移出');
      } else {
        setStatusNotice('');
      }
      speakWord(target);
      return;
    }

    // Wrong spelling: stay on current card, preserve correct letters, mark wrong positions red
    const outcome = onResult(false, false);
    setHadErrorOnCard(true);
    setPhase('correcting');

    const len = targetChars.length;
    const nextSlots = new Array<string>(len).fill('');
    const nextLocked = new Array<boolean>(len).fill(false);
    const nextStates = new Array<SlotState>(len).fill('wrong');
    const nextWrongPreview = new Array<string>(len).fill('');

    for (let i = 0; i < len; i++) {
      const wasHinted = usesSlotEditor && lockedMask[i] && slotStates[i] === 'hinted';
      const charAtPos = usesSlotEditor
        ? (slots[i] || '').toLowerCase()
        : (candidate[i] || '');

      if (wasHinted) {
        nextSlots[i] = targetChars[i];
        nextLocked[i] = true;
        nextStates[i] = 'hinted';
      } else if (charAtPos === targetLower[i]) {
        nextSlots[i] = targetChars[i];
        nextLocked[i] = true;
        nextStates[i] = 'correct';
      } else {
        nextSlots[i] = '';
        nextLocked[i] = false;
        nextStates[i] = 'wrong';
        nextWrongPreview[i] = charAtPos;
      }
    }

    setSlots(nextSlots);
    setLockedMask(nextLocked);
    setSlotStates(nextStates);
    setWrongPreview(nextWrongPreview);
    setActiveSlot(findNextEditableSlot(0, nextSlots, nextLocked));

    setFeedbackMsg(
      candidate.length !== len
        ? `拼写有误（应为 ${len} 个字母）。正确位置已保留，请修改标红空位后重交`
        : '拼写有误，正确字母已保留，请只修改标红位置后按回车重交'
    );

    if (outcome.enteredWrongBook) {
      setStatusNotice('已连续拼错 2 次，加入错词本，本轮结束前至少重练 2 次');
    } else if (progress.inWrongBook) {
      setStatusNotice('错词重练中：本轮结束前需重练，连续拼对 2 次可移出错词本');
    }
  }, [
    phase,
    onAdvance,
    usesSlotEditor,
    slots,
    freeText,
    targetLower,
    hadErrorOnCard,
    onResult,
    progress.inWrongBook,
    target,
    targetChars,
    lockedMask,
    slotStates,
    findNextEditableSlot,
  ]);

  const handleClearEditable = () => {
    if (phase === 'solved') return;
    if (!usesSlotEditor) {
      setFreeText('');
      return;
    }
    const nextSlots = slots.map((val, idx) => (lockedMask[idx] ? val : ''));
    setSlots(nextSlots);
    setActiveSlot(findNextEditableSlot(0, nextSlots, lockedMask));
  };

  // Physical keyboard support on desktop/external keyboards
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleCharInput(e.key);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit, handleBackspace, handleCharInput]);

  const handlePlayAudio = () => {
    const ok = speakWord(target);
    if (!ok) {
      setShowDictationFallback(true);
    }
  };

  const isDictationPure =
    hintLevel === 'dictation' && phase === 'typing' && !showDictationFallback;

  return (
    <div className="study-card spelling-card">
      <div className="card-header-row">
        <div className="hint-level-tabs" role="tablist" aria-label="拼写提示档位">
          <button
            type="button"
            role="tab"
            aria-selected={hintLevel === 'full'}
            className={`seg-btn ${hintLevel === 'full' ? 'is-active' : ''}`}
            onClick={() => handleSwitchHintLevel('full')}
          >
            全拼
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={hintLevel === 'hint'}
            className={`seg-btn ${hintLevel === 'hint' ? 'is-active' : ''}`}
            onClick={() => handleSwitchHintLevel('hint')}
          >
            提示
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={hintLevel === 'dictation'}
            className={`seg-btn ${hintLevel === 'dictation' ? 'is-active' : ''}`}
            onClick={() => handleSwitchHintLevel('dictation')}
          >
            听写
          </button>
        </div>

        <div className="card-meta-inline">
          {progress.inWrongBook && (
            <span className="meta-flag-danger">
              错词本 · 连对 {progress.wrongBookClearStreak}/2
            </span>
          )}
          {roundCard.remainingDrills > 1 && (
            <span className="meta-text-muted">
              本轮待重练 {roundCard.remainingDrills} 次
            </span>
          )}
        </div>
      </div>

      {/* Prompt Section */}
      <div className="prompt-stage">
        {hintLevel === 'dictation' && (
          <div className="dictation-bar">
            <button
              type="button"
              className="btn-audio-large"
              onClick={handlePlayAudio}
            >
              <Volume2 size={20} aria-hidden="true" />
              <span>播放发音</span>
            </button>
            {phase === 'typing' && (
              <button
                type="button"
                className="btn-ghost-sm"
                onClick={() => setShowDictationFallback((v) => !v)}
              >
                <Eye size={15} aria-hidden="true" />
                <span>
                  {showDictationFallback ? '隐藏音标辅助' : '无音频？显示音标+首字母'}
                </span>
              </button>
            )}
          </div>
        )}

        {isDictationPure ? (
          <div className="dictation-placeholder">
            <p className="dictation-tip">
              请听发音并拼写单词；若设备无声音，可点上方「显示音标+首字母」
            </p>
          </div>
        ) : (
          <div className="meaning-block">
            {hintLevel === 'dictation' && phase === 'typing' ? (
              <div className="dictation-fallback-box">
                <span className="phonetic-text">{word.phonetic}</span>
                <span className="meta-sep">·</span>
                <span className="fallback-initial">
                  首字母 {targetChars[0]} · 共 {targetChars.length} 字母
                </span>
              </div>
            ) : (
              <>
                <div className="meaning-line">
                  <span className="pos-label">{word.pos}</span>
                  <h2 className="meaning-title">{word.meaning}</h2>
                </div>
                {phase !== 'typing' && (
                  <div className="phonetic-helper-row">
                    <span className="phonetic-text">{word.phonetic}</span>
                    <button
                      type="button"
                      className="btn-audio-inline"
                      onClick={handlePlayAudio}
                      aria-label="朗读单词"
                    >
                      <Volume2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Spelling Input / Letter-by-Letter Comparison Area */}
      <div className="spelling-input-zone">
        {!usesSlotEditor ? (
          <div className="free-input-stage">
            <div
              className={`free-input-box ${
                phase === 'solved' ? 'is-solved' : ''
              }`}
              aria-label="已输入字母"
            >
              {freeText ? (
                <span className="free-input-letters">{freeText}</span>
              ) : (
                <span className="free-input-placeholder">
                  {hintLevel === 'dictation'
                    ? '听写输入英文单词，回车提交'
                    : '直接输入英文拼写，回车提交'}
                </span>
              )}
              {phase === 'typing' && <span className="typing-caret" aria-hidden="true" />}
            </div>
            {freeText && phase === 'typing' && (
              <button
                type="button"
                className="btn-clear-input"
                onClick={handleClearEditable}
                aria-label="清空输入"
              >
                <RotateCcw size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        ) : (
          <div className="letter-slots-stage">
            <div className="letter-slots-row" role="group" aria-label="逐字母拼写格">
              {targetChars.map((_, idx) => {
                const state = slotStates[idx] ?? 'empty';
                const locked = lockedMask[idx] ?? false;
                const val = slots[idx] ?? '';
                const wrongChar = wrongPreview[idx] ?? '';
                const isActive = !locked && activeSlot === idx && phase !== 'solved';

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={locked || phase === 'solved'}
                    onClick={() => setActiveSlot(idx)}
                    className={`letter-slot ${
                      phase === 'solved'
                        ? 'slot-solved'
                        : state === 'correct'
                        ? 'slot-correct'
                        : state === 'hinted'
                        ? 'slot-hinted'
                        : state === 'wrong'
                        ? 'slot-wrong'
                        : ''
                    } ${isActive ? 'slot-active' : ''}`}
                    aria-label={`第 ${idx + 1} 个字母`}
                  >
                    {state === 'wrong' && wrongChar && !val && (
                      <span className="slot-wrong-ghost" aria-hidden="true">
                        {wrongChar}
                      </span>
                    )}
                    <span className="slot-char">{val || (locked ? '' : '_')}</span>
                  </button>
                );
              })}
            </div>
            {phase === 'correcting' && (
              <button
                type="button"
                className="btn-text-subtle"
                onClick={handleClearEditable}
              >
                清空错误位重填
              </button>
            )}
          </div>
        )}
      </div>

      {/* Immediate Feedback Banner */}
      {feedbackMsg && (
        <div
          className={`feedback-banner ${
            phase === 'solved' ? 'is-success' : 'is-error'
          }`}
          role="status"
        >
          {phase === 'solved' ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <AlertCircle size={18} aria-hidden="true" />
          )}
          <div className="feedback-text-group">
            <strong>{feedbackMsg}</strong>
            {statusNotice && <span className="feedback-sub">{statusNotice}</span>}
          </div>
        </div>
      )}

      {/* Expanded Word Details on Solve (or Root hint on error) */}
      {phase === 'correcting' && (
        <div className="error-memory-tip">
          <span className="tip-label">词根助记：</span>
          <span>{word.root}</span>
        </div>
      )}

      {phase === 'solved' && (
        <div className="word-detail-panel">
          <div className="detail-word-head">
            <span className="detail-word">{word.word}</span>
            <span className="phonetic-text">{word.phonetic}</span>
            <span className="pos-label">{word.pos}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">词根词缀</span>
            <span className="detail-val">{word.root}</span>
          </div>
          <div className="detail-row">
            <span className="detail-label">例句</span>
            <span className="detail-val">{word.example}</span>
          </div>
        </div>
      )}

      {/* Built-in On-Screen Keyboard */}
      <OnScreenKeyboard
        onChar={handleCharInput}
        onBackspace={handleBackspace}
        onSubmit={handleSubmit}
        onHint={handleHintLetter}
        onSpeak={handlePlayAudio}
        canHint={phase !== 'solved'}
        canSpeak={speechSupported}
        isSolved={phase === 'solved'}
      />
    </div>
  );
};
