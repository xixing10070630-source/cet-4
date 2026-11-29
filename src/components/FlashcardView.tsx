import React, { useEffect, useState } from 'react';
import { Check, Eye, RotateCw, Volume2, X } from 'lucide-react';
import { RoundCardState, WordEntry, WordProgress } from '../types/vocab';
import { speakWord } from '../utils/speech';

interface FlashcardViewProps {
  word: WordEntry;
  progress: WordProgress;
  roundCard: RoundCardState;
  cardTurnKey: string;
  onResult: (
    isCorrect: boolean,
    isFirstTryOnCard: boolean
  ) => { enteredWrongBook: boolean; graduatedWrongBook: boolean };
  onAdvance: () => void;
}

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  word,
  progress,
  roundCard,
  cardTurnKey,
  onResult,
  onAdvance,
}) => {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
  }, [cardTurnKey]);

  const handleJudge = (known: boolean) => {
    onResult(known, true);
    onAdvance();
  };

  return (
    <div className="study-card flashcard-card">
      <div className="card-header-row">
        <span className="meta-text-muted">
          闪卡记忆 · 词库 #{word.id + 1}
        </span>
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

      <div
        className={`flashcard-surface ${flipped ? 'is-flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            setFlipped((f) => !f);
          }
        }}
        aria-label={flipped ? '点击翻回正面' : '点击翻面查看释义与例句'}
      >
        <div className="flashcard-front">
          <h2 className="flashcard-word">{word.word}</h2>
          <div className="flashcard-audio-row">
            <span className="phonetic-text">{word.phonetic}</span>
            <button
              type="button"
              className="btn-audio-inline"
              onClick={(e) => {
                e.stopPropagation();
                speakWord(word.word);
              }}
              aria-label="播放发音"
            >
              <Volume2 size={18} aria-hidden="true" />
            </button>
          </div>
          {!flipped && (
            <div className="flashcard-flip-hint">
              <Eye size={15} aria-hidden="true" />
              <span>点击卡片翻面查看释义与词根</span>
            </div>
          )}
        </div>

        {flipped && (
          <div className="flashcard-back" onClick={(e) => e.stopPropagation()}>
            <div className="detail-row">
              <span className="detail-label">词性释义</span>
              <span className="detail-val meaning-strong">
                <em className="pos-label">{word.pos}</em> {word.meaning}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">词根词缀</span>
              <span className="detail-val">{word.root}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">例句</span>
              <span className="detail-val">{word.example}</span>
            </div>
            <button
              type="button"
              className="btn-flip-toggle"
              onClick={() => setFlipped(false)}
            >
              <RotateCw size={14} aria-hidden="true" />
              <span>收起背面</span>
            </button>
          </div>
        )}
      </div>

      <div className="flashcard-actions">
        <button
          type="button"
          className="btn-judge-unknown"
          onClick={() => handleJudge(false)}
        >
          <X size={18} aria-hidden="true" />
          <span>不认识</span>
        </button>
        <button
          type="button"
          className="btn-judge-known"
          onClick={() => handleJudge(true)}
        >
          <Check size={18} aria-hidden="true" />
          <span>认识</span>
        </button>
      </div>
    </div>
  );
};
