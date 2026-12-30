'use client';

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  className = '',
}: SegmentedControlProps<T>) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <span className="type-caption text-ink-muted">{label}</span>
      <div
        role="radiogroup"
        aria-label={label}
        className="pagio-neu-track flex w-full gap-1 rounded-[var(--radius-input)] p-1"
      >
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(opt.id)}
              className={`pagio-press type-control min-h-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-[var(--radius-control)] px-2.5 text-center ${
                active
                  ? 'pagio-neu-chip-active'
                  : 'border border-transparent bg-transparent text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
