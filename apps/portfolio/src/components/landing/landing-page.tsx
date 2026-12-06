import {
  Check,
  ChevronDown,
  CirclePlay,
  Github,
  Leaf,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { productModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { Brand } from './brand';
import { FeatureStories } from './feature-stories';
import { ProductDemo } from './product-demo';
import { ProductCover } from './product-cover';
import { SiteHeader } from './site-header';
import { GuideTeaser } from './guide-teaser';
import { ContactSection } from './contact-section';

const steps = [
  {
    icon: SlidersHorizontal,
    title: 'Make it yours.',
    description:
      'Choose a habit or goal that matters to you. Start with something small enough to fit into your day.',
  },
  {
    icon: Check,
    title: 'Show up, your way.',
    description:
      'Check off a habit, log your progress, or pause for a mood check-in. Every small action counts.',
  },
  {
    icon: Sparkles,
    title: 'Watch it add up.',
    description:
      'Look back on your days and spot your patterns. Keep what works, adjust what doesn’t, and keep going.',
  },
];
const faqs = [
  {
    question: 'What can I track with Habit Tracker?',
    answer:
      'Habit Tracker has five main modules: Habits, Workout, Mood Stat, Budget, and Goals. Build routines with timers and streaks, plan workouts, record your mood, organize finances, and break goals into smaller steps. Focus sessions and a media library are also available.',
  },
  {
    question: 'Are the feature photos from the real app?',
    answer:
      'Yes. The five feature sections use screenshots from the existing live account. The Budget photo shows navigation without private figures, and financial amounts in the goal photo are hidden. Your own entries, dates, and appearance may differ.',
  },
  {
    question: 'Can I use it on my phone?',
    answer:
      'Yes. The web app has responsive layouts, so you can check in from your phone, tablet, or computer. Open Habit Tracker in your browser to get started.',
  },
  {
    question: 'How does the interactive preview work?',
    answer:
      'The preview on this page uses sample data. Check off a habit, log a walk toward a goal, or choose a mood. Your changes stay in the preview and reset when you refresh the page.',
  },
  {
    question: 'How do I get started?',
    answer:
      'Select “Start tracking” to open the app. Sign in or create an account, choose your first habit or goal, and take it one day at a time.',
  },
];

export function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <section className="shell hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="hero-kicker">
              <span>
                <Leaf size={14} />
              </span>
              A LITTLE PROGRESS, EVERY DAY
            </p>
            <h1 id="hero-title">
              Small steps.
              <br />
              <em>Better days.</em>
            </h1>
            <p className="hero-description">
              Build habits. Find your balance.
              <br />
              Make room for the life you want to live.
            </p>
            <p className="hero-detail">
              Habits, workouts, mood, budgets, and goals. Together in one thoughtful space.
            </p>
            <div className="hero-actions">
              <a className="button button-green" href={siteConfig.appUrl}>
                Start tracking
                <Check size={17} />
              </a>
              <a className="text-button" href="#demo">
                <CirclePlay size={20} />
                Try the demo
              </a>
            </div>
            <p className="hero-footnote">
              <Check size={14} /> Your pace. Your priorities. Your progress.
            </p>
            <div className="hero-doodle" aria-hidden="true">
              <span>
                progress,
                <br />
                not perfection.
              </span>
              <svg viewBox="0 0 110 40">
                <path d="M3 22 Q40 47 100 8 M87 8 L101 7 L98 22" />
              </svg>
            </div>
          </div>
          <ProductCover />
        </section>
        <nav className="shell product-pillars" aria-label="Explore the five main modules">
          {productModules.map((module) => (
            <a href={`#module-${module.id}`} key={module.id}>
              <Image src={module.icon} alt="" width={36} height={36} />
              {module.name}
            </a>
          ))}
        </nav>
        <FeatureStories />
        <section className="shell preview-section" aria-labelledby="preview-title">
          <div className="preview-intro">
            <p className="eyebrow">A SMALL TASTE OF EVERYDAY PROGRESS</p>
            <h2 id="preview-title">
              Give a little progress
              <br />
              <em>a try.</em>
            </h2>
            <p>
              Check off a habit, log a step toward a goal, or choose a mood. This interactive
              preview uses sample data, so you can explore at your own pace.
            </p>
            <a className="text-button" href={siteConfig.appUrl}>
              Ready for your own routine? <Check size={17} />
            </a>
          </div>
          <ProductDemo />
        </section>
        <section
          className="section-shell process-section"
          id="how-it-works"
          aria-labelledby="process-title"
        >
          <div className="centered-intro">
            <p className="eyebrow">LESS OVERTHINKING. MORE DOING.</p>
            <h2 id="process-title">
              Your next chapter starts
              <br />
              with <em>one small thing.</em>
            </h2>
            <p>No perfect routine required. Just a place to begin.</p>
          </div>
          <ol className="process-grid">
            {steps.map(({ icon: Icon, title, description }) => (
              <li key={title}>
                <span className="process-icon">
                  <Icon size={24} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
        </section>
        <GuideTeaser />
        <section className="section-shell faq-section" id="faq" aria-labelledby="faq-title">
          <div className="faq-intro">
            <p className="eyebrow">A LITTLE MORE CLARITY</p>
            <h2 id="faq-title">
              Good questions.
              <br />
              <em>Simple answers.</em>
            </h2>
            <p>Getting started should feel easy.</p>
            <span className="faq-flower" aria-hidden="true">
              ✳
            </span>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <ChevronDown size={19} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>
        <ContactSection />
        <section className="shell final-cta" aria-labelledby="cta-title">
          <div className="cta-art" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
          <span className="cta-kicker">
            <Sparkles size={16} /> A FRESH START IS ALWAYS A GOOD IDEA
          </span>
          <h2 id="cta-title">
            A better everyday
            <br />
            starts with <em>you.</em>
          </h2>
          <p>
            You don’t need to change everything.
            <br />
            Just take the first small step.
          </p>
          <a className="button button-white" href={siteConfig.appUrl}>
            Let’s build a good habit
            <Check size={17} />
          </a>
          <span className="cta-note">One day at a time. You’ve got this.</span>
        </section>
      </main>
      <footer className="shell site-footer">
        <div className="footer-top">
          <div>
            <a className="brand-link" href="#main" aria-label="Habit Tracker home">
              <Brand />
            </a>
            <p>A little progress. A better every day.</p>
          </div>
          <nav aria-label="Footer navigation">
            <a href="#features">Features</a>
            <a href="#demo">Try the demo</a>
            <Link href="/guide">User guide</Link>
            <a href="#contact">Contact us</a>
            <a href={siteConfig.sourceUrl} target="_blank" rel="noreferrer noopener">
              <Github size={16} />
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <a href={siteConfig.appUrl}>Open the app</a>
          </nav>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Habit Tracker</span>
          <span>Built for real life, one small step at a time.</span>
          <a href="#main">Back to top</a>
        </div>
      </footer>
    </>
  );
}
