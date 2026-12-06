import Image from 'next/image';
import { ArrowUpRight, CalendarDays, Flame, ListChecks, Timer } from 'lucide-react';
import { siteConfig } from '@/lib/site-config';

const highlights = [
  {
    icon: CalendarDays,
    title: 'Your day, at a glance.',
    description: 'Move between days and filter your list by pending or completed habits.',
  },
  {
    icon: Timer,
    title: 'Make time for what matters.',
    description:
      'Use count-up and countdown timers for reading, learning, movement, or a quiet moment.',
  },
  {
    icon: Flame,
    title: 'Keep your momentum visible.',
    description: 'See your streak beside each habit and add progress as you go.',
  },
  {
    icon: ListChecks,
    title: 'A routine that fits real life.',
    description:
      'Organize regular habits and one-time tasks, then look back in weekly and history views.',
  },
];

export function ProductTour() {
  return (
    <div className="product-tour" id="inside-the-app">
      <div className="tour-copy">
        <p className="eyebrow">INSIDE HABIT TRACKER</p>
        <h3>
          Your everyday,
          <br />
          <em>a little more intentional.</em>
        </h3>
        <p className="tour-description">
          A real look at the Today screen. A clear plan, a little encouragement, and your next small
          step within reach.
        </p>
        <ul className="tour-highlights">
          {highlights.map(({ icon: Icon, title, description }) => (
            <li key={title}>
              <span className="tour-icon">
                <Icon size={20} />
              </span>
              <div>
                <h4>{title}</h4>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
        <a className="text-button" href={siteConfig.appUrl}>
          Find your rhythm in the app <ArrowUpRight size={18} />
        </a>
      </div>
      <figure className="tour-figure">
        <a
          className="tour-screen"
          href="/screenshots/habits-today.webp"
          target="_blank"
          rel="noreferrer noopener"
          aria-label="View the full Habit Tracker Today screenshot (opens in a new tab)"
        >
          <Image
            src="/screenshots/habits-today.webp"
            alt="Habit Tracker Today screen with a weekly date strip, daily filters, and colorful habit cards showing countdown timers, count-up timers, and streaks."
            width={880}
            height={1912}
            sizes="(max-width: 650px) 268px, 294px"
          />
        </a>
        <figcaption>
          <span /> Captured from the live app · Tap to take a closer look
        </figcaption>
      </figure>
    </div>
  );
}
