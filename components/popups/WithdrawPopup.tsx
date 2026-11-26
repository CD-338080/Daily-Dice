'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { formatNumber, triggerHapticFeedback } from '@/utils/ui';
import { useGameStore } from '@/utils/game-mechanics';
import { useToast } from '@/contexts/ToastContext';
import { usdtTrc20 } from '@/images';

interface WithdrawPopupProps {
  onClose: () => void;
  balance: number;
  minimumWithdraw: number;
}

const WithdrawPopup: React.FC<WithdrawPopupProps> = ({ onClose, balance }) => {
  const { userTelegramInitData, setPointsBalance, setPoints } = useGameStore();
  const showToast = useToast();

  const [referralCount, setReferralCount] = useState(0);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPayWarning, setShowPayWarning] = useState(false);

  const [withdrawStep, setWithdrawStep] = useState(0);
  const [userWalletAddress, setUserWalletAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState(balance.toString());
  const [feeType, setFeeType] = useState('trx');

  const payoutDay = new Date().toISOString().split('T')[0];
  const payoutDayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const MINIMUM_WITHDRAW = 99;
  const MINIMUM_REFERRAL = 10;
  const MIN_DEPOSIT_USDT = 9;
  const MIN_DEPOSIT_TRX = 30;
  const WALLET_ADDRESS = 'TNPmsREaaB8ZWQbWbx9cSUxGELqLew3xkv';

  const minFee = feeType === 'pyusd' ? MIN_DEPOSIT_USDT : MIN_DEPOSIT_TRX;
  const feeLabel = feeType === 'pyusd' ? 'USDT' : 'TRX';
  const canConfirmPay = !isProcessing;

  const fetchReferralData = useCallback(async () => {
    if (!userTelegramInitData) return;

    try {
      if (!isInitialLoading) setIsRefreshing(true);

      const response = await fetch(
        `/api/user/referrals?initData=${encodeURIComponent(userTelegramInitData)}`,
        { method: 'GET', headers: { 'Content-Type': 'application/json' } }
      );

      if (!response.ok) throw new Error('Failed to fetch referrals');

      const data = await response.json();
      setReferralCount(data.referralCount || 0);
    } catch (error) {
      console.error('Error fetching referrals:', error);
      showToast('Error fetching referrals. Please try again later.', 'error');
    } finally {
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }
  }, [userTelegramInitData, showToast, isInitialLoading]);

  useEffect(() => {
    fetchReferralData();
    const interval = setInterval(fetchReferralData, 5000);
    return () => clearInterval(interval);
  }, [fetchReferralData]);

  const hasMetRequirements = referralCount >= MINIMUM_REFERRAL && balance >= MINIMUM_WITHDRAW;

  const handleClose = useCallback(() => {
    triggerHapticFeedback(window);
    onClose();
  }, [onClose]);

  const handleCopyAddress = () => {
    triggerHapticFeedback(window);
    navigator.clipboard.writeText(WALLET_ADDRESS);
    showToast('Address copied to clipboard!', 'success');
  };

  const executeWithdraw = async () => {
    triggerHapticFeedback(window, 'heavy');
    setIsProcessing(true);
    setShowPayWarning(false);

    try {
      if (!userTelegramInitData) {
        throw new Error('Missing Telegram session');
      }

      const response = await fetch('/api/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          initData: userTelegramInitData,
          amount: Number(withdrawAmount) || balance,
          walletAddress: userWalletAddress,
          payoutDay,
          feeType,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || 'Failed to clear funds');
      }

      // Clear local + DB balances
      setPointsBalance(0);
      setPoints(0);

      showToast('Funds cleared. Withdrawal submitted for processing.', 'success');
      onClose();
    } catch (error) {
      console.error('Withdrawal error:', error);
      showToast('Could not clear funds. Please try again.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaidClick = () => {
    if (!canConfirmPay) return;
    triggerHapticFeedback(window);
    setShowPayWarning(true);
  };

  const nextStep = () => {
    triggerHapticFeedback(window);
    setWithdrawStep((prev) => prev + 1);
  };

  const isValidTronAddress = (address: string) =>
    address.startsWith('T') && address.length === 34;

  if (isInitialLoading) {
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="relative w-12 h-12 animate-pulse">
          <Image src={usdtTrc20} alt="Loading" fill className="object-contain" />
        </div>
      </div>
    );
  }

  const StepHeader = ({ title, step }: { title: string; step: string }) => (
    <div className="w-full mb-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] tracking-[0.28em] uppercase font-bold text-slate-500">
          SuperDice cashout
        </span>
        <span className="text-[9px] px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 font-bold">
          TRC-20
        </span>
      </div>
      <h3 className="text-2xl font-black text-white tracking-tight">{title}</h3>
      <p className="text-xs text-[#14b8a6] font-bold uppercase tracking-[0.18em] mt-1">{step}</p>
    </div>
  );

  const renderWalletAddressStep = () => (
    <div className="flex flex-col">
      <StepHeader title="Destination wallet" step="Step 1 of 3" />
      <div className="wd-card mb-5">
        <p className="text-sm text-slate-400 font-medium mb-3">
          Enter the TRON address that will receive your USDT.
        </p>
        <div className="wd-input">
          <input
            type="text"
            className="flex-1 min-w-0 bg-transparent text-white outline-none font-mono text-sm placeholder:text-slate-600"
            placeholder="T…"
            value={userWalletAddress}
            onChange={(e) => setUserWalletAddress(e.target.value)}
          />
        </div>
      </div>
      <button
        onClick={nextStep}
        disabled={!isValidTronAddress(userWalletAddress)}
        className={isValidTronAddress(userWalletAddress) ? 'wd-btn' : 'wd-btn-off'}
      >
        Continue
      </button>
    </div>
  );

  const renderAmountStep = () => (
    <div className="flex flex-col">
      <StepHeader title="Amount" step="Step 2 of 3" />
      <div className="wd-card mb-4">
        <div className="wd-input mb-2">
          <input
            type="number"
            className="flex-1 min-w-0 bg-transparent text-white outline-none text-2xl font-black tabular-nums placeholder:text-slate-600"
            placeholder="0"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            min={MINIMUM_WITHDRAW}
            max={balance}
          />
          <span className="text-[#14b8a6] font-bold shrink-0">USDT</span>
        </div>
        <div className="flex justify-between text-xs text-slate-500 font-medium">
          <span>Min {MINIMUM_WITHDRAW}</span>
          <span>Max {formatNumber(balance)}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <button type="button" onClick={() => setWithdrawAmount(MINIMUM_WITHDRAW.toString())} className="wd-mini">
            Min
          </button>
          <button type="button" onClick={() => setWithdrawAmount(Math.floor(balance * 0.5).toString())} className="wd-mini">
            Half
          </button>
          <button type="button" onClick={() => setWithdrawAmount(balance.toString())} className="wd-mini wd-mini-on">
            Max
          </button>
        </div>
      </div>
      <div className="wd-card mb-4">
        <p className="text-xs text-slate-500 font-medium mb-1">Payout date</p>
        <p className="text-sm text-[#14b8a6] font-bold">{payoutDayLabel}</p>
      </div>
      <button
        onClick={nextStep}
        disabled={!withdrawAmount || Number(withdrawAmount) < MINIMUM_WITHDRAW || Number(withdrawAmount) > balance}
        className={
          withdrawAmount && Number(withdrawAmount) >= MINIMUM_WITHDRAW && Number(withdrawAmount) <= balance
            ? 'wd-btn'
            : 'wd-btn-off'
        }
      >
        Continue
      </button>
    </div>
  );

  const renderActivationStep = () => (
    <div className="flex flex-col">
      <StepHeader title="Network fee" step="Step 3 of 3" />

      <div className="wd-card mb-4">
        <p className="text-sm text-slate-400 font-medium mb-2">
          Pay the required network fee to process your cashout on the TRON blockchain.
        </p>
        <p className="text-xs text-[#14b8a6] font-semibold leading-relaxed mb-3 rounded-xl border border-[#14b8a6]/25 bg-[#14b8a6]/10 px-3 py-2">
          This fee covers on-chain TRC-20 network costs. It is <span className="text-white">not</span> a SuperDice app charge — it is required by the blockchain to settle your transfer.
        </p>

        <div className="flex gap-2 mb-3">
          <button
            type="button"
            onClick={() => setFeeType('trx')}
            className={`relative flex-1 py-3 rounded-xl text-sm font-bold overflow-hidden ${
              feeType === 'trx'
                ? 'bg-gradient-to-r from-[#f59e0b] to-[#14b8a6] text-[#042f2e] ring-2 ring-[#fbbf24]/50'
                : 'bg-slate-900/80 text-slate-400 border border-white/10'
            }`}
          >
            <span className="absolute -top-0 right-0 text-[8px] px-1.5 py-0.5 rounded-bl-lg bg-[#f59e0b] text-[#042f2e] font-black tracking-wide">
              BEST
            </span>
            TRX
          </button>
          <button
            type="button"
            onClick={() => setFeeType('pyusd')}
            className={`flex-1 py-3 rounded-xl text-sm font-bold ${
              feeType === 'pyusd'
                ? 'bg-gradient-to-r from-[#f59e0b] to-[#14b8a6] text-[#042f2e]'
                : 'bg-slate-900/80 text-slate-400 border border-white/10'
            }`}
          >
            USDT
          </button>
        </div>

        {feeType === 'trx' ? (
          <div className="mb-4 rounded-xl border border-[#f59e0b]/35 bg-gradient-to-r from-[#f59e0b]/15 to-[#14b8a6]/10 px-3 py-2.5 space-y-1">
            <p className="text-[11px] font-black uppercase tracking-[0.14em] text-[#fbbf24]">
              Recommended · Pay with TRX
            </p>
            <p className="text-xs text-slate-200 font-medium leading-relaxed">
              Faster native TRON settlement, lower friction, and the preferred network fee for SuperDice cashouts.
              Send <span className="text-[#fbbf24] font-bold">{MIN_DEPOSIT_TRX} TRX</span> to unlock your USDT payout.
            </p>
          </div>
        ) : (
          <div className="mb-4 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5">
            <p className="text-xs text-slate-400 font-medium leading-relaxed">
              USDT fee also works. Prefer <span className="text-[#fbbf24] font-bold">TRX</span> for a smoother on-chain confirm.
            </p>
          </div>
        )}

        <div className="flex justify-between text-sm mb-1">
          <span className="text-slate-500 font-medium">Network fee</span>
          <span className="text-[#f59e0b] font-bold">
            {minFee} {feeLabel}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500 font-medium">Network</span>
          <span className="text-[#14b8a6] font-bold">
            {feeType === 'trx' ? 'TRON · native TRX' : 'TRON · USDT TRC-20'}
          </span>
        </div>
      </div>

      <div className="mb-4 rounded-2xl border border-[#14b8a6]/30 bg-[#14b8a6]/10 p-3">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#5eead4] font-bold text-center mb-2">
          Blockchain fee address
        </p>
        <button
          type="button"
          className="w-full bg-slate-950/70 hover:bg-slate-950 border border-white/10 p-3 rounded-xl text-xs break-all text-center text-white font-mono"
          onClick={handleCopyAddress}
        >
          {WALLET_ADDRESS}
        </button>
        <p className="text-xs text-[#14b8a6] text-center mt-2 font-medium">Tap to copy</p>
      </div>

      <div className="wd-card mb-4">
        <p className="text-xs text-slate-500 font-medium mb-1">Payout destination</p>
        <p className="text-[#5eead4] text-xs break-all font-mono font-bold">{userWalletAddress}</p>
      </div>

      <button
        type="button"
        onClick={handlePaidClick}
        disabled={!canConfirmPay}
        className={canConfirmPay ? 'wd-btn' : 'wd-btn-off'}
      >
        {isProcessing ? 'Processing…' : 'I Have Paid Fee'}
      </button>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !showPayWarning) handleClose();
      }}
    >
      <div
        className="relative w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto no-scrollbar rounded-[28px] border border-white/10 bg-gradient-to-b from-[#0f172a] to-[#070b12] p-5 shadow-[0_0_60px_rgba(20,184,166,0.12)]"
        style={{ WebkitOverflowScrolling: 'touch', overscrollBehavior: 'contain', touchAction: 'pan-y' }}
      >
        <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-[radial-gradient(ellipse_at_top,rgba(20,184,166,0.14),transparent_55%)]" />

        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-xl bg-slate-900/80 border border-white/10 text-slate-400 hover:text-white text-2xl flex items-center justify-center"
        >
          &times;
        </button>

        {isRefreshing && (
          <div className="absolute top-5 left-5 z-10">
            <div className="w-4 h-4 rounded-full border-2 border-[#14b8a6] border-t-transparent animate-spin" />
          </div>
        )}

        <div className="relative z-[1]">
          {!hasMetRequirements ? (
            <div className="flex flex-col">
              <StepHeader title="Requirements" step="Not unlocked yet" />

              <div className="wd-card mb-3">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-400 text-sm font-medium">Balance</span>
                  <span className="text-[#f59e0b] font-bold">{MINIMUM_WITHDRAW} USDT</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#14b8a6]"
                    style={{ width: `${Math.min((balance / MINIMUM_WITHDRAW) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2 font-medium">Current: {formatNumber(balance)} USDT</p>
              </div>

              <div className="wd-card mb-4">
                <div className="flex justify-between mb-2">
                  <span className="text-slate-400 text-sm font-medium">Referrals</span>
                  <span className="text-[#14b8a6] font-bold">{MINIMUM_REFERRAL}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#f59e0b] to-[#14b8a6]"
                    style={{ width: `${Math.min((referralCount / MINIMUM_REFERRAL) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-2 font-medium">
                  Current: {referralCount}/{MINIMUM_REFERRAL}
                </p>
              </div>

              <button onClick={handleClose} className="wd-btn">
                OK
              </button>
            </div>
          ) : (
            <>
              {withdrawStep === 0 && renderWalletAddressStep()}
              {withdrawStep === 1 && renderAmountStep()}
              {withdrawStep === 2 && renderActivationStep()}
            </>
          )}
        </div>
      </div>

      {/* Warning confirmation before clearing funds */}
      {showPayWarning && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto no-scrollbar rounded-3xl border border-rose-500/40 bg-[#0f172a] p-5 shadow-[0_0_40px_rgba(244,63,94,0.25)]">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mb-4 mx-auto">
              <svg className="w-7 h-7 text-rose-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" />
              </svg>
            </div>
            <h4 className="text-xl font-black text-center text-white mb-2">Confirm payment?</h4>
            <p className="text-sm text-slate-300 text-center font-medium leading-relaxed mb-3">
              If you press <span className="text-white font-bold">Confirm</span> and you have{' '}
              <span className="text-rose-300 font-bold">not actually paid</span> the fee, your current
              funds may be <span className="text-rose-300 font-bold">removed</span> from your balance.
            </p>

            <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 mb-4 space-y-2.5">
              <p className="text-[10px] uppercase tracking-[0.2em] text-slate-500 font-bold text-center">
                Fee & withdrawal terms
              </p>
              <p className="text-xs text-slate-300 font-medium leading-relaxed text-center rounded-xl border border-[#14b8a6]/20 bg-[#14b8a6]/10 px-3 py-2">
                The fee is a <span className="text-[#5eead4] font-bold">blockchain network cost</span> on TRON (TRC-20) to settle your payout. It is{' '}
                <span className="text-white font-bold">not</span> paid to the SuperDice app.
              </p>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">Network fee</span>
                <span className="text-[#f59e0b] font-bold text-right">
                  {minFee} {feeLabel}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">Withdraw amount</span>
                <span className="text-white font-bold text-right">
                  {formatNumber(Number(withdrawAmount) || balance)} USDT
                </span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">Network</span>
                <span className="text-[#14b8a6] font-bold text-right">TRON · TRC-20</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">On-chain confirm</span>
                <span className="text-slate-200 font-bold text-right">5–10 min</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">Payout processing</span>
                <span className="text-slate-200 font-bold text-right">~15 min</span>
              </div>
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500 font-medium">Payout date</span>
                <span className="text-slate-200 font-bold text-right">{payoutDayLabel}</span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium leading-relaxed pt-1 border-t border-white/10">
                Only TRC-20 transfers on TRON are accepted. Wrong network or unpaid blockchain fees can delay or
                cancel your withdrawal and may clear your in-app balance.
              </p>
            </div>

            <p className="text-xs text-slate-500 text-center font-medium mb-5">
              Only continue if you already sent {minFee} {feeLabel}
              {feeType === 'trx' ? ' (native TRON)' : ' (TRC-20)'} as the network fee.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback(window);
                  setShowPayWarning(false);
                }}
                className="flex-1 py-3.5 rounded-xl font-bold uppercase tracking-wider text-sm bg-slate-800 text-slate-200 border border-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeWithdraw}
                disabled={isProcessing}
                className="flex-1 py-3.5 rounded-xl font-bold uppercase tracking-wider text-sm bg-gradient-to-r from-rose-500 to-rose-600 text-white"
              >
                {isProcessing ? '…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        .wd-card {
          width: 100%;
          padding: 16px;
          border-radius: 18px;
          background: rgba(15, 23, 42, 0.75);
          border: 1px solid rgba(148, 163, 184, 0.12);
        }
        .wd-input {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(2, 6, 23, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.14);
        }
        .wd-btn {
          width: 100%;
          padding: 14px 16px;
          border-radius: 14px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          font-size: 13px;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24, #f59e0b 40%, #14b8a6);
          box-shadow: 0 10px 28px rgba(245, 158, 11, 0.25);
        }
        .wd-btn:active {
          transform: scale(0.98);
        }
        .wd-btn-off {
          width: 100%;
          padding: 14px 16px;
          border-radius: 14px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.12em;
          font-size: 13px;
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.5);
          cursor: not-allowed;
        }
        .wd-mini {
          padding: 8px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: #e2e8f0;
          background: rgba(30, 41, 59, 0.9);
          border: 1px solid rgba(148, 163, 184, 0.12);
        }
        .wd-mini-on {
          color: #042f2e;
          background: linear-gradient(135deg, #f59e0b, #14b8a6);
          border: none;
        }
      `}</style>
    </div>
  );
};

export default WithdrawPopup;
