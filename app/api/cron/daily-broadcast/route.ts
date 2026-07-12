// app/api/cron/daily-broadcast/route.ts

export const runtime = 'nodejs';
export const maxDuration = 300;

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/utils/prisma';
import { getDailyBroadcastMessage, getRandomDailyMessage } from '@/utils/daily-messages';

const BATCH_DELAY_MS = 40; // ~25 msgs/sec — under Telegram soft limits

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function escapeMarkdown(text: string) {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, '\\$&');
}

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

async function sendTelegramMessage(botToken: string, chatId: string, text: string) {
  const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'Markdown',
      disable_web_page_preview: true,
    }),
  });

  const data = await response.json().catch(() => ({}));
  return { ok: response.ok && data.ok !== false, data };
}

async function runBroadcast(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const botToken = process.env.BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json({ error: 'BOT_TOKEN not configured' }, { status: 500 });
  }

  const url = new URL(req.url);
  const message =
    url.searchParams.get('random') === '1'
      ? getRandomDailyMessage()
      : getDailyBroadcastMessage();

  const users = await prisma.user.findMany({
    select: { telegramId: true, name: true },
  });

  const validUsers = users.filter(
    (u) =>
      !!u.telegramId &&
      u.telegramId !== 'undefined' &&
      u.telegramId !== 'null' &&
      /^\d+$/.test(u.telegramId)
  );

  let sent = 0;
  let failed = 0;
  const errors: { telegramId: string; error: string }[] = [];

  for (const user of validUsers) {
    const greeting = user.name
      ? `Hey *${escapeMarkdown(user.name)}*!\n\n`
      : '';
    const text = `${greeting}${message}`;

    try {
      const result = await sendTelegramMessage(botToken, user.telegramId, text);
      if (result.ok) {
        sent += 1;
      } else {
        failed += 1;
        if (errors.length < 20) {
          errors.push({
            telegramId: user.telegramId,
            error: result.data?.description || 'send failed',
          });
        }
      }
    } catch (error) {
      failed += 1;
      if (errors.length < 20) {
        errors.push({
          telegramId: user.telegramId,
          error: error instanceof Error ? error.message : 'unknown error',
        });
      }
    }

    await sleep(BATCH_DELAY_MS);
  }

  return NextResponse.json({
    success: true,
    totalUsers: users.length,
    targeted: validUsers.length,
    sent,
    failed,
    messagePreview: message.slice(0, 140),
    errors: errors.length ? errors : undefined,
  });
}

export async function GET(req: NextRequest) {
  try {
    return await runBroadcast(req);
  } catch (error) {
    console.error('Daily broadcast error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    return await runBroadcast(req);
  } catch (error) {
    console.error('Daily broadcast error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
