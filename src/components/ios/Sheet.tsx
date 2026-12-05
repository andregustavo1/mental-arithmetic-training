import { ReactNode, useEffect, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { useBodyScrollLock } from '@/hooks/useBodyScrollLock';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Trailing toolbar button label (Done-style). Defaults to "OK". */
  doneLabel?: string;
  children: ReactNode;
  /** Pinned to the bottom, inside thumb reach. */
  footer?: ReactNode;
  className?: string;
  /** Tint of the Done button. */
  tint?: 'primary' | 'destructive';
}

const DISMISS_DISTANCE = 120;

/**
 * Bottom sheet modeled on the iOS large-detent sheet:
 * grabber, swipe down to dismiss, Done on the trailing edge of the toolbar,
 * dimmed parent, safe-area aware.
 */
export function Sheet({ open, onClose, title, doneLabel = 'OK', children, footer, className, tint = 'primary' }: SheetProps) {
  useBodyScrollLock(open);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDragging(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    // Drags start from the grabber/toolbar region only (content keeps native scrolling)
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input')) return;
    startYRef.current = e.clientY;
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (startYRef.current === null) return;
    const dy = e.clientY - startYRef.current;
    if (dy > 4 && !dragging) {
      setDragging(true);
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    }
    if (dragging || dy > 4) setDragY(Math.max(0, dy));
  }, [dragging]);

  const endDrag = useCallback(() => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    if (dragY > DISMISS_DISTANCE) {
      onClose();
    }
    setDragging(false);
    setDragY(0);
  }, [dragY, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      <div
        className="absolute inset-0 bg-black/60 animate-in fade-in-0 duration-300"
        style={{ opacity: dragging ? Math.max(0.2, 1 - dragY / 400) : undefined }}
        onClick={onClose}
      />
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 mx-auto flex w-full max-w-2xl flex-col',
          'max-h-[calc(100dvh-var(--safe-top)-12px)] rounded-t-[14px] bg-card shadow-2xl',
          'animate-in slide-in-from-bottom duration-300 ease-out',
          !dragging && 'transition-transform duration-300 ease-out',
          className,
        )}
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined }}
      >
        <div
          className="flex-shrink-0 cursor-grab"
          style={{ touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
        {/* Grabber */}
        <div className="flex justify-center pt-[5px] pb-1" aria-hidden>
          <div className="h-[5px] w-9 rounded-full bg-white/30" />
        </div>

        {/* Toolbar */}
        <div className="relative flex h-11 items-center justify-center px-4">
          <h2 className="max-w-[65%] truncate text-[17px] font-semibold text-highlight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className={`absolute right-2 top-1/2 -translate-y-1/2 min-h-11 min-w-11 rounded-full px-3 text-[17px] font-semibold active:opacity-50 ${tint === 'destructive' ? 'text-destructive' : 'text-primary'}`}
          >
            {doneLabel}
          </button>
        </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {children}
        </div>

        {footer && (
          <div className="flex-shrink-0 border-t border-border/60 px-4 pt-3 pb-[max(12px,var(--safe-bottom))]">
            {footer}
          </div>
        )}
        {!footer && <div className="pb-safe" />}
      </div>
    </div>,
    document.body,
  );
}
