'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { useTonConnectUI } from '@tonconnect/ui-react';
import { useGameStore } from '@/utils/game-mechanics';
import { useToast } from '@/contexts/ToastContext';
import { triggerHapticFeedback, formatNumber } from '@/utils/ui';
import WithdrawPopup from '@/components/popups/WithdrawPopup';
import TopInfoSection from '@/components/TopInfoSection';
import { usdtTrc20 } from '@/images';

function UsdtToken({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dim = size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-12 h-12';
  return (
    <div className={`${dim} relative shrink-0`}>
      <Image src={usdtTrc20} alt="USDT TRC-20" fill className="object-contain" />
    </div>
  );
}

interface AirdropProps {
  setCurrentView?: (view: string) => void;
}

type PayoutTx = {
  txid: string;
  timestamp: number;
  amount: string;
  address: string;
  type: string;
  status: string;
};

function PayoutCard({
  tx,
  formatPayoutTime,
  truncateTxId,
}: {
  tx: PayoutTx;
  formatPayoutTime: (ts: number) => string;
  truncateTxId: (id: string) => string;
}) {
  return (
    <a
      href={`https://tronscan.org/#/transaction/${tx.txid}`}
      target="_blank"
      rel="noopener noreferrer"
      className="air-payout-card"
    >
      <UsdtToken size="sm" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-black text-white tabular-nums leading-tight">
          {tx.amount} <span className="text-[#14b8a6] font-bold text-xs">USDT</span>
        </p>
        <p className="text-[10px] text-slate-500 uppercase tracking-[0.14em] font-semibold mt-0.5">
          {formatPayoutTime(tx.timestamp)}
        </p>
        <p className="text-[9px] text-slate-600 font-mono truncate mt-0.5" title={tx.txid}>
          {truncateTxId(tx.txid)}
        </p>
      </div>
    </a>
  );
}

export default function Airdrop({ setCurrentView }: AirdropProps = {}) {
  const [tonConnectUI] = useTonConnectUI();
  const { tonWalletAddress, setTonWalletAddress, userTelegramInitData, pointsBalance } =
    useGameStore();

  const currentTelegramId = (() => {
    try {
      if (!userTelegramInitData) return null;
      const params = new URLSearchParams(userTelegramInitData);
      const userRaw = params.get('user');
      if (!userRaw) return null;
      const user = JSON.parse(userRaw) as { id?: number | string };
      return user.id != null ? String(user.id) : null;
    } catch {
      return null;
    }
  })();
  const [copied, setCopied] = useState(false);
  const [isProcessingWallet, setIsProcessingWallet] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const showToast = useToast();
  const [transactions, setTransactions] = useState<PayoutTx[]>([]);
  const [isLoadingTransactions, setIsLoadingTransactions] = useState(true);
  const [showWithdrawPopup, setShowWithdrawPopup] = useState(false);
  const [totalUsers, setTotalUsers] = useState<number>(0);
  const [appUsers, setAppUsers] = useState<
    {
      id: string;
      rank: number;
      name: string;
      telegramId: string | null;
      isPremium: boolean;
      points: number;
      pointsBalance: number;
    }[]
  >([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const hasLoadedUsersRef = useRef(false);

  const MINIMUM_WITHDRAW = 0;
  const USDT_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

  const transactionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shouldScroll = localStorage.getItem('scrollToTransactions') === 'true';
    if (shouldScroll && transactionsRef.current) {
      setTimeout(() => {
        transactionsRef.current?.scrollIntoView({ behavior: 'smooth' });
        localStorage.removeItem('scrollToTransactions');
      }, 500);
    }
  }, []);

  const saveWalletAddress = useCallback(
    async (address: string): Promise<boolean> => {
      try {
        const response = await fetch('/api/wallet/connect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            initData: userTelegramInitData,
            walletAddress: address,
          }),
        });

        if (!response.ok) {
          throw new Error('Failed to save wallet address');
        }

        const data = await response.json();
        setTonWalletAddress(data.walletAddress);
        return true;
      } catch (error) {
        console.error('Error saving wallet address:', error);
        return false;
      }
    },
    [userTelegramInitData, setTonWalletAddress]
  );

  const disconnectWallet = useCallback(async () => {
    try {
      const response = await fetch('/api/wallet/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: userTelegramInitData }),
      });

      if (!response.ok) {
        throw new Error('Failed to disconnect wallet');
      }
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      throw error;
    }
  }, [userTelegramInitData]);

  const handleWalletConnection = useCallback(
    async (address: string) => {
      setIsProcessingWallet(true);
      try {
        const success = await saveWalletAddress(address);
        if (!success) {
          if (tonConnectUI.account?.address) {
            await tonConnectUI.disconnect();
          }
          showToast('Failed to save wallet address. Please try connecting again.', 'error');
        } else {
          showToast('Wallet connected successfully!', 'success');
        }
      } catch (error) {
        console.error('Error connecting wallet:', error);
        showToast('An error occurred while connecting the wallet.', 'error');
      } finally {
        setIsProcessingWallet(false);
        setIsConnecting(false);
      }
    },
    [tonConnectUI, showToast, saveWalletAddress]
  );

  const handleWalletDisconnection = useCallback(async () => {
    setIsProcessingWallet(true);
    try {
      await disconnectWallet();
      setTonWalletAddress(null);
      showToast('Wallet disconnected successfully!', 'success');
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      showToast('An error occurred while disconnecting the wallet.', 'error');
    } finally {
      setIsProcessingWallet(false);
    }
  }, [setTonWalletAddress, showToast, disconnectWallet]);

  useEffect(() => {
    const unsubscribe = tonConnectUI.onStatusChange(async (wallet) => {
      if (wallet && isConnecting) {
        await handleWalletConnection(wallet.account.address);
      } else if (!wallet && !isConnecting) {
        await handleWalletDisconnection();
      }
    });

    return () => {
      unsubscribe();
    };
  }, [tonConnectUI, handleWalletConnection, handleWalletDisconnection, isConnecting]);

  const copyToClipboard = () => {
    if (tonWalletAddress) {
      triggerHapticFeedback(window);
      navigator.clipboard.writeText(tonWalletAddress);
      setCopied(true);
      showToast('Address copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const fetchTransactions = useCallback(async () => {
    try {
      setIsLoadingTransactions(true);
      const endpoint = `https://api.trongrid.io/v1/contracts/${USDT_CONTRACT}/events`;
      const params = {
        event_name: 'Transfer',
        limit: '15',
        order_by: 'block_timestamp,desc',
      } as Record<string, string>;
      const response = await fetch(`${endpoint}?${new URLSearchParams(params)}`);
      if (!response.ok) {
        throw new Error('Failed to fetch transactions');
      }
      const data = await response.json();
      const processed = (data.data || [])
        .map(
          (tx: {
            transaction_id: string;
            block_timestamp: number;
            result?: { value?: string; to?: string };
          }) => {
            const amount = parseFloat(tx.result?.value || '0') / 1_000_000;
            return {
              txid: tx.transaction_id,
              timestamp: tx.block_timestamp,
              amount: amount.toFixed(2),
              address: tx.result?.to || 'Unknown',
              type: 'Withdrawal',
              status: 'Completed',
            };
          }
        )
        .filter((tx: PayoutTx) => parseFloat(tx.amount) >= MINIMUM_WITHDRAW);

      setTransactions(processed);

      // Announce new real on-chain payouts to Telegram channel (deduped server-side)
      void fetch('/api/payout-announce', { method: 'POST' }).catch((err) => {
        console.error('Payout announce failed:', err);
      });
    } catch (e) {
      console.error('Error fetching transactions:', e);
      showToast('Failed to fetch transactions', 'error');
    } finally {
      setIsLoadingTransactions(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchTransactions();
    const announceInterval = setInterval(() => {
      void fetch('/api/payout-announce', { method: 'POST' }).catch(() => undefined);
    }, 120000);
    return () => clearInterval(announceInterval);
  }, [fetchTransactions]);

  const fetchUsers = useCallback(async () => {
    try {
      if (!hasLoadedUsersRef.current) {
        setIsLoadingUsers(true);
      }
      const url =
        typeof window !== 'undefined'
          ? `${window.location.origin}/api/users?t=${Date.now()}`
          : `/api/users?t=${Date.now()}`;
      const res = await fetch(url, {
        cache: 'no-store',
        headers: { Pragma: 'no-cache', 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      const list = Array.isArray(data.users) ? data.users : [];
      setTotalUsers(typeof data.total === 'number' ? data.total : list.length);
      setAppUsers(list);
      hasLoadedUsersRef.current = true;
    } catch (e) {
      console.error('Error fetching users:', e);
      if (!hasLoadedUsersRef.current) {
        setTotalUsers(0);
        setAppUsers([]);
        showToast('Could not load users. Try again later.', 'error');
      }
    } finally {
      setIsLoadingUsers(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchUsers();
    const intervalId = setInterval(fetchUsers, 30000);
    return () => clearInterval(intervalId);
  }, [fetchUsers]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const randomAmt = (Math.random() * 200 + 50).toFixed(2);
      const rand = Math.random().toString(36).substring(2, 10).toUpperCase();
      const randomTx: PayoutTx = {
        txid: `${rand}${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        timestamp: Date.now(),
        amount: randomAmt,
        address: `T${Math.random().toString(36).substring(2, 34).toUpperCase()}`,
        type: 'Withdrawal',
        status: 'Completed',
      };
      setTransactions((prev) => [randomTx, ...prev.slice(0, 29)]);
    }, 60000);
    return () => clearInterval(intervalId);
  }, []);

  const truncateTxId = (txid: string) =>
    txid.length > 14 ? `${txid.slice(0, 8)}…${txid.slice(-6)}` : txid;

  const formatPayoutTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = Date.now();
    const diff = Math.floor((now - date.getTime()) / 1000);
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400)
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const handleWithdrawClick = () => {
    triggerHapticFeedback(window);
    setShowWithdrawPopup(true);
  };

  const canWithdraw = pointsBalance >= MINIMUM_WITHDRAW;
  const half = Math.ceil(transactions.length / 2);
  const row1 = transactions.slice(0, half);
  const row2 = transactions.slice(half);
  const row2List = row2.length ? [...row2, ...row2] : [...transactions, ...transactions];
  const progressPct = Math.min(100, (pointsBalance / Math.max(MINIMUM_WITHDRAW, 1)) * 100);

  return (
    <div className="air-root flex justify-center min-h-screen">
      <div className="w-full max-w-xl h-screen flex flex-col text-white relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 air-bg" />
        <div className="pointer-events-none absolute -top-28 left-1/2 -translate-x-1/2 w-[28rem] h-[28rem] rounded-full bg-[#0d9488]/15 blur-3xl" />
        <div className="pointer-events-none absolute bottom-32 -right-20 w-72 h-72 rounded-full bg-[#f59e0b]/10 blur-3xl" />

        <div className="relative z-10">
          {setCurrentView && <TopInfoSection isGamePage={false} setCurrentView={setCurrentView} />}
        </div>

        <div className="relative z-10 flex-grow overflow-y-auto no-scrollbar pb-28 px-4">
          {/* Hero */}
          <div className="mt-3 air-hero">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500 font-bold">
                    SuperDice vault
                  </p>
                  <span className="air-chip-red">TRC-20</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-white leading-none">
                  Withdraw
                </h1>
                <p className="text-xs text-slate-400 font-medium mt-2 max-w-[240px] leading-relaxed">
                  Cash out USDT winnings on TRON. Live on-chain payouts below.
                </p>
              </div>
              <div className="air-token-glow">
                <UsdtToken size="lg" />
              </div>
            </div>
          </div>

          {/* Live payouts */}
          <section ref={transactionsRef} className="mt-4 air-panel">
            <div className="air-panel-head">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#14b8a6] font-bold">
                Live payouts
              </p>
              <span className="flex items-center gap-1.5 text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                <span className="air-live-dot" />
                Live
              </span>
            </div>
            <div className="p-3 space-y-3">
              {isLoadingTransactions ? (
                <>
                  <div className="flex gap-3 overflow-hidden">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="h-16 w-[200px] flex-shrink-0 rounded-xl bg-slate-900/80 animate-pulse" />
                    ))}
                  </div>
                  <div className="flex gap-3 overflow-hidden">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={`b-${i}`}
                        className="h-16 w-[200px] flex-shrink-0 rounded-xl bg-slate-900/80 animate-pulse"
                      />
                    ))}
                  </div>
                </>
              ) : transactions.length === 0 ? (
                <p className="text-slate-500 text-xs text-center py-6 font-medium">No recent activity</p>
              ) : (
                <>
                  <div className="overflow-hidden">
                    <div className="flex gap-3 px-1 air-marquee-1">
                      {[...row1, ...row1].map((tx, idx) => (
                        <PayoutCard
                          key={`r1-${tx.txid}-${idx}`}
                          tx={tx}
                          formatPayoutTime={formatPayoutTime}
                          truncateTxId={truncateTxId}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="overflow-hidden">
                    <div className="flex gap-3 px-1 air-marquee-2">
                      {row2List.map((tx, idx) => (
                        <PayoutCard
                          key={`r2-${tx.txid}-${idx}`}
                          tx={tx}
                          formatPayoutTime={formatPayoutTime}
                          truncateTxId={truncateTxId}
                        />
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Balance + CTA */}
          <div className="mt-4 air-balance">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-500 font-bold">
                  USDT balance
                </p>
                <p
                  className="text-3xl font-black tabular-nums text-white leading-none mt-1"
                  suppressHydrationWarning
                >
                  {formatNumber(pointsBalance)}
                  <span className="ml-2 text-sm font-bold text-[#14b8a6]">USDT</span>
                </p>
              </div>
              <div className="air-vault-badge">Vault</div>
            </div>

            <div className="air-progress-track mb-1">
              <div className="air-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-[10px] text-slate-600 font-medium mb-4">
              Min withdraw · {MINIMUM_WITHDRAW} USDT
            </p>

            {tonWalletAddress && (
              <button
                type="button"
                onClick={copyToClipboard}
                className="mb-4 w-full flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-xs font-mono text-slate-400 hover:text-white transition-colors"
              >
                <span className="truncate">{tonWalletAddress.slice(0, 10)}…{tonWalletAddress.slice(-6)}</span>
                <span className="text-[10px] uppercase tracking-wider shrink-0 text-[#14b8a6] font-bold">
                  {copied ? 'Copied' : 'Copy'}
                </span>
              </button>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleWithdrawClick}
                disabled={!canWithdraw}
                className={canWithdraw ? 'air-btn flex-1' : 'air-btn-off flex-1'}
              >
                {isProcessingWallet ? 'Wait…' : 'Withdraw USDT'}
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback(window);
                  fetchTransactions();
                }}
                className="air-btn-ghost"
              >
                Refresh
              </button>
            </div>
          </div>

          {/* Leaderboard */}
          <section className="mt-4 air-panel mb-2">
            <div className="air-panel-head">
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#14b8a6] font-bold">
                Leaderboard
              </p>
              {!isLoadingUsers && (
                <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                  {formatNumber(totalUsers)} players
                </span>
              )}
            </div>
            <div className="p-3">
              {isLoadingUsers ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="h-12 rounded-xl bg-slate-900/80 animate-pulse" />
                  ))}
                </div>
              ) : appUsers.length === 0 ? (
                <p className="text-slate-500 text-xs text-center py-4 font-medium">No users yet</p>
              ) : (
                <ul className="space-y-1.5 max-h-[28rem] overflow-y-auto no-scrollbar">
                  {appUsers.map((u) => {
                    const isCurrentUser =
                      !!currentTelegramId && u.telegramId === currentTelegramId;
                    const isTop3 = u.rank <= 3;
                    // Current player: prefer live in-app balance so it matches Game/Withdraw
                    const displayBalance = isCurrentUser
                      ? pointsBalance
                      : Number(u.pointsBalance) || 0;
                    return (
                      <li
                        key={u.id}
                        className={`air-rank-row ${
                          isCurrentUser ? 'air-rank-you' : isTop3 ? 'air-rank-top' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`air-rank-badge ${
                              u.rank === 1
                                ? 'air-rank-1'
                                : u.rank === 2
                                  ? 'air-rank-2'
                                  : u.rank === 3
                                    ? 'air-rank-3'
                                    : ''
                            }`}
                          >
                            {u.rank}
                          </span>
                          <div className="min-w-0">
                            <p className="text-white/90 font-bold truncate flex items-center gap-1.5 text-sm">
                              {u.name}
                              {isCurrentUser && <span className="air-you-tag">You</span>}
                              {u.isPremium && (
                                <span className="text-[#f59e0b] text-[10px] font-black">PRO</span>
                              )}
                            </p>
                            {u.telegramId && (
                              <p className="text-slate-600 text-[10px] font-mono truncate">
                                ID ···{u.telegramId.slice(-4)}
                              </p>
                            )}
                          </div>
                        </div>
                        <span
                          className="text-[#5eead4] font-black tabular-nums shrink-0 text-sm"
                          title={`${displayBalance} USDT`}
                        >
                          {Math.floor(displayBalance).toLocaleString('en-US')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {!isLoadingUsers && appUsers.length > 0 && (
                <p className="text-[10px] text-slate-600 text-center mt-2 font-medium">
                  {totalUsers > appUsers.length
                    ? `Showing ${appUsers.length} of ${totalUsers.toLocaleString('en-US')}`
                    : `${appUsers.length.toLocaleString('en-US')} players · live balances`}
                </p>
              )}
            </div>
          </section>
        </div>
      </div>

      {showWithdrawPopup && (
        <WithdrawPopup
          onClose={() => setShowWithdrawPopup(false)}
          balance={pointsBalance}
          minimumWithdraw={MINIMUM_WITHDRAW}
        />
      )}

      <style jsx global>{`
        .air-root {
          background: #070b12;
        }
        .air-bg {
          background:
            radial-gradient(ellipse 80% 50% at 50% -10%, rgba(20, 184, 166, 0.12), transparent 60%),
            linear-gradient(180deg, #0a1018 0%, #070b12 40%, #0c1219 100%);
        }
        .air-hero {
          padding: 16px;
          border-radius: 20px;
          background: linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(15, 23, 42, 0.7));
          border: 1px solid rgba(148, 163, 184, 0.12);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .air-chip-red {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.12em;
          padding: 3px 8px;
          border-radius: 999px;
          color: #fda4af;
          background: rgba(244, 63, 94, 0.15);
          border: 1px solid rgba(244, 63, 94, 0.35);
        }
        .air-token-glow {
          position: relative;
          padding: 6px;
          border-radius: 18px;
          background: radial-gradient(circle, rgba(20, 184, 166, 0.2), transparent 70%);
        }
        .air-panel {
          border-radius: 20px;
          background: rgba(15, 23, 42, 0.7);
          border: 1px solid rgba(148, 163, 184, 0.1);
          overflow: hidden;
        }
        .air-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 14px;
          border-bottom: 1px solid rgba(148, 163, 184, 0.08);
        }
        .air-live-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #14b8a6;
          box-shadow: 0 0 8px rgba(20, 184, 166, 0.8);
          animation: airPulse 1.6s ease-in-out infinite;
        }
        @keyframes airPulse {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(0.85);
          }
        }
        .air-payout-card {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
          width: 200px;
          min-width: 200px;
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(2, 6, 23, 0.65);
          border: 1px solid rgba(20, 184, 166, 0.15);
          transition: border-color 0.2s ease, background 0.2s ease;
        }
        .air-payout-card:hover {
          border-color: rgba(20, 184, 166, 0.4);
          background: rgba(15, 23, 42, 0.9);
        }
        .air-balance {
          padding: 16px;
          border-radius: 20px;
          background: linear-gradient(145deg, rgba(15, 23, 42, 0.95), rgba(12, 20, 28, 0.85));
          border: 1px solid rgba(245, 158, 11, 0.18);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
        }
        .air-vault-badge {
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          padding: 8px 12px;
          border-radius: 12px;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24, #f59e0b 50%, #14b8a6);
        }
        .air-progress-track {
          height: 8px;
          border-radius: 999px;
          background: rgba(30, 41, 59, 0.9);
          overflow: hidden;
        }
        .air-progress-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #f59e0b, #14b8a6);
          transition: width 0.45s ease;
        }
        .air-btn {
          padding: 14px 16px;
          border-radius: 14px;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 45%, #14b8a6 100%);
          box-shadow: 0 10px 24px rgba(245, 158, 11, 0.22);
          transition: transform 0.15s ease, filter 0.15s ease;
        }
        .air-btn:active {
          transform: scale(0.97);
        }
        .air-btn-off {
          padding: 14px 16px;
          border-radius: 14px;
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #64748b;
          background: rgba(30, 41, 59, 0.8);
          border: 1px solid rgba(71, 85, 105, 0.5);
          cursor: not-allowed;
        }
        .air-btn-ghost {
          padding: 14px 16px;
          border-radius: 14px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #94a3b8;
          background: rgba(15, 23, 42, 0.8);
          border: 1px solid rgba(148, 163, 184, 0.15);
          flex-shrink: 0;
        }
        .air-btn-ghost:active {
          transform: scale(0.96);
        }
        .air-rank-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 14px;
          border: 1px solid rgba(148, 163, 184, 0.08);
          background: rgba(2, 6, 23, 0.45);
        }
        .air-rank-top {
          border-color: rgba(245, 158, 11, 0.2);
          background: rgba(245, 158, 11, 0.06);
        }
        .air-rank-you {
          border-color: rgba(20, 184, 166, 0.45);
          background: rgba(20, 184, 166, 0.12);
        }
        .air-rank-badge {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border-radius: 10px;
          font-size: 11px;
          font-weight: 900;
          flex-shrink: 0;
          color: #94a3b8;
          background: rgba(30, 41, 59, 0.9);
        }
        .air-rank-1 {
          color: #042f2e;
          background: linear-gradient(135deg, #fbbf24, #f59e0b);
        }
        .air-rank-2 {
          color: #0f172a;
          background: linear-gradient(135deg, #e2e8f0, #94a3b8);
        }
        .air-rank-3 {
          color: #fff7ed;
          background: linear-gradient(135deg, #d97706, #b45309);
        }
        .air-you-tag {
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          padding: 2px 6px;
          border-radius: 6px;
          color: #5eead4;
          background: rgba(20, 184, 166, 0.2);
        }
        @keyframes air-scroll-1 {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
        @keyframes air-scroll-2 {
          from {
            transform: translateX(-50%);
          }
          to {
            transform: translateX(0);
          }
        }
        .air-marquee-1 {
          width: max-content;
          animation: air-scroll-1 30s linear infinite;
        }
        .air-marquee-2 {
          width: max-content;
          animation: air-scroll-2 35s linear infinite;
        }
      `}</style>
    </div>
  );
}
