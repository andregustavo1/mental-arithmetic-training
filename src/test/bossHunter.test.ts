import { describe, it, expect } from 'vitest';
import { difficultyScale, generateBossHunterQuestion, isBossOperation } from '@/hooks/useBossHunterState';
import { normalizeData } from '@/hooks/useLocalStorage';
import { OperationType } from '@/types/game';

const ALL_OPS: OperationType[] = ['addition', 'subtraction', 'multiplication', 'division'];

describe('Boss Hunter difficulty', () => {
  it('grows faster than the previous curve at every point of a run', () => {
    const oldScale = (i: number) => i * 0.15 * (1 + i / 50);
    for (let i = 1; i <= 100; i++) {
      expect(difficultyScale(i)).toBeGreaterThan(oldScale(i));
      expect(difficultyScale(i)).toBeGreaterThan(difficultyScale(i - 1));
    }
  });

  it('marks every fifth operation as a boss', () => {
    expect([0, 1, 2, 3, 4, 5, 9, 14].map(isBossOperation)).toEqual([false, false, false, false, true, false, true, true]);
  });

  it('always produces valid questions with a correct answer', () => {
    for (let i = 0; i < 120; i++) {
      for (const op of ALL_OPS) {
        for (let n = 0; n < 20; n++) {
          const q = generateBossHunterQuestion(i, [op])!;
          expect(q.operation).toBe(op);
          expect(Number.isInteger(q.answer)).toBe(true);
          expect(q.answer).toBeGreaterThan(0);
          if (op === 'addition') expect(q.x1 + q.x2).toBe(q.answer);
          if (op === 'subtraction') expect(q.x1 - q.x2).toBe(q.answer);
          if (op === 'multiplication') expect(q.x1 * q.x2).toBe(q.answer);
          if (op === 'division') expect(q.x1 / q.x2).toBe(q.answer);
        }
      }
    }
  });

  it('returns null with no operations enabled', () => {
    expect(generateBossHunterQuestion(3, [])).toBeNull();
  });
});

describe('local data', () => {
  it('fills missing fields from defaults', () => {
    const d = normalizeData({ allTimeBestStreak: 12, settings: { soundEnabled: false } });
    expect(d.allTimeBestStreak).toBe(12);
    expect(d.settings.soundEnabled).toBe(false);
    expect(d.settings.operations.addition.enabled).toBe(true);
    expect(d.sessionHistory).toEqual([]);
  });

  it('survives garbage input', () => {
    expect(normalizeData(null).settings.gameMode).toBe('classic');
    expect(normalizeData('x').bossHunterBestRun).toBe(0);
  });
});
