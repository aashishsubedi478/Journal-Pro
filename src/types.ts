export type AccountType = "evaluation" | "funded" | "personal" | "backtesting";
export type AccountStatus = "active" | "passed" | "breached" | "paused";
export type AssetClass = "futures" | "forex" | "crypto" | "stocks" | "indices";
export type TradeDirection = "LONG" | "SHORT";
export type SessionType = "London" | "NY AM" | "NY PM" | "Asia" | "Pre-Market";
export type TimeFrame = "1m" | "5m" | "15m" | "1h" | "4h" | "Daily";
export type MarketCondition = "trending" | "ranging" | "volatile" | "reversal";

export interface PropAccount {
  id: string;
  name: string;
  propFirm: string;
  accountType: AccountType;
  accountNumber: string;
  initialBalance: number;
  currentBalance: number;
  dailyLossLimitPercent: number;
  maxDrawdownPercent: number;
  riskPerTradePercent: number;
  profitTarget?: number;
  status: AccountStatus;
  currency: string;
  createdAt: string;
  isBacktest?: boolean;
}

/**
 * Strictly identifies if an account is a backtesting/strategy lab account.
 * Backtesting accounts are strictly excluded from the Consolidated Portfolio total capital.
 */
export function isBacktestAccount(acc: PropAccount | any): boolean {
  if (!acc) return false;
  if (acc.accountType === "backtesting") return true;
  if (acc.isBacktest === true) return true;
  const name = String(acc.name || "").toLowerCase();
  const firm = String(acc.propFirm || "").toLowerCase();
  if (
    name.includes("backtest") ||
    name.includes("bck-") ||
    name.includes("replay") ||
    name.includes("bar replay")
  ) {
    return true;
  }
  if (firm.includes("backtest") || firm.includes("replay")) {
    return true;
  }
  return false;
}

/**
 * Checks if an account is a genuine prop firm account (funded or evaluation)
 */
export function isPropFirmAccount(acc: PropAccount | any): boolean {
  if (!acc) return false;
  return !isBacktestAccount(acc);
}

export interface Strategy {
  id: string;
  name: string;
  description: string;
  category: string;
  winRateTarget: number;
  defaultRiskReward: number;
  rulesChecklist: string[];
  active: boolean;
  createdAt: string;
}

export interface TradeScreenshot {
  id: string;
  type: "entry" | "in_trade" | "exit" | "other";
  url: string;
  caption?: string;
}

export interface Trade {
  id: string;
  accountId: string;
  symbol: string;
  direction: TradeDirection;
  assetClass: AssetClass;
  session: SessionType;
  date: string;
  entryTime: string;
  exitTime: string;
  timeframe: TimeFrame;

  // Financials & Risk
  contractsOrLots: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  pnl: number;
  pnlPercentage: number;
  rMultiple: number;
  commission: number;
  riskedAmount: number;

  // Strategy & Confluence
  strategyId: string;
  strategyName: string;
  confluences: string[];
  marketCondition: MarketCondition;

  // Emotional & Psychology
  preConfidence: number; // 1-5
  emotionalState: string[]; // e.g. ["Discipline", "FOMO", "Patience"]
  mentalStateNotes: string;

  // Execution Review
  entryQuality: number; // 1-5
  exitQuality: number; // 1-5
  planFollowed: boolean;
  whatWentWell: string;
  whatToImprove: string;
  lessonsLearned: string;

  // Media & Metadata
  screenshots: TradeScreenshot[];
  tags: string[];
  isBacktest?: boolean;
  isCopyTrade?: boolean;
  copyTradeGroupId?: string;
  copiedAccountsCount?: number;
  isNoTradeDay?: boolean;
  entryType?: "trade" | "no_trade";
  noTradeReason?: string;
  createdAt: string;
}

export interface TraderProfile {
  name: string;
  handle: string;
  avatar: string;
  bio: string;
  tradingStyle: string;
  experienceYears: number;
  primaryAssets: string[];
  fundedCapitalTotal: number;
  streakDays: number;
  riskPhilosophy: string;
  email?: string;
  provider?: "google" | "facebook" | "apple" | "demo" | "email";
  rulesOfEngagement: string[];
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar: string;
  provider: "google" | "facebook" | "apple" | "demo" | "email";
  isDemo: boolean;
}

export interface StrategyPerformance {
  name: string;
  trades: number;
  wins: number;
  pnl: number;
  totalR: number;
  winRate: number;
  avgR: number;
}

export interface SessionPerformance {
  session: string;
  trades: number;
  wins: number;
  pnl: number;
  winRate: number;
}

export interface EmotionalPerformance {
  emotion: string;
  trades: number;
  wins: number;
  pnl: number;
  winRate: number;
}

export interface DailyPnLItem {
  date: string;
  pnl: number;
  tradesCount: number;
  wins: number;
  losses: number;
}

export interface AnalyticsData {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakEvenTrades: number;
  winRate: number;
  profitFactor: number;
  netProfit: number;
  grossProfit: number;
  grossLoss: number;
  avgWin: number;
  avgLoss: number;
  avgRiskReward: number;
  expectancy: number;
  maxDrawdown: number;
  maxWinStreak: number;
  maxLossStreak: number;
  bestTrade: number;
  worstTrade: number;
  strategyPerformance: StrategyPerformance[];
  sessionPerformance: SessionPerformance[];
  emotionalPerformance: EmotionalPerformance[];
  dailyPnL: Record<string, DailyPnLItem>;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon?: string;
  iconName: string;
  category: "discipline" | "profit" | "risk" | "mastery";
  unlocked: boolean;
  progress: number; // 0 to 100
  unlockedAt?: string;
  milestone: string;
}

export interface VisionExtractedTrade {
  symbol: string;
  direction: TradeDirection; // "LONG" | "SHORT"
  assetClass: AssetClass;
  session: SessionType;
  date: string;
  entryTime: string; // HH:mm
  exitTime: string; // HH:mm
  timeframe: TimeFrame;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit?: number;
  rMultiple: number; // Calculated dynamically from prices
  contractsOrLots?: number; // Added by user
  pnl?: number; // Added by user
  pnlPercentage?: number;
  marketCondition?: MarketCondition;
  confluences?: string[]; // Selected by user from playbook
  detectedPatterns?: string[];
  potentialIssues?: string[];
  psychologyInsights?: string;
  chartObservations?: string; // Image-specific chart analysis
  suggestedStrategy?: string;
  confidenceScore: number;
  rawSummary: string;
  chartScreenshotUrl?: string;
  modelUsed?: string;
}

export type ActivePage =
  | "dashboard"
  | "log-trade"
  | "history"
  | "analytics"
  | "calendar"
  | "accounts"
  | "investments"
  | "strategies"
  | "profile"
  | "ai-coach"
  | "backtesting"
  | "terminal";

export interface PropInvestment {
  id: string;
  userId?: string;
  name: string;
  accountPrice: number;
  accountSize: number;
  payoutTotal: number;
  passed: boolean;
  breached: boolean;
  certificateUrl?: string;
  certificateName?: string;
  purchaseDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface BacktestMetrics {
  totalTrades: number;
  wins: number;
  losses: number;
  breakevens: number;
  winRate: number; // %
  winRateExcludingBE: number; // %
  profitFactor: number; // Gross Profit / Gross Loss
  expectancyR: number; // Avg R per trade
  expectancyDollar: number; // Avg $ per trade
  totalR: number; // Sum of R-multiples
  netPnL: number;
  grossProfit: number;
  grossLoss: number;
  avgWinR: number;
  avgLossR: number;
  avgWinDollar: number;
  avgLossDollar: number;
  maxWinStreak: number;
  maxLossStreak: number;
  maxDrawdownR: number;
  maxDrawdownDollar: number;
  maxDrawdownPercent: number;
  longTrades: number;
  longWins: number;
  longWinRate: number;
  shortTrades: number;
  shortWins: number;
  shortWinRate: number;
  bestTradeR: number;
  worstTradeR: number;
}

export interface BacktestEquityPoint {
  index: number;
  date: string;
  symbol: string;
  direction: TradeDirection;
  outcome: "WIN" | "LOSS" | "BE";
  rMultiple: number;
  pnl: number;
  cumulativeR: number;
  cumulativePnL: number;
  balance: number;
}

export interface BacktestImportRow {
  date: string;
  symbol: string;
  direction: TradeDirection;
  rMultiple: number;
  outcome?: "WIN" | "LOSS" | "BE";
  pnl?: number;
  entryPrice?: number;
  exitPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  session?: SessionType;
  timeframe?: TimeFrame;
  strategyName?: string;
  confluences?: string[];
  notes?: string;
}
