// app/api/users/route.ts

import { NextResponse } from 'next/server';
import prisma from '@/utils/prisma';

export async function GET() {
  try {
    const [total, allUsers] = await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        orderBy: { pointsBalance: 'desc' },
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
      const fallbackId = telegramId.length >= 4 ? telegramId.slice(-4) : telegramId || String(index + 1);
      return {
        id: user.id,
        rank: index + 1,
        name: user.name?.trim() || `Player ${fallbackId}`,
        telegramId: telegramId || null,
        isPremium: user.isPremium,
        points: Math.floor(user.points),
        pointsBalance: Math.floor(user.pointsBalance),
      };
    });

    return NextResponse.json(
      { total, users },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=30',
        },
      }
    );
  } catch (error) {
    console.error('Error fetching leaderboard users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
