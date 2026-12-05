import { ReactNode } from 'react';
import { GameStats, QuestionResult } from '@/types/game';
import { ConsistencyChart } from './ConsistencyChart';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ios/Sheet';
import { RotateCcw, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResultsModalProps {
  open: boolean;
  onClose: () => void;
  onRestart: () => void;
  stats: GameStats;
  results: QuestionResult[];
  allTimeBestStreak: number;
  allTimeBestOpm: number;
}

export function StatTile({ label, value, caption, highlight, record }: { label: string; value: ReactNode; caption?: ReactNode; highlight?: string; record?: boolean }) {
  return (
    <div className="rounded-[10px] bg-secondary/60 px-3 py-3">
      <p className="text-[13px] text-ghost">{label}</p>
      <p className={cn('mt-0.5 flex items-center gap-1.5 text-[28px] font-semibold leading-8 tabular-nums', highlight || 'text-highlight')}>
        {value}
        {record && <Trophy className="h-4 w-4 text-primary" aria-label="Novo recorde" />}
      </p>
      {caption && <p className="mt-0.5 text-[13px] text-ghost">{caption}</p>}
    </div>
  );
}

export function ResultsModal({ open, onClose, onRestart, stats, results, allTimeBestStreak, allTimeBestOpm }: ResultsModalProps) {
  const isNewStreakRecord = stats.bestStreak >= allTimeBestStreak && stats.bestStreak > 0;
  const isNewOpmRecord = stats.opm >= allTimeBestOpm && stats.opm > 0;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Resultados"
      footer={
        <Button onClick={onRestart} className="h-[50px] w-full rounded-[14px] bg-primary text-[17px] font-semibold text-primary-foreground hover:bg-primary/90 active:opacity-80">
          <RotateCcw className="mr-2 h-5 w-5" />
          Jogar de novo
        </Button>
      }
    >
      <div className="space-y-4 pt-2">
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Acertos" value={stats.correctAnswers} caption={`de ${stats.totalQuestions}`} />
          <StatTile
            label="Melhor streak"
            value={stats.bestStreak}
            caption={`recorde: ${Math.max(allTimeBestStreak, stats.bestStreak)}`}
            highlight={isNewStreakRecord ? 'fire-purple' : undefined}
            record={isNewStreakRecord}
          />
          <StatTile
            label="OPM"
            value={Math.round(stats.opm)}
            caption={`recorde: ${Math.round(Math.max(allTimeBestOpm, stats.opm))}`}
            highlight={isNewOpmRecord ? 'text-primary' : undefined}
            record={isNewOpmRecord}
          />
          <StatTile label="Tempo médio" value={`${(stats.averageTimeMs / 1000).toFixed(1)}s`} caption="por questão" />
        </div>

        <div className="rounded-[10px] bg-secondary/60 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[15px] text-dim">Precisão</span>
            <span className="text-[17px] font-semibold tabular-nums text-highlight">{Math.round(stats.accuracy)}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-background/60">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${stats.accuracy}%` }} />
          </div>
        </div>

        <div className="rounded-[10px] bg-secondary/60 p-3">
          <h3 className="mb-3 text-[15px] font-semibold text-highlight">Tempo por questão</h3>
          <div className="h-40">
            <ConsistencyChart results={results} />
          </div>
        </div>
      </div>
    </Sheet>
  );
}
