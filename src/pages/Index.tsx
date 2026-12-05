import { useState, useCallback } from 'react';
import { GameArea } from '@/components/game/GameArea';
import { BossHunterArea } from '@/components/game/BossHunterArea';
import { HistoryView } from '@/components/history/HistoryView';
import { SettingsView } from '@/components/settings/SettingsView';
import { TabBar, TabItem } from '@/components/ios/TabBar';
import { SegmentedControl } from '@/components/ios/SegmentedControl';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { GameMode, GameStats, BossHunterStats, QuestionResult } from '@/types/game';
import { BossIcon } from '@/components/ui/BossIcon';
import { Gamepad2, ChartColumn, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tab = 'play' | 'history' | 'settings';

const TABS: TabItem<Tab>[] = [
  { value: 'play', label: 'Jogar', icon: Gamepad2 },
  { value: 'history', label: 'Histórico', icon: ChartColumn },
  { value: 'settings', label: 'Ajustes', icon: Settings },
];

const Index = () => {
  const {
    data, toggleOperation, updateOperationRange,
    toggleSound, updateStats, updateBossHunterStats, setGameMode, importData, resetData,
  } = useLocalStorage();
  const [tab, setTab] = useState<Tab>('play');
  const [isPlaying, setIsPlaying] = useState(false);

  const handleUpdateStats = useCallback((correct: number, total: number, bestStreak: number, opm: number, stats: GameStats, results?: QuestionResult[]) => {
    updateStats(correct, total, bestStreak, opm, stats, results);
  }, [updateStats]);

  const handleUpdateBossHunterStats = useCallback((stats: BossHunterStats, results?: QuestionResult[]) => {
    updateBossHunterStats(stats, results);
  }, [updateBossHunterStats]);

  const handleTabChange = useCallback((next: Tab) => {
    setTab(next);
    window.scrollTo({ top: 0 });
  }, []);

  const isBossHunter = data.settings.gameMode === 'bossHunter';
  // During a session the game takes the whole screen: no title, no tab bar.
  const immersive = tab === 'play' && isPlaying;

  return (
    <div
      className={cn(
        'mx-auto flex min-h-[100dvh] w-full max-w-2xl flex-col px-safe',
        immersive ? 'pt-[max(12px,var(--safe-top))] pb-[max(12px,var(--safe-bottom))]' : 'pt-[calc(var(--safe-top)+12px)] pb-[calc(max(var(--safe-bottom),8px)+49px+16px)]',
      )}
    >
      {tab === 'play' && (
        <main className="flex flex-1 flex-col">
          {!immersive && (
            <header className="mb-2">
              <h1 className="large-title px-1">
                math<span className={isBossHunter ? 'text-destructive' : 'text-primary'}>type</span>
              </h1>
              <SegmentedControl<GameMode>
                className="mt-3"
                ariaLabel="Modo de jogo"
                value={data.settings.gameMode}
                onChange={setGameMode}
                segments={[
                  { value: 'classic', label: 'Clássico' },
                  { value: 'bossHunter', label: <><BossIcon className="h-3.5 w-3.5" />Boss Hunter</> },
                ]}
              />
            </header>
          )}
          {isBossHunter ? (
            <BossHunterArea
              key="boss"
              settings={data.settings}
              onUpdateStats={handleUpdateBossHunterStats}
              bestRun={data.bossHunterBestRun}
              bestBosses={data.bossHunterBestBosses}
              onPlayingChange={setIsPlaying}
            />
          ) : (
            <GameArea
              key="classic"
              settings={data.settings}
              onUpdateStats={handleUpdateStats}
              allTimeBestStreak={data.allTimeBestStreak}
              allTimeBestOpm={data.allTimeBestOpm}
              onPlayingChange={setIsPlaying}
            />
          )}
        </main>
      )}

      {tab === 'history' && (
        <main>
          <HistoryView
            sessions={data.sessionHistory}
            allTimeBestStreak={data.allTimeBestStreak}
            allTimeBestOpm={data.allTimeBestOpm}
            bossHunterBestBosses={data.bossHunterBestBosses}
            bossHunterBestRun={data.bossHunterBestRun}
          />
        </main>
      )}

      {tab === 'settings' && (
        <main>
          <SettingsView
            settings={data.settings}
            data={data}
            onToggleOperation={toggleOperation}
            onRangeChange={updateOperationRange}
            onToggleSound={toggleSound}
            onImport={importData}
            onReset={resetData}
          />
        </main>
      )}

      {!immersive && <TabBar value={tab} onChange={handleTabChange} tabs={TABS} />}
    </div>
  );
};

export default Index;
