'use client';

import { getTranslator, type Locale } from '@/lib/i18n';
import { useState } from 'react';
import Image from 'next/image';
import { getDemoData } from './product-demo-data';
import {
  Check,
  ChevronRight,
  Flame,
  Leaf,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';

type Section = 'habits' | 'goals' | 'mood';

function ProgressRing({ value, locale }: { value: number; locale: Locale }) {
  const t = getTranslator(locale);
  const circumference = 2 * Math.PI * 31;
  return (
    <div className="progress-ring" aria-label={t('demo.progressLabel', { value })} role="img">
      <svg viewBox="0 0 76 76" aria-hidden="true">
        <circle cx="38" cy="38" r="31" className="ring-track" />
        <circle
          cx="38"
          cy="38"
          r="31"
          className="ring-value"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
        />
      </svg>
      <span>
        {value}
        <small>%</small>
      </span>
    </div>
  );
}

export function ProductDemo({ locale }: { locale: Locale }) {
  const t = getTranslator(locale);
  const { habits, sections, moods } = getDemoData(locale);

  const [section, setSection] = useState<Section>('habits');
  const [complete, setComplete] = useState(['read', 'water']);
  const [sessions, setSessions] = useState(4);
  const [mood, setMood] = useState(3);
  const percentage = Math.round((complete.length / habits.length) * 100);

  function toggleHabit(id: string) {
    setComplete((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }
  function reset() {
    setComplete(['read', 'water']);
    setSessions(4);
    setMood(3);
    setSection('habits');
  }

  return (
    <div className="hero-visual" id="demo">
      <div className="visual-backdrop" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="demo-window">
        <div className="window-topbar">
          <span className="window-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span>{t('product-demo.yourDailySpace')}</span>
          <span className="window-sparkle" aria-hidden="true">
            <Sparkles size={14} />
          </span>
        </div>
        <div className="demo-workspace">
          <aside className="demo-sidebar">
            <span className="mini-brand product-mini-brand" aria-hidden="true">
              <Image src="/brand/habit-tracker-icon.webp" alt="" width={35} height={35} />
            </span>
            <div
              className="demo-nav"
              role="group"
              aria-label={t('product-demo.interactivePreviewSection')}
            >
              {sections.map(({ id, name, icon: Icon }) => (
                <button
                  key={id}
                  aria-pressed={section === id}
                  onClick={() => setSection(id)}
                  aria-label={t('demo.previewSection', { name })}
                  title={name}
                >
                  <Icon size={19} />
                </button>
              ))}
            </div>
            <span className="demo-avatar" title={t('product-demo.sampleWorkspace')}>
              Y
            </span>
          </aside>
          <div className="demo-content">
            <div className="demo-greeting">
              <span>{t('product-demo.aFreshStart')}</span>
              <Sun size={20} />
            </div>
            <h3>
              {section === 'habits'
                ? t('product-demo.makeTodayCount')
                : section === 'goals'
                  ? t('product-demo.aLittleCloser')
                  : t('product-demo.howAreYouReally')}
            </h3>
            <p className="demo-subtitle">
              {section === 'habits'
                ? t('product-demo.smallActionsAHappierHealthierYou')
                : section === 'goals'
                  ? t('product-demo.yourNextMilestoneStartsWithToday')
                  : t('product-demo.aMomentToCheckInWithYourself')}
            </p>
            {section === 'habits' && (
              <>
                <div className="daily-progress">
                  <div>
                    <span className="demo-label">{t('product-demo.yourDailyProgress')}</span>
                    <strong>
                      {complete.length === 4
                        ? t('product-demo.lookAtYouGo')
                        : t('product-demo.youReShowingUp')}
                    </strong>
                    <p role="status">
                      {t('demo.habitsComplete', {
                        complete: complete.length,
                        total: habits.length,
                      })}
                    </p>
                  </div>
                  <ProgressRing value={percentage} locale={locale} />
                </div>
                <div className="habit-list">
                  {habits.map(({ id, name, detail, icon: Icon, tone }) => {
                    const checked = complete.includes(id);
                    return (
                      <button
                        className={`habit-row${checked ? ' is-complete' : ''}`}
                        key={id}
                        onClick={() => toggleHabit(id)}
                        aria-pressed={checked}
                      >
                        <span className={`habit-icon ${tone}`}>
                          <Icon size={18} />
                        </span>
                        <span className="habit-description">
                          <strong>{name}</strong>
                          <small>{detail}</small>
                        </span>
                        <span className="habit-checkbox" aria-hidden="true">
                          {checked && <Check size={14} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
            {section === 'goals' && (
              <div className="goal-preview">
                <span className="goal-illustration" aria-hidden="true">
                  <Target size={43} strokeWidth={1.5} />
                </span>
                <span className="demo-label">{t('product-demo.aGoalWorthShowingUpFor')}</span>
                <h4>{t('product-demo.makeTimeToMove')}</h4>
                <p>{t('product-demo.eightWalksOneFeelGoodRoutine')}</p>
                <div
                  className="goal-segments"
                  aria-label={t('demo.walksComplete', { sessions })}
                  role="img"
                >
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={i < sessions ? 'filled' : ''} />
                  ))}
                </div>
                <strong className="goal-count" role="status">
                  {sessions} <span>{t('product-demo.8Walks')}</span>
                </strong>
                <button
                  className="demo-action"
                  onClick={() => setSessions((n) => Math.min(n + 1, 8))}
                  disabled={sessions === 8}
                >
                  {sessions === 8 ? <Check size={16} /> : <Plus size={16} />}
                  {sessions === 8
                    ? t('product-demo.youReachedYourGoal')
                    : t('product-demo.logAWalk')}
                </button>
              </div>
            )}
            {section === 'mood' && (
              <div className="mood-preview">
                <span className="mood-large" aria-hidden="true">
                  {moods[mood].face}
                </span>
                <span className="demo-label">{t('product-demo.thereSRoomForEveryFeeling')}</span>
                <h4>{t('product-demo.aSmallCheckIn')}</h4>
                <div
                  className="mood-options"
                  role="group"
                  aria-label={t('product-demo.sampleMood')}
                >
                  {moods.map((item, index) => (
                    <button
                      key={item.name}
                      aria-label={t('demo.feelingAction', { name: item.name })}
                      aria-pressed={mood === index}
                      onClick={() => setMood(index)}
                    >
                      <span aria-hidden="true">{item.face}</span>
                    </button>
                  ))}
                </div>
                <p className="mood-feedback" role="status">
                  <strong>{t('demo.feeling', { name: moods[mood].name })}</strong>
                  <br />
                  {moods[mood].message}
                </p>
              </div>
            )}
            <div className="demo-bottom">
              <span>
                <Leaf size={12} />
                {t('product-demo.progressOverPerfection')}
              </span>
              <button
                onClick={reset}
                aria-label={t('product-demo.resetInteractivePreview')}
                title={t('product-demo.resetPreview')}
              >
                <RotateCcw size={13} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="floating-streak" aria-hidden="true">
        <span>
          <Flame size={25} />
        </span>
        <div>
          <strong>{t('product-demo.littleWinsAddUp')}</strong>
          <small>{t('product-demo.oneDayAtATime')}</small>
        </div>
      </div>
      <div className="demo-caption">
        <span className="demo-caption-icon">
          <ChevronRight size={14} />
        </span>
        <span>{t('product-demo.interactivePreviewTryCheckingAHabit')}</span>
      </div>
    </div>
  );
}
