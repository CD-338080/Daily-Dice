export const runtime = 'nodejs';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const { telegramId, telegramName } = await req.json();
    
    if (!telegramId) {
      return NextResponse.json({ error: 'Missing telegramId' }, { status: 400 });
    }
    
    // Get the bot token from environment variables
    const botToken = process.env.BOT_TOKEN;
    if (!botToken) {
      return NextResponse.json({ error: 'BOT_TOKEN not configured' }, { status: 500 });
    }
    
    // SuperDice USDT TRC-20 welcome message
    const welcomeMessage =
      `🎲 *SUPERDICE* · USDT TRC-20\n\n` +
      `Welcome, *${telegramName}*!\n\n` +
      `You've joined *SuperDice* — roll the dice, hit a *6*, and earn real *USDT* on the *TRON (TRC-20)* network.\n\n` +
      `*🎯 How to play:*\n` +
      `• Tap *ROLL DICE* to spin.\n` +
      `• Land on a *6* to win USDT.\n` +
      `• Each roll costs energy — upgrade Boosts to roll stronger.\n\n` +
      `*💰 How to earn:*\n` +
      `• 🎲 Hit *6* to add USDT to your balance.\n` +
      `• ⛏️ Upgrade the *Miner* to earn while offline.\n` +
      `• 👥 Invite friends — you *both* get bonuses.\n` +
      `• ✅ Complete *Tasks* for extra USDT rewards.\n\n` +
      `*🏦 Withdraw:*\n` +
      `Cash out your *USDT TRC-20* to your TRON wallet once you meet the requirements.\n\n` +
      `Ready? Roll a 6 and start stacking USDT! 🚀`;
    
    // Send the message using Telegram Bot API
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: telegramId,
        text: welcomeMessage,
        parse_mode: 'Markdown'
      }),
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      console.error('Telegram API error:', errorData);
      return NextResponse.json({ error: 'Failed to send message' }, { status: 500 });
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error sending welcome message:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 

export {};