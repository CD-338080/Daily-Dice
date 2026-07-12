'use client'

import { useState } from 'react';
import Image from 'next/image';
import { calculateMineUpgradeCost, calculateProfitPerHour, useGameStore } from '@/utils/game-mechanics';
import TopInfoSection from '@/components/TopInfoSection';
import { MAXIMUM_INACTIVE_TIME_FOR_MINE } from '@/utils/consts';
import { formatNumber, triggerHapticFeedback } from '@/utils/ui';
import { useToast } from '@/contexts/ToastContext';
import Info from '@/icons/Info';
import { usdtTrc20 } from '@/images';

interface MineProps {
  setCurrentView: (view: string) => void;
}

export default function Mine({ setCurrentView }: MineProps) {
  const showToast = useToast();

  const {
    userTelegramInitData,
    pointsBalance,
    profitPerHour,
    mineLevelIndex,
    upgradeMineLevelIndex,
  } = useGameStore();
  const [isLoading, setIsLoading] = useState(false);

  const upgradeCost = calculateMineUpgradeCost(mineLevelIndex);
  const nextProfit = calculateProfitPerHour(mineLevelIndex + 1);
  const upgradeIncrease = nextProfit - calculateProfitPerHour(mineLevelIndex);
  const canAfford = pointsBalance >= upgradeCost && !isLoading;

  const maxInactiveHours = MAXIMUM_INACTIVE_TIME_FOR_MINE / (60 * 60 * 1000);

  const handleUpgrade = async () => {
    if (pointsBalance >= upgradeCost && !isLoading) {
      setIsLoading(true);
      try {
        triggerHapticFeedback(window);
        const response = await fetch('/api/upgrade/mine', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData: userTelegramInitData,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to upgrade mine');
        }

        const result = await response.json();
        console.log('Result from server:', result);

        upgradeMineLevelIndex();
        showToast('USDT miner upgraded!', 'success');
      } catch (error) {
        console.error('Error upgrading mine:', error);
        showToast('Failed to upgrade miner. Please try again.', 'error');
      } finally {
        setIsLoading(false);
      }
    }
  };

  return (
    <div className="mine-root flex justify-center min-h-screen">
      <div className="w-full max-w-xl h-screen flex flex-col text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 mine-bg" />
        <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-[#0d9488]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-32 -left-16 w-64 h-64 rounded-full bg-[#f59e0b]/10 blur-3xl" />

        <div className="relative z-10">
          <TopInfoSection setCurrentView={setCurrentView} />
        </div>

        <div className="relative z-10 flex-grow overflow-y-auto no-scrollbar pb-28 px-4">
          {/* Hero */}
          <div className="mt-3 mine-hero">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500 font-bold">
                Passive income
              </p>
              <span className="mine-chip-red">TRC-20</span>
            </div>
            <h1 className="text-3xl font-black tracking-tight text-white leading-none">
              USDT Miner
            </h1>
            <p className="text-xs text-slate-400 font-medium mt-2">
              Level {mineLevelIndex + 1} · Earn while offline
            </p>
          </div>

          {/* Balance */}
          <div className="mt-4 mine-balance">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-11 h-11 shrink-0">
                <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500 font-semibold">
                  Balance
                </p>
                <p className="text-3xl font-black tabular-nums leading-none truncate" suppressHydrationWarning>
                  {Math.floor(pointsBalance).toLocaleString()}
                  <span className="ml-2 text-sm font-bold text-[#14b8a6]">USDT</span>
                </p>
              </div>
            </div>
            <div className="mine-level-pill">Lv {mineLevelIndex + 1}</div>
          </div>

          {/* Stats */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="mine-stat">
              <span className="mine-stat-label">Per hour</span>
              <span className="mine-stat-value text-[#14b8a6]">{formatNumber(profitPerHour)}</span>
            </div>
            <div className="mine-stat">
              <span className="mine-stat-label">Next boost</span>
              <span className="mine-stat-value text-[#f59e0b]">+{formatNumber(upgradeIncrease)}</span>
            </div>
          </div>

          {/* Upgrade panel */}
          <div className="mt-4 mine-panel">
            <div className="mine-panel-head">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#14b8a6] font-bold">
                Upgrade details
              </p>
            </div>
            <div className="p-4 space-y-3.5">
              <div className="flex justify-between items-center">
                <p className="text-slate-400 font-medium text-sm">Current USDT / hour</p>
                <p className="text-[#14b8a6] font-bold tabular-nums">{formatNumber(profitPerHour)}</p>
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex justify-between items-center">
                <p className="text-slate-400 font-medium text-sm">Upgrade cost</p>
                <p className="text-[#f59e0b] font-bold tabular-nums">{formatNumber(upgradeCost)} USDT</p>
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex justify-between items-center">
                <p className="text-slate-400 font-medium text-sm">Hourly increase</p>
                <p className="text-[#5eead4] font-bold tabular-nums">+{formatNumber(upgradeIncrease)}</p>
              </div>
              <div className="h-px bg-white/5" />
              <div className="flex justify-between items-center">
                <p className="text-slate-400 font-medium text-sm">After upgrade</p>
                <p className="text-white font-bold tabular-nums">{formatNumber(nextProfit)} / hr</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleUpgrade}
            disabled={!canAfford}
            className={`w-full mt-4 ${canAfford ? 'mine-btn' : 'mine-btn-off'}`}
          >
            {isLoading ? (
              <span className="flex justify-center items-center">
                <span className="animate-spin rounded-full h-5 w-5 border-2 border-[#042f2e] border-t-transparent" />
              </span>
            ) : (
              'Upgrade Miner'
            )}
          </button>

          {/* Info */}
          <div className="mt-4 mine-info">
            <Info className="w-5 h-5 text-[#14b8a6] mr-3 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-slate-400 font-medium leading-relaxed">
              Your miner keeps earning USDT for up to{' '}
              <span className="text-white font-bold">{maxInactiveHours} hours</span> after your last
              activity. Check in regularly to maximize your TRC-20 rewards.
            </p>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .mine-root {
          background: #070b12;
        }
        .mine-bg {
          background:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
            linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
        }
        .mine-hero {
          padding: 16px;
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(15, 23, 42, 0.7));
          border: 1px solid rgba(148, 163, 184, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .mine-chip-red {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          padding: 3px 8px;
          border-radius: 999px;
          color: #fda4af;
          background: rgba(244, 63, 94, 0.15);
          border: 1px solid rgba(244, 63, 94, 0.35);
        }
        .mine-balance {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 18px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(15, 23, 42, 0.7));
          border: 1px solid rgba(148, 163, 184, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .mine-level-pill {
          flex-shrink: 0;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.12em;
          padding: 8px 12px;
          border-radius: 12px;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24, #f59e0b 50%, #14b8a6);
        }
        .mine-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          padding: 12px 10px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(148, 163, 184, 0.1);
        }
        .mine-stat-label {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: #64748b;
          font-weight: 700;
        }
        .mine-stat-value {
          font-size: 18px;
          font-weight: 900;
          font-variant-numeric: tabular-nums;
        }
        .mine-panel {
          border-radius: 20px;
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.1);
          overflow: hidden;
        }
        .mine-panel-head {
          padding: 12px 14px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.08);
        }
        .mine-btn {
          padding: 16px 20px;
          border-radius: 14px;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 45%, #14b8a6 100%);
          box-shadow: 0 10px 24px rgba(245, 158, 11, 0.22);
          transition: transform 0.15s ease, filter 0.15s ease;
        }
        .mine-btn:active {
          transform: scale(0.97);
        }
        .mine-btn-off {
          padding: 16px 20px;
          border-radius: 14px;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.5);
          cursor: not-allowed;
        }
        .mine-info {
          display: flex;
          align-items: flex-start;
          padding: 14px;
          border-radius: 16px;
          background: rgba(20, 184, 166, 0.08);
          border: 1px solid rgba(20, 184, 166, 0.2);
        }
      `}</style>
    </div>
  );
}
