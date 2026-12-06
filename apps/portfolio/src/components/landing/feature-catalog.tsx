import { Camera, ChartNoAxesCombined, Focus, Palette } from 'lucide-react';

const features = [
  {
    icon: Focus,
    title: 'Make room to focus.',
    description:
      'Set up focus sessions, explore digital wellbeing challenges, and plan a more intentional bedtime routine.',
    detail: 'Focus sessions · Challenges · Bedtime',
  },
  {
    icon: Camera,
    title: 'Keep the moments, too.',
    description:
      'Bring photos, videos, and voice recordings together in your media library. Some progress is worth remembering.',
    detail: 'Photos · Videos · Voice',
  },
  {
    icon: ChartNoAxesCombined,
    title: 'Look back. Learn. Keep going.',
    description:
      'Step beyond today with weekly views, habit history, and reports that help you reflect on your routines.',
    detail: 'Weekly views · History · Reports',
  },
  {
    icon: Palette,
    title: 'A space that feels like you.',
    description:
      'Choose light or dark mode, pick your accent color, and adjust interface density and motion to your liking.',
    detail: 'Themes · Accent colors · Appearance',
  },
];

export function FeatureCatalog() {
  return (
    <div className="feature-catalog" aria-labelledby="catalog-title">
      <div className="catalog-intro">
        <p className="eyebrow">THE LITTLE EXTRAS THAT BRING IT TOGETHER</p>
        <h3 id="catalog-title">
          More support for <em>your everyday.</em>
        </h3>
        <p>There’s space for the rest of your everyday, too.</p>
      </div>
      <div className="catalog-grid">
        {features.map(({ icon: Icon, title, description, detail }) => (
          <article className="catalog-card" key={title}>
            <span className="catalog-icon">
              <Icon size={23} />
            </span>
            <h4>{title}</h4>
            <p>{description}</p>
            <span className="catalog-detail">{detail}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
