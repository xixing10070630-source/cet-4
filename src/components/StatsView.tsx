import React, { useMemo } from 'react';
import { ExamCountdownInfo, StudyProgressState } from '../types/vocab';
import {
  DailyPlanBreakdown,
  getWordProgress,
  NEW_WORD_DAYS,
  WORD_BANK,
} from '../utils/scheduler';
import { addDays, PLAN_START_DATE } from '../utils/storage';

interface StatsViewProps {
  state: StudyProgressState;
  countdown: ExamCountdownInfo;
  plan: DailyPlanBreakdown;
}

export const StatsView: React.FC<StatsViewProps> = ({
  state,
  countdown,
  plan,
}) => {
  const scheduleDays = useMemo(() => {
    const days = [];
    for (let d = 0; d < NEW_WORD_DAYS; d++) {
      const dateStr = addDays(PLAN_START_DATE, d);
      const batchWords = WORD_BANK.filter((w) => w.batchDay === d);
      let studied = 0;
      let familiar = 0;
      for (const w of batchWords) {
        const p = getWordProgress(state, w.id);
        if (p.rightCount + p.wrongCount > 0 || p.familiar) studied += 1;
        if (p.familiar) familiar += 1;
      }
      days.push({
        dayNumber: d + 1,
        dateStr,
        total: batchWords.length,
        studied,
        familiar,
        isToday: dateStr === countdown.todayStr,
        isPast: dateStr < countdown.todayStr,
      });
    }
    return days;
  }, [state, countdown.todayStr]);

  const totalRight = useMemo(() => {
    return Object.values(state.words).reduce((acc, w) => acc + w.rightCount, 0);
  }, [state.words]);

  const totalWrong = useMemo(() => {
    return Object.values(state.words).reduce((acc, w) => acc + w.wrongCount, 0);
  }, [state.words]);

  const studiedTotal = useMemo(() => {
    return WORD_BANK.filter((w) => {
      const p = getWordProgress(state, w.id);
      return p.rightCount + p.wrongCount > 0 || p.familiar;
    }).length;
  }, [state]);

  return (
    <div className="panel-stack">
      <section className="content-card">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">考前 13 天复习计划与统计</h2>
            <p className="panel-desc">
              2026-11-29 起前 12 天分批学完 {WORD_BANK.length} 词（每天约 58 词）并叠加到期复习；12-11 查漏补缺，12-12 考试当天仅速刷错词本与易错词。
            </p>
          </div>
        </div>

        <div className="stats-summary-grid">
          <div className="stat-box">
            <span className="stat-label">累计已学单词</span>
            <strong className="stat-num tabular-nums">
              {studiedTotal} / {WORD_BANK.length}
            </strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">已熟悉掌握</span>
            <strong className="stat-num tabular-nums">{plan.masteredCount}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">累计答对 / 拼错</span>
            <strong className="stat-num tabular-nums">
              {totalRight} / {totalWrong}
            </strong>
          </div>
          <div className="stat-box">
            <span className="stat-label">待攻克错词</span>
            <strong className="stat-num tabular-nums">{plan.wrongBookCount}</strong>
          </div>
        </div>
      </section>

      <section className="content-card">
        <h3 className="panel-subtitle">每日新词分配进度（11-29 至 12-12）</h3>
        <div className="schedule-list">
          {scheduleDays.map((item) => {
            const pct = item.total > 0 ? Math.round((item.studied / item.total) * 100) : 0;
            return (
              <div
                key={item.dateStr}
                className={`schedule-row ${item.isToday ? 'is-today' : ''}`}
              >
                <div className="schedule-date-col">
                  <span className="schedule-day tabular-nums">
                    第 {item.dayNumber} 天
                  </span>
                  <span className="schedule-date tabular-nums">
                    {item.dateStr.slice(5)}
                    {item.isToday ? ' · 今天' : ''}
                  </span>
                </div>
                <div className="schedule-bar-col">
                  <div className="schedule-track">
                    <div
                      className="schedule-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="schedule-num-col tabular-nums">
                  已学 {item.studied}/{item.total} · 熟 {item.familiar}
                </div>
              </div>
            );
          })}

          <div
            className={`schedule-row ${
              countdown.todayStr === '2026-12-11' ? 'is-today' : ''
            }`}
          >
            <div className="schedule-date-col">
              <span className="schedule-day">第 13 天</span>
              <span className="schedule-date tabular-nums">12-11 · 查漏补缺</span>
            </div>
            <div className="schedule-bar-col">
              <span className="schedule-note">
                集中清理未学尾词、到期复习词与错词本
              </span>
            </div>
            <div className="schedule-num-col">全库冲刺</div>
          </div>

          <div
            className={`schedule-row is-exam-row ${
              countdown.isExamDay ? 'is-today' : ''
            }`}
          >
            <div className="schedule-date-col">
              <span className="schedule-day">考试日</span>
              <span className="schedule-date tabular-nums">12-12 · 四级开考</span>
            </div>
            <div className="schedule-bar-col">
              <span className="schedule-note">
                仅显示错词本与高频易错词快速过一遍，轻装上阵
              </span>
            </div>
            <div className="schedule-num-col tabular-nums">
              {plan.highFreqErrorIds.length} 词
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
