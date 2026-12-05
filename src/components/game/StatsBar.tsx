import type { ReactNode } from "react";

interface StatsBarProps {
  totalQuestions: number;
  opm: number;
  correctAnswers: number;
}

export function StatsBar({ totalQuestions, opm, correctAnswers }: StatsBarProps) {
  const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

  return (
    <div className="flex items-center justify-center gap-8">
      <Stat label="precisão" value={`${accuracy}%`} />
      <Stat label="opm" value={String(Math.round(opm))} />
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-ghost">{label}</span>
      <span className="text-[20px] font-semibold leading-6 tabular-nums text-highlight">{value}</span>
    </div>
  );
}
