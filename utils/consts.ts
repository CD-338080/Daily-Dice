// utils/consts.ts

/**
 * This project was developed by Nikandr Surkov.
 * You may not use this code if you purchased it from any source other than the official website https://nikandr.com.
 * If you purchased it from the official website, you may use it for your own projects,
 * but you may not resell it or publish it publicly.
 * 
 * Website: https://nikandr.com
 * YouTube: https://www.youtube.com/@NikandrSurkov
 * Telegram: https://t.me/nikandr_s
 * Telegram channel for news/updates: https://t.me/clicker_game_news
 * GitHub: https://github.com/nikandr-surkov
 */

import { usdtTrc20, dollarCoin, lightning, battery, multiclick, baseGift, bigGift, paidTrophy1, paidTrophy2 } from "@/images";
import { StaticImageData } from "next/image";

export const ALLOW_ALL_DEVICES = true;

export const WALLET_MANIFEST_URL = "https://violet-traditional-rabbit-103.mypinata.cloud/ipfs/QmcFgnfXoiNtp8dvy25xA9hMEjz5AzugTuPQNTHQMTw9Tf";

export interface LevelData {
  name: string;
  minPoints: number;
  bigImage: StaticImageData;
  smallImage: StaticImageData;
  color: string;
  friendBonus: number;
  friendBonusPremium: number;
}

export const LEVELS: LevelData[] = [
  {
    name: "USDT Novice",
    minPoints: 0,
    bigImage: dollarCoin,
    smallImage: dollarCoin,
    color: "#14b8a6",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Trader",
    minPoints: 50,
    bigImage: usdtTrc20,
    smallImage: usdtTrc20,
    color: "#f59e0b",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Analyst",
    minPoints: 250,
    bigImage: lightning,
    smallImage: lightning,
    color: "#38bdf8",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Strategist",
    minPoints: 500,
    bigImage: battery,
    smallImage: battery,
    color: "#4ade80",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Portfolio Manager",
    minPoints: 1000,
    bigImage: multiclick,
    smallImage: multiclick,
    color: "#2dd4bf",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Investment Director",
    minPoints: 2000,
    bigImage: baseGift,
    smallImage: baseGift,
    color: "#a78bfa",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Wealth Manager",
    minPoints: 5000,
    bigImage: bigGift,
    smallImage: bigGift,
    color: "#f472b6",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Financial Expert",
    minPoints: 6000,
    bigImage: paidTrophy1,
    smallImage: paidTrophy1,
    color: "#fbbf24",
    friendBonus: 5,
    friendBonusPremium: 5,
  },
  {
    name: "USDT Master Trader",
    minPoints: 7000,
    bigImage: paidTrophy2,
    smallImage: paidTrophy2,
    color: "#fb7185",
    friendBonus: 5,
    friendBonusPremium: 5,
  }
];

export const DAILY_REWARDS = [
  500,
  1000,
  2500,
  5000,
  15000,
  25000,
  100000,
  500000,
  1000000,
  5000000
];

export const MAXIMUM_INACTIVE_TIME_FOR_MINE = 3*60*60*1000; // 3 hours in milliseconds

export const MAX_ENERGY_REFILLS_PER_DAY = 6;
export const ENERGY_REFILL_COOLDOWN = 60 * 60 * 1000; // 1 hour in milliseconds
export const TASK_WAIT_TIME = 60 * 60 * 1000; // 1 hour in milliseconds

export const REFERRAL_BONUS_BASE = 9;
export const REFERRAL_BONUS_PREMIUM = 9;


// Multitap
export const multitapUpgradeBasePrice = 100;
export const multitapUpgradeCostCoefficient = 2;

export const multitapUpgradeBaseBenefit = 1;
export const multitapUpgradeBenefitCoefficient = 1;

// Energy
export const energyUpgradeBasePrice = 100;
export const energyUpgradeCostCoefficient = 2;

export const energyUpgradeBaseBenefit = 50;
export const energyUpgradeBenefitCoefficient = 1;

// Mine (profit per hour)
export const mineUpgradeBasePrice = 10;
export const mineUpgradeCostCoefficient = 1.5;

export const mineUpgradeBaseBenefit = 10;
export const mineUpgradeBenefitCoefficient = 1.2;