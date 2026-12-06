import Image from 'next/image';

export function ProductCover() {
  return (
    <figure className="product-cover">
      <div className="cover-art">
        <Image
          src="/brand/cover.webp"
          alt="Habit Tracker cover artwork with its colorful logo, a progress checklist, workout weights, a water bottle, and an alarm clock."
          width={1536}
          height={1024}
          sizes="(max-width: 900px) 90vw, 560px"
          priority
        />
      </div>
      <figcaption>
        <Image src="/brand/habit-tracker-icon.webp" alt="" width={42} height={42} />
        <span>
          <strong>Five modules. One everyday companion.</strong>
          <small>A little progress, in every part of your day.</small>
        </span>
      </figcaption>
    </figure>
  );
}
