'use client'

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { usdtTrc20 } from '@/images';
import { useGameStore } from '@/utils/game-mechanics';
import TopInfoSection from '@/components/TopInfoSection';
import { LEVELS } from '@/utils/consts';
import { triggerHapticFeedback, triggerHapticNotification } from '@/utils/ui';
import { playSfx } from '@/utils/sfx';
import {
  DAILY_CLAIM_REWARD,
  formatCountdown,
  msUntilNextUtcMidnight,
} from '@/utils/daily-claim';
import { useToast } from '@/contexts/ToastContext';

interface GameProps {
  currentView: string;
  setCurrentView: (view: string) => void;
}

const DICE_DOTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[30, 30], [50, 50], [70, 70]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[30, 30], [70, 30], [50, 50], [30, 70], [70, 70]],
  6: [[30, 30], [70, 30], [30, 50], [70, 50], [30, 70], [70, 70]],
};

function FaceDots({ value, win }: { value: number; win?: boolean }) {
  const dots = DICE_DOTS[value] ?? DICE_DOTS[1];
  return (
    <>
      {dots.map(([x, y], i) => (
        <span
          key={i}
          className={`sd-dot ${win ? 'sd-dot-win' : ''}`}
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      ))}
    </>
  );
}

function WinParticles({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="sd-particles" aria-hidden>
      {Array.from({ length: 18 }).map((_, i) => (
        <span
          key={i}
          className="sd-particle"
          style={{
            ['--a' as string]: `${(i / 18) * 360}deg`,
            ['--d' as string]: `${48 + (i % 5) * 14}px`,
            ['--delay' as string]: `${(i % 6) * 0.03}s`,
            background: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#14b8a6' : '#5eead4',
          }}
        />
      ))}
    </div>
  );
}

/** Fixed isometric layout: front shows result; opposites always sum to 7 */
const SIDE_MAP: Record<number, { top: number; right: number }> = {
  1: { top: 2, right: 3 },
  2: { top: 6, right: 3 },
  3: { top: 6, right: 5 },
  4: { top: 6, right: 2 },
  5: { top: 6, right: 4 },
  6: { top: 2, right: 3 },
};

function Dice3D({
  value,
  rolling,
  win,
}: {
  value: number;
  rolling: boolean;
  win: boolean;
}) {
  const front = value;
  const { top, right } = SIDE_MAP[value] ?? SIDE_MAP[6];
  const back = 7 - front;
  const bottom = 7 - top;
  const left = 7 - right;

  return (
    <div className={`sd-dice-scene ${rolling ? 'sd-dice-spin' : ''} ${win ? 'sd-dice-hit' : ''}`}>
      <WinParticles active={win && !rolling} />
      <div className={`sd-dice-scale ${win && !rolling ? 'sd-dice-scale-win' : ''}`}>
        <div className={`sd-dice-cube ${win && !rolling ? 'sd-dice-cube-win' : ''}`}>
          <div className={`sd-face sd-face-front ${win && !rolling ? 'sd-face-win' : ''}`}>
            <FaceDots value={front} win={win && !rolling} />
          </div>
          <div className="sd-face sd-face-back">
            <FaceDots value={back} />
          </div>
          <div className="sd-face sd-face-top">
            <FaceDots value={top} />
          </div>
          <div className="sd-face sd-face-bottom">
            <FaceDots value={bottom} />
          </div>
          <div className="sd-face sd-face-right">
            <FaceDots value={right} />
          </div>
          <div className="sd-face sd-face-left">
            <FaceDots value={left} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Game({ setCurrentView }: GameProps) {
  const showToast = useToast();
  const [diceValue, setDiceValue] = useState(6);
  const [isRolling, setIsRolling] = useState(false);
  const [streak, setStreak] = useState(0);
  const [totalRolls, setTotalRolls] = useState(0);
  const [totalWins, setTotalWins] = useState(0);
  const [lastMessage, setLastMessage] = useState('');
  const [showJackpot, setShowJackpot] = useState(false);
  const [flash, setFlash] = useState(false);
  const [claimedToday, setClaimedToday] = useState(true);
  const [isClaiming, setIsClaiming] = useState(false);
  const [claimCountdown, setClaimCountdown] = useState(
    formatCountdown(msUntilNextUtcMidnight())
  );
  const rollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hapticTickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const {
    points,
    pointsBalance,
    pointsPerClick,
    energy,
    maxEnergy,
    gameLevelIndex,
    diceRollTriggered,
    userTelegramInitData,
    setPoints,
    setPointsBalance,
  } = useGameStore();

  const handleViewChange = (view: string) => {
    if (typeof setCurrentView === 'function') {
      triggerHapticFeedback(window);
      setCurrentView(view);
    }
  };

  const showMessage = useCallback((msg: string, duration = 2000) => {
    if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
    setLastMessage(msg);
    messageTimeoutRef.current = setTimeout(() => setLastMessage(''), duration);
  }, []);

  useEffect(() => {
    const loadClaim = async () => {
      if (!userTelegramInitData) return;
      try {
        const res = await fetch(
          `/api/daily-claim?initData=${encodeURIComponent(userTelegramInitData)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        setClaimedToday(!!data.claimedToday);
      } catch (e) {
        console.error('Failed to load daily claim', e);
      }
    };
    loadClaim();
  }, [userTelegramInitData]);

  useEffect(() => {
    const id = setInterval(() => {
      setClaimCountdown(formatCountdown(msUntilNextUtcMidnight()));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
      if (messageTimeoutRef.current) clearTimeout(messageTimeoutRef.current);
      if (hapticTickRef.current) clearInterval(hapticTickRef.current);
    };
  }, []);

  const handleDailyClaim = async () => {
    if (claimedToday || isClaiming || !userTelegramInitData) return;
    setIsClaiming(true);
    triggerHapticFeedback(window, 'medium');
    try {
      const res = await fetch('/api/daily-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: userTelegramInitData }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) setClaimedToday(true);
        showToast(data.error || 'Already claimed today', 'error');
        return;
      }
      setClaimedToday(true);
      if (typeof data.points === 'number') setPoints(data.points);
      if (typeof data.pointsBalance === 'number') setPointsBalance(data.pointsBalance);
      playSfx('claim');
      triggerHapticNotification('success');
      showToast(`+${data.reward ?? DAILY_CLAIM_REWARD} USDT daily bonus!`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Failed to claim daily reward', 'error');
    } finally {
      setIsClaiming(false);
    }
  };

  const handleRoll = () => {
    if (isRolling || energy < pointsPerClick) return;

    setIsRolling(true);
    setShowJackpot(false);
    setFlash(false);
    playSfx('roll');
    triggerHapticFeedback(window, 'medium');

    if (hapticTickRef.current) clearInterval(hapticTickRef.current);
    hapticTickRef.current = setInterval(() => {
      triggerHapticFeedback(window, 'light');
      playSfx('roll');
    }, 160);

    rollIntervalRef.current = setInterval(() => {
      setDiceValue(Math.floor(Math.random() * 6) + 1);
    }, 80);

    setTimeout(() => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
      if (hapticTickRef.current) clearInterval(hapticTickRef.current);

      const result = Math.floor(Math.random() * 6) + 1;
      const isWin = result === 6;

      setDiceValue(result);
      setTotalRolls((r) => r + 1);
      diceRollTriggered(isWin);

      if (isWin) {
        setTotalWins((w) => w + 1);
        setStreak((s) => s + 1);
        setShowJackpot(true);
        setFlash(true);
        playSfx('win');
        triggerHapticNotification('success');
        triggerHapticFeedback(window, 'heavy');
        showMessage(`+${pointsPerClick} USDT landed`, 2500);
        setTimeout(() => setFlash(false), 700);
      } else {
        setStreak(0);
        playSfx('land');
        triggerHapticFeedback(window, 'light');
        if (result === 5) {
          showMessage('Almost — need a 6', 1500);
        } else {
          showMessage(`Got ${result}. Aim for 6`, 1200);
        }
      }

      setIsRolling(false);
    }, 1100);
  };

  const calculateProgress = () => {
    if (gameLevelIndex >= LEVELS.length - 1) return 100;
    const currentLevelMin = LEVELS[gameLevelIndex].minPoints;
    const nextLevelMin = LEVELS[gameLevelIndex + 1].minPoints;
    return Math.min(((points - currentLevelMin) / (nextLevelMin - currentLevelMin)) * 100, 100);
  };

  const energyPct = maxEnergy > 0 ? Math.min(100, (energy / maxEnergy) * 100) : 0;
  const winRate = totalRolls > 0 ? Math.round((totalWins / totalRolls) * 100) : 0;
  const canRoll = !isRolling && energy >= pointsPerClick;

  return (
    <div className="sd-root flex justify-center min-h-screen">
      <div className="w-full max-w-xl h-screen flex flex-col text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 sd-bg" />
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-[#0d9488]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-24 -right-16 w-64 h-64 rounded-full bg-[#f59e0b]/10 blur-3xl" />
        {flash && <div className="pointer-events-none absolute inset-0 sd-flash z-20" />}

        <div className="relative z-10">
          <TopInfoSection isGamePage={true} setCurrentView={setCurrentView} />
        </div>

        <div className="relative z-10 flex-grow overflow-y-auto no-scrollbar pb-28 px-4">
          <div className="mt-3 sd-balance">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-11 h-11 shrink-0">
                <Image src={usdtTrc20} alt="USDT" fill className="object-contain" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.28em] text-[#94a3b8] font-semibold">
                  Balance
                </p>
                <p
                  className="text-3xl font-black tabular-nums leading-none truncate"
                  suppressHydrationWarning
                >
                  {Math.floor(pointsBalance).toLocaleString()}
                  <span className="ml-2 text-sm font-bold text-[#14b8a6]">USDT</span>
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="sd-chip-red">TRC-20</span>
              <span className="text-[10px] text-[#64748b] font-medium">
                Lv {gameLevelIndex + 1}/{LEVELS.length}
              </span>
            </div>
          </div>

          {/* Daily check-in */}
          <div className="mt-3 sd-daily">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#f59e0b] font-bold">
                Daily check-in
              </p>
              <p className="text-sm font-bold text-white mt-0.5">
                +{DAILY_CLAIM_REWARD} USDT{' '}
                <span className="text-slate-500 font-medium">· free claim</span>
              </p>
              {claimedToday && (
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  Next in {claimCountdown}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleDailyClaim}
              disabled={claimedToday || isClaiming}
              className={claimedToday || isClaiming ? 'sd-daily-btn-off' : 'sd-daily-btn'}
            >
              {isClaiming ? '…' : claimedToday ? 'Claimed' : 'Claim'}
            </button>
          </div>

          <div className="mt-4 sd-mission">
            <div className="sd-mission-num">6</div>
            <div>
              <p className="text-sm font-bold text-white">Hit six · bank USDT</p>
              <p className="text-xs text-[#94a3b8] font-medium mt-0.5">
                Costs {pointsPerClick} energy · Pays {pointsPerClick} USDT
              </p>
            </div>
          </div>

          <div className="mt-5 sd-table">
            <div className="sd-table-rim" />
            <div className="relative flex flex-col items-center py-8 px-4">
              {showJackpot && !isRolling && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 sd-win-banner z-10">
                  SIX · PAYOUT
                </div>
              )}

              <Dice3D
                value={diceValue}
                rolling={isRolling}
                win={diceValue === 6 && !isRolling && showJackpot}
              />

              <p className="mt-6 h-5 text-sm font-semibold text-[#14b8a6] tracking-wide">
                {lastMessage || (isRolling ? 'Rolling…' : ' ')}
              </p>

              <button
                id="roll-btn"
                onClick={handleRoll}
                disabled={!canRoll}
                className={`mt-3 sd-roll-btn ${canRoll ? 'sd-roll-btn-on' : 'sd-roll-btn-off'}`}
              >
                {isRolling ? 'SPINNING' : energy < pointsPerClick ? 'NO ENERGY' : 'THROW'}
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="sd-stat">
              <span className="sd-stat-label">Streak</span>
              <span className="sd-stat-value text-[#f59e0b]">{streak || '0'}</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Throws</span>
              <span className="sd-stat-value">{totalRolls}</span>
            </div>
            <div className="sd-stat">
              <span className="sd-stat-label">Hit %</span>
              <span className="sd-stat-value text-[#14b8a6]">{winRate}%</span>
            </div>
          </div>

          <div className="mt-4 sd-control-row">
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-end mb-1.5">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#94a3b8] font-bold">
                  Energy
                </span>
                <span className="text-xs font-bold tabular-nums text-white">
                  {energy}
                  <span className="text-[#64748b]">/{maxEnergy}</span>
                </span>
              </div>
              <div className="sd-energy-track">
                <div className="sd-energy-fill" style={{ width: `${energyPct}%` }} />
              </div>
            </div>
            <button type="button" onClick={() => handleViewChange('boost')} className="sd-boost-btn">
              BOOST
            </button>
          </div>

          <div className="mt-3 mb-2">
            <div className="flex justify-between text-[10px] text-[#64748b] font-semibold mb-1">
              <span className="truncate max-w-[60%]">{LEVELS[gameLevelIndex].name}</span>
              <span>{Math.round(calculateProgress())}%</span>
            </div>
            <div className="sd-level-track">
              <div className="sd-level-fill" style={{ width: `${calculateProgress()}%` }} />
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        .sd-root {
          background: #070b12;
        }
        .sd-bg {
          background:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
            linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
        }
        .sd-flash {
          background: radial-gradient(circle at 50% 40%, rgba(20, 184, 166, 0.35), transparent 55%);
          animation: sdFlash 0.7s ease-out forwards;
        }
        @keyframes sdFlash {
          0% {
            opacity: 1;
          }
          100% {
            opacity: 0;
          }
        }
        .sd-balance {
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
        .sd-chip-red {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          padding: 3px 8px;
          border-radius: 999px;
          color: #fda4af;
          background: rgba(244, 63, 94, 0.15);
          border: 1px solid rgba(244, 63, 94, 0.35);
        }
        .sd-daily {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 16px;
          background: rgba(245, 158, 11, 0.08);
          border: 1px solid rgba(245, 158, 11, 0.25);
        }
        .sd-daily-btn {
          flex-shrink: 0;
          padding: 10px 16px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24, #f59e0b 50%, #14b8a6);
        }
        .sd-daily-btn:active {
          transform: scale(0.96);
        }
        .sd-daily-btn-off {
          flex-shrink: 0;
          padding: 10px 16px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.5);
          cursor: not-allowed;
        }
        .sd-mission {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 14px;
          border-radius: 16px;
          background: rgba(15, 23, 42, 0.55);
          border: 1px solid rgba(20, 184, 166, 0.2);
        }
        .sd-mission-num {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 22px;
          font-weight: 900;
          color: #042f2e;
          background: linear-gradient(145deg, #5eead4, #14b8a6);
          box-shadow: 0 6px 18px rgba(20, 184, 166, 0.35);
          flex-shrink: 0;
        }
        .sd-table {
          position: relative;
          border-radius: 28px;
          background:
            radial-gradient(ellipse at 50% 30%, rgba(20, 184, 166, 0.08), transparent 55%),
            linear-gradient(160deg, #0f1a14 0%, #0a1410 50%, #0d1b16 100%);
          border: 1px solid rgba(20, 184, 166, 0.22);
          overflow: hidden;
        }
        .sd-table-rim {
          position: absolute;
          inset: 8px;
          border-radius: 22px;
          border: 1px dashed rgba(148, 163, 184, 0.12);
          pointer-events: none;
        }
        .sd-win-banner {
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.28em;
          color: #042f2e;
          background: linear-gradient(90deg, #fbbf24, #f59e0b);
          padding: 6px 14px;
          border-radius: 999px;
          animation: sdPop 0.45s ease-out;
        }
        @keyframes sdPop {
          0% {
            transform: translateX(-50%) scale(0.7);
            opacity: 0;
          }
          100% {
            transform: translateX(-50%) scale(1);
            opacity: 1;
          }
        }
        .sd-dice-scene {
          width: 170px;
          height: 170px;
          perspective: 900px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .sd-dice-scale {
          transform-style: preserve-3d;
        }
        .sd-dice-scale-win {
          animation: sdScaleWin 0.55s ease-out;
        }
        @keyframes sdScaleWin {
          0% { transform: scale(0.9); }
          45% { transform: scale(1.12); }
          100% { transform: scale(1); }
        }
        .sd-dice-cube {
          --sz: 104px;
          --half: 52px;
          width: var(--sz);
          height: var(--sz);
          position: relative;
          transform-style: preserve-3d;
          transform: rotateX(-28deg) rotateY(38deg);
        }
        .sd-face {
          position: absolute;
          width: var(--sz);
          height: var(--sz);
          left: 0;
          top: 0;
          border-radius: 16px;
          background: linear-gradient(145deg, #f8fafc 0%, #e2e8f0 55%, #cbd5e1 100%);
          border: 2px solid rgba(15, 23, 42, 0.14);
          box-shadow:
            inset 0 2px 0 rgba(255, 255, 255, 0.85),
            inset 0 -6px 14px rgba(15, 23, 42, 0.12);
          backface-visibility: hidden;
          -webkit-backface-visibility: hidden;
        }
        .sd-face-front  { transform: rotateY(0deg) translateZ(var(--half)); }
        .sd-face-back   { transform: rotateY(180deg) translateZ(var(--half)); }
        .sd-face-right  { transform: rotateY(90deg) translateZ(var(--half)); }
        .sd-face-left   { transform: rotateY(-90deg) translateZ(var(--half)); }
        .sd-face-top    { transform: rotateX(90deg) translateZ(var(--half)); }
        .sd-face-bottom { transform: rotateX(-90deg) translateZ(var(--half)); }
        .sd-face-win {
          background: linear-gradient(145deg, #5eead4, #0d9488 60%, #115e59) !important;
          border-color: rgba(94, 234, 212, 0.65) !important;
          box-shadow:
            0 0 24px rgba(20, 184, 166, 0.5),
            inset 0 2px 0 rgba(255, 255, 255, 0.25) !important;
        }
        .sd-dice-cube-win {
          box-shadow: 0 0 0 transparent;
        }
        .sd-dot {
          position: absolute;
          width: 15px;
          height: 15px;
          border-radius: 50%;
          transform: translate(-50%, -50%);
          background: #0f172a;
          box-shadow:
            inset 0 1px 2px rgba(255, 255, 255, 0.25),
            0 1px 2px rgba(0, 0, 0, 0.35);
        }
        .sd-dot-win {
          background: #ecfdf5;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
        }
        .sd-dice-spin .sd-dice-cube {
          animation: sdCubeSpin 0.45s linear infinite;
        }
        @keyframes sdCubeSpin {
          0%   { transform: rotateX(-28deg) rotateY(38deg) rotateZ(0deg); }
          25%  { transform: rotateX(40deg) rotateY(150deg) rotateZ(-20deg); }
          50%  { transform: rotateX(-55deg) rotateY(240deg) rotateZ(18deg); }
          75%  { transform: rotateX(25deg) rotateY(330deg) rotateZ(-10deg); }
          100% { transform: rotateX(-28deg) rotateY(398deg) rotateZ(0deg); }
        }
        .sd-dice-hit .sd-dice-cube {
          transform: rotateX(-28deg) rotateY(38deg);
        }
        .sd-particles {
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: 5;
        }
        .sd-particle {
          position: absolute;
          left: 50%;
          top: 50%;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          opacity: 0;
          animation: sdParticle 0.85s ease-out forwards;
          animation-delay: var(--delay);
        }
        @keyframes sdParticle {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) rotate(var(--a)) translateY(0) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) rotate(var(--a)) translateY(calc(var(--d) * -1))
              scale(0.3);
          }
        }
        .sd-roll-btn {
          width: 100%;
          max-width: 240px;
          padding: 16px 20px;
          border-radius: 999px;
          font-size: 15px;
          font-weight: 900;
          letter-spacing: 0.22em;
          transition: transform 0.15s ease, filter 0.15s ease, opacity 0.15s ease;
        }
        .sd-roll-btn:active {
          transform: scale(0.97);
        }
        .sd-roll-btn-on {
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 45%, #14b8a6 100%);
          box-shadow:
            0 10px 28px rgba(245, 158, 11, 0.28),
            0 0 0 1px rgba(255, 255, 255, 0.1) inset;
        }
        .sd-roll-btn-on:hover {
          filter: brightness(1.05);
        }
        .sd-roll-btn-off {
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.5);
          cursor: not-allowed;
        }
        .sd-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 2px;
          padding: 10px 8px;
          border-radius: 14px;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(148, 163, 184, 0.1);
        }
        .sd-stat-label {
          font-size: 10px;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: #64748b;
          font-weight: 700;
        }
        .sd-stat-value {
          font-size: 18px;
          font-weight: 900;
          font-variant-numeric: tabular-nums;
        }
        .sd-control-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 16px;
          background: rgba(15, 23, 42, 0.65);
          border: 1px solid rgba(148, 163, 184, 0.1);
        }
        .sd-energy-track {
          height: 8px;
          border-radius: 999px;
          background: rgba(30, 41, 59, 0.9);
          overflow: hidden;
        }
        .sd-energy-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #0d9488, #5eead4);
          transition: width 0.35s ease;
        }
        .sd-boost-btn {
          flex-shrink: 0;
          padding: 12px 16px;
          border-radius: 12px;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.16em;
          color: #fef3c7;
          background: linear-gradient(135deg, #b45309, #f59e0b);
          box-shadow: 0 6px 16px rgba(245, 158, 11, 0.25);
        }
        .sd-boost-btn:active {
          transform: scale(0.96);
        }
        .sd-level-track {
          height: 4px;
          border-radius: 999px;
          background: rgba(30, 41, 59, 0.9);
          overflow: hidden;
        }
        .sd-level-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #f59e0b, #14b8a6);
          transition: width 0.4s ease;
        }
      `}</style>
    </div>
  );
}
