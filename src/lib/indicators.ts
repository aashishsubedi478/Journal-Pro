import {
  BacktestStrategyId,
  OHLCVBar,
  StrategyBacktestResult,
  StrategyBacktestTrade,
  StrategySignal,
  TerminalTimeframe,
} from "../types/terminal";
import { getSymbolInfo, roundPrice } from "./marketData";

export function calcSMA(closes: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < closes.length; i++) {
    sum += closes[i];
    if (i >= period) sum -= closes[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function calcEMA(closes: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (period <= 0 || closes.length < period) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += closes[i];
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < closes.length; i++) {
    ema = closes[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function calcBollingerBands(
  closes: number[],
  period = 20,
  stdDev = 2
): {
  upper: (number | null)[];
  middle: (number | null)[];
  lower: (number | null)[];
} {
  const middle = calcSMA(closes, period);
  const upper: (number | null)[] = new Array(closes.length).fill(null);
  const lower: (number | null)[] = new Array(closes.length).fill(null);

  for (let i = period - 1; i < closes.length; i++) {
    const m = middle[i];
    if (m === null) continue;
    let sqSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const diff = closes[j] - m;
      sqSum += diff * diff;
    }
    const sd = Math.sqrt(sqSum / period);
    upper[i] = m + stdDev * sd;
    lower[i] = m - stdDev * sd;
  }
  return { upper, middle, lower };
}

export function calcVWAP(bars: OHLCVBar[]): (number | null)[] {
  const out: (number | null)[] = new Array(bars.length).fill(null);
  let cumPV = 0;
  let cumV = 0;
  let lastDay = "";

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const dayKey = new Date(b.time * 1000).toISOString().slice(0, 10);
    if (dayKey !== lastDay) {
      cumPV = 0;
      cumV = 0;
      lastDay = dayKey;
    }
    const tp = (b.high + b.low + b.close) / 3;
    const vol = Math.max(1, b.volume);
    cumPV += tp * vol;
    cumV += vol;
    out[i] = cumPV / cumV;
  }
  return out;
}

export function calcRSI(closes: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;

  let avgGain = 0;
  let avgLoss = 0;
  for (let i = 1; i <= period; i++) {
    const ch = closes[i] - closes[i - 1];
    if (ch > 0) avgGain += ch;
    else avgLoss += Math.abs(ch);
  }
  avgGain /= period;
  avgLoss /= period;

  out[period] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);

  for (let i = period + 1; i < closes.length; i++) {
    const ch = closes[i] - closes[i - 1];
    const gain = ch > 0 ? ch : 0;
    const loss = ch < 0 ? Math.abs(ch) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    out[i] = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  }
  return out;
}

export function calcMACD(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): {
  macd: (number | null)[];
  signal: (number | null)[];
  histogram: (number | null)[];
} {
  const fastEma = calcEMA(closes, fast);
  const slowEma = calcEMA(closes, slow);
  const macd: (number | null)[] = closes.map((_, i) =>
    fastEma[i] !== null && slowEma[i] !== null
      ? (fastEma[i] as number) - (slowEma[i] as number)
      : null
  );

  const signal: (number | null)[] = new Array(closes.length).fill(null);
  const validValues: number[] = [];
  const validIndices: number[] = [];
  macd.forEach((v, idx) => {
    if (v !== null) {
      validValues.push(v);
      validIndices.push(idx);
    }
  });

  if (validValues.length >= signalPeriod) {
    const sigRaw = calcEMA(validValues, signalPeriod);
    sigRaw.forEach((v, idx) => {
      if (v !== null) signal[validIndices[idx]] = v;
    });
  }

  const histogram: (number | null)[] = macd.map((v, i) =>
    v !== null && signal[i] !== null ? v - (signal[i] as number) : null
  );

  return { macd, signal, histogram };
}

export function calcATR(bars: OHLCVBar[], period = 14): (number | null)[] {
  const out: (number | null)[] = new Array(bars.length).fill(null);
  if (bars.length <= period) return out;
  const trs: number[] = bars.map((b, i) => {
    if (i === 0) return b.high - b.low;
    const prevClose = bars[i - 1].close;
    return Math.max(
      b.high - b.low,
      Math.abs(b.high - prevClose),
      Math.abs(b.low - prevClose)
    );
  });

  let sum = 0;
  for (let i = 1; i <= period; i++) sum += trs[i];
  let atr = sum / period;
  out[period] = atr;

  for (let i = period + 1; i < bars.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
    out[i] = atr;
  }
  return out;
}

export interface SessionBox {
  session: "Asian" | "London" | "NY";
  startIdx: number;
  endIdx: number;
  high: number;
  low: number;
  color: string;
}

export function computeSessionBoxes(
  bars: OHLCVBar[],
  opts: { asian?: boolean; london?: boolean; ny?: boolean }
): SessionBox[] {
  const boxes: SessionBox[] = [];
  if (bars.length === 0) return boxes;

  const getSessionForHour = (h: number): "Asian" | "London" | "NY" | null => {
    if (h >= 0 && h < 7) return opts.asian !== false ? "Asian" : null;
    if (h >= 7 && h < 12) return opts.london !== false ? "London" : null;
    if (h >= 12 && h < 20) return opts.ny !== false ? "NY" : null;
    return null;
  };

  const sessionColor = (s: "Asian" | "London" | "NY") =>
    s === "Asian"
      ? "rgba(245, 158, 11, 0.14)"
      : s === "London"
      ? "rgba(59, 130, 246, 0.14)"
      : "rgba(16, 185, 129, 0.14)";

  let current: SessionBox | null = null;
  let lastDay = "";

  for (let i = 0; i < bars.length; i++) {
    const dt = new Date(bars[i].time * 1000);
    const day = dt.toISOString().slice(0, 10);
    const sess = getSessionForHour(dt.getUTCHours());

    if (!sess) {
      if (current) {
        boxes.push(current);
        current = null;
      }
      continue;
    }

    if (current && current.session === sess && day === lastDay) {
      current.endIdx = i;
      current.high = Math.max(current.high, bars[i].high);
      current.low = Math.min(current.low, bars[i].low);
    } else {
      if (current) boxes.push(current);
      current = {
        session: sess,
        startIdx: i,
        endIdx: i,
        high: bars[i].high,
        low: bars[i].low,
        color: sessionColor(sess),
      };
      lastDay = day;
    }
  }
  if (current) boxes.push(current);
  return boxes;
}

export function runStrategyBacktest(
  bars: OHLCVBar[],
  symbol: string,
  timeframe: TerminalTimeframe,
  strategyId: BacktestStrategyId,
  options: {
    initialCapital: number;
    riskPercent: number;
    rrRatio: number;
  }
): StrategyBacktestResult {
  const info = getSymbolInfo(symbol);
  const closes = bars.map((b) => b.close);
  const atr = calcATR(bars, 14);
  const ema9 = calcEMA(closes, 9);
  const ema20 = calcEMA(closes, 20);
  const rsi = calcRSI(closes, 14);
  const bb = calcBollingerBands(closes, 20, 2);

  const strategyNames: Record<BacktestStrategyId, string> = {
    ema_cross: "EMA 9 / 20 Momentum Crossover",
    session_breakout: "Asian Range Liquidity Breakout",
    rsi_reversion: "RSI (30/70) Mean Reversion",
    bb_breakout: "Bollinger Band Volatility Breakout",
  };

  let equity = options.initialCapital;
  let peakEquity = equity;
  let maxDrawdownDollar = 0;
  let maxDrawdownPct = 0;

  const trades: StrategyBacktestTrade[] = [];
  const signals: StrategySignal[] = [];
  const equityCurve: { index: number; equity: number; time: number }[] = [
    { index: 0, equity, time: bars[0]?.time || 0 },
  ];

  // Track Asian range for session_breakout
  let asianHigh = -Infinity;
  let asianLow = Infinity;
  let lastBreakoutDay = "";

  let openPos: {
    direction: "LONG" | "SHORT";
    entryIdx: number;
    entryTime: number;
    entryPrice: number;
    sl: number;
    tp: number;
    riskDollar: number;
  } | null = null;

  for (let i = 22; i < bars.length; i++) {
    const b = bars[i];
    const dt = new Date(b.time * 1000);
    const utcHour = dt.getUTCHours();
    const dayKey = dt.toISOString().slice(0, 10);

    if (utcHour >= 0 && utcHour < 7) {
      if (dayKey !== lastBreakoutDay && utcHour === 0) {
        asianHigh = b.high;
        asianLow = b.low;
      } else {
        asianHigh = Math.max(asianHigh, b.high);
        asianLow = Math.min(asianLow, b.low);
      }
    }

    // Check active trade exit first
    if (openPos) {
      let exitPrice: number | null = null;
      let exitReason: "TP" | "SL" = "SL";

      if (openPos.direction === "LONG") {
        if (b.low <= openPos.sl) {
          exitPrice = openPos.sl;
          exitReason = "SL";
        } else if (b.high >= openPos.tp) {
          exitPrice = openPos.tp;
          exitReason = "TP";
        }
      } else {
        if (b.high >= openPos.sl) {
          exitPrice = openPos.sl;
          exitReason = "SL";
        } else if (b.low <= openPos.tp) {
          exitPrice = openPos.tp;
          exitReason = "TP";
        }
      }

      if (exitPrice !== null) {
        const rMult = exitReason === "TP" ? options.rrRatio : -1;
        const pnl = Math.round(openPos.riskDollar * rMult * 100) / 100;
        equity = Math.round((equity + pnl) * 100) / 100;
        peakEquity = Math.max(peakEquity, equity);
        const ddDollar = peakEquity - equity;
        const ddPct = peakEquity > 0 ? (ddDollar / peakEquity) * 100 : 0;
        maxDrawdownDollar = Math.max(maxDrawdownDollar, ddDollar);
        maxDrawdownPct = Math.max(maxDrawdownPct, ddPct);

        trades.push({
          id: `bt-${i}`,
          direction: openPos.direction,
          entryTime: openPos.entryTime,
          exitTime: b.time,
          entryPrice: openPos.entryPrice,
          exitPrice: roundPrice(exitPrice, info.decimals),
          pnl,
          rMultiple: rMult,
          exitReason,
        });
        equityCurve.push({ index: trades.length, equity, time: b.time });
        openPos = null;
      }
    }

    if (openPos) continue;

    // Evaluate signal entry
    let signalDir: "LONG" | "SHORT" | null = null;
    const curAtr = atr[i] || b.close * info.volatility * 1.5;

    if (strategyId === "ema_cross") {
      const f0 = ema9[i - 1],
        s0 = ema20[i - 1],
        f1 = ema9[i],
        s1 = ema20[i];
      if (f0 !== null && s0 !== null && f1 !== null && s1 !== null) {
        if (f0 <= s0 && f1 > s1) signalDir = "LONG";
        else if (f0 >= s0 && f1 < s1) signalDir = "SHORT";
      }
    } else if (strategyId === "rsi_reversion") {
      const r0 = rsi[i - 1],
        r1 = rsi[i];
      if (r0 !== null && r1 !== null) {
        if (r0 <= 32 && r1 > 32) signalDir = "LONG";
        else if (r0 >= 68 && r1 < 68) signalDir = "SHORT";
      }
    } else if (strategyId === "bb_breakout") {
      const u = bb.upper[i],
        l = bb.lower[i];
      const uPrev = bb.upper[i - 1],
        lPrev = bb.lower[i - 1];
      if (u !== null && l !== null && uPrev !== null && lPrev !== null) {
        if (bars[i - 1].close <= uPrev && b.close > u) signalDir = "LONG";
        else if (bars[i - 1].close >= lPrev && b.close < l) signalDir = "SHORT";
      }
    } else if (strategyId === "session_breakout") {
      if (
        utcHour >= 7 &&
        utcHour <= 16 &&
        dayKey !== lastBreakoutDay &&
        asianHigh > 0 &&
        asianLow < Infinity
      ) {
        if (b.close > asianHigh) {
          signalDir = "LONG";
          lastBreakoutDay = dayKey;
        } else if (b.close < asianLow) {
          signalDir = "SHORT";
          lastBreakoutDay = dayKey;
        }
      }
    }

    if (signalDir) {
      const stopDist = Math.max(curAtr * 1.35, b.close * 0.0005);
      const sl =
        signalDir === "LONG"
          ? roundPrice(b.close - stopDist, info.decimals)
          : roundPrice(b.close + stopDist, info.decimals);
      const tp =
        signalDir === "LONG"
          ? roundPrice(b.close + stopDist * options.rrRatio, info.decimals)
          : roundPrice(b.close - stopDist * options.rrRatio, info.decimals);

      const riskDollar = Math.max(
        10,
        (equity * options.riskPercent) / 100
      );

      openPos = {
        direction: signalDir,
        entryIdx: i,
        entryTime: b.time,
        entryPrice: b.close,
        sl,
        tp,
        riskDollar,
      };
      signals.push({
        time: b.time,
        index: i,
        direction: signalDir,
        price: b.close,
        label: signalDir === "LONG" ? "BUY" : "SELL",
      });
    }
  }

  const wins = trades.filter((t) => t.pnl > 0);
  const losses = trades.filter((t) => t.pnl <= 0);
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));
  const netProfit = Math.round((equity - options.initialCapital) * 100) / 100;
  const totalTrades = trades.length;
  const winRate =
    totalTrades > 0 ? Math.round((wins.length / totalTrades) * 1000) / 10 : 0;
  const profitFactor =
    grossLoss > 0
      ? Math.round((grossProfit / grossLoss) * 100) / 100
      : grossProfit > 0
      ? 99.9
      : 0;
  const expectancyR =
    totalTrades > 0
      ? Math.round(
          (trades.reduce((s, t) => s + t.rMultiple, 0) / totalTrades) * 100
        ) / 100
      : 0;

  return {
    strategyId,
    strategyName: strategyNames[strategyId],
    symbol,
    timeframe,
    netProfit,
    netProfitPct:
      Math.round((netProfit / options.initialCapital) * 10000) / 100,
    winRate,
    profitFactor,
    maxDrawdownPct: Math.round(maxDrawdownPct * 100) / 100,
    maxDrawdownDollar: Math.round(maxDrawdownDollar * 100) / 100,
    totalTrades,
    wins: wins.length,
    losses: losses.length,
    expectancyR,
    equityCurve,
    trades: trades.reverse(),
    signals,
  };
}
