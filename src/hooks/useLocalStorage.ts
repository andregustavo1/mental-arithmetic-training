import { useState, useCallback, useEffect, useRef } from 'react';
import { SavedData, GameSettings, OperationType, GameStats, GameMode, SessionHistory, BossHunterStats, QuestionResult } from '@/types/game';

const STORAGE_KEY = 'mathtype-data-v1';
const MAX_SESSIONS = 100;

export const defaultSettings: GameSettings = {
  operations: {
    addition: { enabled: true, x1Min: 10, x1Max: 999, x2Min: 10, x2Max: 99 },
    subtraction: { enabled: true, x1Min: 10, x1Max: 999, x2Min: 10, x2Max: 99 },
    multiplication: { enabled: true, x1Min: 10, x1Max: 99, x2Min: 2, x2Max: 9 },
    division: { enabled: false, x1Min: 10, x1Max: 100, x2Min: 2, x2Max: 10 },
  },
  soundEnabled: true,
  gameMode: 'classic',
};

const defaultData: SavedData = {
  settings: defaultSettings,
  allTimeBestStreak: 0,
  allTimeBestOpm: 0,
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  sessionHistory: [],
  bossHunterBestRun: 0,
  bossHunterBestBosses: 0,
};

/** Merge anything parsed from storage (or an imported backup) over the defaults. */
export function normalizeData(raw: unknown): SavedData {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Partial<SavedData>;
  const settings = (d.settings || {}) as Partial<GameSettings>;
  return {
    ...defaultData,
    ...d,
    settings: {
      ...defaultSettings,
      ...settings,
      operations: {
        ...defaultSettings.operations,
        ...(settings.operations || {}),
      },
    },
    sessionHistory: Array.isArray(d.sessionHistory) ? d.sessionHistory.slice(0, MAX_SESSIONS) : [],
  };
}

function readData(): SavedData {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return normalizeData(JSON.parse(stored));
  } catch (e) {
    console.error('Falha ao ler dados locais:', e);
  }
  return defaultData;
}

function writeData(data: SavedData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    // Quota exceeded: drop the per-operation details of the oldest sessions and retry once.
    try {
      const slim = {
        ...data,
        sessionHistory: data.sessionHistory.map((s, i) => (i < 20 ? s : { ...s, results: undefined })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch (e2) {
      console.error('Falha ao salvar dados locais:', e2);
    }
  }
}

export function useLocalStorage() {
  const [data, setData] = useState<SavedData>(readData);
  const isFirstRender = useRef(true);

  // Persist on every change (skip the initial read)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    writeData(data);
  }, [data]);

  // Keep several open windows/tabs in sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setData(readData());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateSettings = useCallback((settings: GameSettings) => {
    setData(prev => ({ ...prev, settings }));
  }, []);

  const updateStats = useCallback((correct: number, total: number, bestStreak: number, opm: number, stats: GameStats, results?: QuestionResult[]) => {
    if (total === 0) return;
    const newSession: SessionHistory = { id: Date.now().toString(), date: Date.now(), stats, gameMode: 'classic', results };
    setData(prev => ({
      ...prev,
      totalQuestionsAnswered: prev.totalQuestionsAnswered + total,
      totalCorrectAnswers: prev.totalCorrectAnswers + correct,
      allTimeBestStreak: Math.max(prev.allTimeBestStreak, bestStreak),
      allTimeBestOpm: Math.max(prev.allTimeBestOpm, opm),
      sessionHistory: [newSession, ...prev.sessionHistory].slice(0, MAX_SESSIONS),
    }));
  }, []);

  const updateBossHunterStats = useCallback((bhStats: BossHunterStats, results?: QuestionResult[]) => {
    const correct = results ? results.filter(r => r.isCorrect).length : bhStats.totalOperations;
    const total = results ? results.length : bhStats.totalOperations;
    if (total === 0) return;
    const newSession: SessionHistory = {
      id: Date.now().toString(),
      date: Date.now(),
      stats: {
        totalQuestions: total,
        correctAnswers: correct,
        accuracy: total > 0 ? (correct / total) * 100 : 0,
        opm: bhStats.opm,
        averageTimeMs: bhStats.averageTimeMs,
        bestStreak: correct,
        sessionDurationMs: bhStats.sessionDurationMs,
      },
      gameMode: 'bossHunter',
      bossHunterStats: bhStats,
      results,
    };
    setData(prev => ({
      ...prev,
      totalQuestionsAnswered: prev.totalQuestionsAnswered + total,
      totalCorrectAnswers: prev.totalCorrectAnswers + correct,
      bossHunterBestRun: Math.max(prev.bossHunterBestRun, bhStats.totalOperations),
      bossHunterBestBosses: Math.max(prev.bossHunterBestBosses, bhStats.bossesDefeated),
      sessionHistory: [newSession, ...prev.sessionHistory].slice(0, MAX_SESSIONS),
    }));
  }, []);

  const toggleOperation = useCallback((operation: OperationType) => {
    setData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        operations: {
          ...prev.settings.operations,
          [operation]: { ...prev.settings.operations[operation], enabled: !prev.settings.operations[operation].enabled },
        },
      },
    }));
  }, []);

  const updateOperationRange = useCallback((operation: OperationType, field: 'x1Min' | 'x1Max' | 'x2Min' | 'x2Max', value: number) => {
    setData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        operations: {
          ...prev.settings.operations,
          [operation]: { ...prev.settings.operations[operation], [field]: value },
        },
      },
    }));
  }, []);

  const toggleSound = useCallback(() => {
    setData(prev => ({ ...prev, settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled } }));
  }, []);

  const setGameMode = useCallback((mode: GameMode) => {
    setData(prev => ({ ...prev, settings: { ...prev.settings, gameMode: mode } }));
  }, []);

  /** Replace everything with an imported backup. */
  const importData = useCallback((raw: unknown) => {
    setData(normalizeData(raw));
  }, []);

  /** Wipe history and records, keep settings. */
  const resetData = useCallback(() => {
    setData(prev => ({ ...defaultData, settings: prev.settings }));
  }, []);

  return {
    data,
    isLoaded: true,
    updateSettings,
    updateStats,
    updateBossHunterStats,
    toggleOperation,
    updateOperationRange,
    toggleSound,
    setGameMode,
    importData,
    resetData,
  };
}
