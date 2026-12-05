import { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

/** Inset grouped section, as in iOS Settings. */
export function ListSection({ header, footer, children, className }: { header?: ReactNode; footer?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('mb-8', className)}>
      {header && <h3 className="section-header">{header}</h3>}
      <div className="overflow-hidden rounded-[10px] bg-card">{children}</div>
      {footer && <p className="section-footer">{footer}</p>}
    </section>
  );
}

interface ListRowProps {
  icon?: ReactNode;
  /** Background color of the rounded icon tile. */
  iconBg?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  detail?: ReactNode;
  trailing?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  className?: string;
  children?: ReactNode;
}

export function ListRow({ icon, iconBg, title, subtitle, detail, trailing, onClick, chevron, destructive, className, children }: ListRowProps) {
  const content = (
    <>
      <div className="flex min-h-11 items-center gap-3 py-2.5 pr-4">
        {icon && (
          <span className={cn('flex h-[29px] w-[29px] flex-shrink-0 items-center justify-center rounded-[7px] text-white', iconBg || 'bg-secondary')}>
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1 text-left">
          <div className={cn('text-[17px] leading-[22px]', destructive ? 'text-destructive' : 'text-highlight')}>{title}</div>
          {subtitle && <div className="mt-0.5 text-[13px] leading-[18px] text-ghost">{subtitle}</div>}
        </div>
        {detail !== undefined && <span className="text-[17px] text-dim tabular-nums">{detail}</span>}
        {trailing}
        {chevron && <ChevronRight className="h-4 w-4 flex-shrink-0 text-[#5A5A5E]" strokeWidth={2.5} />}
      </div>
      {children}
    </>
  );

  const base = cn('relative block w-full pl-4 [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-border', icon ? '[&:not(:last-child)]:after:left-[60px]' : '[&:not(:last-child)]:after:left-4', className);

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cn(base, 'transition-colors active:bg-white/[0.08]')}>
        {content}
      </button>
    );
  }
  return <div className={base}>{content}</div>;
}
