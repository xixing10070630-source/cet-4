import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActiveTab, ExamCountdownInfo } from '../types/vocab';
import { DailyPlanBreakdown } from '../utils/scheduler';

interface TopStatsBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  countdown: ExamCountdownInfo;
  plan: DailyPlanBreakdown;
  onResetProgress: () => void;
}

export const TopStatsBar: React.FC<TopStatsBarProps> = ({
  activeTab,
  onSelectTab,
  countdown,
  plan,
  onResetProgress,
}) => {
  const [confirmingReset, setConfirmingReset] = useState(false);

  const masteryPct =
    plan.totalWords > 0
      ? Math.round((plan.masteredCount / plan.totalWords) * 100)
      : 0;

  return (
    <div className="top-shell">
      <header className="top-bar">
        <div className="top-bar-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => onSelectTab('study')}
          >
            四级高频700词
          </button>

          <nav className="top-nav" aria-label="主导航">
            <button
              type="button"
              className={`nav-link ${activeTab === 'study' ? 'is-active' : ''}`}
              onClick={() => onSelectTab('study')}
            >
              今日背词
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === 'wrongBook' ? 'is-active' : ''}`}
              onClick={() => onSelectTab('wrongBook')}
            >
              错词本 ({plan.wrongBookCount})
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === 'library' ? 'is-active' : ''}`}
              onClick={() => onSelectTab('library')}
            >
              词库总览
            </button>
            <button
              type="button"
              className={`nav-link ${activeTab === 'stats' ? 'is-active' : ''}`}
              onClick={() => onSelectTab('stats')}
            >
              复习计划
            </button>
          </nav>

          <div className="top-actions">
            {!confirmingReset ? (
              <button
                type="button"
                className="btn-reset-trigger"
                onClick={() => setConfirmingReset(true)}
                title="重置全部学习进度"
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>重置进度</span>
              </button>
            ) : (
              <div className="reset-confirm-inline">
                <span className="reset-confirm-label">确认清空进度？</span>
                <button
                  type="button"
                  className="btn-reset-confirm"
                  onClick={() => {
                    onResetProgress();
                    setConfirmingReset(false);
                  }}
                >
                  确认
                </button>
                <button
                  type="button"
                  className="btn-reset-cancel"
                  onClick={() => setConfirmingReset(false)}
                >
                  取消
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="countdown-strip" aria-label="考前倒计时与今日进度">
        <div className="countdown-strip-inner">
          <div className="metrics-grid">
            <div className="metric-cell metric-countdown">
              <span className="metric-label">距离 12.12 考试</span>
              <div className="metric-value-row">
                <strong className="metric-value tabular-nums">
                  {countdown.isExamDay
                    ? '今天开考'
                    : countdown.isPastExam
                    ? '已结束'
                    : `${countdown.daysRemaining} 天`}
                </strong>
                <span className="metric-sub">{countdown.phaseLabel}</span>
              </div>
            </div>

            <div className="metric-cell">
              <span className="metric-label">今日已背 / 待背</span>
              <div className="metric-value-row">
                <strong className="metric-value tabular-nums">
                  {plan.todayDoneCount} / {plan.todayPendingCount}
                </strong>
                <span className="metric-sub">每组 10 词</span>
              </div>
            </div>

            <div className="metric-cell">
              <span className="metric-label">
                {countdown.isExamDay ? '考前必刷错词' : '今日新词'}
              </span>
              <div className="metric-value-row">
                <strong className="metric-value tabular-nums">
                  {countdown.isExamDay
                    ? plan.highFreqErrorIds.length
                    : plan.todayNewIds.length}
                </strong>
                <span className="metric-sub">
                  {countdown.isExamDay
                    ? '仅错词与易错词'
                    : `到期复习 ${plan.todayDueReviewIds.length}`}
                </span>
              </div>
            </div>

            <div className="metric-cell">
              <span className="metric-label">错词本</span>
              <div className="metric-value-row">
                <strong
                  className={`metric-value tabular-nums ${
                    plan.wrongBookCount > 0 ? 'text-danger' : ''
                  }`}
                >
                  {plan.wrongBookCount}
                </strong>
                <span className="metric-sub">连对2次移出</span>
              </div>
            </div>
          </div>

          <div className="overall-progress-block">
            <div className="progress-header-row">
              <span className="progress-title">
                总进度 · 已熟悉 {plan.masteredCount} / {plan.totalWords} 词
              </span>
              <span className="progress-pct tabular-nums">{masteryPct}%</span>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={masteryPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-fill"
                style={{ width: `${masteryPct}%` }}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
