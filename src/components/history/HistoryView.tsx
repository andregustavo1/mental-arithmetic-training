import type React from 'react';
import { useState } from 'react';
import { SessionHistory } from '@/types/game';
import { ChevronDown, Flame, Zap, Check, BarChart3 } from 'lucide-react';
import { BossIcon } from '@/components/ui/BossIcon';
import { ListSection } from '@/components/ios/List';
import { cn } from '@/lib/utils';

interface HistoryViewProps {
  sessions: SessionHistory[];
  allTimeBestStreak: number;
  allTimeBestOpm: number;
  bossHunterBestBosses: number;
  bossHunterBestRun: number;
}

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === today.toDateString()) return `Hoje, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Ontem, ${time}`;
  return `${date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}, ${time}`;
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${remainingSeconds}s`;
}

function RecordCell({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-[10px] bg-card p-3">
      <span className="flex items-center gap-1.5 text-[13px] text-ghost">{icon}{label}</span>
      <span className="text-[28px] font-semibold leading-8 tabular-nums text-highlight">{value}</span>
      {sub && <span className="text-[13px] text-ghost">{sub}</span>}
    </div>
  );
}

export function HistoryView({ sessions, allTimeBestStreak, allTimeBestOpm, bossHunterBestBosses, bossHunterBestRun }: HistoryViewProps) {
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);

  const bestStreak = Math.max(allTimeBestStreak || 0, ...sessions.filter(s => s.gameMode !== 'bossHunter').map(s => s.stats.bestStreak || 0));
  const bestBosses = Math.max(bossHunterBestBosses || 0, ...sessions.map(s => s.bossHunterStats?.bossesDefeated || 0));

  return (
    <div>
      <h1 className="large-title mb-4 px-1">Histórico</h1>

      <section className="mb-8">
        <h3 className="section-header">Recordes</h3>
        <div className="grid grid-cols-2 gap-2">
          <RecordCell icon={<Flame className="h-3.5 w-3.5 text-primary" />} label="Melhor streak" value={bestStreak} sub={`${Math.round(allTimeBestOpm)} OPM máx.`} />
          <RecordCell icon={<BossIcon className="h-3.5 w-3.5 text-destructive" />} label="Melhor caçada" value={bestBosses} sub={`${bossHunterBestRun} operações máx.`} />
        </div>
      </section>

      {sessions.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <BarChart3 className="h-12 w-12 text-ghost" />
          <p className="text-[20px] font-semibold text-highlight">Nenhuma sessão ainda</p>
          <p className="max-w-[16rem] text-[15px] text-ghost">Termine uma sessão na aba Jogar para vê-la aqui.</p>
        </div>
      ) : (
        <ListSection header={`Sessões (${sessions.length})`} footer="As sessões ficam salvas apenas neste aparelho.">
          {sessions.map(session => {
            const isBossHunter = session.gameMode === 'bossHunter';
            const isExpanded = expandedSessionId === session.id;
            const bossesDefeated = session.bossHunterStats?.bossesDefeated ?? 0;
            const results = session.results || [];

            return (
              <div key={session.id} className="relative [&:not(:last-child)]:after:absolute [&:not(:last-child)]:after:bottom-0 [&:not(:last-child)]:after:left-4 [&:not(:last-child)]:after:right-0 [&:not(:last-child)]:after:h-px [&:not(:last-child)]:after:bg-border">
                <button
                  type="button"
                  onClick={() => setExpandedSessionId(prev => (prev === session.id ? null : session.id))}
                  aria-expanded={isExpanded}
                  className="w-full px-4 py-3 text-left transition-colors active:bg-white/[0.08]"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', isBossHunter ? 'bg-destructive/15 text-destructive' : 'bg-primary/15 text-primary')}>
                      {isBossHunter ? 'Boss Hunter' : 'Clássico'}
                    </span>
                    <span className="flex-1 text-[13px] text-ghost">{formatDate(session.date)}</span>
                    <ChevronDown className={cn('h-4 w-4 text-[#5A5A5E] transition-transform duration-200', isExpanded && 'rotate-180')} strokeWidth={2.5} />
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    <Metric label="Acertos" value={`${session.stats.correctAnswers}/${session.stats.totalQuestions}`} />
                    {isBossHunter ? (
                      <Metric label="Bosses" value={bossesDefeated} />
                    ) : (
                      <Metric label="Streak" value={session.stats.bestStreak} accent={session.stats.bestStreak === bestStreak && bestStreak > 0} />
                    )}
                    <Metric label="OPM" value={Math.round(session.stats.opm)} />
                    <Metric label="Duração" value={formatDuration(session.stats.sessionDurationMs)} />
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-3">
                    {results.length === 0 ? (
                      <p className="py-2 text-center text-[13px] text-ghost">Sem detalhes das operações nesta sessão.</p>
                    ) : (
                      <div className="max-h-64 space-y-1 overflow-y-auto overscroll-contain rounded-[8px] bg-background/50 p-2">
                        {results.map((res, qIdx) => {
                          const isBossOp = isBossHunter && (qIdx + 1) % 5 === 0;
                          return (
                            <div key={qIdx} className={cn('flex items-center justify-between rounded-[6px] px-2.5 py-1.5 text-[15px] tabular-nums', res.isCorrect ? 'bg-success/[0.08]' : 'bg-destructive/15')}>
                              <div className="flex items-center gap-2">
                                <span className="w-7 text-[11px] text-ghost">#{qIdx + 1}</span>
                                {isBossOp && <BossIcon className="h-3.5 w-3.5 text-destructive" />}
                                <span className="text-highlight">
                                  {res.question.x1} {res.question.displayOperation} {res.question.x2}
                                </span>
                              </div>
                              <div className="flex items-center gap-2.5">
                                <span className="text-[13px] text-ghost">{(res.timeMs / 1000).toFixed(1)}s</span>
                                {res.isCorrect ? (
                                  <span className="flex items-center gap-1 text-success"><Check className="h-3.5 w-3.5" strokeWidth={3} />{res.userAnswer}</span>
                                ) : (
                                  <span className="flex items-center gap-1.5">
                                    <span className="text-destructive line-through">{res.userAnswer}</span>
                                    <span className="font-semibold text-success">{res.question.answer}</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </ListSection>
      )}
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div>
      <p className="text-[11px] text-ghost">{label}</p>
      <p className={cn('flex items-center gap-1 text-[15px] font-semibold tabular-nums', accent ? 'text-primary' : 'text-highlight')}>
        {value}
        {accent && <Zap className="h-3 w-3" fill="currentColor" aria-label="Recorde" />}
      </p>
    </div>
  );
}
