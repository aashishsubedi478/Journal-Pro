import { Trade, PropAccount, BacktestMetrics, BacktestEquityPoint } from "../types";

export function computeBacktestMetrics(
  trades: Trade[],
  account?: PropAccount | null
): BacktestMetrics {
  if (!trades || trades.length === 0) {
    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      breakevens: 0,
      winRate: 0,
      winRateExcludingBE: 0,
      profitFactor: 0,
      expectancyR: 0,
      expectancyDollar: 0,
      totalR: 0,
      netPnL: 0,
      grossProfit: 0,
      grossLoss: 0,
      avgWinR: 0,
      avgLossR: 0,
      avgWinDollar: 0,
      avgLossDollar: 0,
      maxWinStreak: 0,
      maxLossStreak: 0,
      maxDrawdownR: 0,
      maxDrawdownDollar: 0,
      maxDrawdownPercent: 0,
      longTrades: 0,
      longWins: 0,
      longWinRate: 0,
      shortTrades: 0,
      shortWins: 0,
      shortWinRate: 0,
      bestTradeR: 0,
      worstTradeR: 0,
    };
  }

  const initialBal = account?.initialBalance || 100000;
  const riskPct = account?.riskPerTradePercent || 1;
  const riskDollar = (initialBal * riskPct) / 100;

  // Sort trades chronologically
  const sorted = [...trades].sort(
    (a, b) =>
      new Date(`${a.date}T${a.entryTime || "00:00"}`).getTime() -
      new Date(`${b.date}T${b.entryTime || "00:00"}`).getTime()
  );

  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let totalR = 0;
  let winRTotal = 0;
  let lossRTotal = 0;

  let longTrades = 0;
  let longWins = 0;
  let shortTrades = 0;
  let shortWins = 0;

  let currentWinStreak = 0;
  let currentLossStreak = 0;
  let maxWinStreak = 0;
  let maxLossStreak = 0;

  let peakR = 0;
  let currentR = 0;
  let maxDrawdownR = 0;

  let peakPnL = 0;
  let currentPnL = 0;
  let maxDrawdownDollar = 0;

  let bestTradeR = -Infinity;
  let worstTradeR = Infinity;

  for (const trade of sorted) {
    let r = Number(trade.rMultiple);
    let pnl = Number(trade.pnl);

    // If R multiple is missing or 0 but PnL is provided, estimate R
    if (isNaN(r) || (r === 0 && pnl !== 0)) {
      r = pnl !== 0 && riskDollar > 0 ? Number((pnl / riskDollar).toFixed(2)) : 0;
    }

    // If PnL is missing but R is provided, estimate PnL
    if (isNaN(pnl) || (pnl === 0 && r !== 0)) {
      pnl = Number((r * riskDollar).toFixed(2));
    }

    totalR += r;
    if (r > bestTradeR) bestTradeR = r;
    if (r < worstTradeR) worstTradeR = r;

    // Track direction metrics
    if (trade.direction === "LONG") {
      longTrades++;
      if (r > 0 || pnl > 0) longWins++;
    } else {
      shortTrades++;
      if (r > 0 || pnl > 0) shortWins++;
    }

    // Win, Loss, Breakeven
    if (r > 0 || pnl > 0) {
      wins++;
      grossProfit += Math.max(pnl, r * riskDollar);
      winRTotal += r;
      currentWinStreak++;
      currentLossStreak = 0;
      if (currentWinStreak > maxWinStreak) maxWinStreak = currentWinStreak;
    } else if (r < 0 || pnl < 0) {
      losses++;
      grossLoss += Math.abs(pnl !== 0 ? pnl : r * riskDollar);
      lossRTotal += Math.abs(r);
      currentLossStreak++;
      currentWinStreak = 0;
      if (currentLossStreak > maxLossStreak) maxLossStreak = currentLossStreak;
    } else {
      breakevens++;
      currentWinStreak = 0;
      currentLossStreak = 0;
    }

    // Drawdown in R
    currentR += r;
    if (currentR > peakR) peakR = currentR;
    const ddR = peakR - currentR;
    if (ddR > maxDrawdownR) maxDrawdownR = ddR;

    // Drawdown in $
    currentPnL += pnl;
    if (currentPnL > peakPnL) peakPnL = currentPnL;
    const dd$ = peakPnL - currentPnL;
    if (dd$ > maxDrawdownDollar) maxDrawdownDollar = dd$;
  }

  const totalTrades = sorted.length;
  const winRate = totalTrades > 0 ? Number(((wins / totalTrades) * 100).toFixed(1)) : 0;
  const decisiveTrades = wins + losses;
  const winRateExcludingBE =
    decisiveTrades > 0 ? Number(((wins / decisiveTrades) * 100).toFixed(1)) : 0;

  const profitFactor =
    grossLoss > 0
      ? Number((grossProfit / grossLoss).toFixed(2))
      : grossProfit > 0
      ? 99.99
      : 0;

  const expectancyR = totalTrades > 0 ? Number((totalR / totalTrades).toFixed(2)) : 0;
  const netPnL = grossProfit - grossLoss;
  const expectancyDollar = totalTrades > 0 ? Number((netPnL / totalTrades).toFixed(2)) : 0;

  const avgWinR = wins > 0 ? Number((winRTotal / wins).toFixed(2)) : 0;
  const avgLossR = losses > 0 ? Number((lossRTotal / losses).toFixed(2)) : 0;
  const avgWinDollar = wins > 0 ? Number((grossProfit / wins).toFixed(2)) : 0;
  const avgLossDollar = losses > 0 ? Number((grossLoss / losses).toFixed(2)) : 0;

  const maxDrawdownPercent =
    initialBal > 0 ? Number(((maxDrawdownDollar / initialBal) * 100).toFixed(1)) : 0;

  const longWinRate =
    longTrades > 0 ? Number(((longWins / longTrades) * 100).toFixed(1)) : 0;
  const shortWinRate =
    shortTrades > 0 ? Number(((shortWins / shortTrades) * 100).toFixed(1)) : 0;

  return {
    totalTrades,
    wins,
    losses,
    breakevens,
    winRate,
    winRateExcludingBE,
    profitFactor,
    expectancyR,
    expectancyDollar,
    totalR: Number(totalR.toFixed(2)),
    netPnL: Number(netPnL.toFixed(2)),
    grossProfit: Number(grossProfit.toFixed(2)),
    grossLoss: Number(grossLoss.toFixed(2)),
    avgWinR,
    avgLossR,
    avgWinDollar,
    avgLossDollar,
    maxWinStreak,
    maxLossStreak,
    maxDrawdownR: Number(maxDrawdownR.toFixed(2)),
    maxDrawdownDollar: Number(maxDrawdownDollar.toFixed(2)),
    maxDrawdownPercent,
    longTrades,
    longWins,
    longWinRate,
    shortTrades,
    shortWins,
    shortWinRate,
    bestTradeR: bestTradeR === -Infinity ? 0 : Number(bestTradeR.toFixed(2)),
    worstTradeR: worstTradeR === Infinity ? 0 : Number(worstTradeR.toFixed(2)),
  };
}

export function computeBacktestEquityPoints(
  trades: Trade[],
  account?: PropAccount | null
): BacktestEquityPoint[] {
  if (!trades || trades.length === 0) return [];

  const initialBal = account?.initialBalance || 100000;
  const riskPct = account?.riskPerTradePercent || 1;
  const riskDollar = (initialBal * riskPct) / 100;

  const sorted = [...trades].sort(
    (a, b) =>
      new Date(`${a.date}T${a.entryTime || "00:00"}`).getTime() -
      new Date(`${b.date}T${b.entryTime || "00:00"}`).getTime()
  );

  let cumulativeR = 0;
  let cumulativePnL = 0;
  let runningBalance = initialBal;

  const points: BacktestEquityPoint[] = [
    {
      index: 0,
      date: sorted[0]?.date || "Start",
      symbol: "BASE",
      direction: "LONG",
      outcome: "BE",
      rMultiple: 0,
      pnl: 0,
      cumulativeR: 0,
      cumulativePnL: 0,
      balance: initialBal,
    },
  ];

  sorted.forEach((trade, i) => {
    let r = Number(trade.rMultiple) || 0;
    let pnl = Number(trade.pnl);

    if (isNaN(pnl) || (pnl === 0 && r !== 0)) {
      pnl = Number((r * riskDollar).toFixed(2));
    }

    cumulativeR += r;
    cumulativePnL += pnl;
    runningBalance += pnl;

    const outcome: "WIN" | "LOSS" | "BE" =
      r > 0 || pnl > 0 ? "WIN" : r < 0 || pnl < 0 ? "LOSS" : "BE";

    points.push({
      index: i + 1,
      date: trade.date,
      symbol: trade.symbol,
      direction: trade.direction,
      outcome,
      rMultiple: Number(r.toFixed(2)),
      pnl: Number(pnl.toFixed(2)),
      cumulativeR: Number(cumulativeR.toFixed(2)),
      cumulativePnL: Number(cumulativePnL.toFixed(2)),
      balance: Number(runningBalance.toFixed(2)),
    });
  });

  return points;
}

/**
 * Calculates trade holding duration in minutes from entryTime and exitTime
 */
export function calculateTradeDurationMinutes(trade: Trade): number | null {
  if (!trade.entryTime || !trade.exitTime) return null;

  const parseTimeToMinutes = (t: string): number | null => {
    if (!t) return null;
    const parts = t.trim().split(":");
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0], 10);
    const mins = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(mins)) return null;
    return hours * 60 + mins;
  };

  const entryMins = parseTimeToMinutes(trade.entryTime);
  const exitMins = parseTimeToMinutes(trade.exitTime);

  if (entryMins === null || exitMins === null) return null;

  let diff = exitMins - entryMins;
  if (diff < 0) {
    // Crosses midnight (e.g. 23:30 to 01:15)
    diff += 24 * 60;
  }
  return diff;
}

/**
 * Formats duration in minutes into a human-readable string (e.g., "18m", "1h 24m")
 */
export function formatDurationMinutes(minutes: number | null): string {
  if (minutes === null || isNaN(minutes) || minutes < 0) return "--";
  if (minutes < 1) return "< 1m";
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMins = Math.round(minutes % 60);
  return remainingMins > 0 ? `${hours}h ${remainingMins}m` : `${hours}h`;
}

export interface FilteredBacktestStats {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number;
  lossRate: number;
  breakevenRate: number;
  totalR: number;
  avgTradeR: number;
  avgWinR: number;
  avgLossR: number;
  totalPnL: number;
  avgHoldMinutes: number | null;
  winHoldMinutes: number | null;
  lossHoldMinutes: number | null;
  baselineWinRate: number;
  winRateDelta: number;
  baselineAvgR: number;
  avgRDelta: number;
}

/**
 * Computes deep win rate, loss rate, avg R, and hold duration stats for the filtered trades slice
 */
export function computeFilteredBacktestStats(
  filteredTrades: Trade[],
  allTrades: Trade[]
): FilteredBacktestStats {
  const total = filteredTrades.length;
  if (total === 0) {
    const allTotal = allTrades.length;
    const allWins = allTrades.filter((t) => (t.rMultiple || 0) > 0 || (t.pnl || 0) > 0).length;
    const baseWR = allTotal > 0 ? Number(((allWins / allTotal) * 100).toFixed(1)) : 0;
    const baseTotalR = allTrades.reduce((acc, t) => acc + (Number(t.rMultiple) || 0), 0);
    const baseAvgR = allTotal > 0 ? Number((baseTotalR / allTotal).toFixed(2)) : 0;

    return {
      totalTrades: 0,
      wins: 0,
      losses: 0,
      breakevens: 0,
      winRate: 0,
      lossRate: 0,
      breakevenRate: 0,
      totalR: 0,
      avgTradeR: 0,
      avgWinR: 0,
      avgLossR: 0,
      totalPnL: 0,
      avgHoldMinutes: null,
      winHoldMinutes: null,
      lossHoldMinutes: null,
      baselineWinRate: baseWR,
      winRateDelta: 0,
      baselineAvgR: baseAvgR,
      avgRDelta: 0,
    };
  }

  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let totalR = 0;
  let winRTotal = 0;
  let lossRTotal = 0;
  let totalPnL = 0;

  const allHoldMinutes: number[] = [];
  const winHoldMinutes: number[] = [];
  const lossHoldMinutes: number[] = [];

  for (const trade of filteredTrades) {
    const r = Number(trade.rMultiple) || 0;
    const pnl = Number(trade.pnl) || 0;
    totalR += r;
    totalPnL += pnl;

    const duration = calculateTradeDurationMinutes(trade);
    if (duration !== null) {
      allHoldMinutes.push(duration);
    }

    if (r > 0 || pnl > 0) {
      wins++;
      winRTotal += r;
      if (duration !== null) winHoldMinutes.push(duration);
    } else if (r < 0 || pnl < 0) {
      losses++;
      lossRTotal += Math.abs(r);
      if (duration !== null) lossHoldMinutes.push(duration);
    } else {
      breakevens++;
    }
  }

  const winRate = Number(((wins / total) * 100).toFixed(1));
  const lossRate = Number(((losses / total) * 100).toFixed(1));
  const breakevenRate = Number(((breakevens / total) * 100).toFixed(1));
  const avgTradeR = Number((totalR / total).toFixed(2));
  const avgWinR = wins > 0 ? Number((winRTotal / wins).toFixed(2)) : 0;
  const avgLossR = losses > 0 ? Number((lossRTotal / losses).toFixed(2)) : 0;

  const avgHoldMinutes =
    allHoldMinutes.length > 0
      ? Math.round(allHoldMinutes.reduce((a, b) => a + b, 0) / allHoldMinutes.length)
      : null;

  const winHoldMins =
    winHoldMinutes.length > 0
      ? Math.round(winHoldMinutes.reduce((a, b) => a + b, 0) / winHoldMinutes.length)
      : null;

  const lossHoldMins =
    lossHoldMinutes.length > 0
      ? Math.round(lossHoldMinutes.reduce((a, b) => a + b, 0) / lossHoldMinutes.length)
      : null;

  // Baseline comparison
  const allTotal = allTrades.length;
  const allWins = allTrades.filter((t) => (t.rMultiple || 0) > 0 || (t.pnl || 0) > 0).length;
  const baselineWinRate = allTotal > 0 ? Number(((allWins / allTotal) * 100).toFixed(1)) : 0;
  const winRateDelta = Number((winRate - baselineWinRate).toFixed(1));

  const allTotalR = allTrades.reduce((acc, t) => acc + (Number(t.rMultiple) || 0), 0);
  const baselineAvgR = allTotal > 0 ? Number((allTotalR / allTotal).toFixed(2)) : 0;
  const avgRDelta = Number((avgTradeR - baselineAvgR).toFixed(2));

  return {
    totalTrades: total,
    wins,
    losses,
    breakevens,
    winRate,
    lossRate,
    breakevenRate,
    totalR: Number(totalR.toFixed(2)),
    avgTradeR,
    avgWinR,
    avgLossR,
    totalPnL: Number(totalPnL.toFixed(2)),
    avgHoldMinutes,
    winHoldMinutes: winHoldMins,
    lossHoldMinutes: lossHoldMins,
    baselineWinRate,
    winRateDelta,
    baselineAvgR,
    avgRDelta,
  };
}
