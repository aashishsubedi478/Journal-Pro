import { AssetClass, TimeFrame, TradeDirection } from "../types";

export type TerminalTimeframe = "1m" | "5m" | "15m" | "1H" | "4H" | "1D" | "1W";
export type TerminalChartType = "candles" | "hollow" | "line" | "area";
export type LayoutMode = "1" | "2" | "4";

export interface TerminalSymbolInfo {
  symbol: string;
  displayName: string;
  description: string;
  category: "Forex" | "Indices" | "Crypto" | "Stocks";
  assetClass: AssetClass;
  decimals: number;
  basePrice: number;
  volatility: number; // per-bar base % volatility
  pipValuePerLot: number; // approximate dollar value per 1.0 price move per 1 unit/lot
  unitLabel: string;
  binanceSymbol?: string;
}

export interface OHLCVBar {
  time: number; // unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type IndicatorType =
  | "EMA"
  | "SMA"
  | "BB"
  | "VWAP"
  | "SESSIONS"
  | "VOLUME"
  | "RSI"
  | "MACD"
  | "ATR";

export interface IndicatorConfig {
  id: string;
  type: IndicatorType;
  label: string;
  pane: "overlay" | "subpane";
  visible: boolean;
  color: string;
  secondaryColor?: string;
  params: {
    period?: number;
    stdDev?: number;
    fast?: number;
    slow?: number;
    signal?: number;
    asian?: boolean;
    london?: boolean;
    ny?: boolean;
  };
}

export type DrawingTool =
  | "cursor"
  | "trendline"
  | "hline"
  | "fib"
  | "long_pos"
  | "short_pos"
  | "rect"
  | "text";

export interface DrawingPoint {
  time: number; // unix seconds
  price: number;
}

export interface ChartDrawing {
  id: string;
  type: Exclude<DrawingTool, "cursor">;
  symbol: string;
  points: DrawingPoint[];
  color?: string;
  label?: string;
  fibLevels?: number[];
  oteHighlight?: boolean;
}

export interface ChartPaneConfig {
  id: string;
  symbol: string;
  timeframe: TerminalTimeframe;
  chartType: TerminalChartType;
  indicators: IndicatorConfig[];
}

export interface WatchlistQuote {
  symbol: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  high24h: number;
  low24h: number;
  source: "live" | "sim";
}

export type OrderType = "MARKET" | "LIMIT";

export interface PaperOrder {
  id: string;
  symbol: string;
  direction: TradeDirection;
  orderType: OrderType;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  units: number;
  riskPercent: number;
  riskAmount: number;
  createdAt: string;
  timeframe: TerminalTimeframe;
  notes?: string;
}

export interface PaperPosition {
  id: string;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  units: number;
  riskPercent: number;
  riskAmount: number;
  openedAt: string;
  timeframe: TerminalTimeframe;
  isReplay: boolean;
  notes?: string;
}

export interface ClosedPaperTrade {
  id: string;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  units: number;
  pnl: number;
  rMultiple: number;
  riskAmount: number;
  openedAt: string;
  closedAt: string;
  timeframe: TerminalTimeframe;
  exitReason: "TP" | "SL" | "MANUAL";
  isReplay: boolean;
  loggedToJournal?: boolean;
  notes?: string;
}

export type AlertCondition = "crossing" | "crossing_up" | "crossing_down";

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: AlertCondition;
  targetPrice: number;
  note: string;
  active: boolean;
  triggered: boolean;
  triggeredAt?: string;
  createdAt: string;
  playSound: boolean;
}

export interface EconomicEvent {
  id: string;
  time: string;
  currency: "USD" | "EUR" | "GBP" | "JPY";
  impact: "HIGH" | "MEDIUM" | "LOW";
  title: string;
  forecast: string;
  previous: string;
  actual?: string;
}

export type BacktestStrategyId =
  | "ema_cross"
  | "session_breakout"
  | "rsi_reversion"
  | "bb_breakout";

export interface StrategySignal {
  time: number;
  index: number;
  direction: TradeDirection;
  price: number;
  label: string;
}

export interface StrategyBacktestTrade {
  id: string;
  direction: TradeDirection;
  entryTime: number;
  exitTime: number;
  entryPrice: number;
  exitPrice: number;
  pnl: number;
  rMultiple: number;
  exitReason: "TP" | "SL" | "SIGNAL" | "EOD";
}

export interface StrategyBacktestResult {
  strategyId: BacktestStrategyId;
  strategyName: string;
  symbol: string;
  timeframe: TerminalTimeframe;
  netProfit: number;
  netProfitPct: number;
  winRate: number;
  profitFactor: number;
  maxDrawdownPct: number;
  maxDrawdownDollar: number;
  totalTrades: number;
  wins: number;
  losses: number;
  expectancyR: number;
  equityCurve: { index: number; equity: number; time: number }[];
  trades: StrategyBacktestTrade[];
  signals: StrategySignal[];
}

export function mapTerminalTimeframeToJournal(tf: TerminalTimeframe): TimeFrame {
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
    case "1W":
    default:
      return "Daily";
  }
}
