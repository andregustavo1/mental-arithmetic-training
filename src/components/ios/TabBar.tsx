import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface TabBarProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  tabs: TabItem<T>[];
}

/** Bottom tab bar on the floating material layer, above the home indicator. */
export function TabBar<T extends string>({ value, onChange, tabs }: TabBarProps<T>) {
  return (
    <nav
      role="tablist"
      aria-label="Seções"
      className="material-bar fixed inset-x-0 bottom-0 z-30 border-t border-white/10 pb-[max(var(--safe-bottom),8px)] px-safe"
    >
      <div className="mx-auto grid h-[49px] max-w-md" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map(tab => {
          const selected = tab.value === value;
          const Icon = tab.icon;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(tab.value)}
              className={cn(
                'flex flex-col items-center justify-center gap-[3px] pt-1 transition-colors',
                selected ? 'text-primary' : 'text-ghost active:opacity-60',
              )}
            >
              <Icon className="h-6 w-6" strokeWidth={selected ? 2.4 : 2} />
              <span className="text-[10px] font-medium leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
