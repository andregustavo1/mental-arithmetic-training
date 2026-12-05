import { cn } from '@/lib/utils';

interface BossTimerProps {
  timeRemainingMs: number;
  totalTimeMs: number;
}

export function BossTimer({ timeRemainingMs, totalTimeMs }: BossTimerProps) {
  const progress = Math.max(0, Math.min(1, timeRemainingMs / totalTimeMs));
  const seconds = Math.ceil(timeRemainingMs / 1000);
  const formattedSeconds = String(seconds).padStart(2, '0');

  // Color transitions without blinking: Verde (>5s) -> Amarelo (4-5s) -> Vermelho (<=3s)
  let textColor: string;
  let barColor: string;

  if (seconds > 5) {
    textColor = "text-success";
    barColor = "bg-success";
  } else if (seconds > 3) {
    textColor = "text-primary";
    barColor = "bg-primary";
  } else {
    textColor = "text-destructive";
    barColor = "bg-destructive";
  }

  return (
    <div className="w-full max-w-xs flex flex-col items-center select-none">
      {/* Centered 2-digit number (e.g. 08) */}
      <span className={cn(
        "text-[20px] font-semibold tabular-nums mb-1.5 transition-colors duration-300",
        textColor
      )}>
        {formattedSeconds}
      </span>

      {/* Thin solid horizontal progress line */}
      <div className="w-full h-1 bg-secondary rounded-full overflow-hidden" role="progressbar" aria-label="Tempo restante" aria-valuemin={0} aria-valuemax={Math.round(totalTimeMs / 1000)} aria-valuenow={seconds}>
        <div
          className={cn(
            "h-full rounded-full transition-all duration-100 ease-linear",
            barColor
          )}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

    </div>
  );
}
