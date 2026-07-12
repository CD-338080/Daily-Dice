'use client'

import { useEffect, useState, useRef, useCallback } from 'react';
import Image from 'next/image';
import { botUrlQr, usdtTrc20 } from '@/images';
import {
  calculateEnergyLimit,
  calculateLevelIndex,
  calculatePointsPerClick,
  calculateProfitPerHour,
  GameState,
  InitialGameState,
  useGameStore,
} from '@/utils/game-mechanics';
import UAParser from 'ua-parser-js';
import { ALLOW_ALL_DEVICES } from '@/utils/consts';

interface LoadingProps {
  setIsInitialized: React.Dispatch<React.SetStateAction<boolean>>;
  setCurrentView: (view: string) => void;
}

export default function Loading({ setIsInitialized, setCurrentView }: LoadingProps) {
  const initializeState = useGameStore((state: GameState) => state.initializeState);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const openTimestampRef = useRef(Date.now());
  const [isAppropriateDevice, setIsAppropriateDevice] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);

  const sendWelcomeMessage = async (telegramId: string, telegramName: string) => {
    try {
      if (process.env.NEXT_PUBLIC_BYPASS_TELEGRAM_AUTH !== 'true') {
        const response = await fetch('/api/send-welcome', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            telegramId,
            telegramName,
          }),
        });

        if (!response.ok) {
          console.error('Failed to send welcome message');
        }
      }
    } catch (error) {
      console.error('Error sending welcome message:', error);
    }
  };

  const fetchOrCreateUser = useCallback(async () => {
    try {
      let initData, telegramId, username, telegramName, startParam;

      if (typeof window !== 'undefined') {
        const WebApp = (await import('@twa-dev/sdk')).default;
        WebApp.ready();
        WebApp.bottomBarColor = '#070b12';
        WebApp.headerColor = '#070b12';
        WebApp.disableVerticalSwipes();
        WebApp.expand();
        initData = WebApp.initData;
        telegramId = WebApp.initDataUnsafe.user?.id.toString();
        username = WebApp.initDataUnsafe.user?.username || 'Unknown User';
        telegramName = WebApp.initDataUnsafe.user?.first_name || 'Unknown User';

        startParam = WebApp.initDataUnsafe.start_param;
      }

      const referrerTelegramId = startParam ? startParam.replace('kentId', '') : null;

      if (process.env.NEXT_PUBLIC_BYPASS_TELEGRAM_AUTH === 'true') {
        initData = 'temp';
        telegramId = '123456789';
        telegramName = 'Test User';
      }

      const loadingInterval = setInterval(() => {
        setLoadingProgress((prev) => {
          if (prev >= 70) {
            clearInterval(loadingInterval);
            return prev;
          }
          return prev + Math.random() * 10;
        });
      }, 300);

      const response = await fetch('/api/user', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          telegramInitData: initData,
          referrerTelegramId,
        }),
      });
      if (!response.ok) {
        throw new Error('Failed to fetch or create user');
      }
      const userData = await response.json();

      console.log('user data: ', userData);

      if (!initData) {
        throw new Error('initData is undefined');
      }
      if (!telegramName) {
        throw new Error('telegramName is undefined');
      }

      // username kept for Telegram SDK parity / future profile use
      void username;

      const initialState: InitialGameState = {
        userTelegramInitData: initData,
        userTelegramName: telegramName,
        lastClickTimestamp: userData.lastPointsUpdateTimestamp,
        gameLevelIndex: calculateLevelIndex(userData.points),
        points: userData.points,
        pointsBalance: userData.pointsBalance,
        unsynchronizedPoints: 0,
        multitapLevelIndex: userData.multitapLevelIndex,
        pointsPerClick: calculatePointsPerClick(userData.multitapLevelIndex),
        energy: userData.energy,
        maxEnergy: calculateEnergyLimit(userData.energyLimitLevelIndex),
        energyRefillsLeft: userData.energyRefillsLeft,
        energyLimitLevelIndex: userData.energyLimitLevelIndex,
        lastEnergyRefillTimestamp: userData.lastEnergyRefillsTimestamp,
        mineLevelIndex: userData.mineLevelIndex,
        profitPerHour: calculateProfitPerHour(userData.mineLevelIndex),
        tonWalletAddress: userData?.tonWalletAddress,
      };

      console.log('Initial state: ', initialState);

      initializeState(initialState);

      if (telegramId) {
        await sendWelcomeMessage(telegramId, telegramName);
      }

      setLoadingProgress(100);
      setIsDataLoaded(true);
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, [initializeState]);

  useEffect(() => {
    const parser = new UAParser();
    const device = parser.getDevice();
    const isAppropriate = ALLOW_ALL_DEVICES || device.type === 'mobile' || device.type === 'tablet';
    setIsAppropriateDevice(isAppropriate);

    if (isAppropriate) {
      fetchOrCreateUser();
    }
  }, [fetchOrCreateUser]);

  useEffect(() => {
    if (isDataLoaded) {
      const currentTime = Date.now();
      const elapsedTime = currentTime - openTimestampRef.current;
      const remainingTime = Math.max(3000 - elapsedTime, 0);

      const timer = setTimeout(() => {
        setCurrentView('game');
        setIsInitialized(true);
      }, remainingTime);

      return () => clearTimeout(timer);
    }
  }, [isDataLoaded, setIsInitialized, setCurrentView]);

  if (!isAppropriateDevice) {
    return (
      <div className="ld-root flex justify-center items-center h-screen">
        <div className="pointer-events-none absolute inset-0 ld-bg" />
        <div className="w-full max-w-xl text-white flex flex-col items-center px-6 relative z-10">
          <div className="relative w-16 h-16 mb-4">
            <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
          </div>
          <h1 className="text-2xl font-black mb-4 text-white">Play on your mobile</h1>
          <Image
            className="bg-white p-2 rounded-xl"
            src={botUrlQr}
            alt="QR Code"
            width={200}
            height={200}
          />
          <p className="mt-4 text-[#14b8a6] font-bold">@{process.env.NEXT_PUBLIC_BOT_USERNAME}</p>
          <p className="mt-2 text-slate-500 text-sm font-medium">SuperDice · USDT TRC-20</p>
        </div>
        <style jsx global>{`
          .ld-root {
            background: #070b12;
            position: relative;
            overflow: hidden;
          }
          .ld-bg {
            background:
              radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
              linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="ld-root flex justify-center items-center h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 ld-bg" />
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-[#0d9488]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-16 w-72 h-72 rounded-full bg-[#f59e0b]/10 blur-3xl" />

      {/* Floating pips */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {[...Array(10)].map((_, i) => (
          <div
            key={i}
            className="absolute w-2 h-2 rounded-full bg-[#14b8a6]/35 ld-float"
            style={{
              left: `${10 + ((i * 8) % 80)}%`,
              top: `${12 + ((i * 11) % 70)}%`,
              animationDelay: `${i * 0.3}s`,
              animationDuration: `${3 + (i % 4)}s`,
            }}
          />
        ))}
      </div>

      <div className="w-full max-w-xl text-white flex flex-col items-center relative z-10 px-6">
        <div className="flex items-center gap-2 mb-6">
          <span className="text-[10px] tracking-[0.35em] font-extrabold text-slate-500">
            SUPERDICE
          </span>
          <span className="ld-chip-red">TRC-20</span>
        </div>

        <div className="relative mb-8">
          <div className="absolute inset-0 rounded-full bg-[#14b8a6]/20 blur-2xl scale-125 ld-glow" />
          <div className="w-36 h-36 relative ld-logo">
            <Image
              src={usdtTrc20}
              alt="USDT TRC-20"
              fill
              className="object-contain drop-shadow-[0_12px_28px_rgba(20,184,166,0.4)]"
              priority
            />
          </div>
        </div>

        <h1 className="text-4xl font-black mb-2 text-center leading-none tracking-tight text-white">
          SuperDice
        </h1>
        <p className="text-[10px] tracking-[0.28em] uppercase text-[#14b8a6] font-bold mb-8">
          Hit six · bank USDT
        </p>

        <div className="ld-card w-72 max-w-full">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold">
              Loading
            </span>
            <span className="text-sm font-black text-[#f59e0b] tabular-nums">
              {Math.min(100, Math.floor(loadingProgress))}%
            </span>
          </div>
          <div className="ld-track">
            <div
              className="ld-fill"
              style={{
                width: `${loadingProgress}%`,
                transition: 'width 0.3s ease-out',
              }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-6">
          <span className="w-2.5 h-2.5 rounded-full bg-[#f59e0b] ld-dot" style={{ animationDelay: '0s' }} />
          <span className="w-2.5 h-2.5 rounded-full bg-[#14b8a6] ld-dot" style={{ animationDelay: '0.15s' }} />
          <span className="w-2.5 h-2.5 rounded-full bg-[#5eead4] ld-dot" style={{ animationDelay: '0.3s' }} />
        </div>
      </div>

      <style jsx global>{`
        .ld-root {
          background: #070b12;
          position: relative;
        }
        .ld-bg {
          background:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
            linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
        }
        .ld-chip-red {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          padding: 3px 8px;
          border-radius: 999px;
          color: #fda4af;
          background: rgba(244, 63, 94, 0.15);
          border: 1px solid rgba(244, 63, 94, 0.35);
        }
        .ld-card {
          padding: 14px 16px;
          border-radius: 16px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(15, 23, 42, 0.7));
          border: 1px solid rgba(148, 163, 184, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .ld-track {
          height: 8px;
          border-radius: 999px;
          background: rgba(30, 41, 59, 0.9);
          overflow: hidden;
        }
        .ld-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #f59e0b, #14b8a6, #5eead4, #14b8a6);
          background-size: 200% 100%;
          animation: ldSheen 1.6s linear infinite;
        }
        @keyframes ldSheen {
          0% {
            background-position: 0% 50%;
          }
          100% {
            background-position: 200% 50%;
          }
        }
        @keyframes ldLogoFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-12px);
          }
        }
        .ld-logo {
          animation: ldLogoFloat 2s ease-in-out infinite;
        }
        @keyframes ldGlow {
          0%,
          100% {
            opacity: 0.45;
            transform: scale(1.15);
          }
          50% {
            opacity: 0.85;
            transform: scale(1.3);
          }
        }
        .ld-glow {
          animation: ldGlow 2s ease-in-out infinite;
        }
        @keyframes ldFloat {
          0%,
          100% {
            transform: translateY(0);
            opacity: 0.25;
          }
          50% {
            transform: translateY(-16px);
            opacity: 0.65;
          }
        }
        .ld-float {
          animation-name: ldFloat;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }
        @keyframes ldDot {
          0%,
          80%,
          100% {
            transform: scale(0.6);
            opacity: 0.45;
          }
          40% {
            transform: scale(1.15);
            opacity: 1;
          }
        }
        .ld-dot {
          animation: ldDot 1.2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}
