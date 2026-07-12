// components/TopInfoSection.tsx

'use client'

import Settings from '@/icons/Settings';
import { LEVELS } from '@/utils/consts';
import { useGameStore } from '@/utils/game-mechanics';
import { formatNumber, triggerHapticFeedback } from '@/utils/ui';
import { usdtTrc20 } from '@/images';
import Image from 'next/image';

interface TopInfoSectionProps {
  isGamePage?: boolean;
  setCurrentView: (view: string) => void;
}

export default function TopInfoSection({ isGamePage = false, setCurrentView }: TopInfoSectionProps) {
  const {
    userTelegramName,
    gameLevelIndex,
    profitPerHour,
  } = useGameStore();

  const handleSettingsClick = () => {
    triggerHapticFeedback(window);
    setCurrentView('settings');
  };

  return (
    <div className="px-4 z-10 pt-3">
      <div className="flex items-center gap-3">
        {/* Profile */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-white/10 bg-slate-900/80 flex items-center justify-center">
              <Image
                src={LEVELS[gameLevelIndex].smallImage}
                width={28}
                height={28}
                alt="Level"
                className="object-contain"
              />
            </div>
            <span className="absolute -bottom-1 -right-1 text-[9px] font-black px-1.5 py-0.5 rounded-md bg-[#14b8a6] text-[#042f2e] leading-none">
              {gameLevelIndex + 1}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate leading-tight">
              {userTelegramName || 'Player'}
            </p>
            <p className="text-[10px] text-slate-400 font-medium truncate mt-0.5 tracking-wide">
              {LEVELS[gameLevelIndex].name}
            </p>
          </div>
        </div>

        {/* Miner rate + actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900/70 border border-white/[0.08] backdrop-blur-sm">
            {isGamePage && (
              <>
                <div className="flex flex-col items-center pr-2 border-r border-white/10">
                  <span className="text-[9px] uppercase tracking-[0.16em] text-slate-500 font-bold">Live</span>
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-[#14b8a6] shadow-[0_0_8px_rgba(20,184,166,0.8)]" />
                </div>
              </>
            )}
            <div className="flex flex-col items-end">
              <span className="text-[9px] uppercase tracking-[0.14em] text-slate-500 font-bold whitespace-nowrap">
                Miner / hr
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <span className="relative w-4 h-4 shrink-0">
                  <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
                </span>
                <span className="text-sm font-black text-[#f59e0b] tabular-nums leading-none">
                  +{formatNumber(profitPerHour)}
                </span>
              </div>
            </div>
          </div>

          {isGamePage && (
            <button
              type="button"
              onClick={handleSettingsClick}
              aria-label="Settings"
              className="w-10 h-10 rounded-xl flex items-center justify-center bg-slate-900/70 border border-white/[0.08] text-slate-300 hover:text-[#14b8a6] hover:border-[#14b8a6]/40 transition-colors active:scale-95"
            >
              <Settings className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
