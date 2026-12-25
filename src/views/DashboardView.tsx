import React, { useMemo } from "react";
import {
  PropAccount,
  Trade,
  AnalyticsData,
  TraderProfile,
  ActivePage,
  isBacktestAccount,
} from "../types";
import {
  TrendingUp,
  TrendingDown,
  Shield,
  AlertTriangle,
  Flame,
  Target,
  PenTool,
  Calendar,
  BarChart2,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Bot,
  Zap,
  ArrowUpRight,
  Layers,
} from "lucide-react";
import { BacktestStreakCard } from "../components/BacktestStreakCard";
import { computeBacktestStreak } from "../lib/backtestStreak";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface DashboardViewProps {
  accounts: PropAccount[];
  trades: Trade[];
  analytics: AnalyticsData | null;
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  setActivePage: (page: ActivePage) => void;
  onOpenTradeDetail: (trade: Trade) => void;
  onOpenQuickLog: () => void;
  onOpenAiCoach: () => void;
  profile: TraderProfile | null;
  theme: "dark" | "light";
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  trades,
  analytics,
  selectedAccountId,
  onSelectAccount,
  setActivePage,
  onOpenTradeDetail,
  onOpenQuickLog,
  onOpenAiCoach,
  profile,
  theme,
}) => {
  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);

  // Compute equity curve data points
  const equityCurveData = useMemo(() => {
    if (!trades || trades.length === 0) return [];
    const sorted = [...trades].sort(
      (a, b) => (a.date + a.entryTime).localeCompare(b.date + b.entryTime)
    );

    let cumulativePnL = 0;
    const points = [{ index: 0, date: "Start", pnl: 0, trade: null as Trade | null }];

    sorted.forEach((t, i) => {
      cumulativePnL += t.pnl - (t.commission || 0);
      points.push({
        index: i + 1,
        date: `${t.date.slice(5)} ${t.entryTime}`,
        pnl: Math.round(cumulativePnL),
        trade: t,
      });
    });

    return points;
  }, [trades]);

  // Today's summary calculation
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTrades = trades.filter((t) => t.date === todayStr);
  const todayPnL = todayTrades.reduce((acc, t) => acc + (t.pnl - t.commission), 0);

  // Compute live Backtesting Streak stats
  const backtestStreakStats = useMemo(() => {
    return computeBacktestStreak(trades, accounts);
  }, [trades, accounts]);

  // Prop firm accounts only for consolidated portfolio metrics (strictly excludes backtesting & breached accounts)
  const propAccounts = accounts.filter((a) => !isBacktestAccount(a));
  const breachedPropAccounts = propAccounts.filter((a) => a.status === "breached");
  const activePropAccounts = propAccounts.filter((a) => a.status !== "breached");

  // Prop firm risk math for selected account or consolidated
  const initialCap = selectedAccount
    ? selectedAccount.initialBalance
    : activePropAccounts.reduce((acc, a) => acc + (a.initialBalance || 0), 0);

  const currentCap = selectedAccount
    ? selectedAccount.currentBalance
    : activePropAccounts.reduce((acc, a) => acc + (a.currentBalance || 0), 0);

  const dailyLossLimitPercent = selectedAccount ? selectedAccount.dailyLossLimitPercent : 4.0;
  const maxDrawdownPercent = selectedAccount ? selectedAccount.maxDrawdownPercent : 5.0;

  const maxDailyLossDollar = (initialCap * dailyLossLimitPercent) / 100;
  const maxDrawdownDollar = (initialCap * maxDrawdownPercent) / 100;

  const dailyLossUsed = todayPnL < 0 ? Math.abs(todayPnL) : 0;
  const dailyLossRemaining = Math.max(0, maxDailyLossDollar - dailyLossUsed);
  const dailyLossProgress =
    maxDailyLossDollar > 0
      ? Math.min(100, Math.round((dailyLossUsed / maxDailyLossDollar) * 100))
      : 0;

  const totalPnLFromInitial = currentCap - initialCap;
  const drawdownFromPeak = Math.max(0, -totalPnLFromInitial);
  const drawdownProgress =
    maxDrawdownDollar > 0
      ? Math.min(100, Math.round((drawdownFromPeak / maxDrawdownDollar) * 100))
      : 0;

  return (
    <div className="space-y-5 pb-12 animate-in fade-in duration-200">
      {/* Top Banner: Account Status & Prop Risk Health Bar */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                {selectedAccountId === "all"
                  ? `Consolidated Portfolio (${activePropAccounts.length} Active Prop Desk${activePropAccounts.length === 1 ? "" : "s"})`
                  : selectedAccount?.name}
              </span>
              {selectedAccountId === "all" && breachedPropAccounts.length > 0 && (
                <span
                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded tracking-wider font-mono ${
                    theme === "dark"
                      ? "bg-rose-950/60 text-rose-400 border border-rose-500/30"
                      : "bg-rose-100 text-rose-800 border border-rose-300"
                  }`}
                >
                  {breachedPropAccounts.length} Breached Excluded
                </span>
              )}
              {profile?.email && (
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    theme === "dark"
                      ? "bg-slate-900 text-slate-300 border-slate-800"
                      : "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {profile.name} • {profile.email}
                </span>
              )}
              {selectedAccount && (
                <span
                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded tracking-wider ${
                    selectedAccount.accountType === "funded"
                      ? theme === "dark"
                        ? "bg-emerald-950/60 text-emerald-400 border border-emerald-500/30"
                        : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                      : selectedAccount.accountType === "evaluation"
                      ? theme === "dark"
                        ? "bg-amber-950/60 text-amber-400 border border-amber-500/30"
                        : "bg-amber-100 text-amber-800 border border-amber-300"
                      : theme === "dark"
                      ? "bg-cyan-950/60 text-cyan-400 border border-cyan-500/30"
                      : "bg-blue-100 text-blue-800 border border-blue-300"
                  }`}
                >
                  {selectedAccount.accountType} PA
                </span>
              )}
              {selectedAccount?.status === "breached" && (
                <span
                  className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded tracking-wider font-mono ${
                    theme === "dark"
                      ? "bg-rose-950/60 text-rose-400 border border-rose-500/30"
                      : "bg-rose-100 text-rose-800 border border-rose-300"
                  }`}
                >
                  BREACHED
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-3 mt-1">
              <h1 className={`text-2xl sm:text-3xl font-bold tracking-tight font-mono ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                ${currentCap.toLocaleString()}
              </h1>
              <span
                className={`text-xs font-bold font-mono flex items-center gap-0.5 ${
                  totalPnLFromInitial >= 0
                    ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-semibold"
                    : theme === "dark" ? "text-rose-400" : "text-rose-600 font-semibold"
                }`}
              >
                {totalPnLFromInitial >= 0 ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {totalPnLFromInitial >= 0 ? "+" : ""}${totalPnLFromInitial.toLocaleString()} (
                {((totalPnLFromInitial / (initialCap || 1)) * 100).toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* Prop Risk Cushion Meters */}
          <div id="dashboard-risk-radar" className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-0 lg:w-[480px]">
            {/* Daily Loss Limit Meter */}
            <div className={`p-2.5 rounded-md border ${
              theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`flex items-center gap-1 font-medium text-[11px] ${
                  theme === "dark" ? "text-slate-300" : "text-slate-700"
                }`}>
                  <Shield className={`w-3.5 h-3.5 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`} />
                  Daily Loss Remaining
                </span>
                <span className={`font-mono font-bold text-xs ${
                  theme === "dark" ? "text-emerald-400" : "text-emerald-700"
                }`}>
                  ${Math.round(dailyLossRemaining).toLocaleString()}
                </span>
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                theme === "dark" ? "bg-[#222222]" : "bg-slate-200"
              }`}>
                <div
                  className={`h-full transition-all duration-300 ${
                    dailyLossProgress > 75
                      ? "bg-rose-500"
                      : dailyLossProgress > 40
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.max(4, 100 - dailyLossProgress)}%` }}
                />
              </div>
              <div className={`flex justify-between text-[10px] mt-1 font-mono ${
                theme === "dark" ? "text-slate-400" : "text-slate-600"
              }`}>
                <span>Used: ${Math.round(dailyLossUsed).toLocaleString()}</span>
                <span>Max: -${maxDailyLossDollar.toLocaleString()} ({dailyLossLimitPercent}%)</span>
              </div>
            </div>

            {/* Max Drawdown Cushion */}
            <div className={`p-2.5 rounded-md border ${
              theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`flex items-center gap-1 font-medium text-[11px] ${
                  theme === "dark" ? "text-slate-300" : "text-slate-700"
                }`}>
                  <AlertTriangle className={`w-3.5 h-3.5 ${theme === "dark" ? "text-amber-400" : "text-amber-600"}`} />
                  Max Drawdown Cushion
                </span>
                <span className={`font-mono font-bold text-xs ${
                  theme === "dark" ? "text-amber-400" : "text-amber-700"
                }`}>
                  ${Math.round(Math.max(0, maxDrawdownDollar - drawdownFromPeak)).toLocaleString()}
                </span>
              </div>
              <div className={`w-full h-1.5 rounded-full overflow-hidden ${
                theme === "dark" ? "bg-[#222222]" : "bg-slate-200"
              }`}>
                <div
                  className={`h-full transition-all duration-300 ${
                    drawdownProgress > 75
                      ? "bg-rose-500"
                      : drawdownProgress > 40
                      ? "bg-amber-500"
                      : "bg-teal-500"
                  }`}
                  style={{ width: `${Math.max(4, 100 - drawdownProgress)}%` }}
                />
              </div>
              <div className={`flex justify-between text-[10px] mt-1 font-mono ${
                theme === "dark" ? "text-slate-400" : "text-slate-600"
              }`}>
                <span>Peak DD: -${drawdownFromPeak.toLocaleString()}</span>
                <span>Limit: -${maxDrawdownDollar.toLocaleString()} ({maxDrawdownPercent}%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Win Rate */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>Win Rate</div>
          <div className={`text-xl font-bold font-mono mt-1 ${
            theme === "dark" ? "text-emerald-400" : "text-emerald-600"
          }`}>
            {analytics?.winRate || 0}%
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            {analytics?.winningTrades || 0}W / {analytics?.losingTrades || 0}L
          </div>
        </div>

        {/* Profit Factor */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>Profit Factor</div>
          <div className={`text-xl font-bold font-mono mt-1 ${
            theme === "dark" ? "text-cyan-400" : "text-blue-600"
          }`}>
            {analytics?.profitFactor || 0}
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            ${analytics?.grossProfit?.toLocaleString() || 0} / ${analytics?.grossLoss?.toLocaleString() || 0}
          </div>
        </div>

        {/* Average R:R */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>Avg R:R Achieved</div>
          <div className={`text-xl font-bold font-mono mt-1 ${
            theme === "dark" ? "text-amber-400" : "text-amber-600"
          }`}>
            {analytics?.avgRiskReward || 0}R
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            Exp: ${analytics?.expectancy || 0} / trade
          </div>
        </div>

        {/* Total Trades */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>Logged Trades</div>
          <div className={`text-xl font-bold font-mono mt-1 ${
            theme === "dark" ? "text-white" : "text-slate-900"
          }`}>
            {analytics?.totalTrades || 0}
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            {accounts.length} Active desks
          </div>
        </div>

        {/* Backtest Streak KPI Box */}
        <div
          onClick={() => {
            const el = document.getElementById("dashboard-backtest-streak-card");
            if (el) el.scrollIntoView({ behavior: "smooth" });
          }}
          className={`p-3.5 rounded-lg border transition-all cursor-pointer group ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 hover:border-amber-500/50"
              : "bg-white border-slate-200 shadow-sm hover:border-amber-400"
          }`}
          title="Click to view Backtest Streak & Daily Practice Tracker"
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono flex items-center justify-between ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            <span className="flex items-center gap-1">
              <Flame className="w-3 h-3 text-amber-500 animate-pulse" />
              <span>Backtest Streak</span>
            </span>
            {backtestStreakStats.isTodayCompleted && (
              <span className="text-[9px] text-emerald-500 font-bold">✓ Today</span>
            )}
          </div>
          <div className="text-xl font-bold font-mono mt-1 text-amber-500 flex items-baseline gap-1">
            <span>{backtestStreakStats.currentStreak}</span>
            <span className="text-xs font-normal text-slate-400">
              {backtestStreakStats.currentStreak === 1 ? "Day" : "Days"}
            </span>
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            Best: {backtestStreakStats.bestStreak}d • {backtestStreakStats.todayHours}h today
          </div>
        </div>

        {/* Net Profit */}
        <div
          className={`p-3.5 rounded-lg border transition-all ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800"
              : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <div className={`text-[10px] font-bold uppercase tracking-widest font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>Net Realized P&L</div>
          <div
            className={`text-xl font-bold font-mono mt-1 ${
              (analytics?.netProfit || 0) >= 0
                ? theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                : theme === "dark" ? "text-rose-400" : "text-rose-600"
            }`}
          >
            {(analytics?.netProfit || 0) >= 0 ? "+" : ""}${analytics?.netProfit?.toLocaleString() || 0}
          </div>
          <div className={`text-[10px] mt-0.5 font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            Best: +${analytics?.bestTrade?.toLocaleString() || 0}
          </div>
        </div>
      </div>

      {/* REQUIREMENT 2: Dedicated Backtesting Streak Day & Mastery Box with Profitability Facts */}
      <BacktestStreakCard
        trades={trades}
        accounts={accounts}
        setActivePage={setActivePage}
        theme={theme}
      />

      {/* Main Section: Interactive Equity Curve + AI Coach Quick Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Equity Curve Chart */}
        <div
          className={`lg:col-span-2 p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-sm"
          }`}
        >
          <div className={`flex items-center justify-between mb-4 pb-3 border-b ${
            theme === "dark" ? "border-slate-800" : "border-slate-200"
          }`}>
            <div>
              <h2 className={`text-sm font-bold flex items-center gap-2 ${
                theme === "dark" ? "text-white" : "text-slate-900"
              }`}>
                <TrendingUp className={`w-4 h-4 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`} />
                <span>Cumulative Net P&L Equity Curve</span>
              </h2>
              <p className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                Verified performance trajectory across closed executions
              </p>
            </div>
            <button
              onClick={() => setActivePage("analytics")}
              className={`text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                theme === "dark" ? "text-emerald-400 hover:text-emerald-300" : "text-emerald-600 hover:text-emerald-700"
              }`}
            >
              <span>Full Analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="h-64 sm:h-72 w-full">
            {equityCurveData.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={equityCurveData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="pnlGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={theme === "dark" ? "#10B981" : "#059669"} stopOpacity={0.35} />
                      <stop offset="95%" stopColor={theme === "dark" ? "#10B981" : "#059669"} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="2 2" stroke={theme === "dark" ? "#1E293B" : "#E2E8F0"} />
                  <XAxis
                    dataKey="index"
                    tick={{ fill: theme === "dark" ? "#94A3B8" : "#475569", fontSize: 10, fontFamily: "monospace" }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: theme === "dark" ? "#94A3B8" : "#475569", fontSize: 10, fontFamily: "monospace" }}
                    tickLine={false}
                    tickFormatter={(val) => `$${val}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#111111" : "#FFFFFF",
                      borderColor: theme === "dark" ? "#1E293B" : "#CBD5E1",
                      borderRadius: "6px",
                      fontSize: "12px",
                      color: theme === "dark" ? "#F8FAFC" : "#0F172A",
                    }}
                    formatter={(value: any) => [`$${Number(value).toLocaleString()}`, "Cumulative P&L"]}
                    labelFormatter={(index) => `Trade #${index}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="pnl"
                    stroke={theme === "dark" ? "#10B981" : "#059669"}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#pnlGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className={`h-full flex items-center justify-center text-xs font-mono ${
                theme === "dark" ? "text-slate-400" : "text-slate-600"
              }`}>
                Log trades to populate your real-time equity curve
              </div>
            )}
          </div>
        </div>

        {/* AI Prop Coach Card */}
        <div
          className={`p-4 sm:p-5 rounded-lg border flex flex-col justify-between transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-sm"
          }`}
        >
          <div>
            <div className={`flex items-center justify-between pb-3 border-b mb-3 ${
              theme === "dark" ? "border-slate-800" : "border-slate-200"
            }`}>
              <div className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded flex items-center justify-center border ${
                  theme === "dark"
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-emerald-100 text-emerald-700 border-emerald-300"
                }`}>
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className={`text-xs font-bold ${theme === "dark" ? "text-white" : "text-slate-900"}`}>AI Prop Trading Coach</h3>
                  <div className={`text-[10px] font-mono ${theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-semibold"}`}>Gemini 3.7 Flash</div>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider font-mono ${
                theme === "dark"
                  ? "bg-emerald-950/60 text-emerald-400 border border-emerald-500/30"
                  : "bg-emerald-100 text-emerald-800 border border-emerald-300"
              }`}>
                Active Audit
              </span>
            </div>

            <p className={`text-xs leading-relaxed ${theme === "dark" ? "text-slate-300" : "text-slate-700 font-medium"}`}>
              "Your highest edge is currently the <strong className={theme === "dark" ? "text-emerald-400" : "text-emerald-700"}>ICT Silver Bullet</strong> setup during the NY AM session with a 75% win rate. Continue cutting risk during choppy NY PM afternoon hours."
            </p>

            <div className="mt-3.5 space-y-2 text-xs">
              <div className={`p-2.5 rounded border ${
                theme === "dark"
                  ? "bg-[#161616] border-slate-800 text-slate-300"
                  : "bg-emerald-50/70 border-emerald-200 text-slate-800"
              }`}>
                <span className={`font-semibold block text-[11px] mb-0.5 ${
                  theme === "dark" ? "text-emerald-400" : "text-emerald-800"
                }`}>
                  ✓ Core Edge:
                </span>
                Morning FVG retests with liquidity sweep alignment.
              </div>
              <div className={`p-2.5 rounded border ${
                theme === "dark"
                  ? "bg-[#161616] border-slate-800 text-slate-300"
                  : "bg-amber-50/70 border-amber-200 text-slate-800"
              }`}>
                <span className={`font-semibold block text-[11px] mb-0.5 ${
                  theme === "dark" ? "text-amber-400" : "text-amber-800"
                }`}>
                  ⚠ Leak to Avoid:
                </span>
                Forcing breakout trades before 9:45 AM opening range settles.
              </div>
            </div>
          </div>

          <div className={`pt-4 border-t mt-3 flex gap-2 ${
            theme === "dark" ? "border-slate-800" : "border-slate-200"
          }`}>
            <button
              id="dashboard-open-ai-coach-btn"
              onClick={onOpenAiCoach}
              className="w-full py-2 rounded text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Consult AI Coach</span>
            </button>
          </div>
        </div>
      </div>

      {/* Recent Trades Table / Cards */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className={`flex items-center justify-between mb-4 pb-3 border-b ${
          theme === "dark" ? "border-slate-800" : "border-slate-200"
        }`}>
          <div>
            <h2 className={`text-sm font-bold flex items-center gap-2 ${
              theme === "dark" ? "text-white" : "text-slate-900"
            }`}>
              <Clock className={`w-4 h-4 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`} />
              <span>Recent Journal Executions</span>
            </h2>
            <p className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
              Latest logged executions across active funded desks
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenQuickLog}
              className="px-3 py-1.5 rounded text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shadow-xs"
            >
              + Log Trade
            </button>
            <button
              onClick={() => setActivePage("history")}
              className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
              }`}
            >
              View All Journal ({trades.length})
            </button>
          </div>
        </div>

        {trades.length === 0 ? (
          <div className={`py-12 text-center text-xs font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-600"
          }`}>
            No trades logged yet. Click "+ Log Trade" to start your journal!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={`border-b font-bold text-[10px] uppercase tracking-wider font-mono ${
                  theme === "dark" ? "border-slate-800 text-slate-400" : "border-slate-200 text-slate-600"
                }`}>
                  <th className="py-2.5 px-3">Asset</th>
                  <th className="py-2.5 px-3">Dir</th>
                  <th className="py-2.5 px-3">Account</th>
                  <th className="py-2.5 px-3">Session</th>
                  <th className="py-2.5 px-3">Strategy</th>
                  <th className="py-2.5 px-3">Emotions</th>
                  <th className="py-2.5 px-3">Plan</th>
                  <th className="py-2.5 px-3 text-right">R:R</th>
                  <th className="py-2.5 px-3 text-right">Net P&L</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-medium ${
                theme === "dark" ? "divide-slate-800/50" : "divide-slate-200"
              }`}>
                {trades.slice(0, 7).map((t) => {
                  const isWin = t.pnl > 0;
                  const isBE = t.pnl === 0;
                  const acc = accounts.find((a) => a.id === t.accountId);

                  return (
                    <tr
                      key={t.id}
                      onClick={() => onOpenTradeDetail(t)}
                      className={`group transition-colors cursor-pointer ${
                        theme === "dark"
                          ? "hover:bg-slate-800/30 text-slate-200"
                          : "hover:bg-slate-100/80 text-slate-800"
                      }`}
                    >
                      <td className="py-3 px-3">
                        <div className={`font-bold flex items-center gap-1.5 ${
                          theme === "dark" ? "text-white" : "text-slate-900"
                        }`}>
                          <span>{t.symbol}</span>
                          <span className={`text-[10px] font-mono font-normal ${
                            theme === "dark" ? "text-slate-400" : "text-slate-500"
                          }`}>
                            {t.timeframe}
                          </span>
                        </div>
                        <div className={`text-[10px] font-mono ${
                          theme === "dark" ? "text-slate-400" : "text-slate-500"
                        }`}>{t.date}</div>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider font-mono ${
                            t.direction === "LONG"
                              ? theme === "dark"
                                ? "bg-emerald-950/60 text-emerald-400 border border-emerald-500/30"
                                : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : theme === "dark"
                              ? "bg-red-950/60 text-rose-400 border border-rose-500/30"
                              : "bg-rose-100 text-rose-800 border border-rose-300"
                          }`}
                        >
                          {t.direction}
                        </span>
                      </td>

                      <td className={`py-3 px-3 ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                        <div className="truncate max-w-[120px] font-medium text-xs">{acc?.name || "Account"}</div>
                      </td>

                      <td className={`py-3 px-3 font-mono text-xs ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>{t.session}</td>

                      <td className="py-3 px-3">
                        <span className={`truncate max-w-[140px] block font-medium ${
                          theme === "dark" ? "text-slate-300" : "text-slate-800"
                        }`}>
                          {t.strategyName}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {t.emotionalState && t.emotionalState.slice(0, 2).map((emo, idx) => (
                            <span
                              key={idx}
                              className={`px-1.5 py-0.5 text-[9px] rounded font-mono ${
                                ["FOMO", "Revenge Trade", "Greed", "Impatience"].includes(emo)
                                  ? theme === "dark"
                                    ? "bg-rose-950/50 text-rose-300 border border-rose-800/40"
                                    : "bg-rose-100 text-rose-800 border border-rose-300"
                                  : theme === "dark"
                                  ? "bg-emerald-950/50 text-emerald-300 border border-emerald-800/40"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              }`}
                            >
                              {emo}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        {t.planFollowed ? (
                          <CheckCircle2 className={`w-4 h-4 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`} />
                        ) : (
                          <XCircle className={`w-4 h-4 ${theme === "dark" ? "text-rose-400" : "text-rose-600"}`} />
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold">
                        <span
                          className={
                            t.rMultiple >= 2
                              ? theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                              : t.rMultiple > 0
                              ? theme === "dark" ? "text-amber-400" : "text-amber-600"
                              : theme === "dark" ? "text-rose-400" : "text-rose-600"
                          }
                        >
                          {t.rMultiple >= 0 ? "+" : ""}
                          {t.rMultiple}R
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-xs">
                        <span
                          className={
                            isWin
                              ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                              : isBE
                              ? theme === "dark" ? "text-slate-300" : "text-slate-600"
                              : theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
                          }
                        >
                          {t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString()}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenTradeDetail(t);
                          }}
                          className={`p-1 rounded cursor-pointer transition-colors ${
                            theme === "dark"
                              ? "hover:bg-slate-800 text-slate-400 hover:text-white"
                              : "hover:bg-slate-200 text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
