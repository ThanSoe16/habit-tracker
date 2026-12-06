import Image from 'next/image';

export function Brand() {
  return (
    <span className="brand">
      <Image
        className="brand-icon"
        src="/brand/habit-tracker-icon.webp"
        alt=""
        width={40}
        height={40}
      />
      <span>
        habit<span className="brand-light">tracker</span>
        <span className="brand-period">.</span>
      </span>
    </span>
  );
}
