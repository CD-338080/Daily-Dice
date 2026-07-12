export const runtime = 'nodejs';
export const maxDuration = 60;

import { NextRequest, NextResponse } from 'next/server';
import { rawFindOne, rawUpsert } from '@/utils/mongo-raw';
import {
  SUPERDICE_QA,
  buildQaChannelMessage,
  pickNextQa,
} from '@/utils/qa-messages';

const STATE_KEY = 'qa-channel';

function isAuthorized(req: NextRequest): boolean {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const vercelCron = req.headers.get('x-vercel-cron');

  if (vercelCron === '1') return true;
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) return true;

  const url = new URL(req.url);
  const querySecret = url.searchParams.get('secret');
  if (cronSecret && querySecret === cronSecret) return true;

  if (process.env.ACCESS_ADMIN === 'true' && process.env.NODE_ENV !== 'production') {
    return true;
  }

  return false;
}

async function sendChannelMessage(text: string) {
  const botToken = process.env.BOT_TOKEN;
  const channelId = process.env.QA_CHANNEL_ID;

  if (!botToken) {
    return { ok: false as const, error: 'BOT_TOKEN not configured' };
  }
  if (!channelId) {
    return { ok: false as const, error: 'QA_CHANNEL_ID not configured' };
  }

  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: channelId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    console.error('QA channel send error:', data);
    return {
      ok: false as const,
      error: data?.description || 'Failed to send Telegram message',
    };
  }

  return { ok: true as const, data };
}

async function runQaBroadcast() {
  const state = await rawFindOne('QaBroadcast', { key: STATE_KEY });
  const usedIds = Array.isArray(state?.usedIds)
    ? (state.usedIds as string[]).filter((id) => typeof id === 'string')
    : [];

  const item = pickNextQa(usedIds);
  const text = buildQaChannelMessage(item);
  const sent = await sendChannelMessage(text);

  if (!sent.ok) {
    return NextResponse.json({ error: sent.error }, { status: 500 });
  }

  // If pool exhausted after this send, keep only the item just posted
  const wouldExhaust = !usedIds.includes(item.id) && usedIds.length + 1 >= SUPERDICE_QA.length;
  const nextUsed = wouldExhaust
    ? [item.id]
    : usedIds.includes(item.id)
      ? usedIds
      : [...usedIds, item.id];

  await rawUpsert(
    'QaBroadcast',
    { key: STATE_KEY },
    {
      key: STATE_KEY,
      usedIds: nextUsed,
      lastQaId: item.id,
      lastSentAt: new Date().toISOString(),
    }
  );

  return NextResponse.json({
    success: true,
    qaId: item.id,
    question: item.question,
    remainingBeforeReset: Math.max(0, SUPERDICE_QA.length - nextUsed.length),
  });
}

export async function GET(req: NextRequest) {
  try {
    if (!isAuthorized(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return await runQaBroadcast();
  } catch (error) {
    console.error('QA broadcast error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isAuthorized(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return await runQaBroadcast();
  } catch (error) {
    console.error('QA broadcast error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
