import { Trade, AnalyticsData, StrategyPerformance, SessionPerformance, EmotionalPerformance, DailyPnLItem } from "../types";

export function computeAnalytics(trades: Trade[]): AnalyticsData {
  const executedTrades = (trades || []).filter(
    (t) => !t.isNoTradeDay && t.entryType !== "no_trade"
  );
  if (!executedTrades || executedTrades.length === 0) {
    return {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      breakEvenTrades: 0,
      winRate: 0,
      profitFactor: 0,
      netProfit: 0,
      grossProfit: 0,
      grossLoss: 0,
      avgWin: 0,
      avgLoss: 0,
      avgRiskReward: 0,
      expectancy: 0,
      maxDrawdown: 0,
      maxWinStreak: 0,
      maxLossStreak: 0,
      bestTrade: 0,
      worstTrade: 0,
      strategyPerformance: [],
      sessionPerformance: [],
      emotionalPerformance: [],
      dailyPnL: {},
    };
  }

  const totalTrades = executedTrades.length;
  let winningTrades = 0;
  let losingTrades = 0;
  let breakEvenTrades = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let totalR = 0;
  let bestTrade = -Infinity;
  let worstTrade = Infinity;

  // Streak calculations
  let currentWinStreak = 0;
  let currentLossStreak = 0;
  let maxWinStreak = 0;
  let maxLossStreak = 0;

  // Groupings
  const stratMap: Record<string, { name: string; trades: number; wins: number; pnl: number; totalR: number }> = {};
  const sessionMap: Record<string, { session: string; trades: number; wins: number; pnl: number }> = {};
  const emotionMap: Record<string, { emotion: string; trades: number; wins: number; pnl: number }> = {};
  const dailyPnL: Record<string, DailyPnLItem> = {};

  // Sort trades chronologically for streaks & drawdown
  const sorted = [...executedTrades].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let peakEquity = 0;
  let currentEquity = 0;
  let maxDrawdown = 0;

  for (const trade of sorted) {
    const pnl = Number(trade.pnl) || 0;
    const r = Number(trade.rMultiple) || 0;
    totalR += r;

    if (pnl > 0) {
      winningTrades++;
      grossProfit += pnl;
      currentWinStreak++;
      currentLossStreak = 0;
      if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
    } else if (pnl < 0) {
      losingTrades++;
      grossLoss += Math.abs(pnl);
      currentLossStreak++;
      currentWinStreak = 0;
      if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
    } else {
      breakEvenTrades++;
      currentWinStreak = 0;
      currentLossStreak = 0;
    }

    if (pnl > bestTrade) bestTrade = pnl;
    if (pnl < worstTrade) worstTrade = pnl;

    // Equity Curve & Drawdown
    currentEquity += pnl;
    if (currentEquity > peakEquity) {
      peakEquity = currentEquity;
    }
    const dd = peakEquity - currentEquity;
    if (dd > maxDrawdown) {
      maxDrawdown = dd;
    }

    // Daily Aggregations
    const dStr = trade.date ? trade.date.split("T")[0] : new Date().toISOString().split("T")[0];
    if (!dailyPnL[dStr]) {
      dailyPnL[dStr] = {
        date: dStr,
        pnl: 0,
        tradesCount: 0,
        wins: 0,
        losses: 0,
      };
    }
    dailyPnL[dStr].pnl += pnl;
    dailyPnL[dStr].tradesCount++;
    if (pnl > 0) dailyPnL[dStr].wins++;
    else if (pnl < 0) dailyPnL[dStr].losses++;

    // Strategy Aggregations
    const sName = trade.strategyName || "Unassigned Playbook";
    if (!stratMap[sName]) {
      stratMap[sName] = { name: sName, trades: 0, wins: 0, pnl: 0, totalR: 0 };
    }
    stratMap[sName].trades++;
    stratMap[sName].pnl += pnl;
    stratMap[sName].totalR += r;
    if (pnl > 0) stratMap[sName].wins++;

    // Session Aggregations
    const sess = trade.session || "NY AM";
    if (!sessionMap[sess]) {
      sessionMap[sess] = { session: sess, trades: 0, wins: 0, pnl: 0 };
    }
    sessionMap[sess].trades++;
    sessionMap[sess].pnl += pnl;
    if (pnl > 0) sessionMap[sess].wins++;

    // Emotion Aggregations
    const emotions = Array.isArray(trade.emotionalState) && trade.emotionalState.length > 0 ? trade.emotionalState : ["Discipline"];
    for (const em of emotions) {
      if (!emotionMap[em]) {
        emotionMap[em] = { emotion: em, trades: 0, wins: 0, pnl: 0 };
      }
      emotionMap[em].trades++;
      emotionMap[em].pnl += pnl;
      if (pnl > 0) emotionMap[em].wins++;
    }
  }

  const netProfit = grossProfit - grossLoss;
  const winRate = totalTrades > 0 ? Number(((winningTrades / totalTrades) * 100).toFixed(1)) : 0;
  const profitFactor = grossLoss > 0 ? Number((grossProfit / grossLoss).toFixed(2)) : grossProfit > 0 ? 99.9 : 0;
  const avgWin = winningTrades > 0 ? Number((grossProfit / winningTrades).toFixed(2)) : 0;
  const avgLoss = losingTrades > 0 ? Number((grossLoss / losingTrades).toFixed(2)) : 0;
  const avgRiskReward = avgLoss > 0 ? Number((avgWin / avgLoss).toFixed(2)) : 0;
  const expectancy = totalTrades > 0 ? Number(((grossProfit - grossLoss) / totalTrades).toFixed(2)) : 0;

  const strategyPerformance: StrategyPerformance[] = Object.values(stratMap).map((s) => ({
    name: s.name,
    trades: s.trades,
    wins: s.wins,
    pnl: Number(s.pnl.toFixed(2)),
    totalR: Number(s.totalR.toFixed(2)),
    winRate: s.trades > 0 ? Number(((s.wins / s.trades) * 100).toFixed(1)) : 0,
    avgR: s.trades > 0 ? Number((s.totalR / s.trades).toFixed(2)) : 0,
  }));

  const sessionPerformance: SessionPerformance[] = Object.values(sessionMap).map((s) => ({
    session: s.session,
    trades: s.trades,
    wins: s.wins,
    pnl: Number(s.pnl.toFixed(2)),
    winRate: s.trades > 0 ? Number(((s.wins / s.trades) * 100).toFixed(1)) : 0,
  }));

  const emotionalPerformance: EmotionalPerformance[] = Object.values(emotionMap).map((e) => ({
    emotion: e.emotion,
    trades: e.trades,
    wins: e.wins,
    pnl: Number(e.pnl.toFixed(2)),
    winRate: e.trades > 0 ? Number(((e.wins / e.trades) * 100).toFixed(1)) : 0,
  }));

  return {
    totalTrades,
    winningTrades,
    losingTrades,
    breakEvenTrades,
    winRate,
    profitFactor,
    netProfit: Number(netProfit.toFixed(2)),
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
    avgWin,
    avgLoss,
    avgRiskReward,
    expectancy,
    maxDrawdown: Number(maxDrawdown.toFixed(2)),
    maxWinStreak,
    maxLossStreak,
    bestTrade: bestTrade === -Infinity ? 0 : Number(bestTrade.toFixed(2)),
    worstTrade: worstTrade === Infinity ? 0 : Number(worstTrade.toFixed(2)),
    strategyPerformance,
    sessionPerformance,
    emotionalPerformance,
    dailyPnL,
  };
}
