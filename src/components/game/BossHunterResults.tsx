import { BossHunterStats, QuestionResult, getBossHunterTitle } from '@/types/game';
import { Button } from '@/components/ui/button';
import { Sheet } from '@/components/ios/Sheet';
import { StatTile } from './ResultsModal';
import {
  Swords, RotateCcw, AlertTriangle, Timer,
  Sprout, Crosshair, Award, Flame, Lightbulb, Sparkles, Brain
} from 'lucide-react';
import { BossIcon } from '@/components/ui/BossIcon';
import { cn } from '@/lib/utils';

interface BossHunterResultsProps {
  open: boolean;
  onClose: () => void;
  onRestart: () => void;
  stats: BossHunterStats;
  results: QuestionResult[];
  gameOverReason?: 'wrong_answer' | 'timeout';
  bestRun: number;
  bestBosses: number;
}

interface RankUI {
  level: number;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClass: string;
  titleClass: string;
  glowBg: string;
}

const RANK_UI_CONFIGS: Record<number, RankUI> = {
  1: {
    level: 1,
    title: 'Novato',
    icon: Sprout,
    iconClass: 'w-10 h-10 md:w-12 md:h-12 text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.5)] animate-pulse',
    titleClass: 'text-emerald-400 font-bold text-2xl md:text-3xl',
    glowBg: 'from-emerald-500/10 via-transparent to-transparent',
  },
  2: {
    level: 2,
    title: 'Guerreiro',
    icon: Swords,
    iconClass: 'w-10 h-10 md:w-12 md:h-12 text-slate-200 drop-shadow-[0_0_15px_rgba(203,213,225,0.6)] animate-pulse',
    titleClass: 'text-slate-200 font-extrabold text-2xl md:text-3xl tracking-wide',
    glowBg: 'from-slate-400/10 via-transparent to-transparent',
  },
  3: {
    level: 3,
    title: 'Caçador',
    icon: Crosshair,
    iconClass: 'w-11 h-11 md:w-14 md:h-14 text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.7)] animate-pulse',
    titleClass: 'fire-yellow font-extrabold text-3xl md:text-4xl tracking-wide',
    glowBg: 'from-amber-500/15 via-transparent to-transparent',
  },
  4: {
    level: 4,
    title: 'Mestre',
    icon: Award,
    iconClass: 'w-12 h-12 md:w-14 md:h-14 text-orange-500 drop-shadow-[0_0_25px_rgba(249,115,22,0.8)] animate-bounce',
    titleClass: 'fire-orange font-black text-3xl md:text-4xl tracking-wider',
    glowBg: 'from-orange-500/20 via-transparent to-transparent',
  },
  5: {
    level: 5,
    title: 'Lenda',
    icon: Flame,
    iconClass: 'w-12 h-12 md:w-16 md:h-16 text-red-500 drop-shadow-[0_0_30px_rgba(239,68,68,0.9)] flame-dance',
    titleClass: 'fire-red font-black text-3xl md:text-4xl tracking-wider',
    glowBg: 'from-red-500/25 via-transparent to-transparent',
  },
  6: {
    level: 6,
    title: 'Gênio',
    icon: Lightbulb,
    iconClass: 'w-12 h-12 md:w-16 md:h-16 text-cyan-400 drop-shadow-[0_0_35px_rgba(34,211,238,0.95)] animate-pulse scale-110',
    titleClass: 'fire-blue font-black text-3xl md:text-4xl tracking-widest',
    glowBg: 'from-cyan-500/25 via-transparent to-transparent',
  },
  7: {
    level: 7,
    title: 'Grande Gênio',
    icon: Sparkles,
    iconClass: 'w-14 h-14 md:w-16 md:h-16 text-purple-400 drop-shadow-[0_0_40px_rgba(192,132,252,1)] animate-spin-slow scale-110',
    titleClass: 'fire-purple font-black text-3xl md:text-5xl tracking-widest',
    glowBg: 'from-purple-500/30 via-transparent to-transparent',
  },
  8: {
    level: 8,
    title: 'Absolute Genius!',
    icon: Brain,
    iconClass: 'w-16 h-16 md:w-20 md:h-20 text-pink-400 drop-shadow-[0_0_45px_rgba(244,114,182,1)] animate-brain-pulse scale-125',
    titleClass: 'bg-gradient-to-r from-yellow-300 via-pink-400 to-purple-400 bg-clip-text text-transparent font-black text-3xl md:text-5xl tracking-widest animate-pulse',
    glowBg: 'from-pink-500/30 via-purple-500/15 to-amber-500/10',
  },
};

function getGameOverMessage(reason?: 'wrong_answer' | 'timeout'): { title: string; icon: React.ReactNode; colorClass: string } {
  switch (reason) {
    case 'wrong_answer':
      return { title: 'Resposta incorreta', icon: <AlertTriangle className="w-5 h-5" />, colorClass: 'text-destructive' };
    case 'timeout':
      return { title: 'Tempo esgotado', icon: <Timer className="w-5 h-5" />, colorClass: 'text-destructive' };
    default:
      return { title: 'Caçada encerrada', icon: <Swords className="w-5 h-5" />, colorClass: 'text-dim' };
  }
}

export function BossHunterResults({ open, onClose, onRestart, stats, results, gameOverReason, bestRun, bestBosses }: BossHunterResultsProps) {
  const { level } = getBossHunterTitle(stats.totalOperations);
  const rankUI = RANK_UI_CONFIGS[level] || RANK_UI_CONFIGS[1];
  const RankIconComponent = rankUI.icon;
  const gameOver = getGameOverMessage(gameOverReason);
  const isNewBestRun = stats.totalOperations > bestRun && stats.totalOperations > 0;
  const isNewBestBosses = stats.bossesDefeated > bestBosses && stats.bossesDefeated > 0;
  const lastResult = results.length > 0 ? results[results.length - 1] : null;

  const formatDuration = (ms: number) => {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tint="destructive"
      title={<span className={cn('inline-flex items-center gap-1.5', gameOver.colorClass)}>{gameOver.icon}{gameOver.title}</span>}
      footer={
        <Button onClick={onRestart} className="h-[50px] w-full rounded-[14px] bg-destructive text-[17px] font-semibold text-destructive-foreground hover:bg-destructive/90 active:opacity-80">
          <RotateCcw className="mr-2 h-5 w-5" />
          Caçar de novo
        </Button>
      }
    >
      <div className="space-y-4 pt-2">
        {gameOverReason === 'wrong_answer' && lastResult && !lastResult.isCorrect && (
          <div className="rounded-[10px] bg-destructive/15 p-3 text-center">
            <p className="text-[13px] text-dim">Operação que encerrou a caçada</p>
            <p className="mt-1 font-rounded text-[22px] font-semibold tabular-nums text-highlight">
              {lastResult.question.x1} {lastResult.question.displayOperation} {lastResult.question.x2} = <span className="text-success">{lastResult.question.answer}</span>
            </p>
            <p className="mt-1 text-[15px] text-destructive">
              Sua resposta: <span className="font-semibold tabular-nums">{lastResult.userAnswer}</span>
            </p>
          </div>
        )}

        <div className={cn(
          'relative flex flex-col items-center gap-2 overflow-hidden rounded-[10px] p-5 text-center',
          `bg-gradient-to-b ${rankUI.glowBg} to-secondary/60`
        )}>
          <div className="relative flex items-center justify-center py-1">
            <RankIconComponent className={rankUI.iconClass} />
          </div>
          <p className="text-[13px] text-ghost">Rank alcançado</p>
          <h3 className={rankUI.titleClass}>{rankUI.title}</h3>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Operações" value={stats.totalOperations} caption={`recorde: ${Math.max(bestRun, stats.totalOperations)}`} record={isNewBestRun} />
          <StatTile label="Bosses caçados" value={stats.bossesDefeated} caption={`recorde: ${Math.max(bestBosses, stats.bossesDefeated)}`} record={isNewBestBosses} />
          <StatTile label="OPM" value={Math.round(stats.opm)} caption="operações/minuto" />
          <StatTile label="Tempo total" value={formatDuration(stats.sessionDurationMs)} caption={`média: ${(stats.averageTimeMs / 1000).toFixed(1)}s/op`} />
        </div>
      </div>
    </Sheet>
  );
}
