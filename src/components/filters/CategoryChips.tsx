import type { CategoryOption } from '../../constants/radio';

interface CategoryChipsProps {
  options: CategoryOption[];
  selectedTag: string;
  onSelect: (tag: string) => void;
  className?: string;
}

export function CategoryChips({
  options,
  selectedTag,
  onSelect,
  className = '',
}: CategoryChipsProps) {
  return (
    <div
      className={`flex items-center gap-2 overflow-x-auto sd-no-scrollbar py-0.5 ${className}`}
      role="tablist"
      aria-label="Station categories"
    >
      {options.map((cat) => {
        const active = selectedTag === cat.tag;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(cat.tag)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer min-h-[34px] border ${
              active
                ? 'bg-gradient-to-r from-arc/25 to-violet-accent/25 text-arc-bright border-arc/45 shadow-[0_0_16px_-8px_rgba(96,165,250,0.8)]'
                : 'bg-graphite/60 text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink'
            }`}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
