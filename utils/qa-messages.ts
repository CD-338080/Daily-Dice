export type QaItem = {
  id: string;
  question: string;
  answer: string;
};

/**
 * Unique SuperDice Q&A pool for channel activity posts.
 * Keep ids stable so we can rotate without repeating until the pool resets.
 */
export const SUPERDICE_QA: QaItem[] = [
  {
    id: 'qa-01',
    question: 'How do I win USDT in SuperDice?',
    answer:
      'Tap THROW to roll the dice. Land on a 6 and USDT is added to your in-app balance on the TRC-20 track.',
  },
  {
    id: 'qa-02',
    question: 'What network does SuperDice use for withdrawals?',
    answer:
      'Withdrawals are USDT on the TRON network (TRC-20). Always use a TRON wallet address — never another chain.',
  },
  {
    id: 'qa-03',
    question: 'Why do I need energy to roll?',
    answer:
      'Each throw spends energy. When energy runs out, wait for a refill or upgrade Boosts to roll longer sessions.',
  },
  {
    id: 'qa-04',
    question: 'What is the USDT Miner?',
    answer:
      'The Miner earns passive USDT while you are offline (within the inactive time limit). Upgrade it to raise your hourly rate.',
  },
  {
    id: 'qa-05',
    question: 'How do referral bonuses work?',
    answer:
      'Invite friends with your link. You and your friend both receive USDT bonuses. Premium Telegram invites pay a higher bonus.',
  },
  {
    id: 'qa-06',
    question: 'Can I withdraw anytime?',
    answer:
      'Open Withdraw when you meet the requirements, enter a valid TRC-20 address, and complete the network fee step on TRON.',
  },
  {
    id: 'qa-07',
    question: 'What is the daily check-in?',
    answer:
      'Claim a small free USDT bonus once per UTC day from the Game screen. Come back tomorrow for the next claim.',
  },
  {
    id: 'qa-08',
    question: 'How do Tasks earn USDT?',
    answer:
      'Open Earn, pick an available task, follow the steps, then claim. Completed tasks add USDT to your balance.',
  },
  {
    id: 'qa-09',
    question: 'What does Multitap upgrade do?',
    answer:
      'Multitap increases how much USDT you earn when you hit a 6 — and how much energy each throw costs. Upgrade it in Boost.',
  },
  {
    id: 'qa-10',
    question: 'Is the network fee paid to the SuperDice app?',
    answer:
      'No. The fee covers TRON / TRC-20 on-chain costs to process your payout. It is a blockchain network cost, not an app charge.',
  },
  {
    id: 'qa-11',
    question: 'Where can I see live payouts?',
    answer:
      'Open the Withdraw tab to see live payout activity. Verified transfers can also be checked on Tronscan with the transaction link.',
  },
  {
    id: 'qa-12',
    question: 'What happens if I send USDT on the wrong network?',
    answer:
      'Only TRC-20 on TRON is supported. Wrong-network transfers may be lost or delayed. Double-check your wallet network before sending.',
  },
  {
    id: 'qa-13',
    question: 'How do levels work?',
    answer:
      'As your total points grow, you unlock higher SuperDice levels. Higher levels show your progress and can unlock stronger friend bonuses.',
  },
  {
    id: 'qa-14',
    question: 'Why did my roll not pay USDT?',
    answer:
      'Only a 6 pays. Other faces spend energy but do not credit USDT. Keep throwing when you have energy and aim for six.',
  },
  {
    id: 'qa-15',
    question: 'How do I invite friends?',
    answer:
      'Open Friends, tap Invite, then share via Telegram, WhatsApp, or copy your personal link. Both of you can earn bonuses.',
  },
  {
    id: 'qa-16',
    question: 'What is TRC-20?',
    answer:
      'TRC-20 is the token standard on TRON. SuperDice balances and withdrawals use USDT TRC-20 — the same USDT you see in TRON wallets.',
  },
  {
    id: 'qa-17',
    question: 'Can I play on desktop?',
    answer:
      'SuperDice is built as a Telegram Mini App. For the best experience, open it from Telegram on your phone.',
  },
  {
    id: 'qa-18',
    question: 'How long does a withdrawal take?',
    answer:
      'After the network fee confirms on TRON (often about 5–10 minutes), payout processing typically continues shortly after.',
  },
  {
    id: 'qa-19',
    question: 'What does the Energy Limit upgrade do?',
    answer:
      'It raises your maximum energy so you can roll more times before waiting. Find it in Boost next to Multitap.',
  },
  {
    id: 'qa-20',
    question: 'How do I refill energy faster?',
    answer:
      'Energy regenerates over time. You can also use available refills and upgrade your energy limit so each session lasts longer.',
  },
  {
    id: 'qa-21',
    question: 'Is SuperDice free to start?',
    answer:
      'Yes — open the Mini App, roll with your starting energy, claim daily check-in, complete tasks, and invite friends to grow faster.',
  },
  {
    id: 'qa-22',
    question: 'What wallet address should I use?',
    answer:
      'Use a TRON address that starts with T and supports USDT TRC-20. Exchange deposit addresses must also be TRC-20 USDT.',
  },
  {
    id: 'qa-23',
    question: 'Why do I see a leaderboard?',
    answer:
      'The Withdraw screen shows top players by USDT balance so you can track the community and see how competitive the vault is.',
  },
  {
    id: 'qa-24',
    question: 'Do friends get a bonus when they join?',
    answer:
      'Yes. When someone joins with your invite link, both of you receive a referral USDT bonus according to the Friends rewards table.',
  },
  {
    id: 'qa-25',
    question: 'What if my energy is zero?',
    answer:
      'You cannot throw until energy recovers or you refill. Open Boost to upgrade capacity, or wait for the automatic recharge.',
  },
  {
    id: 'qa-26',
    question: 'Can I verify a payout on-chain?',
    answer:
      'Yes. Open the transaction on Tronscan from the live payout card or channel post. Real TRC-20 transfers are public on TRON.',
  },
  {
    id: 'qa-27',
    question: 'What does “Hit six · bank USDT” mean?',
    answer:
      'It is the core loop: roll the dice, land on six, and bank USDT into your SuperDice balance ready for later withdrawal.',
  },
  {
    id: 'qa-28',
    question: 'How often can I claim the daily bonus?',
    answer:
      'Once every UTC day. After you claim, the Game screen shows a countdown until the next free check-in unlocks.',
  },
  {
    id: 'qa-29',
    question: 'Do offline earnings last forever?',
    answer:
      'No. The Miner accrues for a limited inactive window. Check in regularly so you do not miss accumulated USDT.',
  },
  {
    id: 'qa-30',
    question: 'Where do I upgrade Multitap and Energy?',
    answer:
      'Open Boost from the Game screen. There you can spend USDT balance to raise Multitap power and energy capacity.',
  },
  {
    id: 'qa-31',
    question: 'What should I do first as a new player?',
    answer:
      'Roll a few times, claim daily check-in, start the Miner upgrade path, complete an Earn task, and share your invite link.',
  },
  {
    id: 'qa-32',
    question: 'Why is TRON mentioned so often?',
    answer:
      'Because withdrawals settle as USDT TRC-20 on TRON. Understanding the network helps you avoid wrong-chain mistakes.',
  },
  {
    id: 'qa-33',
    question: 'Can I share my invite on social apps?',
    answer:
      'Yes. Friends → Invite opens WhatsApp, Telegram, X, Facebook, SMS, and more — or copy the link and paste anywhere.',
  },
  {
    id: 'qa-34',
    question: 'What is a lucky streak?',
    answer:
      'Hitting several 6s in a row builds your streak on the Game screen. It is a fun way to track hot rolls and momentum.',
  },
  {
    id: 'qa-35',
    question: 'Are channel payout posts real?',
    answer:
      'Announced payouts include a Tronscan link so you can verify the TRC-20 transfer on the public TRON blockchain.',
  },
  {
    id: 'qa-36',
    question: 'How do I open SuperDice again?',
    answer:
      'Open Telegram, find @Daily_Dice_Bot, and launch the Mini App. Your progress stays linked to your Telegram account.',
  },
  {
    id: 'qa-37',
    question: 'What if a task is still pending?',
    answer:
      'Some tasks need a short wait after you start. Return to Earn, open the task, and tap check when the timer finishes.',
  },
  {
    id: 'qa-38',
    question: 'Does Premium Telegram help referrals?',
    answer:
      'Yes. Inviting a friend who has Telegram Premium unlocks the higher referral USDT bonus for both of you.',
  },
  {
    id: 'qa-39',
    question: 'Why upgrade the Miner early?',
    answer:
      'A stronger Miner grows your balance even while you sleep — as long as you return before the inactive limit expires.',
  },
  {
    id: 'qa-40',
    question: 'What currency is shown in my balance?',
    answer:
      'Your balance is tracked as USDT for TRC-20 withdrawals. The Game, Mine, Earn, and Withdraw screens all use that unit.',
  },
];

export function buildQaChannelMessage(item: QaItem): string {
  return (
    `❓ <b>SuperDice Q&amp;A</b>\n\n` +
    `<b>Q:</b> ${escapeHtml(item.question)}\n\n` +
    `<b>A:</b> ${escapeHtml(item.answer)}\n\n` +
    `🎲 Open <b>@Daily_Dice_Bot</b> and keep rolling for USDT TRC-20.`
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function pickNextQa(usedIds: string[]): QaItem {
  const unused = SUPERDICE_QA.filter((q) => !usedIds.includes(q.id));
  const pool = unused.length > 0 ? unused : SUPERDICE_QA;
  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
}
