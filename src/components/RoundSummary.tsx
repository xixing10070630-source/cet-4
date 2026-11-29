import React from 'react';
import { ArrowRight, CheckCircle2, RefreshCw, Volume2 } from 'lucide-react';
import { RoundSummaryData } from '../types/vocab';
import { WORD_BANK } from '../utils/scheduler';
import { speakWord } from '../utils/speech';

interface RoundSummaryProps {
  summary: RoundSummaryData;
  hasNextGroup: boolean;
  onNextGroup: () => void;
  onDrillMistakes: (wordIds: number[]) => void;
  onSwitchToToday: () => void;
}

export const RoundSummary: React.FC<RoundSummaryProps> = ({
  summary,
  hasNextGroup,
  onNextGroup,
  onDrillMistakes,
  onSwitchToToday,
}) => {
  const accuracy =
    summary.totalUniqueWords > 0
      ? Math.round(
          (summary.firstTryRightCount / summary.totalUniqueWords) * 100
        )
      : 100;

  const wrongWords = summary.wrongWordIds.map((id) => WORD_BANK[id]);

  return (
    <section className="study-card summary-card" aria-label="本组学习小结">
      <div className="summary-top">
        <div className="summary-badge-line">
          <CheckCircle2 size={20} className="text-success" aria-hidden="true" />
          <span className="summary-kicker">本组 10 词训练已完成</span>
        </div>
        <h2 className="summary-heading">
          一次正确率 <span className="tabular-nums">{accuracy}%</span>
        </h2>
        <p className="summary-sub">
          本组共 {summary.totalUniqueWords} 词，首次即对{' '}
          {summary.firstTryRightCount} 词，错词 {summary.wrongWordIds.length} 词
          {summary.newlyEnteredWrongBookIds.length > 0
            ? `（其中 ${summary.newlyEnteredWrongBookIds.length} 词新加入错词本）`
            : ''}
          {summary.graduatedWrongBookIds.length > 0
            ? `，${summary.graduatedWrongBookIds.length} 词连续拼对2次已移出错词本`
            : ''}
          。
        </p>
      </div>

      {wrongWords.length > 0 ? (
        <div className="summary-mistakes-block">
          <div className="section-subhead">
            <h3>本组错词清单 ({wrongWords.length})</h3>
            <button
              type="button"
              className="btn-text-action"
              onClick={() => onDrillMistakes(summary.wrongWordIds)}
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>立即重刷本组错词</span>
            </button>
          </div>
          <ul className="mistake-list">
            {wrongWords.map((w) => (
              <li key={w.id} className="mistake-item">
                <div className="mistake-item-head">
                  <div className="mistake-word-left">
                    <strong className="mistake-word">{w.word}</strong>
                    <span className="phonetic-text">{w.phonetic}</span>
                    <button
                      type="button"
                      className="btn-audio-inline"
                      onClick={() => speakWord(w.word)}
                      aria-label={`播放 ${w.word} 发音`}
                    >
                      <Volume2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                  <span className="pos-label">{w.pos}</span>
                </div>
                <p className="mistake-meaning">{w.meaning}</p>
                <p className="mistake-root">{w.root}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="summary-perfect-note">
          本组全部一次过关，记忆非常扎实，继续下一组吧！
        </div>
      )}

      <div className="summary-actions">
        {hasNextGroup ? (
          <button
            type="button"
            className="btn-primary-lg"
            onClick={onNextGroup}
          >
            <span>开始下一组</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            className="btn-primary-lg"
            onClick={onSwitchToToday}
          >
            <span>查看今日全部任务</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
};
