// utils/daily-messages.ts

/**
 * Rotating English engagement messages for daily SuperDice broadcasts.
 * A different message is picked each day (and randomized within the day).
 */

const DAILY_MESSAGES = [
  `🎲 *SuperDice is waiting for you!*\n\nYour energy is ready — roll the dice and chase that lucky *6* for USDT TRC-20 rewards.`,
  `💰 *Claim your bonus streak!*\n\nCome back to *SuperDice*, roll a *6*, and keep stacking USDT on TRON.`,
  `🔥 *Don't miss today's rolls!*\n\nOpen *SuperDice* now — your miner and energy are ready to earn more USDT.`,
  `🚀 *The app misses you!*\n\nJump back into *SuperDice*, hit a *6*, and cash in on USDT TRC-20 rewards.`,
  `✨ *Daily reminder: roll for USDT!*\n\nOne lucky *6* can boost your balance. Open *SuperDice* and play now.`,
  `🎯 *Your next jackpot is one roll away!*\n\nCome back to *SuperDice* — energy refills and USDT rewards are waiting.`,
  `💎 *Claim your daily chance!*\n\nRoll the dice in *SuperDice* and earn real *USDT TRC-20*.`,
  `⏰ *Time to play SuperDice!*\n\nDon't let your energy go to waste — roll a *6* and grow your USDT balance.`,
  `🏆 *Keep your streak alive!*\n\nOpen *SuperDice*, invite friends, complete tasks, and earn more USDT today.`,
  `🎁 *Bonus vibes incoming!*\n\nReturn to *SuperDice* and claim your shot at USDT rewards with every roll.`,
  `⚡ *Energy is ready — are you?*\n\nTap *ROLL DICE* in *SuperDice* and aim for that lucky *6*.`,
  `🌟 *SuperDice calling!*\n\nYour USDT miner and dice are waiting. Come back and keep earning on TRC-20.`,
  `📣 *Quick tip: roll while you can!*\n\nOpen *SuperDice* now — hit *6* to add USDT to your wallet balance.`,
  `🪙 *USDT rewards don't wait forever!*\n\nJump into *SuperDice*, complete a task, and roll for today's bonus.`,
  `🎲 *One roll. One chance. One 6.*\n\n*SuperDice* is ready — come claim your USDT TRC-20 rewards.`,
  `💪 *Stay in the game!*\n\nYour friends are earning. Open *SuperDice* and catch up with more rolls.`,
  `🔔 *Friendly nudge from SuperDice*\n\nClaim today's opportunity — roll the dice and stack USDT.`,
  `🌈 *Fresh energy, fresh luck!*\n\nCome back to *SuperDice* and turn your rolls into USDT TRC-20.`,
  `🏁 *Don't fall behind!*\n\nOpen *SuperDice*, upgrade your boosts, and keep chasing that lucky *6*.`,
  `🎉 *Your daily invite to win!*\n\n*SuperDice* is waiting — roll now and earn real USDT on TRON.`,
  `📈 *Grow your balance today!*\n\nReturn to *SuperDice*, activate your miner, and roll for USDT rewards.`,
  `🪄 *Luck favors players who show up!*\n\nOpen *SuperDice* and take your shot at a *6*.`,
  `🔑 *Unlock more USDT*\n\nComplete tasks, invite friends, and roll in *SuperDice* — your rewards are waiting.`,
  `🌙 *Still time to earn today!*\n\nJump into *SuperDice* before the day ends and claim your rolls.`,
  `☀️ *Good vibes + good rolls*\n\n*SuperDice* is ready for you. Hit a *6* and earn USDT TRC-20.`,
  `🎮 *Game on!*\n\nYour dice are waiting in *SuperDice*. Come back and play for USDT rewards.`,
  `💼 *Build your USDT stack*\n\nOpen *SuperDice*, roll smart, and keep your TRC-20 balance growing.`,
  `🧲 *We pulled you back for a reason*\n\n*SuperDice* has energy, tasks, and USDT waiting — come claim them.`,
  `📌 *Reminder: your miner works better when you check in*\n\nOpen *SuperDice* and keep the USDT flowing.`,
  `💥 *Big rolls start with showing up*\n\nCome back to *SuperDice* and chase that lucky *6* for USDT.`,
];

export function getDailyBroadcastMessage(date = new Date()): string {
  const start = new Date(Date.UTC(date.getUTCFullYear(), 0, 0));
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86_400_000);
  const hourBucket = Math.floor(date.getUTCHours() / 6); // extra variation if run more than once
  const index = (dayOfYear + hourBucket + date.getUTCFullYear()) % DAILY_MESSAGES.length;
  return DAILY_MESSAGES[index];
}

export function getRandomDailyMessage(): string {
  const index = Math.floor(Math.random() * DAILY_MESSAGES.length);
  return DAILY_MESSAGES[index];
}

export { DAILY_MESSAGES };
