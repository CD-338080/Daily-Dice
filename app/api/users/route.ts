// app/api/users/route.ts

import { NextResponse } from 'next/server';
import prisma from '@/utils/prisma';

const LEADERBOARD_LIMIT = 50;

export async function GET() {
  try {
    const [total, topUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        orderBy: { pointsBalance: 'desc' },
        take: LEADERBOARD_LIMIT,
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

    const users = topUsers.map((user, index) => ({
      id: user.id,
      rank: index + 1,
      name: user.name?.trim() || `Player ${user.telegramId.slice(-4)}`,
      telegramId: user.telegramId,
      isPremium: user.isPremium,
      points: Math.floor(user.points),
      pointsBalance: Math.floor(user.pointsBalance),
    }));

    return NextResponse.json(
      { total, users },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching leaderboard users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
