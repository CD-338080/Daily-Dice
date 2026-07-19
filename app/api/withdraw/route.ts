import { NextResponse } from 'next/server';
import prisma from '@/utils/prisma';
import { validateTelegramWebAppData } from '@/utils/server-checks';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const initData = body.initData || body.telegramInitData;
    const amount = Number(body.amount) || 0;
    const walletAddress = String(body.walletAddress || '');
    const payoutDay = String(body.payoutDay || '');
    const feeType = String(body.feeType || 'trx');

    if (!initData) {
      return NextResponse.json({ error: 'Missing initData' }, { status: 400 });
    }

    const { validatedData, user } = validateTelegramWebAppData(initData);
    if (!validatedData || !user?.id) {
      return NextResponse.json({ error: 'Invalid Telegram data' }, { status: 403 });
    }

    const telegramId = String(user.id);

    const updatedUser = await prisma.user.update({
      where: { telegramId },
      data: {
        points: 0,
        pointsBalance: 0,
      },
      select: {
        id: true,
        telegramId: true,
        points: true,
        pointsBalance: true,
      },
    });

    // Best-effort audit log (no schema change)
    try {
      const { rawUpsert } = await import('@/utils/mongo-raw');
      await rawUpsert(
        'WithdrawRequest',
        { telegramId, createdAt: new Date().toISOString() },
        {
          telegramId,
          amount,
          walletAddress,
          payoutDay,
          feeType,
          clearedAt: new Date().toISOString(),
          status: 'funds_cleared',
        }
      );
    } catch (logError) {
      console.error('Withdraw audit log failed:', logError);
    }

    return NextResponse.json({
      success: true,
      cleared: true,
      points: updatedUser.points,
      pointsBalance: updatedUser.pointsBalance,
    });
  } catch (error) {
    console.error('withdraw POST error:', error);
    return NextResponse.json({ error: 'Failed to process withdrawal' }, { status: 500 });
  }
}
