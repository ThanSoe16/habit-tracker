import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, BookOpen, CircleCheck, Lightbulb, Wifi } from 'lucide-react';
import { productModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { userGuides } from '@/lib/user-guide';
import { SiteHeader } from './site-header';
import { Brand } from './brand';
import './user-guide.css';

export function UserGuidePage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to guide
      </a>
      <SiteHeader />
      <main id="main" className="shell guide-page">
        <header className="guide-hero">
          <Link className="text-button" href="/">
            <ArrowLeft size={16} /> Back to Habit Tracker
          </Link>
          <p className="eyebrow">
            <BookOpen size={14} /> THE HABIT TRACKER USER GUIDE
          </p>
          <h1>
            A little help.
            <br />
            <em>A confident start.</em>
          </h1>
          <p>
            Learn your way around Habits, Workout, Mood Stat, Budget, and Goals. Start with one
            module, then make the rest your own.
          </p>
        </header>
        <div className="guide-layout">
          <aside className="guide-toc">
            <p>IN THIS GUIDE</p>
            <nav aria-label="User guide contents">
              <a href="#guide-start">Getting started</a>
              {productModules.map((module) => (
                <a key={module.id} href={`#guide-${module.id}`}>
                  <Image src={module.icon} alt="" width={26} height={26} />
                  {module.name}
                </a>
              ))}
              <a href="#guide-sync">Saving & switching devices</a>
            </nav>
          </aside>
          <div className="guide-content">
            <section className="guide-start" id="guide-start" aria-labelledby="guide-start-title">
              <p className="eyebrow">START HERE</p>
              <h2 id="guide-start-title">
                One account. <em>Five places to begin.</em>
              </h2>
              <ol>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>Open the app and sign in.</strong> Use the same account on each device
                    to access its cloud records.
                  </span>
                </li>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>Choose a module.</strong> The bottom navigation opens Home (Habits),
                    Workout, Mood Stat, Budget, and Goals. Each sidebar contains its related views.
                  </span>
                </li>
                <li>
                  <CircleCheck size={20} />
                  <span>
                    <strong>Start with one thing.</strong> Create a habit, plan a workout, record a
                    mood, enter a financial record, or write down a goal.
                  </span>
                </li>
              </ol>
              <a className="text-button" href={siteConfig.appUrl}>
                Open Habit Tracker <ArrowUpRight size={17} />
              </a>
            </section>
            {productModules.map((module, index) => {
              const guide = userGuides[module.id];
              return (
                <section
                  className="guide-module"
                  id={`guide-${module.id}`}
                  key={module.id}
                  aria-labelledby={`guide-${module.id}-title`}
                >
                  <div className="guide-module-heading">
                    <Image src={module.icon} alt="" width={48} height={48} />
                    <div>
                      <p className="eyebrow">MODULE 0{index + 1}</p>
                      <h2 id={`guide-${module.id}-title`}>{module.name}</h2>
                    </div>
                  </div>
                  <p className="guide-module-intro">{guide.introduction}</p>
                  <figure className={`guide-photo guide-photo-${module.photo.format}`}>
                    <a
                      href={module.photo.src}
                      target="_blank"
                      rel="noreferrer noopener"
                      aria-label={`View ${module.name} reference photo (opens in a new tab)`}
                    >
                      <Image
                        src={module.photo.src}
                        alt={module.photo.alt}
                        width={module.photo.width}
                        height={module.photo.height}
                        sizes="(max-width: 650px) 80vw, 260px"
                      />
                    </a>
                    <figcaption>{module.photo.caption}</figcaption>
                  </figure>
                  <ol className="guide-steps">
                    {guide.steps.map((step, stepIndex) => (
                      <li key={step.title}>
                        <span>{stepIndex + 1}</span>
                        <div>
                          <h3>{step.title}</h3>
                          <p>{step.description}</p>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="guide-tip">
                    <Lightbulb size={19} />
                    <p>{guide.tip}</p>
                  </div>
                  <div className="guide-module-actions">
                    <a className="text-button" href={new URL(module.path, siteConfig.appUrl).href}>
                      Open {module.name}
                      <ArrowUpRight size={17} />
                    </a>
                    <Link href={`/#module-${module.id}`}>Explore features</Link>
                  </div>
                </section>
              );
            })}
            <section className="guide-sync" id="guide-sync" aria-labelledby="guide-sync-title">
              <Wifi size={26} />
              <h2 id="guide-sync-title">
                Save first. <em>Then switch devices.</em>
              </h2>
              <p>
                Use an internet connection to sync cloud-backed records. A change visible on one
                device is not, by itself, confirmation that another device has received it.
              </p>
              <ul>
                <li>
                  Check the save status where it is shown. Wait for “All changes saved” before
                  switching devices.
                </li>
                <li>
                  If a sync error appears, keep your local data intact and use Retry when your
                  connection is available.
                </li>
                <li>
                  In Budget Settings, display currency saves automatically. Wallet edits require
                  Save balances.
                </li>
                <li>
                  Export a budget backup before importing, restoring, resetting, or troubleshooting
                  a balance difference.
                </li>
              </ul>
              <p className="guide-reference-note">
                Photos are references from the live app. Your entries, dates, appearance, and
                available controls may differ by app version. Budget navigation is shown without
                private figures; goal amounts are hidden.
              </p>
            </section>
          </div>
        </div>
      </main>
      <footer className="shell guide-footer">
        <Link className="brand-link" href="/">
          <Brand />
        </Link>
        <Link href="/">Back to the product</Link>
        <Link href="/#contact">Contact us</Link>
        <a href={siteConfig.appUrl}>
          Open the app <ArrowUpRight size={15} />
        </a>
      </footer>
    </>
  );
}
