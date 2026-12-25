import React, { useMemo } from "react";
import { Trade, AnalyticsData, PropAccount, Strategy } from "../types";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Brain,
  Zap,
  Target,
  ShieldAlert,
  Flame,
  Award,
  Clock,
  PieChart as PieIcon,
  Layers,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  PieChart,
  Pie,
} from "recharts";

interface AnalyticsViewProps {
  trades: Trade[];
  analytics: AnalyticsData | null;
  accounts: PropAccount[];
  strategies: Strategy[];
  selectedAccountId: string;
  theme: "dark" | "light";
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  trades,
  analytics,
  accounts,
  strategies,
  selectedAccountId,
  theme,
}) => {
  // Strategy edge statistics calculation
  const strategyStats = useMemo(() => {
    const map: Record<
      string,
      { name: string; trades: number; wins: number; pnl: number; totalR: number }
    > = {};

    trades.forEach((t) => {
      const name = t.strategyName || "Discretionary";
      if (!map[name]) {
        map[name] = { name, trades: 0, wins: 0, pnl: 0, totalR: 0 };
      }
      map[name].trades += 1;
      if (t.pnl > 0) map[name].wins += 1;
      map[name].pnl += t.pnl - (t.commission || 0);
      map[name].totalR += t.rMultiple || 0;
    });

    return Object.values(map).map((s) => ({
      ...s,
      winRate: Math.round((s.wins / (s.trades || 1)) * 100),
      avgR: parseFloat((s.totalR / (s.trades || 1)).toFixed(2)),
    }));
  }, [trades]);

  // Session stats calculation
  const sessionStats = useMemo(() => {
    const map: Record<string, { session: string; trades: number; wins: number; pnl: number }> = {};
    trades.forEach((t) => {
      const s = t.session || "Other";
      if (!map[s]) map[s] = { session: s, trades: 0, wins: 0, pnl: 0 };
      map[s].trades += 1;
      if (t.pnl > 0) map[s].wins += 1;
      map[s].pnl += t.pnl - (t.commission || 0);
    });
    return Object.values(map).map((s) => ({
      ...s,
      winRate: Math.round((s.wins / (s.trades || 1)) * 100),
    }));
  }, [trades]);

  // Emotional impact leak finder (Comparing P&L with disciplined emotions vs leak emotions)
  const emotionStats = useMemo(() => {
    const map: Record<string, { emotion: string; trades: number; wins: number; pnl: number }> = {};
    trades.forEach((t) => {
      (t.emotionalState || ["Neutral"]).forEach((emo) => {
        if (!map[emo]) map[emo] = { emotion: emo, trades: 0, wins: 0, pnl: 0 };
        map[emo].trades += 1;
        if (t.pnl > 0) map[emo].wins += 1;
        map[emo].pnl += t.pnl;
      });
    });
    return Object.values(map)
      .map((e) => ({
        ...e,
        winRate: Math.round((e.wins / (e.trades || 1)) * 100),
      }))
      .sort((a, b) => b.pnl - a.pnl);
  }, [trades]);

  // R-Multiple distribution breakdown
  const rDistribution = useMemo(() => {
    const buckets = [
      { name: "<-2R", count: 0, color: "#EF4444" },
      { name: "-1R", count: 0, color: "#F87171" },
      { name: "0R (BE)", count: 0, color: "#94A3B8" },
      { name: "1R to 2R", count: 0, color: "#34D399" },
      { name: "2R to 3R", count: 0, color: "#10B981" },
      { name: ">3R", count: 0, color: "#059669" },
    ];

    trades.forEach((t) => {
      const r = t.rMultiple;
      if (r <= -2) buckets[0].count += 1;
      else if (r < 0) buckets[1].count += 1;
      else if (r === 0) buckets[2].count += 1;
      else if (r > 0 && r < 2) buckets[3].count += 1;
      else if (r >= 2 && r < 3) buckets[4].count += 1;
      else if (r >= 3) buckets[5].count += 1;
    });

    return buckets;
  }, [trades]);

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-xs"
        }`}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
              Edge Analytics & Execution Diagnostics
            </h1>
            <p className="text-xs text-slate-500 font-mono">
              Statistical breakdown of strategy edge, session variance, and emotional execution leaks
            </p>
          </div>
        </div>
      </div>

      {/* KPI Core Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div
          className={`p-3.5 rounded-lg border ${
            theme === "dark" ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Expectancy / Trade
          </div>
          <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
            +${analytics?.expectancy || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">Statistical positive edge</div>
        </div>

        <div
          className={`p-3.5 rounded-lg border ${
            theme === "dark" ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Profit Factor
          </div>
          <div className="text-lg font-bold font-mono text-cyan-400 mt-1">
            {analytics?.profitFactor || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">Target &gt; 1.8 for prop payout</div>
        </div>

        <div
          className={`p-3.5 rounded-lg border ${
            theme === "dark" ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Avg Win / Loss
          </div>
          <div className="text-lg font-bold font-mono text-amber-400 mt-1">
            ${analytics?.avgWin || 0} / ${analytics?.avgLoss || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
            Ratio: {((analytics?.avgWin || 1) / (analytics?.avgLoss || 1)).toFixed(2)}x
          </div>
        </div>

        <div
          className={`p-3.5 rounded-lg border ${
            theme === "dark" ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider font-mono">
            Max Recorded Drawdown
          </div>
          <div className="text-lg font-bold font-mono text-rose-400 mt-1">
            -${analytics?.maxDrawdown || 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-0.5 font-mono">Well within funded buffer</div>
        </div>
      </div>

      {/* Row 1: Strategy Edge Breakdown & Session Edge */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Strategy Matrix */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2 text-white">
                <Target className="w-4 h-4 text-emerald-400" />
                <span>Strategy Edge Matrix</span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">P&L and Win Rate grouped by playbook setup</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {strategyStats.map((strat, idx) => (
              <div
                key={idx}
                className="p-3 rounded bg-[#161616] border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200">{strat.name}</span>
                  <span
                    className={`font-mono font-bold ${
                      strat.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {strat.pnl >= 0 ? "+" : ""}${strat.pnl.toLocaleString()}
                  </span>
                </div>

                <div className="w-full bg-[#222222] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${strat.winRate}%` }}
                  />
                </div>

                <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                  <span>Win Rate: <strong className="text-slate-300">{strat.winRate}%</strong></span>
                  <span>Avg R: <strong className="text-slate-300">+{strat.avgR}R</strong></span>
                  <span>{strat.trades} Trades</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Session Combos Bar Chart */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2 text-white">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Session Edge & Profitability</span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">Total Net P&L by market session (London / NY AM / Asia)</p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sessionStats} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="session"
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  tickLine={false}
                  tickFormatter={(val) => `$${val}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111111",
                    borderColor: "#1E293B",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, "Net P&L"]}
                />
                <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                  {sessionStats.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.pnl >= 0 ? "#10B981" : "#EF4444"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Emotional Leak Finder & R:R Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Emotional Leak Detector */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2 text-white">
                <Brain className="w-4 h-4 text-emerald-400" />
                <span>Psychology & Emotion Leak Detector</span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                P&L impact when specific emotional flags were triggered during execution
              </p>
            </div>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {emotionStats.map((emo, idx) => {
              const isNegative = emo.pnl < 0;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between p-2.5 rounded bg-[#161616] border border-slate-800 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isNegative ? "bg-rose-500" : "bg-emerald-500"
                      }`}
                    />
                    <span className="font-semibold text-slate-200">{emo.emotion}</span>
                    <span className="text-[10px] text-slate-500 font-mono">({emo.trades} trades)</span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {emo.winRate}% Win
                    </span>
                    <span
                      className={`font-mono font-bold ${
                        emo.pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {emo.pnl >= 0 ? "+" : ""}${emo.pnl.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* R:R Distribution Chart */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between mb-3.5">
            <div>
              <h2 className="text-sm font-bold flex items-center gap-2 text-white">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>R:R Multiple Distribution</span>
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                Frequency of trade outcomes measured in risk units (R)
              </p>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rDistribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111111",
                    borderColor: "#1E293B",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {rDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
