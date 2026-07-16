// app/api/users/route.ts

import { NextResponse } from 'next/server';
import prisma from '@/utils/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const [total, allUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        orderBy: [{ pointsBalance: 'desc' }, { points: 'desc' }],
        select: {
          id: true,
          name: true,
          telegramId: true,
          isPremium: true,
          points: true,
          pointsBalance: true,
        },
      }),
    ]);

    const users = allUsers.map((user, index) => {
      const telegramId = user.telegramId || '';
      const fallbackId =
        telegramId.length >= 4 ? telegramId.slice(-4) : telegramId || String(index + 1);

      // Keep real spendable balance (no aggressive rounding that hides value)
      const balance = Number(user.pointsBalance) || 0;
      const lifetime = Number(user.points) || 0;

      return {
        id: user.id,
        rank: index + 1,
        name: user.name?.trim() || `Player ${fallbackId}`,
        telegramId: telegramId || null,
        isPremium: !!user.isPremium,
        points: lifetime,
        pointsBalance: balance,
      };
    });

    return NextResponse.json(
      {
        total,
        users,
        count: users.length,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
          Pragma: 'no-cache',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching leaderboard users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
