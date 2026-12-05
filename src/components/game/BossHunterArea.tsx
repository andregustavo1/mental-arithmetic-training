import { useState, useCallback, useEffect, useRef } from 'react';
import { QuestionDisplay } from './QuestionDisplay';
import { AnswerInput } from './AnswerInput';
import { BossTimer } from './BossTimer';
import { BossIncoming } from './BossIncoming';
import { BossHunterResults } from './BossHunterResults';
import { useBossHunterState } from '@/hooks/useBossHunterState';
import { useGameSounds } from '@/hooks/useSound';
import { GameSettings, Question, BossHunterStats, QuestionResult } from '@/types/game';
import { Button } from '@/components/ui/button';
import { Swords, X } from 'lucide-react';
import { primeKeyboard } from '@/lib/keyboard';
import { Stat } from './StatsBar';
import { BossIcon } from '@/components/ui/BossIcon';
import { cn } from '@/lib/utils';

import { BossDefeatedOverlay } from './BossDefeatedOverlay';
import { BossBackdrop } from './BossBackdrop';

interface BossHunterAreaProps {
  settings: GameSettings;
  onUpdateStats: (stats: BossHunterStats, results?: QuestionResult[]) => void;
  bestRun: number;
  bestBosses: number;
  onPlayingChange?: (playing: boolean) => void;
}

const ANIMATION_DURATION = 300;

export function BossHunterArea({ settings, onUpdateStats, bestRun, bestBosses, onPlayingChange }: BossHunterAreaProps) {
  const {
    state, phase, bossTimeRemainingMs, currentTotalTimeMs,
    startGame, submitAnswer, endGame, resetGame, triggerGameOver, calculateStats,
  } = useBossHunterState(settings);

  const {
    playCorrect, playWrong, playBossIncoming, playBossDefeated,
    playGameOver, playKeypress, playTimerTick, playTimerUrgent,
  } = useGameSounds(settings.soundEnabled);

  const [feedbackState, setFeedbackState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [showResults, setShowResults] = useState(false);
  const [displayedQuestion, setDisplayedQuestion] = useState<Question | null>(null);

  useEffect(() => {
    onPlayingChange?.(phase !== 'idle');
  }, [phase, onPlayingChange]);

  const currentQuestionRef = useRef<Question | null>(null);
  useEffect(() => { currentQuestionRef.current = state.currentQuestion; }, [state.currentQuestion]);

  // Sync displayed question on game start
  useEffect(() => {
    if (state.isPlaying && state.currentQuestion && !displayedQuestion) {
      setDisplayedQuestion(state.currentQuestion);
    }
  }, [state.sessionStartTime]);

  // When phase changes to boss_active, sync the displayed question to the
  // boss question that the hook just placed in state
  useEffect(() => {
    if (phase === 'boss_active' && state.currentQuestion) {
      setDisplayedQuestion(state.currentQuestion);
      setFeedbackState('idle');
    }
  }, [phase]);

  // When phase returns to 'playing' after boss_defeated (next normal op),
  // sync the displayed question
  const prevPhaseForQuestionRef = useRef(phase);
  useEffect(() => {
    const prev = prevPhaseForQuestionRef.current;
    prevPhaseForQuestionRef.current = phase;
    if (phase === 'playing' && prev === 'boss_defeated' && state.currentQuestion) {
      setDisplayedQuestion(state.currentQuestion);
      setFeedbackState('idle');
    }
  }, [phase, state.currentQuestion]);

  // Timer sounds (suave nos segundos 3, 2, 1)
  const prevSecondsRef = useRef(61);
  useEffect(() => {
    if (phase !== 'boss_active' && phase !== 'playing') { prevSecondsRef.current = 61; return; }
    const seconds = Math.ceil(bossTimeRemainingMs / 1000);
    if (seconds !== prevSecondsRef.current) {
      prevSecondsRef.current = seconds;
      if (seconds <= 3 && seconds >= 1) {
        playTimerTick();
      }
    }
  }, [bossTimeRemainingMs, phase, playTimerTick]);

  // Phase change sounds
  const prevPhaseRef = useRef(phase);
  useEffect(() => {
    if (prevPhaseRef.current === phase) return;
    prevPhaseRef.current = phase;
    if (phase === 'boss_incoming') playBossIncoming();
    if (phase === 'boss_defeated') playBossDefeated();
    if (phase === 'game_over') {
      playGameOver();
      const s = calculateStats();
      onUpdateStats(s, state.results);
      setTimeout(() => setShowResults(true), 600);
    }
  }, [phase, playBossIncoming, playBossDefeated, playGameOver, calculateStats, onUpdateStats, state.results]);

  const handleSubmit = useCallback((answer: number) => {
    // Only allow input during playing or boss_active
    if (phase !== 'playing' && phase !== 'boss_active') return;
    const submitResult = submitAnswer(answer);
    if (!submitResult) return;
    const { result, gameOver, reason } = submitResult;

    setFeedbackState(result.isCorrect ? 'correct' : 'wrong');
    if (result.isCorrect) { playCorrect(); } else { playWrong(); }

    if (gameOver) {
      // Wrong answer → game over after brief flash
      setTimeout(() => { triggerGameOver(reason || 'wrong_answer'); setFeedbackState('idle'); }, 400);
    } else {
      // Correct answer — after a brief feedback animation, update the displayed question.
      // If the hook moved us to pre_boss or boss_defeated, the question+input area
      // will be hidden by the render (showQuestionAndInput is false), so updating
      // displayedQuestion here is harmless and ensures it's ready for the next
      // time it becomes visible.
      setTimeout(() => {
        setDisplayedQuestion(currentQuestionRef.current);
        setFeedbackState('idle');
      }, ANIMATION_DURATION);
    }
  }, [phase, submitAnswer, triggerGameOver, playCorrect, playWrong]);

  const handleStartGame = useCallback(() => {
    primeKeyboard();
    setShowResults(false); setDisplayedQuestion(null); setFeedbackState('idle');
    startGame();
  }, [startGame]);

  const handleEndGame = useCallback(() => {
    endGame();
  }, [endGame]);

  const handleRestart = useCallback(() => {
    primeKeyboard();
    setShowResults(false); setDisplayedQuestion(null); setFeedbackState('idle');
    resetGame();
    setTimeout(() => startGame(), 50);
  }, [resetGame, startGame]);

  const handleCloseResults = useCallback(() => {
    setShowResults(false); setDisplayedQuestion(null); setFeedbackState('idle');
    resetGame();
  }, [resetGame]);

  const hasEnabledOperation = (Object.keys(settings.operations) as Array<keyof typeof settings.operations>).some(op => settings.operations[op].enabled);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'idle' && !showResults && e.key === 'Enter' && hasEnabledOperation) handleStartGame();
      if (state.isPlaying && e.key === 'Escape') handleEndGame();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, state.isPlaying, showResults, hasEnabledOperation, handleStartGame, handleEndGame]);

  const operationIndex = state.results.length;
  const bossProgress = operationIndex % 5;
  const currentBossNumber = state.bossesDefeated + 1;
  const stats = calculateStats();

  // Determine if question/input should be visible
  const showQuestionAndInput = phase === 'playing' || phase === 'boss_active';

  // IDLE / START SCREEN
  if (phase === 'idle') {
    return (
      <div className="flex flex-1 flex-col">
        <BossBackdrop />
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-8 text-center">
          <BossIcon className="h-20 w-20 text-destructive boss-glow animate-boss-skull" />
          <div className="max-w-[19rem] space-y-1 text-[15px] leading-5 text-dim">
            <p>A dificuldade sobe a cada operação. Um erro encerra a caçada.</p>
            <p>
              60 s por operação. A cada 5, um <span className="font-semibold text-destructive">boss</span> mais difícil com 15 s.
            </p>
          </div>
          {(bestBosses > 0 || bestRun > 0) && (
            <div className="flex items-center gap-6 text-[15px] text-dim">
              <span className="flex items-center gap-1.5">
                <BossIcon className="h-4 w-4 text-destructive" />
                <span className="font-semibold tabular-nums text-highlight">{bestBosses}</span> bosses
              </span>
              <span className="flex items-center gap-1.5">
                Recorde <span className="font-semibold tabular-nums text-highlight">{bestRun}</span> ops
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 pb-4">
          {!hasEnabledOperation && (
            <p className="text-[15px] text-destructive">Ative ao menos uma operação em Ajustes.</p>
          )}
          <Button onClick={handleStartGame} disabled={!hasEnabledOperation} className="h-[50px] w-full max-w-sm rounded-[14px] bg-destructive text-[17px] font-semibold text-destructive-foreground hover:bg-destructive/90 active:opacity-80">
            <Swords className="mr-2 h-5 w-5" />
            Iniciar caçada
          </Button>
          <p className="desktop-only text-[13px] text-ghost">ou pressione Enter</p>
        </div>

        <BossHunterResults open={showResults} onClose={handleCloseResults} onRestart={handleRestart} stats={stats} results={state.results} gameOverReason={state.gameOverReason} bestRun={bestRun} bestBosses={bestBosses} />
      </div>
    );
  }

  // GAMEPLAY
  return (
    <div className="relative flex flex-1 flex-col items-center gap-5">
      <BossBackdrop />
      <BossIncoming show={phase === 'boss_incoming'} bossNumber={currentBossNumber} />

      {phase === 'boss_defeated' && <BossDefeatedOverlay bossNumber={state.bossesDefeated || 1} />}

      {/* Pre-boss breathing room */}
      {phase === 'pre_boss' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#1A1A1A]/90 backdrop-blur-md">
          <div className="flex flex-col items-center gap-4 animate-in fade-in-0 zoom-in-95 duration-300">
            <p className="text-[17px] text-dim">Preparando para o boss…</p>
            <span className="text-[22px] font-bold text-destructive boss-text-glow animate-pulse">BOSS #{currentBossNumber}</span>
          </div>
        </div>
      )}

      {/* Top bar: close + live stats */}
      <div className="flex w-full items-center justify-between">
        <button
          type="button"
          onClick={handleEndGame}
          disabled={phase === 'game_over'}
          aria-label="Encerrar caçada"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-dim active:opacity-60 disabled:opacity-40"
        >
          <X className="h-5 w-5" strokeWidth={2.5} />
        </button>
        <div className="flex items-center justify-center gap-7">
          <Stat label="operação" value={`#${operationIndex + 1}`} />
          <Stat
            label="bosses"
            value={<span className="flex items-center gap-1"><BossIcon className="h-[18px] w-[18px] text-destructive" />{state.bossesDefeated}</span>}
          />
          <Stat label="opm" value={Math.round(stats.opm)} />
        </div>
        <div className="w-11" aria-hidden />
      </div>

      {/* Boss progress (normal operations) or boss header (boss fight) — fixed height so the question doesn't jump */}
      <div className="flex min-h-[84px] w-full flex-col items-center justify-center">
        {phase === 'boss_active' ? (
          <div className="flex items-center gap-3">
            <BossIcon className="h-12 w-12 text-destructive animate-boss-alive" />
            <span className="text-[22px] font-extrabold tracking-wide text-destructive boss-text-glow">BOSS #{currentBossNumber}</span>
          </div>
        ) : (
          <div className="w-full max-w-xs">
            <div className="mb-1.5 flex items-center justify-between text-[13px] text-ghost">
              <span>Próximo boss</span>
              <span className="tabular-nums">{bossProgress}/5</span>
            </div>
            <div className="flex gap-1" aria-hidden>
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors duration-300', i < bossProgress ? 'bg-destructive' : 'bg-secondary')} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Question + input stay mounted during gameplay to keep the iOS keyboard up; removed on game over */}
      {phase !== 'game_over' && (
        <div className={cn(
          'flex w-full flex-col items-center gap-5',
          !showQuestionAndInput && 'pointer-events-none h-0 overflow-hidden opacity-0'
        )}>
          {displayedQuestion && (
            <QuestionDisplay question={displayedQuestion} feedbackState={feedbackState} operationClassName="text-destructive" />
          )}
          <AnswerInput
            onSubmit={handleSubmit}
            feedbackState={feedbackState}
            onKeyPress={playKeypress}
            isBossMode
            disabled={!showQuestionAndInput}
            targetLength={displayedQuestion ? String(Math.abs(displayedQuestion.answer)).length : undefined}
          />
          {showQuestionAndInput && (
            <BossTimer timeRemainingMs={bossTimeRemainingMs} totalTimeMs={currentTotalTimeMs} />
          )}
        </div>
      )}

      <p className="desktop-only text-[13px] text-ghost">Esc para encerrar</p>

      <BossHunterResults open={showResults} onClose={handleCloseResults} onRestart={handleRestart} stats={stats} results={state.results} gameOverReason={state.gameOverReason} bestRun={bestRun} bestBosses={bestBosses} />
    </div>
  );
}
