import {
  PropAccount,
  Strategy,
  Trade,
  TraderProfile,
  AnalyticsData,
  VisionExtractedTrade,
} from "../types";

export const API_BASE = "/api";

export async function fetchAccounts(): Promise<PropAccount[]> {
  const res = await fetch(`${API_BASE}/accounts`);
  if (!res.ok) throw new Error("Failed to fetch accounts");
  return res.json();
}

export async function createAccount(data: Partial<PropAccount>): Promise<PropAccount> {
  const res = await fetch(`${API_BASE}/accounts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create account");
  return res.json();
}

export async function updateAccount(id: string, data: Partial<PropAccount>): Promise<PropAccount> {
  const res = await fetch(`${API_BASE}/accounts/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update account");
  return res.json();
}

export async function resetAccount(id: string, clearTrades: boolean = false): Promise<PropAccount> {
  const res = await fetch(`${API_BASE}/accounts/${id}/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clearTrades }),
  });
  if (!res.ok) throw new Error("Failed to reset account");
  const data = await res.json();
  return data.account || data;
}

export async function updateAccountStatus(id: string, status: string): Promise<PropAccount> {
  const res = await fetch(`${API_BASE}/accounts/${id}/status`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error("Failed to update account status");
  return res.json();
}

export async function deleteAccount(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/accounts/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete account");
  return res.json();
}

export async function fetchStrategies(): Promise<Strategy[]> {
  const res = await fetch(`${API_BASE}/strategies`);
  if (!res.ok) throw new Error("Failed to fetch strategies");
  return res.json();
}

export async function createStrategy(data: Partial<Strategy>): Promise<Strategy> {
  const res = await fetch(`${API_BASE}/strategies`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create strategy");
  return res.json();
}

export async function updateStrategy(id: string, data: Partial<Strategy>): Promise<Strategy> {
  const res = await fetch(`${API_BASE}/strategies/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update strategy");
  return res.json();
}

export async function deleteStrategy(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/strategies/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete strategy");
  return res.json();
}

export interface TradeFilterParams {
  accountId?: string;
  symbol?: string;
  strategyId?: string;
  session?: string;
  outcome?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}

export async function fetchTrades(params?: TradeFilterParams | string): Promise<Trade[]> {
  const query = new URLSearchParams();
  if (typeof params === "string") {
    if (params && params !== "all") query.append("accountId", params);
  } else if (params) {
    if (params.accountId && params.accountId !== "all") query.append("accountId", params.accountId);
    if (params.symbol) query.append("symbol", params.symbol);
    if (params.strategyId) query.append("strategyId", params.strategyId);
    if (params.session) query.append("session", params.session);
    if (params.outcome) query.append("outcome", params.outcome);
    if (params.search) query.append("search", params.search);
    if (params.startDate) query.append("startDate", params.startDate);
    if (params.endDate) query.append("endDate", params.endDate);
  }
  const res = await fetch(`${API_BASE}/trades?${query.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch trades");
  return res.json();
}

export async function fetchTradeById(id: string): Promise<Trade> {
  const res = await fetch(`${API_BASE}/trades/${id}`);
  if (!res.ok) throw new Error("Failed to fetch trade");
  return res.json();
}

export async function createTrade(data: Partial<Trade>): Promise<Trade> {
  const res = await fetch(`${API_BASE}/trades`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to save trade");
  return res.json();
}

export async function createMultipleTrades(data: Partial<Trade>[]): Promise<Trade[]> {
  const res = await fetch(`${API_BASE}/trades/bulk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to bulk save trades");
  return res.json();
}

export async function updateTrade(id: string, data: Partial<Trade>): Promise<Trade> {
  const res = await fetch(`${API_BASE}/trades/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update trade");
  return res.json();
}

export async function deleteTrade(id: string): Promise<{ success: boolean; id: string }> {
  const res = await fetch(`${API_BASE}/trades/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete trade");
  return res.json();
}

export async function fetchAnalytics(accountId?: string, startDate?: string, endDate?: string): Promise<AnalyticsData> {
  const query = new URLSearchParams();
  if (accountId && accountId !== "all") query.append("accountId", accountId);
  if (startDate) query.append("startDate", startDate);
  if (endDate) query.append("endDate", endDate);

  const res = await fetch(`${API_BASE}/analytics?${query.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch analytics");
  return res.json();
}

export const DEFAULT_DEMO_PROFILE: TraderProfile = {
  name: "Alex Vance",
  handle: "@vance_prop_trader",
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  bio: "Full-time prop trader managing $525k+ across Apex, FTMO, Topstep, & FundedNext. Specializing in ICT mechanics, NQ/ES morning sessions & disciplined risk math.",
  tradingStyle: "Intraday Index Scalper",
  experienceYears: 4,
  primaryAssets: ["NQ (Nasdaq)", "ES (S&P 500)", "XAUUSD (Gold)", "EURUSD"],
  fundedCapitalTotal: 525000,
  streakDays: 14,
  riskPhilosophy: "Capital preservation first. No trade taken without pre-defined risk and 3+ institutional confluences.",
  email: "alex.vance@fundedtrader.pro",
  provider: "demo",
  rulesOfEngagement: [
    "Never risk more than 1% on any single execution.",
    "No trading during high-impact Red Folder economic releases (CPI, FOMC, NFP).",
    "Daily loss limit hard stop at 2R or $2,500 drawdown.",
    "Always wait for market structure displacement and clean FVG retest before entry.",
  ],
};

export async function fetchProfile(): Promise<TraderProfile> {
  try {
    const res = await fetch(`${API_BASE}/profile`);
    if (!res.ok) throw new Error("Failed to fetch profile");
    const data = await res.json();
    return {
      ...DEFAULT_DEMO_PROFILE,
      ...data,
      rulesOfEngagement: data.rulesOfEngagement?.length ? data.rulesOfEngagement : DEFAULT_DEMO_PROFILE.rulesOfEngagement,
    };
  } catch (err) {
    console.warn("Using fallback demo profile:", err);
    return DEFAULT_DEMO_PROFILE;
  }
}

export async function updateProfile(data: Partial<TraderProfile>): Promise<TraderProfile> {
  const res = await fetch(`${API_BASE}/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to update profile");
  return res.json();
}

export async function askAICoach(
  question?: string,
  currentAccountId?: string,
  recentTradesCount?: number,
  userTrades?: Trade[],
  userAnalytics?: AnalyticsData
): Promise<{ advice: string; keyObservations?: string[]; actionableRules?: string[] }> {
  const res = await fetch(`${API_BASE}/ai/coach`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, currentAccountId, recentTradesCount, userTrades, userAnalytics }),
  });
  if (!res.ok) throw new Error("Failed to get AI Coach feedback");
  return res.json();
}

export async function analyzeSingleTrade(
  tradeId?: string,
  tradeData?: Partial<Trade>
): Promise<{
  tradeScore: number;
  critique: string;
  strengths: string[];
  weaknesses: string[];
  propFirmRiskCheck: string;
  keyTakeaway?: string;
}> {
  const res = await fetch(`${API_BASE}/ai/analyze-trade`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tradeId, tradeData }),
  });
  if (!res.ok) throw new Error("Failed to analyze trade");
  return res.json();
}

export async function extractTradeFromScreenshot(params: {
  image: string;
  fileName?: string;
  sampleId?: string;
  userPrompt?: string;
}): Promise<VisionExtractedTrade> {
  const res = await fetch(`${API_BASE}/ai/vision-trade`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to extract trade from chart screenshot");
  }
  return res.json();
}
