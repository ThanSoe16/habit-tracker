import { cn } from '@/utils/cn';

export function HomeFilterButton({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'px-3.5 py-1.5 rounded-full text-xs font-bold transition-transform border',
        selected
          ? 'bg-zinc-900 text-white border-zinc-900 shadow-xs'
          : 'bg-white dark:bg-zinc-800 text-gray-500 border-gray-200/80 dark:border-zinc-700 hover:bg-gray-50',
      )}
    >
      {label.charAt(0).toUpperCase() + label.slice(1)}
    </button>
  );
}
