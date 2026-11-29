import React from 'react';
import { BookX, Play, Trash2, Volume2 } from 'lucide-react';
import { StudyProgressState } from '../types/vocab';
import { getWordProgress, WORD_BANK } from '../utils/scheduler';
import { speakWord } from '../utils/speech';

interface WrongBookViewProps {
  state: StudyProgressState;
  wrongBookIds: number[];
  highFreqErrorIds: number[];
  onStartWrongDrill: (ids?: number[]) => void;
  onRemoveFromWrongBook: (wordId: number) => void;
}

export const WrongBookView: React.FC<WrongBookViewProps> = ({
  state,
  wrongBookIds,
  highFreqErrorIds,
  onStartWrongDrill,
  onRemoveFromWrongBook,
}) => {
  const wrongBookWords = wrongBookIds.map((id) => WORD_BANK[id]);
  const pastErrorWords = highFreqErrorIds
    .filter((id) => !wrongBookIds.includes(id))
    .map((id) => WORD_BANK[id]);

  return (
    <div className="panel-stack">
      <section className="content-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">
              错词本（当前 {wrongBookWords.length} 词）
            </h2>
            <p className="panel-desc">
              连续拼错 2 次自动收入错词本；需连续拼对 2 次才会自动移出。考前 12.12 当天将重点速刷此清单。
            </p>
          </div>
          {highFreqErrorIds.length > 0 && (
            <button
              type="button"
              className="btn-primary-md"
              onClick={() => onStartWrongDrill()}
            >
              <Play size={16} aria-hidden="true" />
              <span>只刷错词 ({wrongBookWords.length || highFreqErrorIds.length})</span>
            </button>
          )}
        </div>

        {wrongBookWords.length === 0 ? (
          <div className="empty-state-box">
            <BookX size={28} className="empty-icon" aria-hidden="true" />
            <p className="empty-title">错词本当前为空</p>
            <p className="empty-desc">
              练习中若同一单词连续拼错 2 次会自动进入这里，方便集中攻克。
            </p>
          </div>
        ) : (
          <ul className="word-record-list">
            {wrongBookWords.map((w) => {
              const p = getWordProgress(state, w.id);
              return (
                <li key={w.id} className="word-record-item">
                  <div className="word-record-main">
                    <div className="word-record-top">
                      <strong className="record-word">{w.word}</strong>
                      <span className="phonetic-text">{w.phonetic}</span>
                      <button
                        type="button"
                        className="btn-audio-inline"
                        onClick={() => speakWord(w.word)}
                        aria-label={`朗读 ${w.word}`}
                      >
                        <Volume2 size={15} aria-hidden="true" />
                      </button>
                      <span className="pos-label">{w.pos}</span>
                    </div>
                    <p className="record-meaning">{w.meaning}</p>
                    <p className="record-root">{w.root}</p>
                    <p className="record-example">{w.example}</p>
                  </div>
                  <div className="word-record-aside">
                    <span className="record-stat-line tabular-nums">
                      错 {p.wrongCount} 次 · 移出进度 {p.wrongBookClearStreak}/2
                    </span>
                    <button
                      type="button"
                      className="btn-ghost-sm"
                      onClick={() => onRemoveFromWrongBook(w.id)}
                      title="手动移出错词本"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>移出</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {pastErrorWords.length > 0 && (
        <section className="content-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-subtitle">
                历史易错词记录（{pastErrorWords.length} 词）
              </h3>
              <p className="panel-desc">
                曾经拼错但尚未进入或已移出错词本的高频易错词，12.12 考试当天也会纳入考前速刷。
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary-md"
              onClick={() =>
                onStartWrongDrill(pastErrorWords.map((w) => w.id))
              }
            >
              <span>重温易错词</span>
            </button>
          </div>
          <ul className="compact-error-grid">
            {pastErrorWords.slice(0, 30).map((w) => {
              const p = getWordProgress(state, w.id);
              return (
                <li key={w.id} className="compact-error-row">
                  <div>
                    <strong>{w.word}</strong>{' '}
                    <span className="pos-label">{w.pos}</span>
                    <p className="compact-meaning">{w.meaning}</p>
                  </div>
                  <span className="record-stat-line tabular-nums">
                    错 {p.wrongCount} 次
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};
