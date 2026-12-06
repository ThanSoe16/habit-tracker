'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  BookOpen,
  Check,
  ChevronRight,
  Droplets,
  Flame,
  Footprints,
  Heart,
  Leaf,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';

const habits = [
  {
    id: 'read',
    name: 'Read a few pages',
    detail: 'A little inspiration',
    icon: BookOpen,
    tone: 'peach',
  },
  {
    id: 'water',
    name: 'Stay hydrated',
    detail: 'Make space for self-care',
    icon: Droplets,
    tone: 'blue',
  },
  {
    id: 'walk',
    name: 'Go for a walk',
    detail: 'Fresh air, fresh perspective',
    icon: Footprints,
    tone: 'sage',
  },
  {
    id: 'pause',
    name: 'Take a mindful moment',
    detail: 'Slow down. Breathe.',
    icon: Leaf,
    tone: 'lilac',
  },
];
const sections = [
  { id: 'habits', name: 'Habits', icon: Check },
  { id: 'goals', name: 'Goals', icon: Target },
  { id: 'mood', name: 'Mood', icon: Heart },
] as const;
const moods = [
  { face: '😔', name: 'Low', message: 'A gentler pace is progress, too.' },
  { face: '😕', name: 'A little off', message: 'Make a little space for yourself today.' },
  { face: '😐', name: 'Okay', message: 'Every day is a new starting point.' },
  { face: '🙂', name: 'Good', message: 'Notice the little things that went well.' },
  { face: '😊', name: 'Great', message: 'Hold on to what made today feel good.' },
];
type Section = (typeof sections)[number]['id'];

function ProgressRing({ value }: { value: number }) {
  const circumference = 2 * Math.PI * 31;
  return (
    <div className="progress-ring" aria-label={`${value}% of sample habits complete`} role="img">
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

export function ProductDemo() {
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
          <span>Your daily space</span>
          <span className="window-sparkle" aria-hidden="true">
            <Sparkles size={14} />
          </span>
        </div>
        <div className="demo-workspace">
          <aside className="demo-sidebar">
            <span className="mini-brand product-mini-brand" aria-hidden="true">
              <Image src="/brand/habit-tracker-icon.webp" alt="" width={35} height={35} />
            </span>
            <div className="demo-nav" role="group" aria-label="Interactive preview section">
              {sections.map(({ id, name, icon: Icon }) => (
                <button
                  key={id}
                  aria-pressed={section === id}
                  onClick={() => setSection(id)}
                  aria-label={`Preview ${name.toLowerCase()}`}
                  title={name}
                >
                  <Icon size={19} />
                </button>
              ))}
            </div>
            <span className="demo-avatar" title="Sample workspace">
              Y
            </span>
          </aside>
          <div className="demo-content">
            <div className="demo-greeting">
              <span>A FRESH START</span>
              <Sun size={20} />
            </div>
            <h3>
              {section === 'habits'
                ? 'Make today count.'
                : section === 'goals'
                  ? 'A little closer.'
                  : 'How are you, really?'}
            </h3>
            <p className="demo-subtitle">
              {section === 'habits'
                ? 'Small actions. A happier, healthier you.'
                : section === 'goals'
                  ? 'Your next milestone starts with today.'
                  : 'A moment to check in with yourself.'}
            </p>
            {section === 'habits' && (
              <>
                <div className="daily-progress">
                  <div>
                    <span className="demo-label">YOUR DAILY PROGRESS</span>
                    <strong>
                      {complete.length === 4 ? 'Look at you go!' : 'You’re showing up.'}
                    </strong>
                    <p role="status">
                      {complete.length} of {habits.length} habits complete
                    </p>
                  </div>
                  <ProgressRing value={percentage} />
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
                <span className="demo-label">A GOAL WORTH SHOWING UP FOR</span>
                <h4>Make time to move</h4>
                <p>Eight walks. One feel-good routine.</p>
                <div
                  className="goal-segments"
                  aria-label={`${sessions} of 8 sample walks completed`}
                  role="img"
                >
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={i < sessions ? 'filled' : ''} />
                  ))}
                </div>
                <strong className="goal-count" role="status">
                  {sessions} <span>/ 8 walks</span>
                </strong>
                <button
                  className="demo-action"
                  onClick={() => setSessions((n) => Math.min(n + 1, 8))}
                  disabled={sessions === 8}
                >
                  {sessions === 8 ? <Check size={16} /> : <Plus size={16} />}
                  {sessions === 8 ? 'You reached your goal!' : 'Log a walk'}
                </button>
              </div>
            )}
            {section === 'mood' && (
              <div className="mood-preview">
                <span className="mood-large" aria-hidden="true">
                  {moods[mood].face}
                </span>
                <span className="demo-label">THERE’S ROOM FOR EVERY FEELING</span>
                <h4>A small check-in.</h4>
                <div className="mood-options" role="group" aria-label="Sample mood">
                  {moods.map((item, index) => (
                    <button
                      key={item.name}
                      aria-label={`Log feeling ${item.name.toLowerCase()}`}
                      aria-pressed={mood === index}
                      onClick={() => setMood(index)}
                    >
                      <span aria-hidden="true">{item.face}</span>
                    </button>
                  ))}
                </div>
                <p className="mood-feedback" role="status">
                  <strong>Feeling {moods[mood].name.toLowerCase()}.</strong>
                  <br />
                  {moods[mood].message}
                </p>
              </div>
            )}
            <div className="demo-bottom">
              <span>
                <Leaf size={12} /> Progress over perfection.
              </span>
              <button onClick={reset} aria-label="Reset interactive preview" title="Reset preview">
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
          <strong>Little wins add up.</strong>
          <small>One day at a time.</small>
        </div>
      </div>
      <div className="demo-caption">
        <span className="demo-caption-icon">
          <ChevronRight size={14} />
        </span>
        <span>Interactive preview · Try checking a habit</span>
      </div>
    </div>
  );
}
