import Image from 'next/image';
import { ArrowUpRight, Check } from 'lucide-react';
import { productModules } from '@/lib/product-modules';
import { siteConfig } from '@/lib/site-config';
import { FeatureCatalog } from './feature-catalog';
import { ProductTour } from './product-tour';

export function FeatureStories() {
  return (
    <section
      className="section-shell features-section"
      id="features"
      aria-labelledby="features-title"
    >
      <div className="section-intro">
        <div>
          <p className="eyebrow">FIVE MODULES. BUILT AROUND YOUR EVERYDAY.</p>
          <h2 id="features-title">
            A little more balance.
            <br />
            <em>In every part of life.</em>
          </h2>
        </div>
        <p>
          Habits, Workout, Mood Stat, Budget, and Goals. Five connected spaces to help you make
          steady progress in your own way.
        </p>
      </div>
      <div className="modules-grid">
        {productModules.map((module, index) => (
          <article
            className={`module-card module-${module.id}`}
            id={`module-${module.id}`}
            key={module.id}
          >
            <div className="module-topline">
              <Image src={module.icon} alt="" width={64} height={64} />
              <div>
                <span className="module-number">MODULE 0{index + 1}</span>
                <h3>{module.name}</h3>
              </div>
            </div>
            <h4>{module.headline}</h4>
            <p>{module.description}</p>
            <ul>
              {module.features.map((feature) => (
                <li key={feature}>
                  <Check size={15} />
                  {feature}
                </li>
              ))}
            </ul>
            <a href={new URL(module.path, siteConfig.appUrl).href}>
              Explore {module.name}
              <ArrowUpRight size={18} />
            </a>
          </article>
        ))}
      </div>
      <ProductTour />
      <FeatureCatalog />
    </section>
  );
}
