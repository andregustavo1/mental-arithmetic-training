import { useState, useCallback, useEffect } from 'react';
import { QuestionDisplay } from './QuestionDisplay';
import { AnswerInput } from './AnswerInput';
import { StatsBar } from './StatsBar';
import { HistoryPanel } from './HistoryPanel';
import { ResultsModal } from './ResultsModal';
import { StreakDisplay } from './StreakDisplay';
import { useGameState } from '@/hooks/useGameState';
import { useGameSounds } from '@/hooks/useSound';
import { GameSettings, OperationType, Question, GameStats, QuestionResult } from '@/types/game';
import { Button } from '@/components/ui/button';
import { Play, X, Flame, Zap } from 'lucide-react';
import { primeKeyboard } from '@/lib/keyboard';

const ANIMATION_DURATION = 500; // ms for color animation

interface GameAreaProps {
  settings: GameSettings;
  onUpdateStats: (correct: number, total: number, bestStreak: number, opm: number, stats: GameStats, results?: QuestionResult[]) => void;
  allTimeBestStreak: number;
  allTimeBestOpm: number;
  onPlayingChange?: (playing: boolean) => void;
}

export function GameArea({
  settings,
  onUpdateStats,
  allTimeBestStreak,
  allTimeBestOpm,
  onPlayingChange,
}: GameAreaProps) {
  const {
    state,
    startGame,
    submitAnswer,
    endGame,
    resetGame,
    calculateStats
  } = useGameState(settings);
  const {
    playCorrect,
    playWrong,
    playStreak,
    playKeypress
  } = useGameSounds(settings.soundEnabled);
  const [feedbackState, setFeedbackState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastResult, setLastResult] = useState<{
    isCorrect: boolean;
    answer: number;
  } | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [streakAnimate, setStreakAnimate] = useState(false);
  const [displayedQuestion, setDisplayedQuestion] = useState<Question | null>(null);
  const [displayedStreak, setDisplayedStreak] = useState(0);
  
  useEffect(() => {
    onPlayingChange?.(state.isPlaying);
  }, [state.isPlaying, onPlayingChange]);

  const handleStart = useCallback(() => {
    primeKeyboard();
    startGame();
  }, [startGame]);

  const hasEnabledOperation = (Object.keys(settings.operations) as OperationType[]).some(op => settings.operations[op].enabled);

  // Sincronizar displayedQuestion com state.currentQuestion quando o jogo inicia
  // Usar state.sessionStartTime como dependência para detectar novo jogo
  useEffect(() => {
    if (state.isPlaying && state.currentQuestion) {
      setDisplayedQuestion(state.currentQuestion);
      setDisplayedStreak(state.streak);
    }
  }, [state.sessionStartTime]); // Executa quando um novo jogo começa

  const handleSubmit = useCallback((answer: number) => {
    const submitResult = submitAnswer(answer);
    if (!submitResult) return;
    
    const { result, nextQuestion } = submitResult;
    
    setLastResult({
      isCorrect: result.isCorrect,
      answer: result.question.answer
    });
    setFeedbackState(result.isCorrect ? 'correct' : 'wrong');
    setShowFeedback(true);
    
    const newStreak = result.isCorrect ? state.streak + 1 : 0;
    
    if (result.isCorrect) {
      playCorrect();
      if (newStreak % 5 === 0 && newStreak > 0) {
        playStreak(newStreak);
      }
      setStreakAnimate(true);
      setTimeout(() => setStreakAnimate(false), 300);
    } else {
      playWrong();
    }

    // Update displayed question and streak after animation completes
    // nextQuestion comes directly from submitAnswer, avoiding stale closure issues
    setTimeout(() => {
      setDisplayedQuestion(nextQuestion);
      setDisplayedStreak(newStreak);
      setFeedbackState('idle');
      setShowFeedback(false);
    }, ANIMATION_DURATION);
  }, [submitAnswer, playCorrect, playWrong, playStreak, state.streak]);
  const handleEndGame = useCallback(() => {
    const stats = calculateStats();
    onUpdateStats(stats.correctAnswers, stats.totalQuestions, stats.bestStreak, stats.opm, stats, state.results);
    endGame();
    setShowResults(true);
  }, [calculateStats, onUpdateStats, endGame, state.results]);
  const handleRestart = useCallback(() => {
    setShowResults(false);
    setDisplayedQuestion(null);
    setDisplayedStreak(0);
    primeKeyboard();
    resetGame();
    startGame();
  }, [resetGame, startGame]);
  const handleCloseResults = useCallback(() => {
    setShowResults(false);
    setDisplayedQuestion(null);
    setDisplayedStreak(0);
    resetGame();
  }, [resetGame]);

  // Keyboard shortcut to start
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!state.isPlaying && !showResults && e.key === 'Enter' && hasEnabledOperation) {
        handleStart();
      }
      if (state.isPlaying && e.key === 'Escape') {
        handleEndGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.isPlaying, showResults, handleStart, handleEndGame, hasEnabledOperation]);
  const stats = calculateStats();
  if (!state.isPlaying) {
    return (
      <div className="flex flex-1 flex-col">
        <div className="flex flex-1 flex-col items-center justify-center gap-6 py-8 text-center">
          <div className="font-rounded text-[64px] font-semibold leading-none tracking-tight text-highlight" aria-hidden>
            7 <span className="text-primary">×</span> 8
          </div>
          <p className="max-w-[18rem] text-[15px] leading-5 text-dim">
            Treino livre com as operações e os intervalos escolhidos em Ajustes.
          </p>
          {(allTimeBestStreak > 0 || allTimeBestOpm > 0) && (
            <div className="flex items-center gap-6 text-[15px] text-dim">
              <span className="flex items-center gap-1.5">
                <Flame className="h-4 w-4 text-primary" />
                Recorde <span className="font-semibold tabular-nums text-highlight">{allTimeBestStreak}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-primary" />
                <span className="font-semibold tabular-nums text-highlight">{Math.round(allTimeBestOpm)}</span> OPM
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-3 pb-4">
          {!hasEnabledOperation && (
            <p className="text-[15px] text-destructive">Ative ao menos uma operação em Ajustes.</p>
          )}
          <Button onClick={handleStart} disabled={!hasEnabledOperation} className="h-[50px] w-full max-w-sm rounded-[14px] bg-primary text-[17px] font-semibold text-primary-foreground hover:bg-primary/90 active:opacity-80">
            <Play className="mr-2 h-5 w-5" fill="currentColor" />
            Começar
          </Button>
          <p className="desktop-only text-[13px] text-ghost">ou pressione Enter</p>
        </div>

        <ResultsModal open={showResults} onClose={handleCloseResults} onRestart={handleRestart} stats={stats} results={state.results} allTimeBestStreak={allTimeBestStreak} allTimeBestOpm={allTimeBestOpm} />
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col items-center gap-5">
      {/* Top bar: close + live stats */}
      <div className="flex w-full items-center justify-between">
        <button
          type="button"
          onClick={handleEndGame}
          aria-label="Encerrar sessão"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-dim active:opacity-60"
        >
          <X className="h-5 w-5" strokeWidth={2.5} />
        </button>
        <StatsBar
          totalQuestions={state.results.length}
          opm={stats.opm}
          correctAnswers={state.score}
        />
        <div className="w-11" aria-hidden />
      </div>

      {/* Question + answer sit high on the screen so the keyboard never covers them */}
      <div className="flex flex-col items-center gap-6 pt-4">
        {displayedQuestion && (
          <QuestionDisplay question={displayedQuestion} feedbackState={feedbackState} />
        )}

        <AnswerInput
          onSubmit={handleSubmit}
          feedbackState={feedbackState}
          onKeyPress={playKeypress}
          targetLength={displayedQuestion ? String(Math.abs(displayedQuestion.answer)).length : undefined}
        />

        <div className="flex flex-col items-center">
          <span className="mb-1 text-[11px] font-medium uppercase tracking-[0.06em] text-ghost">streak</span>
          <StreakDisplay streak={displayedStreak} animate={streakAnimate} />
        </div>
      </div>

      {state.results.length > 0 && (
        <div className="w-full max-w-md">
          <HistoryPanel results={state.results} />
        </div>
      )}

      <p className="desktop-only text-[13px] text-ghost">Esc para encerrar</p>
    </div>
  );
}
