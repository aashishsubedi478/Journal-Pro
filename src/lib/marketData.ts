import {
  EconomicEvent,
  OHLCVBar,
  TerminalSymbolInfo,
  TerminalTimeframe,
} from "../types/terminal";

export const TERMINAL_SYMBOLS: TerminalSymbolInfo[] = [
  {
    symbol: "BTCUSDT",
    displayName: "BTC / USDT",
    description: "Bitcoin Perpetual / Spot",
    category: "Crypto",
    assetClass: "crypto",
    decimals: 2,
    basePrice: 96420.0,
    volatility: 0.0042,
    pipValuePerLot: 1,
    unitLabel: "BTC",
    binanceSymbol: "BTCUSDT",
  },
  {
    symbol: "ETHUSDT",
    displayName: "ETH / USDT",
    description: "Ethereum Perpetual / Spot",
    category: "Crypto",
    assetClass: "crypto",
    decimals: 2,
    basePrice: 3418.5,
    volatility: 0.0052,
    pipValuePerLot: 1,
    unitLabel: "ETH",
    binanceSymbol: "ETHUSDT",
  },
  {
    symbol: "EURUSD",
    displayName: "EUR / USD",
    description: "Euro / US Dollar",
    category: "Forex",
    assetClass: "forex",
    decimals: 5,
    basePrice: 1.0542,
    volatility: 0.00085,
    pipValuePerLot: 100000,
    unitLabel: "Lots",
  },
  {
    symbol: "GBPUSD",
    displayName: "GBP / USD",
    description: "British Pound / US Dollar",
    category: "Forex",
    assetClass: "forex",
    decimals: 5,
    basePrice: 1.2618,
    volatility: 0.00095,
    pipValuePerLot: 100000,
    unitLabel: "Lots",
  },
  {
    symbol: "US500",
    displayName: "US500 (S&P 500)",
    description: "S&P 500 E-Mini Index CFD",
    category: "Indices",
    assetClass: "indices",
    decimals: 2,
    basePrice: 5984.25,
    volatility: 0.0018,
    pipValuePerLot: 50,
    unitLabel: "Contracts",
  },
  {
    symbol: "NAS100",
    displayName: "NAS100 (NDX)",
    description: "Nasdaq 100 E-Mini Index CFD",
    category: "Indices",
    assetClass: "indices",
    decimals: 2,
    basePrice: 20892.5,
    volatility: 0.0024,
    pipValuePerLot: 20,
    unitLabel: "Contracts",
  },
  {
    symbol: "NVDA",
    displayName: "NVDA",
    description: "NVIDIA Corporation (NASDAQ)",
    category: "Stocks",
    assetClass: "stocks",
    decimals: 2,
    basePrice: 138.6,
    volatility: 0.0048,
    pipValuePerLot: 1,
    unitLabel: "Shares",
  },
  {
    symbol: "AAPL",
    displayName: "AAPL",
    description: "Apple Inc. (NASDAQ)",
    category: "Stocks",
    assetClass: "stocks",
    decimals: 2,
    basePrice: 234.8,
    volatility: 0.0026,
    pipValuePerLot: 1,
    unitLabel: "Shares",
  },
  {
    symbol: "XAUUSD",
    displayName: "XAU / USD",
    description: "Gold Spot / US Dollar",
    category: "Forex",
    assetClass: "forex",
    decimals: 2,
    basePrice: 2642.5,
    volatility: 0.0019,
    pipValuePerLot: 100,
    unitLabel: "Lots",
  },
  {
    symbol: "USDJPY",
    displayName: "USD / JPY",
    description: "US Dollar / Japanese Yen",
    category: "Forex",
    assetClass: "forex",
    decimals: 3,
    basePrice: 151.42,
    volatility: 0.0011,
    pipValuePerLot: 1000,
    unitLabel: "Lots",
  },
  {
    symbol: "US30",
    displayName: "US30 (Dow)",
    description: "Dow Jones 30 Index CFD",
    category: "Indices",
    assetClass: "indices",
    decimals: 1,
    basePrice: 44720.0,
    volatility: 0.0017,
    pipValuePerLot: 5,
    unitLabel: "Contracts",
  },
  {
    symbol: "SOLUSDT",
    displayName: "SOL / USDT",
    description: "Solana Perpetual / Spot",
    category: "Crypto",
    assetClass: "crypto",
    decimals: 2,
    basePrice: 238.4,
    volatility: 0.0064,
    pipValuePerLot: 1,
    unitLabel: "SOL",
    binanceSymbol: "SOLUSDT",
  },
  {
    symbol: "TSLA",
    displayName: "TSLA",
    description: "Tesla Inc. (NASDAQ)",
    category: "Stocks",
    assetClass: "stocks",
    decimals: 2,
    basePrice: 332.9,
    volatility: 0.0068,
    pipValuePerLot: 1,
    unitLabel: "Shares",
  },
  {
    symbol: "MSFT",
    displayName: "MSFT",
    description: "Microsoft Corp. (NASDAQ)",
    category: "Stocks",
    assetClass: "stocks",
    decimals: 2,
    basePrice: 422.9,
    volatility: 0.0024,
    pipValuePerLot: 1,
    unitLabel: "Shares",
  },
];

export function getSymbolInfo(symbol: string): TerminalSymbolInfo {
  return (
    TERMINAL_SYMBOLS.find((s) => s.symbol === symbol) || TERMINAL_SYMBOLS[0]
  );
}

export function timeframeToSeconds(tf: TerminalTimeframe): number {
  switch (tf) {
    case "1m":
      return 60;
    case "5m":
      return 300;
    case "15m":
      return 900;
    case "1H":
      return 3600;
    case "4H":
      return 14400;
    case "1D":
      return 86400;
    case "1W":
      return 604800;
  }
}

export function toBinanceInterval(tf: TerminalTimeframe): string {
  switch (tf) {
    case "1m":
      return "1m";
    case "5m":
      return "5m";
    case "15m":
      return "15m";
    case "1H":
      return "1h";
    case "4H":
      return "4h";
    case "1D":
      return "1d";
    case "1W":
      return "1w";
  }
}

// Deterministic PRNG so symbol+timeframe charts remain consistent across reloads
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function roundPrice(price: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(price * factor) / factor;
}

/**
 * Generates high-precision institutional OHLCV candles with realistic session
 * volatility cycles, liquidity sweeps, trend impulses, and pullbacks.
 */
export function generateSimulatedCandles(
  symbol: string,
  tf: TerminalTimeframe,
  count = 320
): OHLCVBar[] {
  const info = getSymbolInfo(symbol);
  const stepSec = timeframeToSeconds(tf);
  const nowSec = Math.floor(Date.now() / 1000);
  const alignedEnd = Math.floor(nowSec / stepSec) * stepSec;

  const tfScale = Math.sqrt(stepSec / 900); // baseline 15m scaling
  const barVol = info.volatility * Math.max(0.35, Math.min(4.2, tfScale));

  const rand = mulberry32(hashSeed(`${symbol}:${tf}:institutional-v2`));

  // Walk backwards from basePrice or forward then shift so latest price lands near basePrice
  const bars: OHLCVBar[] = [];
  let price = info.basePrice * (0.94 + rand() * 0.08);
  let regimeDrift = 0;
  let regimeBarsLeft = 0;

  for (let i = 0; i < count; i++) {
    const t = alignedEnd - (count - 1 - i) * stepSec;
    const utcHour = new Date(t * 1000).getUTCHours();

    // Realistic session activity multiplier
    let sessionMult = 0.75;
    if (utcHour >= 0 && utcHour < 7) sessionMult = 0.55; // Asian range
    else if (utcHour >= 7 && utcHour < 12) sessionMult = 1.18; // London killzone
    else if (utcHour >= 12 && utcHour < 17) sessionMult = 1.42; // NY AM overlap
    else if (utcHour >= 17 && utcHour < 21) sessionMult = 0.95; // NY PM

    if (regimeBarsLeft <= 0) {
      // Shift market regime: accumulation, markup, pullback, or expansion
      const r = rand();
      if (r < 0.32) regimeDrift = barVol * 0.42;
      else if (r < 0.64) regimeDrift = -barVol * 0.38;
      else regimeDrift = (rand() - 0.5) * barVol * 0.12;
      regimeBarsLeft = 10 + Math.floor(rand() * 24);
    }
    regimeBarsLeft--;

    // Occasional liquidity sweep / FVG impulse candle
    const isImpulse = rand() < 0.08;
    const impulseMult = isImpulse ? 1.85 + rand() * 0.9 : 1.0;

    // Box-Muller-like normal noise
    const u1 = Math.max(1e-6, rand());
    const u2 = rand();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

    const open = price;
    const pctMove = regimeDrift + z * barVol * sessionMult * impulseMult * 0.65;
    const close = Math.max(info.basePrice * 0.35, open * (1 + pctMove));

    const bodyRange = Math.abs(close - open);
    const wickBase = open * barVol * sessionMult * 0.45;
    const upperWick = wickBase * (0.2 + rand() * 1.35) + bodyRange * rand() * 0.35;
    const lowerWick = wickBase * (0.2 + rand() * 1.35) + bodyRange * rand() * 0.35;

    const high = Math.max(open, close) + upperWick;
    const low = Math.min(open, close) - lowerWick;

    const baseVol =
      info.category === "Crypto"
        ? 420
        : info.category === "Stocks"
        ? 185000
        : info.category === "Indices"
        ? 6400
        : 12000;
    const volume = Math.round(
      baseVol *
        sessionMult *
        (0.55 + rand() * 1.45) *
        (isImpulse ? 2.1 : 1.0)
    );

    bars.push({
      time: t,
      open: roundPrice(open, info.decimals),
      high: roundPrice(high, info.decimals),
      low: roundPrice(low, info.decimals),
      close: roundPrice(close, info.decimals),
      volume,
    });

    price = close;
  }

  // Normalize scale slightly so the final bar sits cleanly near basePrice
  const lastClose = bars[bars.length - 1]?.close || info.basePrice;
  const scaleRatio = info.basePrice / lastClose;
  if (Math.abs(1 - scaleRatio) > 0.001) {
    for (const b of bars) {
      b.open = roundPrice(b.open * scaleRatio, info.decimals);
      b.high = roundPrice(b.high * scaleRatio, info.decimals);
      b.low = roundPrice(b.low * scaleRatio, info.decimals);
      b.close = roundPrice(b.close * scaleRatio, info.decimals);
    }
  }

  return bars;
}

export async function fetchTerminalCandles(
  symbol: string,
  tf: TerminalTimeframe,
  limit = 320
): Promise<{ bars: OHLCVBar[]; source: "live" | "sim" }> {
  const info = getSymbolInfo(symbol);

  if (info.binanceSymbol) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    try {
      const interval = toBinanceInterval(tf);
      const res = await fetch(
        `https://api.binance.com/api/v3/klines?symbol=${info.binanceSymbol}&interval=${interval}&limit=${limit}`,
        { signal: controller.signal }
      );
      window.clearTimeout(timer);
      if (res.ok) {
        const raw = (await res.json()) as any[];
        if (Array.isArray(raw) && raw.length > 20) {
          const bars: OHLCVBar[] = raw.map((k) => ({
            time: Math.floor(Number(k[0]) / 1000),
            open: roundPrice(parseFloat(k[1]), info.decimals),
            high: roundPrice(parseFloat(k[2]), info.decimals),
            low: roundPrice(parseFloat(k[3]), info.decimals),
            close: roundPrice(parseFloat(k[4]), info.decimals),
            volume: Math.round(parseFloat(k[5])),
          }));
          return { bars, source: "live" };
        }
      }
    } catch {
      window.clearTimeout(timer);
      // Graceful fallback to simulated institutional OHLCV
    }
  }

  return {
    bars: generateSimulatedCandles(symbol, tf, limit),
    source: "sim",
  };
}

/**
 * Generates a realistic live tick update on top of the latest candle (or rolls into a new candle).
 */
export function simulateNextTick(
  bars: OHLCVBar[],
  symbol: string,
  tf: TerminalTimeframe
): OHLCVBar[] {
  if (bars.length === 0) return bars;
  const info = getSymbolInfo(symbol);
  const stepSec = timeframeToSeconds(tf);
  const last = bars[bars.length - 1];
  const nowSec = Math.floor(Date.now() / 1000);

  const tickVol = info.volatility * 0.22;
  const delta = (Math.random() - 0.495) * last.close * tickVol;
  const nextPrice = roundPrice(
    Math.max(info.basePrice * 0.2, last.close + delta),
    info.decimals
  );

  // Roll into next candle if current bucket expired
  if (nowSec >= last.time + stepSec) {
    const newBar: OHLCVBar = {
      time: last.time + stepSec,
      open: last.close,
      high: Math.max(last.close, nextPrice),
      low: Math.min(last.close, nextPrice),
      close: nextPrice,
      volume: Math.max(10, Math.round(last.volume * 0.08)),
    };
    return [...bars.slice(-399), newBar];
  }

  const updatedLast: OHLCVBar = {
    ...last,
    high: roundPrice(Math.max(last.high, nextPrice), info.decimals),
    low: roundPrice(Math.min(last.low, nextPrice), info.decimals),
    close: nextPrice,
    volume: last.volume + Math.max(1, Math.round(Math.random() * 18)),
  };

  return [...bars.slice(0, -1), updatedLast];
}

export function getActiveGlobalSession(): {
  name: string;
  killzone: string;
  volatilityLabel: string;
} {
  const hour = new Date().getUTCHours();
  if (hour >= 12 && hour < 17) {
    return {
      name: "NY AM",
      killzone: "LDN / NY Overlap",
      volatilityLabel: "High Volume",
    };
  }
  if (hour >= 7 && hour < 12) {
    return {
      name: "London",
      killzone: "London Killzone",
      volatilityLabel: "Active",
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      name: "NY PM",
      killzone: "NY Afternoon",
      volatilityLabel: "Moderate",
    };
  }
  return {
    name: "Asian",
    killzone: "Tokyo / Sydney",
    volatilityLabel: "Range",
  };
}

export function getEconomicCalendarEvents(): EconomicEvent[] {
  return [
    {
      id: "ev-1",
      time: "08:30 EST",
      currency: "USD",
      impact: "HIGH",
      title: "Core CPI m/m",
      forecast: "0.3%",
      previous: "0.3%",
      actual: "0.3%",
    },
    {
      id: "ev-2",
      time: "08:30 EST",
      currency: "USD",
      impact: "HIGH",
      title: "Unemployment Claims",
      forecast: "220K",
      previous: "217K",
    },
    {
      id: "ev-3",
      time: "10:00 EST",
      currency: "USD",
      impact: "HIGH",
      title: "ISM Services PMI",
      forecast: "55.5",
      previous: "56.0",
    },
    {
      id: "ev-4",
      time: "14:00 EST",
      currency: "USD",
      impact: "HIGH",
      title: "FOMC Meeting Minutes",
      forecast: "—",
      previous: "—",
    },
    {
      id: "ev-5",
      time: "03:30 EST",
      currency: "EUR",
      impact: "MEDIUM",
      title: "German Flash Manufacturing PMI",
      forecast: "43.1",
      previous: "43.0",
    },
    {
      id: "ev-6",
      time: "04:30 EST",
      currency: "GBP",
      impact: "HIGH",
      title: "BOE Gov Bailey Speaks",
      forecast: "—",
      previous: "—",
    },
    {
      id: "ev-7",
      time: "19:30 EST",
      currency: "JPY",
      impact: "MEDIUM",
      title: "Tokyo Core CPI y/y",
      forecast: "2.0%",
      previous: "1.8%",
    },
  ];
}
