import { NextResponse } from 'next/server';
import { rawFindOne, rawUpsert } from '@/utils/mongo-raw';
import {
  PAYOUT_INTERVAL_MAX_MINUTES,
  PAYOUT_RATE_KEY,
  USDT_TRC20_CONTRACT,
  buildPayoutChannelMessage,
  isValidTronTxId,
  nextIntervalMinutes,
  normalizeIntervalMinutes,
} from '@/utils/payout-announce';

type TronEvent = {
  transaction_id?: string;
  block_timestamp?: number;
  result?: { value?: string; to?: string };
};

type RateState = {
  /** Gap that will apply after the next successful send (10→9→…→1 cycle). */
  intervalMinutes: number;
  /** Gap currently required since lastSentAt. */
  waitMinutes: number;
  lastSentAt: string | null;
  waitMs: number;
  remainingMs: number;
  ready: boolean;
};

async function getRateState(): Promise<RateState> {
  const doc = await rawFindOne('PayoutAnnounceRate', { key: PAYOUT_RATE_KEY });
  // Minutes that must pass after the last send before the next one is allowed
  const waitMinutes = normalizeIntervalMinutes(
    doc?.lastUsedIntervalMinutes ?? PAYOUT_INTERVAL_MAX_MINUTES
  );
  // Value that will be used as the wait AFTER the next successful send
  const upcomingIntervalMinutes = normalizeIntervalMinutes(
    doc?.intervalMinutes ?? PAYOUT_INTERVAL_MAX_MINUTES
  );
  const lastSentAt =
    typeof doc?.lastSentAt === 'string' && doc.lastSentAt ? doc.lastSentAt : null;
  const waitMs = waitMinutes * 60_000;
  const elapsed = lastSentAt ? Date.now() - new Date(lastSentAt).getTime() : waitMs;
  const remainingMs = lastSentAt ? Math.max(0, waitMs - elapsed) : 0;

  return {
    intervalMinutes: upcomingIntervalMinutes,
    waitMinutes,
    lastSentAt,
    waitMs,
    remainingMs,
    ready: !lastSentAt || remainingMs <= 0,
  };
}

async function markAnnounced(upcomingIntervalMinutes: number): Promise<{
  usedWaitMinutes: number;
  nextWaitMinutes: number;
}> {
  const usedWaitMinutes = normalizeIntervalMinutes(upcomingIntervalMinutes);
  const nextWaitMinutes = nextIntervalMinutes(usedWaitMinutes);

  await rawUpsert(
    'PayoutAnnounceRate',
    { key: PAYOUT_RATE_KEY },
    {
      key: PAYOUT_RATE_KEY,
      // After this send, next message must wait `usedWaitMinutes`
      lastUsedIntervalMinutes: usedWaitMinutes,
      // After that wait completes and we send again, the following gap becomes this
      intervalMinutes: nextWaitMinutes,
      lastSentAt: new Date().toISOString(),
    }
  );

  return { usedWaitMinutes, nextWaitMinutes };
}

async function sendChannelMessage(text: string): Promise<{ ok: boolean; error?: string }> {
  const botToken = process.env.BOT_TOKEN;
  const channelId = process.env.PAYOUT_CHANNEL_ID;

  if (!botToken) return { ok: false, error: 'BOT_TOKEN not configured' };
  if (!channelId) return { ok: false, error: 'PAYOUT_CHANNEL_ID not configured' };

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: false,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Telegram payout announce error:', errorData);
    return { ok: false, error: 'Failed to send Telegram message' };
  }

  return { ok: true };
}

async function announceTx(params: {
  txid: string;
  amount: string;
  address: string;
}): Promise<'announced' | 'skipped' | 'error'> {
  const { txid, amount, address } = params;

  if (!isValidTronTxId(txid)) return 'skipped';

  const existing = await rawFindOne('PayoutAnnounce', { txid });
  if (existing) return 'skipped';

  const text = buildPayoutChannelMessage({ amount, address, txid });
  const sent = await sendChannelMessage(text);
  if (!sent.ok) return 'error';

  await rawUpsert(
    'PayoutAnnounce',
    { txid },
    {
      txid,
      amount,
      address,
      announcedAt: new Date().toISOString(),
    }
  );

  return 'announced';
}

async function fetchRecentUsdtTransfers(limit = 15): Promise<
  { txid: string; amount: string; address: string; timestamp: number }[]
> {
  const minAmount = Number(process.env.PAYOUT_ANNOUNCE_MIN || 10);
  const endpoint = `https://api.trongrid.io/v1/contracts/${USDT_TRC20_CONTRACT}/events`;
  const params = new URLSearchParams({
    event_name: 'Transfer',
    limit: String(limit),
    order_by: 'block_timestamp,desc',
  });

  const response = await fetch(`${endpoint}?${params}`, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to fetch TronGrid events');
  }

  const data = await response.json();
  return (data.data || [])
    .map((tx: TronEvent) => {
      const amountNum = parseFloat(tx.result?.value || '0') / 1_000_000;
      return {
        txid: tx.transaction_id || '',
        amount: amountNum.toFixed(2),
        address: tx.result?.to || 'Unknown',
        timestamp: tx.block_timestamp || Date.now(),
        amountNum,
      };
    })
    .filter(
      (tx: { txid: string; amountNum: number }) =>
        isValidTronTxId(tx.txid) && tx.amountNum >= minAmount
    )
    .map(
      ({
        txid,
        amount,
        address,
        timestamp,
      }: {
        txid: string;
        amount: string;
        address: string;
        timestamp: number;
      }) => ({
        txid,
        amount,
        address,
        timestamp,
      })
    );
}

/** Poll recent on-chain USDT transfers and post at most one message per cooldown window. */
export async function POST() {
  try {
    const rate = await getRateState();

    if (!rate.ready) {
      return NextResponse.json({
        success: true,
        announced: 0,
        skipped: 0,
        throttled: true,
        waitMinutes: rate.waitMinutes,
        remainingMs: rate.remainingMs,
        nextIntervalMinutes: rate.intervalMinutes,
      });
    }

    const transfers = await fetchRecentUsdtTransfers(15);
    let announced = 0;
    let skipped = 0;
    let errors = 0;
    let announcedTx: string | null = null;

    // Oldest first; send only ONE message per cooldown tick
    for (const tx of [...transfers].reverse()) {
      const result = await announceTx(tx);
      if (result === 'announced') {
        announced = 1;
        announcedTx = tx.txid;
        break;
      }
      if (result === 'skipped') skipped += 1;
      else errors += 1;
    }

    let usedWaitMinutes: number | null = null;
    let nextWaitMinutes = rate.intervalMinutes;
    if (announced === 1) {
      const marked = await markAnnounced(rate.intervalMinutes);
      usedWaitMinutes = marked.usedWaitMinutes;
      nextWaitMinutes = marked.nextWaitMinutes;
    }

    return NextResponse.json({
      success: true,
      checked: transfers.length,
      announced,
      skipped,
      errors,
      throttled: false,
      txid: announcedTx,
      usedIntervalMinutes: usedWaitMinutes,
      nextWaitMinutes,
    });
  } catch (error) {
    console.error('payout-announce POST error:', error);
    return NextResponse.json({ error: 'Failed to announce payouts' }, { status: 500 });
  }
}

/** Manually announce one verified tx (still respects the cooldown cycle). */
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const txid = String(body.txid || '');
    const amount = String(body.amount || '');
    const address = String(body.address || 'Unknown');
    const force = body.force === true;

    if (!isValidTronTxId(txid) || !amount) {
      return NextResponse.json(
        { error: 'Valid 64-char txid and amount required' },
        { status: 400 }
      );
    }

    const rate = await getRateState();
    if (!force && !rate.ready) {
      return NextResponse.json(
        {
          error: 'Cooldowning',
          waitMinutes: rate.waitMinutes,
          remainingMs: rate.remainingMs,
        },
        { status: 429 }
      );
    }

    const result = await announceTx({ txid, amount, address });
    if (result === 'error') {
      return NextResponse.json({ error: 'Failed to send channel message' }, { status: 500 });
    }

    let usedWaitMinutes: number | null = null;
    let nextWaitMinutes = rate.intervalMinutes;
    if (result === 'announced') {
      const marked = await markAnnounced(rate.intervalMinutes);
      usedWaitMinutes = marked.usedWaitMinutes;
      nextWaitMinutes = marked.nextWaitMinutes;
    }

    return NextResponse.json({
      success: true,
      status: result,
      usedIntervalMinutes: usedWaitMinutes,
      nextWaitMinutes,
    });
  } catch (error) {
    console.error('payout-announce PUT error:', error);
    return NextResponse.json({ error: 'Failed to announce payout' }, { status: 500 });
  }
}
