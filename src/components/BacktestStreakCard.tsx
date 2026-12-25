import React, { useState, useMemo } from "react";
import {
  Flame,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  Trophy,
  ArrowRight,
  Sparkles,
  BookOpen,
  Calendar,
  Layers,
} from "lucide-react";
import { Trade, PropAccount, ActivePage } from "../types";
import {
  computeBacktestStreak,
  setDailyBacktestHours,
  addDailyBacktestTime,
  MOTIVATIONAL_TRADING_FACTS,
} from "../lib/backtestStreak";

interface BacktestStreakCardProps {
  trades: Trade[];
  accounts: PropAccount[];
  setActivePage: (page: ActivePage) => void;
  theme: "dark" | "light";
}

export const BacktestStreakCard: React.FC<BacktestStreakCardProps> = ({
  trades,
  accounts,
  setActivePage,
  theme,
}) => {
  const isDark = theme === "dark";
  const todayStr = useMemo(() => new Date().toISOString().split("T")[0], []);

  // Local trigger for UI updates when user adjusts hours
  const [timeUpdateCounter, setTimeUpdateCounter] = useState(0);

  // Motivational quote index
  const [factIndex, setFactIndex] = useState(() => {
    // Pick based on day of month for daily consistency, but allow shuffle
    const day = new Date().getDate();
    return day % MOTIVATIONAL_TRADING_FACTS.length;
  });

  // Calculate streak stats
  const stats = useMemo(() => {
    // timeUpdateCounter is dependency to force re-computation when hours change
    return computeBacktestStreak(trades, accounts);
  }, [trades, accounts, timeUpdateCounter]);

  const currentFact = MOTIVATIONAL_TRADING_FACTS[factIndex];

  const handleAddTime = (hoursToAdd: number) => {
    addDailyBacktestTime(todayStr, hoursToAdd);
    setTimeUpdateCounter((prev) => prev + 1);
  };

  const handleManualHoursChange = (valStr: string) => {
    const num = parseFloat(valStr);
    if (!isNaN(num) && num >= 0) {
      setDailyBacktestHours(todayStr, num);
      setTimeUpdateCounter((prev) => prev + 1);
    } else if (valStr === "") {
      setDailyBacktestHours(todayStr, 0);
      setTimeUpdateCounter((prev) => prev + 1);
    }
  };

  const handleNextFact = () => {
    setFactIndex((prev) => (prev + 1) % MOTIVATIONAL_TRADING_FACTS.length);
  };

  const hourProgress = Math.min(100, Math.round((stats.todayHours / 1.0) * 100));

  return (
    <div
      id="dashboard-backtest-streak-card"
      className={`rounded-xl border p-5 transition-all shadow-sm ${
        isDark
          ? "bg-[#111111] border-slate-800 text-slate-100"
          : "bg-white border-slate-200 text-slate-900"
      }`}
    >
      {/* Header with Title and Streak Counters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800/60">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
              stats.isTodayCompleted
                ? "bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-sm shadow-amber-500/10"
                : "bg-purple-500/15 text-purple-400 border-purple-500/30"
            }`}
          >
            <Flame
              className={`w-6 h-6 ${
                stats.currentStreak > 0 ? "animate-pulse text-amber-400" : ""
              }`}
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight">
                Backtesting Streak &amp; Deliberate Practice
              </h2>
              {stats.isTodayCompleted ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Today Counted
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Today Pending
                </span>
              )}
            </div>
            <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Counted as a streak day when you <strong>enter backtest data</strong> OR study for <strong>&ge; 1 hour</strong>.
            </p>
          </div>
        </div>

        {/* Big Streak Badges */}
        <div className="flex items-center gap-3">
          <div
            className={`px-3.5 py-2 rounded-lg border text-center font-mono ${
              isDark ? "bg-[#181818] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Current Streak
            </div>
            <div className="text-xl font-black text-amber-400 flex items-center justify-center gap-1">
              <span>{stats.currentStreak}</span>
              <span className="text-xs font-normal text-slate-400">
                {stats.currentStreak === 1 ? "Day" : "Days"}
              </span>
            </div>
          </div>

          <div
            className={`px-3.5 py-2 rounded-lg border text-center font-mono ${
              isDark ? "bg-[#181818] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="text-[10px] text-slate-400 uppercase font-semibold flex items-center justify-center gap-1">
              <Trophy className="w-3 h-3 text-yellow-500" />
              <span>Record</span>
            </div>
            <div className="text-xl font-black text-emerald-400 flex items-center justify-center gap-1">
              <span>{stats.bestStreak}</span>
              <span className="text-xs font-normal text-slate-400">Days</span>
            </div>
          </div>

          <div
            className={`px-3.5 py-2 rounded-lg border text-center font-mono hidden sm:block ${
              isDark ? "bg-[#181818] border-slate-800" : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Total Days
            </div>
            <div className={`text-xl font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
              {stats.totalActiveDays}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Streak Rules Tracker (Left) + Motivational Trading Fact (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4">
        {/* Left Column (7 Cols): The 2 Streak Qualification Rules & Hour Input */}
        <div className="lg:col-span-7 space-y-4">
          <div className="text-xs font-bold font-mono uppercase text-slate-400 tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>Today's Streak Requirements (Achieve Either):</span>
          </div>

          {/* Rule 1 Card: Data Entered in Backtest Account */}
          <div
            className={`p-3.5 rounded-lg border transition-all ${
              stats.todayTradesCount > 0
                ? isDark
                  ? "bg-emerald-950/20 border-emerald-500/40"
                  : "bg-emerald-50/80 border-emerald-300"
                : isDark
                ? "bg-[#161616] border-slate-800"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                    stats.todayTradesCount > 0
                      ? "bg-emerald-500 text-white"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {stats.todayTradesCount > 0 ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <span className="text-[11px] font-bold">1</span>
                  )}
                </div>
                <div>
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span>Rule 1: Enter Backtest Trades</span>
                    {stats.todayTradesCount > 0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {stats.todayTradesCount} Trades Recorded Today
                      </span>
                    )}
                  </div>
                  <div className={`text-[11px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Log trades in your dedicated Backtest Desk or replay modal to qualify.
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActivePage("backtesting")}
                className="text-xs font-semibold px-2.5 py-1 rounded bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 transition-colors cursor-pointer shrink-0 flex items-center gap-1"
              >
                <span>+ Log Trade</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Rule 2 Card: Backtesting Time (Hours) Exceeding 1 Hour */}
          <div
            className={`p-3.5 rounded-lg border transition-all ${
              stats.todayHours >= 1.0
                ? isDark
                  ? "bg-emerald-950/20 border-emerald-500/40"
                  : "bg-emerald-50/80 border-emerald-300"
                : isDark
                ? "bg-[#161616] border-slate-800"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  stats.todayHours >= 1.0
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                {stats.todayHours >= 1.0 ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <span className="text-[11px] font-bold">2</span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <span>Rule 2: Backtesting Time Study (&ge; 1 Hour)</span>
                    {stats.todayHours >= 1.0 && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                        {stats.todayHours}h Logged &ge; 1.0h Met!
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono font-bold text-purple-400">
                    {stats.todayHours} / 1.0 hr ({hourProgress}%)
                  </div>
                </div>

                {/* Progress bar towards 1.0 hour */}
                <div
                  className={`w-full h-2 rounded-full overflow-hidden mt-2 ${
                    isDark ? "bg-slate-800" : "bg-slate-200"
                  }`}
                >
                  <div
                    className={`h-full transition-all duration-300 ${
                      stats.todayHours >= 1.0
                        ? "bg-emerald-500"
                        : stats.todayHours >= 0.5
                        ? "bg-purple-500"
                        : "bg-amber-500"
                    }`}
                    style={{ width: `${hourProgress}%` }}
                  />
                </div>

                {/* Interactive Backtesting Time Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-2.5 border-t border-slate-800/40">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 font-medium">
                      Today's Study Time:
                    </span>
                    <div className="relative">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="24"
                        value={stats.todayHours > 0 ? stats.todayHours : ""}
                        onChange={(e) => handleManualHoursChange(e.target.value)}
                        placeholder="0.0"
                        className={`w-16 px-2 py-1 text-xs font-mono rounded border text-center font-bold focus:outline-hidden focus:border-purple-500 ${
                          isDark
                            ? "bg-[#111111] border-slate-700 text-white"
                            : "bg-white border-slate-300 text-slate-900"
                        }`}
                      />
                      <span className="ml-1 text-[11px] font-mono text-slate-500">
                        hours
                      </span>
                    </div>
                  </div>

                  {/* Quick-add buttons */}
                  <div className="flex items-center gap-1 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => handleAddTime(0.25)}
                      className={`px-2 py-1 rounded border transition-colors cursor-pointer ${
                        isDark
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                      }`}
                      title="Add 15 minutes"
                    >
                      +15m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddTime(0.5)}
                      className={`px-2 py-1 rounded border transition-colors cursor-pointer ${
                        isDark
                          ? "bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                      }`}
                      title="Add 30 minutes"
                    >
                      +30m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddTime(1.0)}
                      className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold transition-colors cursor-pointer shadow-xs"
                      title="Add 1 full hour to immediately qualify today's streak"
                    >
                      +1h Qualify
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 7-Day Visual Progress Track */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">
              Past 7 Days History:
            </span>
            <div className="flex items-center gap-2">
              {stats.recentWeek.map((item) => (
                <div
                  key={item.date}
                  className="flex flex-col items-center gap-1"
                  title={`${item.date} (${item.dayName}): ${
                    item.isCompleted ? "Streak Day Completed!" : "Incomplete"
                  } • ${item.tradesCount} trades • ${item.hours}h`}
                >
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold font-mono border transition-all ${
                      item.isCompleted
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/40 shadow-xs"
                        : item.isToday
                        ? "bg-purple-900/30 text-purple-300 border-purple-500/40 border-dashed"
                        : isDark
                        ? "bg-slate-900 border-slate-800 text-slate-600"
                        : "bg-slate-100 border-slate-200 text-slate-400"
                    }`}
                  >
                    {item.isCompleted ? (
                      <Flame className="w-3.5 h-3.5 fill-amber-400/20 text-amber-400" />
                    ) : item.isToday ? (
                      <span>{item.dayName.slice(0, 1)}</span>
                    ) : (
                      <span>{item.dayName.slice(0, 1)}</span>
                    )}
                  </div>
                  <span
                    className={`text-[9px] font-mono ${
                      item.isToday
                        ? "font-bold text-purple-400"
                        : "text-slate-500"
                    }`}
                  >
                    {item.dayName}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): Motivational & Trading Facts for Profitability */}
        <div className="lg:col-span-5 flex flex-col">
          <div
            className={`flex-1 rounded-xl p-4 border flex flex-col justify-between space-y-3 relative overflow-hidden ${
              isDark
                ? "bg-gradient-to-br from-purple-950/20 via-slate-900/40 to-[#121212] border-purple-900/40"
                : "bg-gradient-to-br from-purple-50 via-white to-slate-50 border-purple-200"
            }`}
          >
            {/* Top Tag & Shuffle */}
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                <BookOpen className="w-3 h-3 text-purple-400" />
                <span>Profitability Principle • {currentFact.category}</span>
              </span>

              <button
                type="button"
                onClick={handleNextFact}
                className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1 font-mono transition-colors cursor-pointer"
                title="Shuffle next trading fact"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Next Truth</span>
              </button>
            </div>

            {/* Quote Block */}
            <div className="space-y-2">
              <blockquote
                className={`text-xs sm:text-sm italic font-serif leading-relaxed ${
                  isDark ? "text-slate-200" : "text-slate-800"
                }`}
              >
                "{currentFact.quote}"
              </blockquote>
              <div className="text-[11px] font-mono text-purple-400 font-semibold">
                — {currentFact.source}
              </div>
            </div>

            {/* Edge Action Tip */}
            <div
              className={`p-2.5 rounded-lg border text-xs font-mono ${
                isDark
                  ? "bg-slate-900/90 border-slate-800/80 text-slate-300"
                  : "bg-white border-slate-200 text-slate-700 shadow-xs"
              }`}
            >
              <div className="text-[10px] uppercase font-bold text-amber-500 flex items-center gap-1 mb-1">
                <span>💡 Edge Execution Key:</span>
              </div>
              <p className="text-[11px] leading-snug">
                {currentFact.actionTip}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
