import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { productModules } from '@/lib/product-modules';
import './user-guide.css';

export function GuideTeaser() {
  return (
    <section className="shell guide-teaser" aria-labelledby="guide-teaser-title">
      <span className="guide-book">
        <BookOpen size={30} />
      </span>
      <div>
        <p className="eyebrow">A LITTLE GUIDANCE GOES A LONG WAY</p>
        <h2 id="guide-teaser-title">
          Your first steps, <em>explained.</em>
        </h2>
        <p>
          A practical guide to all five modules, from your first habit to keeping your budget backed
          up.
        </p>
        <nav aria-label="Module user guides">
          {productModules.map((module) => (
            <Link key={module.id} href={`/guide#guide-${module.id}`}>
              {module.name}
            </Link>
          ))}
        </nav>
      </div>
      <Link className="button button-green" href="/guide">
        Open user guide <ArrowUpRight size={18} />
      </Link>
    </section>
  );
}
