import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface Segment<T extends string> {
  value: T;
  label: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  segments: Segment<T>[];
  ariaLabel: string;
  className?: string;
}

/** iOS segmented control: equal-width segments, one selection, sliding thumb. */
export function SegmentedControl<T extends string>({ value, onChange, segments, ariaLabel, className }: SegmentedControlProps<T>) {
  const index = Math.max(0, segments.findIndex(s => s.value === value));
  const width = 100 / segments.length;

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={cn('relative grid h-9 rounded-[9px] bg-secondary p-[2px]', className)}
      style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}
    >
      <div
        aria-hidden
        className="absolute top-[2px] bottom-[2px] rounded-[7px] bg-[#5A5A5E] shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)] transition-transform duration-200 ease-out"
        style={{ width: `calc(${width}% - 4px)`, left: 2, transform: `translateX(calc(${index * 100}% + ${index * 4}px))` }}
      />
      {segments.map(segment => {
        const selected = segment.value === value;
        return (
          <button
            key={segment.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(segment.value)}
            className={cn(
              'relative z-10 flex items-center justify-center gap-1.5 rounded-[7px] px-2 text-[13px] transition-colors',
              selected ? 'font-semibold text-highlight' : 'font-medium text-dim active:opacity-60',
            )}
          >
            {segment.label}
          </button>
        );
      })}
    </div>
  );
}
