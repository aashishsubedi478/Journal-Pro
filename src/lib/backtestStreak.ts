import { Trade, PropAccount } from "../types";

export interface DayStreakItem {
  date: string; // YYYY-MM-DD
  dayName: string; // "Mon", "Tue", etc.
  isCompleted: boolean;
  hours: number;
  tradesCount: number;
  isToday: boolean;
}

export interface BacktestStreakStats {
  currentStreak: number;
  bestStreak: number;
  totalActiveDays: number;
  todayHours: number;
  todayTradesCount: number;
  isTodayCompleted: boolean;
  recentWeek: DayStreakItem[];
}

export interface TradingFactItem {
  id: number;
  category: "Edge & Probability" | "Risk Management" | "Deep Practice" | "Psychology";
  quote: string;
  source: string;
  actionTip: string;
}

export const MOTIVATIONAL_TRADING_FACTS: TradingFactItem[] = [
  {
    id: 1,
    category: "Deep Practice",
    quote: "1 hour of deliberate replay study a day equals 365 hours of tape reading a year. 90% of unprofitable retail traders enter live accounts without ever backtesting 30 trades of their setup.",
    source: "Institutional Prop Desk Axiom",
    actionTip: "Build pattern recognition in simulation so you execute without hesitation when real capital is on the line.",
  },
  {
    id: 2,
    category: "Edge & Probability",
    quote: "A trader with a modest 40% win rate and a 1:2.5 Risk-to-Reward ratio generates +40R over 100 trades while risking just 1% per setup.",
    source: "Mathematical Expectancy Rule",
    actionTip: "Stop hunting for a 90% win rate holy grail. Master risk:reward and disciplined invalidation stops.",
  },
  {
    id: 3,
    category: "Psychology",
    quote: "Consistency is a state of mind that has at its core the fundamental objective to accept risk without emotional hesitation.",
    source: "Mark Douglas (Trading in the Zone)",
    actionTip: "Every trade is just a statistical sample. Never let the outcome of 1 trade shake your trust in your 100-trade edge.",
  },
  {
    id: 4,
    category: "Risk Management",
    quote: "The single biggest differentiator between traders who get funded payouts and those who fail evaluations is not their strategy—it is refusing to break maximum daily loss.",
    source: "Prop Firm Payout Analytics",
    actionTip: "Protect your daily drawdown limit like your lifeline. When you hit -1.5R in a session, close the terminal.",
  },
  {
    id: 5,
    category: "Edge & Probability",
    quote: "Institutional liquidity rests above old highs and below old lows. Market makers manipulate price into these pools to engineer counter-party fills before true expansion.",
    source: "Smart Money Concepts (SMC/ICT)",
    actionTip: "Don't buy at old highs or short at old lows; wait for the raid, market structure shift (MSS), and FVG discount entry.",
  },
  {
    id: 6,
    category: "Deep Practice",
    quote: "Backtesting is where confidence is born. When a 3-trade drawdown strikes in live markets, only the trader who has seen 500 replay setups knows the edge remains intact.",
    source: "Tom Dante (Pro Trader)",
    actionTip: "Log the context, session, and emotion on every backtest bar. Treat historical data with the same respect as live capital.",
  },
  {
    id: 7,
    category: "Psychology",
    quote: "If you can't accept losing $100 on this setup right now, you should not be clicking the buy button. Fear of loss creates late entries and premature exits.",
    source: "Yvan Byeajee",
    actionTip: "Pre-define your dollar risk before setting the order. Once filled, accept that the money is pledged to the market.",
  },
];

const LOCAL_STORAGE_KEY_HOURS = "proptrade_daily_backtest_time";

/**
 * Retrieve backtest time map from localStorage (dateStr -> hours)
 */
export const getDailyBacktestTimeMap = (): Record<string, number> => {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_HOURS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        return parsed;
      }
    }
  } catch {}
  return {};
};

/**
 * Save backtest time for a specific date in hours
 */
export const setDailyBacktestHours = (dateStr: string, hours: number): void => {
  try {
    const map = getDailyBacktestTimeMap();
    map[dateStr] = Math.max(0, Number(hours.toFixed(2)));
    localStorage.setItem(LOCAL_STORAGE_KEY_HOURS, JSON.stringify(map));
  } catch {}
};

/**
 * Add hours or minutes to a specific date's backtesting time
 */
export const addDailyBacktestTime = (dateStr: string, addHours: number): number => {
  const map = getDailyBacktestTimeMap();
  const current = map[dateStr] || 0;
  const updated = Math.max(0, Number((current + addHours).toFixed(2)));
  map[dateStr] = updated;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY_HOURS, JSON.stringify(map));
  } catch {}
  return updated;
};

/**
 * Calculates Backtesting Streak Day statistics based on:
 * 1) If user entered data in the backtesting account on that date (trade recorded)
 * 2) If backtesting time for that day exceeds 1 hour (>= 1.0 hr)
 */
export const computeBacktestStreak = (
  trades: Trade[],
  accounts: PropAccount[]
): BacktestStreakStats => {
  const backtestAccountIds = new Set(
    accounts.filter((a) => a.accountType === "backtesting").map((a) => a.id)
  );

  // Group qualifying backtest trades by day (either trade.date or createdAt)
  const tradesByDay: Record<string, number> = {};
  trades.forEach((t) => {
    const isBacktestTrade =
      t.isBacktest === true || backtestAccountIds.has(t.accountId);
    if (!isBacktestTrade) return;

    // Count both the logged trade execution date and creation date
    const d1 = t.date;
    if (d1) tradesByDay[d1] = (tradesByDay[d1] || 0) + 1;

    if (t.createdAt && typeof t.createdAt === "string") {
      const d2 = t.createdAt.slice(0, 10);
      if (d2 && d2 !== d1) {
        tradesByDay[d2] = (tradesByDay[d2] || 0) + 1;
      }
    }
  });

  const timeMap = getDailyBacktestTimeMap();

  // Helper to check if a specific date qualifies as a streak day:
  // Rule 1: Trade entered in backtesting account (tradesCount > 0)
  // Rule 2: Backtesting time exceeds 1 hour (hours >= 1.0)
  const isDateQualified = (dateStr: string): boolean => {
    const tradesCount = tradesByDay[dateStr] || 0;
    const hours = timeMap[dateStr] || 0;
    return tradesCount > 0 || hours >= 1.0;
  };

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const todayTradesCount = tradesByDay[todayStr] || 0;
  const todayHours = timeMap[todayStr] || 0;
  const isTodayCompleted = isDateQualified(todayStr);

  // Compute active days set
  const allActiveDates = new Set<string>();
  Object.keys(tradesByDay).forEach((d) => {
    if (tradesByDay[d] > 0) allActiveDates.add(d);
  });
  Object.keys(timeMap).forEach((d) => {
    if (timeMap[d] >= 1.0) allActiveDates.add(d);
  });

  // Calculate current consecutive streak ending today or yesterday
  let streak = 0;
  const checkDate = new Date(today);

  // If today is completed, start counting from today backwards
  // If today is not completed yet, start counting from yesterday backwards without breaking yesterday's streak
  if (isTodayCompleted) {
    while (true) {
      const dStr = checkDate.toISOString().split("T")[0];
      if (isDateQualified(dStr)) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
  } else {
    // Check yesterday
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yStr = yesterday.toISOString().split("T")[0];
    if (isDateQualified(yStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
      while (true) {
        const dStr = checkDate.toISOString().split("T")[0];
        if (isDateQualified(dStr)) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }
  }

  // Calculate Best Streak across historical calendar dates
  const sortedDates = Array.from(allActiveDates).sort();
  let bestStreak = streak;
  if (sortedDates.length > 0) {
    let currentRun = 0;
    let prevDate: Date | null = null;

    for (const dStr of sortedDates) {
      const cur = new Date(dStr + "T00:00:00");
      if (!prevDate) {
        currentRun = 1;
      } else {
        const diffDays = Math.round(
          (cur.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays === 1) {
          currentRun++;
        } else if (diffDays > 1) {
          currentRun = 1;
        }
      }
      if (currentRun > bestStreak) {
        bestStreak = currentRun;
      }
      prevDate = cur;
    }
  }

  // Build Recent 7 Days (e.g. Last 6 days + Today)
  const recentWeek: DayStreakItem[] = [];
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dStr = d.toISOString().split("T")[0];
    const dayName = dayNames[d.getDay()];
    const hours = timeMap[dStr] || 0;
    const tradesCount = tradesByDay[dStr] || 0;
    const isCompleted = tradesCount > 0 || hours >= 1.0;

    recentWeek.push({
      date: dStr,
      dayName,
      isCompleted,
      hours,
      tradesCount,
      isToday: i === 0,
    });
  }

  return {
    currentStreak: streak,
    bestStreak: Math.max(streak, bestStreak),
    totalActiveDays: allActiveDates.size,
    todayHours,
    todayTradesCount,
    isTodayCompleted,
    recentWeek,
  };
};
