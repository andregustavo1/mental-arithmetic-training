import { useState } from 'react';
import { QuestionResult } from '@/types/game';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, ChevronUp, History } from 'lucide-react';

interface HistoryPanelProps {
  results: QuestionResult[];
}

const OPERATION_SYMBOLS: Record<string, string> = {
  addition: '+',
  subtraction: '−',
  multiplication: '×',
  division: '÷',
};

export function HistoryPanel({ results }: HistoryPanelProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (results.length === 0) {
    return null;
  }

  // Show most recent first
  const reversedResults = [...results].reverse();

  return (
    <div className="w-full">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex min-h-11 items-center gap-2 text-ghost text-[15px] mb-1 hover:text-dim active:opacity-60 transition-colors w-full justify-center"
      >
        <History className="w-4 h-4" />
        <span>Histórico ({results.length})</span>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4" />
        ) : (
          <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {isExpanded && (
        <ScrollArea className="h-48 w-full animate-fade-in">
          <div className="space-y-1.5 pr-3">
            {reversedResults.map((result, index) => {
              const symbol = OPERATION_SYMBOLS[result.question.operation];
              const expression = `${result.question.x1} ${symbol} ${result.question.x2}`;
              
              return (
                <div
                  key={results.length - 1 - index}
                  className={cn(
                    "flex items-center justify-between px-4 py-2 rounded-[10px] transition-all",
                    result.isCorrect
                      ? "bg-success/10"
                      : "bg-destructive/15"
                  )}
                >
                  <span className="text-[15px] tabular-nums text-highlight">
                    {expression} = 
                  </span>
                  
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "text-[15px] tabular-nums",
                      result.isCorrect ? "text-success" : "text-destructive line-through"
                    )}>
                      {result.userAnswer}
                    </span>
                    
                    {!result.isCorrect && (
                      <span className="text-[15px] tabular-nums text-success">
                        {result.question.answer}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}