import { Trade, AchievementBadge, PropAccount, TraderProfile } from "../types";

export function computeBadges(trades: Trade[], accounts: PropAccount[], streakDays: number): AchievementBadge[] {
  const totalTrades = trades.length;
  const winningTrades = trades.filter((t) => t.pnl > 0).length;
  const disciplinedTrades = trades.filter((t) => t.planFollowed).length;
  const bigWins = trades.filter((t) => t.rMultiple >= 3.0).length;
  const fundedAccountsCount = accounts.filter((a) => a.accountType === "funded" && a.status === "active").length;
  const totalPnl = trades.reduce((acc, t) => acc + t.pnl, 0);

  return [
    {
      id: "b-1",
      title: "Discipline Master",
      description: "Follow your trade plan strictly on 10+ logged trades.",
      icon: "🛡️",
      iconName: "ShieldCheck",
      category: "discipline",
      unlocked: disciplinedTrades >= 10,
      progress: Math.min(100, Math.round((disciplinedTrades / 10) * 100)),
      milestone: `${disciplinedTrades} / 10 Disciplined Trades`,
    },
    {
      id: "b-2",
      title: "R:R Sniper",
      description: "Execute a trade achieving 3.0R or higher reward-to-risk.",
      icon: "🎯",
      iconName: "Target",
      category: "risk",
      unlocked: bigWins >= 1,
      progress: bigWins >= 1 ? 100 : 0,
      milestone: `${bigWins} / 1 Setup with ≥ 3R`,
    },
    {
      id: "b-3",
      title: "Prop Capital Titan",
      description: "Manage 3 or more active funded accounts simultaneously.",
      icon: "💼",
      iconName: "Briefcase",
      category: "mastery",
      unlocked: fundedAccountsCount >= 3,
      progress: Math.min(100, Math.round((fundedAccountsCount / 3) * 100)),
      milestone: `${fundedAccountsCount} / 3 Funded Accounts`,
    },
    {
      id: "b-4",
      title: "Consistency Streak",
      description: "Maintain a 10-day active trading discipline streak.",
      icon: "🔥",
      iconName: "Flame",
      category: "discipline",
      unlocked: streakDays >= 10,
      progress: Math.min(100, Math.round((streakDays / 10) * 100)),
      milestone: `${streakDays} / 10 Days Streak`,
    },
    {
      id: "b-5",
      title: "Century Club",
      description: "Log 100 verified trades in your comprehensive journal.",
      icon: "🏆",
      iconName: "Award",
      category: "mastery",
      unlocked: totalTrades >= 100,
      progress: Math.min(100, Math.round((totalTrades / 100) * 100)),
      milestone: `${totalTrades} / 100 Logged Trades`,
    },
    {
      id: "b-6",
      title: "Green P&L Milestone",
      description: "Reach over $10,000 in net recorded trading profits.",
      icon: "📈",
      iconName: "TrendingUp",
      category: "profit",
      unlocked: totalPnl >= 10000,
      progress: Math.min(100, Math.max(0, Math.round((totalPnl / 10000) * 100))),
      milestone: `$${Math.round(totalPnl).toLocaleString()} / $10,000`,
    },
  ];
}

export function calculateBadges(trades: Trade[], accounts: PropAccount[], profile?: TraderProfile | null): AchievementBadge[] {
  const streak = profile?.streakDays || 14;
  return computeBadges(trades, accounts, streak);
}
