export const PAYOUT_BOT_USERNAME = 'Daily_Dice_Bot';
export const USDT_TRC20_CONTRACT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';

/** Cooldown cycle between channel messages: 10 → 9 → … → 1 → 10 */
export const PAYOUT_INTERVAL_MAX_MINUTES = 10;
export const PAYOUT_INTERVAL_MIN_MINUTES = 1;
export const PAYOUT_RATE_KEY = 'payout-channel-rate';

export function isValidTronTxId(txid: string): boolean {
  return /^[a-fA-F0-9]{64}$/.test(txid);
}

export function truncateAddress(address: string): string {
  if (!address || address.length < 12) return address || 'Unknown';
  return `${address.slice(0, 6)}…${address.slice(-6)}`;
}

export function normalizeIntervalMinutes(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return PAYOUT_INTERVAL_MAX_MINUTES;
  return Math.min(
    PAYOUT_INTERVAL_MAX_MINUTES,
    Math.max(PAYOUT_INTERVAL_MIN_MINUTES, n)
  );
}

/** After sending with `currentMinutes`, wait this long before the next send. */
export function nextIntervalMinutes(currentMinutes: number): number {
  const current = normalizeIntervalMinutes(currentMinutes);
  return current <= PAYOUT_INTERVAL_MIN_MINUTES
    ? PAYOUT_INTERVAL_MAX_MINUTES
    : current - 1;
}

export function buildPayoutChannelMessage(params: {
  amount: string;
  address: string;
  txid: string;
}): string {
  const { amount, address, txid } = params;
  const tronscanUrl = `https://tronscan.org/#/transaction/${txid}`;

  return (
    `💰 <b>SuperDice · Live Payout</b>\n\n` +
    `<b>Amount:</b> ${amount} USDT <i>(TRC-20)</i>\n` +
    `<b>To:</b> <code>${address}</code>\n` +
    `<b>Network:</b> TRON\n\n` +
    `🔗 <b>Verify on blockchain:</b>\n` +
    `<a href="${tronscanUrl}">${tronscanUrl}</a>\n\n` +
    `Paid by @${PAYOUT_BOT_USERNAME}`
  );
}
