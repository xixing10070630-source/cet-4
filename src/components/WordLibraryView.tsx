import React, { useMemo, useState } from 'react';
import { Search, Volume2 } from 'lucide-react';
import { ExamCountdownInfo, StudyProgressState } from '../types/vocab';
import { getWordProgress, WORD_BANK } from '../utils/scheduler';
import { speakWord } from '../utils/speech';

interface WordLibraryViewProps {
  state: StudyProgressState;
  countdown: ExamCountdownInfo;
  onToggleFamiliar: (wordId: number) => void;
}

type LibraryFilter = 'all' | 'todayBatch' | 'unstudied' | 'familiar' | 'wrongBook';

export const WordLibraryView: React.FC<WordLibraryViewProps> = ({
  state,
  countdown,
  onToggleFamiliar,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [visibleLimit, setVisibleLimit] = useState(50);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORD_BANK.filter((w) => {
      const p = getWordProgress(state, w.id);
      if (filter === 'todayBatch' && w.batchDay !== Math.min(countdown.studyDayIndex, 11)) {
        return false;
      }
      if (filter === 'unstudied' && (p.rightCount + p.wrongCount > 0 || p.familiar)) {
        return false;
      }
      if (filter === 'familiar' && !p.familiar) {
        return false;
      }
      if (filter === 'wrongBook' && !p.inWrongBook) {
        return false;
      }
      if (!q) return true;
      return (
        w.word.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        w.root.toLowerCase().includes(q)
      );
    });
  }, [query, filter, state, countdown.studyDayIndex]);

  const shown = filtered.slice(0, visibleLimit);

  return (
    <section className="content-card">
      <div className="panel-header">
        <div>
          <h2 className="panel-title">四级高频词库总览（{WORD_BANK.length} 词）</h2>
          <p className="panel-desc">
            支持按英文、中文释义或词根检索；所有词条均已静态内置，离线随时查阅。
          </p>
        </div>
      </div>

      <div className="library-controls">
        <div className="search-input-wrap">
          <Search size={16} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="search-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleLimit(50);
            }}
            placeholder="搜索英文单词、中文释义或词根..."
            aria-label="搜索词库"
          />
        </div>

        <div className="filter-tabs" role="tablist" aria-label="词库筛选">
          {(
            [
              ['all', '全部'],
              ['todayBatch', '今日批次'],
              ['unstudied', '未学'],
              ['familiar', '已熟悉'],
              ['wrongBook', '错词本'],
            ] as Array<[LibraryFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`seg-btn ${filter === key ? 'is-active' : ''}`}
              onClick={() => {
                setFilter(key);
                setVisibleLimit(50);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="library-count-line">
        共匹配 <strong className="tabular-nums">{filtered.length}</strong> 词
      </div>

      {shown.length === 0 ? (
        <div className="empty-state-box">
          <p className="empty-title">没有找到符合条件的单词</p>
          <p className="empty-desc">可以清空搜索关键词或切换上方筛选条件。</p>
        </div>
      ) : (
        <>
          <ul className="word-record-list">
            {shown.map((w) => {
              const p = getWordProgress(state, w.id);
              return (
                <li key={w.id} className="word-record-item">
                  <div className="word-record-main">
                    <div className="word-record-top">
                      <span className="record-index tabular-nums">#{w.id + 1}</span>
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
                      第 {w.batchDay + 1} 天 · 对 {p.rightCount} / 错 {p.wrongCount}
                    </span>
                    <button
                      type="button"
                      className={`btn-familiar-toggle ${
                        p.familiar ? 'is-familiar' : ''
                      }`}
                      onClick={() => onToggleFamiliar(w.id)}
                    >
                      {p.familiar ? '已熟悉' : '标为熟悉'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {filtered.length > shown.length && (
            <div className="load-more-row">
              <button
                type="button"
                className="btn-secondary-md"
                onClick={() => setVisibleLimit((n) => n + 80)}
              >
                加载更多（剩余 {filtered.length - shown.length} 词）
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
