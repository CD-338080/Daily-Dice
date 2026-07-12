// components/Boost.tsx

/**
 * This project was developed by Nikandr Surkov.
 * You may not use this code if you purchased it from any source other than the official website https://nikandr.com.
 * If you purchased it from the official website, you may use it for your own projects,
 * but you may not resell it or publish it publicly.
 * 
 * Website: https://nikandr.com
 * YouTube: https://www.youtube.com/@NikandrSurkov
 * Telegram: https://t.me/nikandr_s
 * Telegram channel for news/updates: https://t.me/clicker_game_news
 * GitHub: https://github.com/nikandr-surkov
 */

'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { battery, lightning, multiclick, usdtTrc20 } from '@/images';
import { calculateEnergyLimitUpgradeCost, calculateMultitapUpgradeCost, useGameStore } from '@/utils/game-mechanics';
import { formatNumber, triggerHapticFeedback } from '@/utils/ui';
import { useToast } from '@/contexts/ToastContext';
import { useHydration } from '@/utils/useHydration';
import { ENERGY_REFILL_COOLDOWN, MAX_ENERGY_REFILLS_PER_DAY } from '@/utils/consts';
import Time from '@/icons/Time';

interface BoostProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

function UsdtIcon({ size = 24 }: { size?: number }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
    </span>
  );
}

export default function Boost({ currentView, setCurrentView }: BoostProps) {
  const showToast = useToast();
  const isHydrated = useHydration();

  const handleViewChange = (view: string) => {
    if (typeof setCurrentView === 'function') {
      try {
        triggerHapticFeedback(window);
        setCurrentView(view);
      } catch (error) {
        console.error('Error occurred while changing view:', error);
      }
    }
  };

  const {
    userTelegramInitData,
    pointsBalance,
    energyRefillsLeft,
    energyLimitLevelIndex,
    multitapLevelIndex,
    lastEnergyRefillTimestamp,
    initializeState,
    refillEnergy,
    upgradeEnergyLimit,
    upgradeMultitap
  } = useGameStore();

  const [isEnergyRefillAvailable, setIsEnergyRefillAvailable] = useState(false);
  const [isMultitapAffordable, setIsMultitapAffordable] = useState(false);
  const [isEnergyLimitAffordable, setIsEnergyLimitAffordable] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);

  const [isLoadingRefill, setIsLoadingRefill] = useState(false);
  const [isLoadingMultitap, setIsLoadingMultitap] = useState(false);
  const [isLoadingEnergyLimit, setIsLoadingEnergyLimit] = useState(false);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const getTimeRemaining = useCallback(() => {
    if (!lastEnergyRefillTimestamp || energyRefillsLeft === MAX_ENERGY_REFILLS_PER_DAY) return 0;
    const now = new Date();
    const lastRefill = new Date(lastEnergyRefillTimestamp);
    const elapsedTime = now.getTime() - lastRefill.getTime();
    return Math.max(ENERGY_REFILL_COOLDOWN - elapsedTime, 0);
  }, [lastEnergyRefillTimestamp, energyRefillsLeft]);

  const formatTime = useCallback((ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }, []);

  const handleEnergyRefill = async () => {
    if (isEnergyRefillAvailable) {
      setIsLoadingRefill(true);
      try {
        triggerHapticFeedback(window);
        const response = await fetch('/api/refill-energy', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData: userTelegramInitData,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to refill energy');
        }

        const result = await response.json();

        console.log("Result from server:", result);

        if (!result.lastEnergyRefillsTimestamp) return;

        refillEnergy();
        initializeState({
          lastEnergyRefillTimestamp: result.lastEnergyRefillsTimestamp
        });

        showToast('Energy refilled!', 'success');
      } catch (error) {
        console.error('Error refilling energy:', error);
        showToast('Failed to refill energy. Please try again.', 'error');
      } finally {
        setIsLoadingRefill(false);
      }
    }
  };

  const handleMultitapUpgrade = async () => {
    if (isMultitapAffordable && !isLoadingMultitap) {
      setIsLoadingMultitap(true);
      try {
        triggerHapticFeedback(window);
        const response = await fetch('/api/upgrade/multitap', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData: userTelegramInitData,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to upgrade multitap');
        }

        const result = await response.json();

        console.log("Result from server:", result);

        upgradeMultitap();

        showToast('Roll power upgraded!', 'success');
      } catch (error) {
        console.error('Error upgrading multitap:', error);
        showToast('Failed to upgrade. Please try again.', 'error');
      } finally {
        setIsLoadingMultitap(false);
      }
    }
  };

  const handleEnergyLimitUpgrade = async () => {
    if (isEnergyLimitAffordable && !isLoadingEnergyLimit) {
      setIsLoadingEnergyLimit(true);
      try {
        triggerHapticFeedback(window);
        const response = await fetch('/api/upgrade/energy-limit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            initData: userTelegramInitData,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to upgrade energy limit');
        }

        const result = await response.json();

        console.log("Result from server:", result);

        upgradeEnergyLimit();

        showToast('Energy limit upgraded!', 'success');
      } catch (error) {
        console.error('Error upgrading energy limit:', error);
        showToast('Failed to upgrade energy limit. Please try again.', 'error');
      } finally {
        setIsLoadingEnergyLimit(false);
      }
    }
  };

  useEffect(() => {
    if (isHydrated && lastEnergyRefillTimestamp && energyRefillsLeft > 0) {
      const updateCountdown = () => {
        const remaining = getTimeRemaining();
        setTimeRemaining(remaining);
        if (remaining === 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);
        }
      };

      updateCountdown();
      intervalRef.current = setInterval(updateCountdown, 1000);

      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }
  }, [isHydrated, lastEnergyRefillTimestamp, energyRefillsLeft, getTimeRemaining]);

  useEffect(() => {
    const isAvailable = energyRefillsLeft > 0 && (energyRefillsLeft === MAX_ENERGY_REFILLS_PER_DAY || timeRemaining === 0);
    setIsEnergyRefillAvailable(isAvailable);
  }, [energyRefillsLeft, timeRemaining]);

  useEffect(() => {
    const isAffordable = calculateMultitapUpgradeCost(multitapLevelIndex) <= pointsBalance;
    setIsMultitapAffordable(isAffordable);
  }, [pointsBalance, multitapLevelIndex]);

  useEffect(() => {
    const isAffordable = calculateEnergyLimitUpgradeCost(energyLimitLevelIndex) <= pointsBalance;
    setIsEnergyLimitAffordable(isAffordable);
  }, [pointsBalance, energyLimitLevelIndex]);

  return (
    <div className="bg-black flex justify-center min-h-screen">
      <div className="w-full bg-black text-white font-bold flex flex-col max-w-xl">
        <div className="flex-grow mt-4 bg-[#26A17B] rounded-t-[48px] relative usdt-glow z-0">
          <div className="mt-[2px] bg-[#1d2025] rounded-t-[46px] h-full overflow-y-auto no-scrollbar">
            <div className="px-4 pt-1 pb-24">

              <div className="flex items-center justify-center gap-2 mt-5">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#26A17B] font-bold">
                  Power ups
                </p>
                <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#FF0013]/20 text-[#FF6B6B] border border-[#FF0013]/40 font-medium">
                  TRC-20
                </span>
              </div>

              <h1 className="text-2xl text-center mt-2 bg-gradient-to-r from-[#26A17B] to-[#4ade80] bg-clip-text text-transparent font-extrabold">
                Boost Your Rolls
              </h1>

              <div className="px-4 mt-4 flex justify-center">
                <div className="px-4 py-2 flex items-center gap-2">
                  <UsdtIcon size={48} />
                  <p className="text-4xl text-white" suppressHydrationWarning>
                    {Math.floor(pointsBalance).toLocaleString()}
                  </p>
                  <span className="text-[#26A17B] text-lg font-semibold self-end mb-1">USDT</span>
                </div>
              </div>

              <h2 className="text-base mt-8 text-white/80">Free daily boosters</h2>
              <div className="mt-4">
                <button
                  className={`w-full flex justify-between items-center bg-[#43433b]/40 border border-[#43433b] rounded-2xl p-4 transition-all ${
                    isEnergyRefillAvailable ? 'hover:border-[#26A17B]/40 active:scale-[0.99]' : 'opacity-70'
                  }`}
                  onClick={handleEnergyRefill}
                  disabled={!isEnergyRefillAvailable || isLoadingRefill}
                >
                  <div className="flex items-center">
                    <Image src={lightning} alt="Energy" width={40} height={40} />
                    <div className="flex flex-col ml-3">
                      <span className="text-left font-medium">Full energy</span>
                      <span className="font-medium text-white/40 text-sm">{energyRefillsLeft}/6 available</span>
                    </div>
                  </div>
                  {isLoadingRefill ? (
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#26A17B]"></div>
                  ) : timeRemaining !== null && timeRemaining > 0 ? (
                    <div className="flex items-center">
                      <Time className="w-4 h-4 mr-1 text-[#26A17B]" />
                      <span className="text-[#26A17B]">
                        {isHydrated ? formatTime(timeRemaining) : '…'}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[#26A17B] font-bold uppercase tracking-wider text-sm">Refill</span>
                  )}
                </button>
              </div>

              <h2 className="text-base mt-8 text-white/80">Boosters</h2>
              <div className="mt-4 space-y-2">
                <button
                  className={`w-full flex justify-between items-center bg-[#43433b]/40 border border-[#43433b] rounded-2xl p-4 transition-all ${
                    isMultitapAffordable && !isLoadingMultitap ? 'hover:border-[#26A17B]/40 active:scale-[0.99]' : 'opacity-70'
                  }`}
                  onClick={handleMultitapUpgrade}
                  disabled={isLoadingMultitap || !isMultitapAffordable}
                >
                  <div className="flex items-center">
                    <Image src={multiclick} alt="Roll power" width={40} height={40} />
                    <div className="flex flex-col ml-3">
                      <span className="text-left font-medium">Roll power</span>
                      <div className="flex items-center mt-0.5">
                        <UsdtIcon size={18} />
                        <span className="ml-1.5 text-sm text-white/50 font-medium">
                          <span className={`font-bold ${isMultitapAffordable ? 'text-white' : 'text-white/40'}`}>
                            {formatNumber(calculateMultitapUpgradeCost(multitapLevelIndex))}
                          </span>
                          {' '}USDT · lvl {multitapLevelIndex + 1}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isLoadingMultitap ? (
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#26A17B]"></div>
                  ) : (
                    <span className="text-[#26A17B] font-bold uppercase tracking-wider text-sm">Upgrade</span>
                  )}
                </button>

                <button
                  className={`w-full flex justify-between items-center bg-[#43433b]/40 border border-[#43433b] rounded-2xl p-4 transition-all ${
                    isEnergyLimitAffordable && !isLoadingEnergyLimit ? 'hover:border-[#26A17B]/40 active:scale-[0.99]' : 'opacity-70'
                  }`}
                  onClick={handleEnergyLimitUpgrade}
                  disabled={isLoadingEnergyLimit || !isEnergyLimitAffordable}
                >
                  <div className="flex items-center">
                    <Image src={battery} alt="Energy limit" width={40} height={40} />
                    <div className="flex flex-col ml-3">
                      <span className="text-left font-medium">Energy limit</span>
                      <div className="flex items-center mt-0.5">
                        <UsdtIcon size={18} />
                        <span className="ml-1.5 text-sm text-white/50 font-medium">
                          <span className={`font-bold ${isEnergyLimitAffordable ? 'text-white' : 'text-white/40'}`}>
                            {formatNumber(calculateEnergyLimitUpgradeCost(energyLimitLevelIndex))}
                          </span>
                          {' '}USDT · lvl {energyLimitLevelIndex + 1}
                        </span>
                      </div>
                    </div>
                  </div>
                  {isLoadingEnergyLimit ? (
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#26A17B]"></div>
                  ) : (
                    <span className="text-[#26A17B] font-bold uppercase tracking-wider text-sm">Upgrade</span>
                  )}
                </button>
              </div>

              <button
                onClick={() => handleViewChange('game')}
                className="mx-auto block mt-6 text-center text-[#26A17B] font-semibold text-sm"
              >
                Back to Game
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
