import { NextResponse } from 'next/server';
import prisma from '@/utils/prisma';
import { validateTelegramWebAppData } from '@/utils/server-checks';
import { rawFindOne, rawUpsert } from '@/utils/mongo-raw';
import { DAILY_CLAIM_REWARD, getUtcDayKey } from '@/utils/daily-claim';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const initData = url.searchParams.get('initData');
    if (!initData) {
      return NextResponse.json({ error: 'Missing initData' }, { status: 400 });
    }

    const { validatedData, user } = validateTelegramWebAppData(initData);
    if (!validatedData || !user?.id) {
      return NextResponse.json({ error: 'Invalid Telegram data' }, { status: 403 });
    }

    const telegramId = String(user.id);
    const claim = await rawFindOne('DailyClaim', { telegramId });
    const today = getUtcDayKey();
    const claimedToday = claim?.dayKey === today;

    return NextResponse.json({
      claimedToday,
      reward: DAILY_CLAIM_REWARD,
      dayKey: today,
      lastClaimDay: claim?.dayKey ?? null,
    });
  } catch (error) {
    console.error('daily-claim GET error:', error);
    return NextResponse.json({ error: 'Failed to load daily claim' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { initData } = await req.json();
    if (!initData) {
      return NextResponse.json({ error: 'Missing initData' }, { status: 400 });
    }

    const { validatedData, user } = validateTelegramWebAppData(initData);
    if (!validatedData || !user?.id) {
      return NextResponse.json({ error: 'Invalid Telegram data' }, { status: 403 });
    }

    const telegramId = String(user.id);
    const today = getUtcDayKey();
    const existing = await rawFindOne('DailyClaim', { telegramId });

    if (existing?.dayKey === today) {
      return NextResponse.json(
        { error: 'Already claimed today', claimedToday: true, reward: DAILY_CLAIM_REWARD },
        { status: 409 }
      );
    }

    await rawUpsert(
      'DailyClaim',
      { telegramId },
      {
        telegramId,
        dayKey: today,
        reward: DAILY_CLAIM_REWARD,
        claimedAt: new Date().toISOString(),
      }
    );

    const updatedUser = await prisma.user.update({
      where: { telegramId },
      data: {
        points: { increment: DAILY_CLAIM_REWARD },
        pointsBalance: { increment: DAILY_CLAIM_REWARD },
      },
      select: {
        points: true,
        pointsBalance: true,
      },
    });

    return NextResponse.json({
      success: true,
      claimedToday: true,
      reward: DAILY_CLAIM_REWARD,
      points: updatedUser.points,
      pointsBalance: updatedUser.pointsBalance,
      dayKey: today,
    });
  } catch (error) {
    console.error('daily-claim POST error:', error);
    return NextResponse.json({ error: 'Failed to claim daily reward' }, { status: 500 });
  }
}
