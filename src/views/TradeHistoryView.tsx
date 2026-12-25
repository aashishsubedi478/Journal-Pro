import React, { useState, useMemo } from "react";
import {
  Trade,
  PropAccount,
  Strategy,
  TradeDirection,
  SessionType,
} from "../types";
import {
  BookOpen,
  Search,
  Filter,
  Download,
  Eye,
  TrendingUp,
  TrendingDown,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  LayoutGrid,
  List,
  Layers,
  ArrowUpDown,
  PlusCircle,
  Copy,
  Coffee,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Award,
} from "lucide-react";

const DEFAULT_CONFLUENCES = [
  "Liquidity Sweep",
  "Fair Value Gap (FVG)",
  "Order Block (OB)",
  "Market Structure Shift (MSS)",
  "Break of Structure (BOS)",
  "VWAP Alignment",
  "Key S/R Level",
  "Supply & Demand Zone",
  "Volume Delta Confirmation",
  "High Impact News Catalyst",
  "Judas Swing",
  "Fibonacci Golden Zone",
];

interface ConfluenceStat {
  name: string;
  trades: number;
  wins: number;
  losses: number;
  be: number;
  winRate: number;
  netPnL: number;
  avgR: number;
  profitFactor: number;
}

interface TradeHistoryViewProps {
  trades: Trade[];
  accounts: PropAccount[];
  strategies: Strategy[];
  selectedAccountId: string;
  onOpenTradeDetail: (trade: Trade) => void;
  onOpenQuickLog: () => void;
  onOpenNoTradeLog?: () => void;
  theme: "dark" | "light";
}

export const TradeHistoryView: React.FC<TradeHistoryViewProps> = ({
  trades,
  accounts,
  strategies,
  selectedAccountId,
  onOpenTradeDetail,
  onOpenQuickLog,
  onOpenNoTradeLog,
  theme,
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState<"all" | "executed" | "no_trade" | "win" | "loss" | "be">("all");
  const [directionFilter, setDirectionFilter] = useState<"all" | "LONG" | "SHORT">("all");
  const [sessionFilter, setSessionFilter] = useState<string>("all");
  const [strategyFilter, setStrategyFilter] = useState<string>("all");
  const [confluenceFilter, setConfluenceFilter] = useState<string>("all");
  const [showAllConfluencesInSurf, setShowAllConfluencesInSurf] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [sortBy, setSortBy] = useState<"date" | "pnl" | "rMultiple">("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Compute all available confluences and their win-rate / performance metrics
  // across the currently selected account, direction, session, and strategy filters
  const confluenceStats = useMemo<ConfluenceStat[]>(() => {
    let customSaved: string[] = [];
    try {
      const raw = localStorage.getItem("proptrade_custom_confluences");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) customSaved = parsed;
      }
    } catch {
      // ignore storage errors
    }

    // Collect every unique confluence name across default list, saved custom list, and logged trades
    const allNamesSet = new Set<string>([...DEFAULT_CONFLUENCES, ...customSaved]);
    trades.forEach((t) => {
      (t.confluences || []).forEach((c) => {
        if (c && c.trim()) allNamesSet.add(c.trim());
      });
    });

    // Base trades for computing confluence performance (respecting Account, Direction, Session, Strategy)
    const baseExecutedTrades = trades.filter((t) => {
      if (selectedAccountId !== "all" && t.accountId !== selectedAccountId) return false;
      const isNoTrade = Boolean(t.isNoTradeDay || t.entryType === "no_trade");
      if (isNoTrade) return false;
      if (directionFilter !== "all" && t.direction !== directionFilter) return false;
      if (sessionFilter !== "all" && t.session !== sessionFilter) return false;
      if (strategyFilter !== "all" && t.strategyId !== strategyFilter && t.strategyName !== strategyFilter) return false;
      return true;
    });

    const statsList: ConfluenceStat[] = Array.from(allNamesSet).map((name) => {
      const matching = baseExecutedTrades.filter((t) =>
        (t.confluences || []).some((c) => c.toLowerCase() === name.toLowerCase())
      );
      const count = matching.length;
      const wins = matching.filter((t) => t.pnl > 0).length;
      const losses = matching.filter((t) => t.pnl < 0).length;
      const be = matching.filter((t) => t.pnl === 0).length;
      const winRate = count > 0 ? Math.round((wins / count) * 100) : 0;
      const netPnL = matching.reduce((acc, t) => acc + (t.pnl - (t.commission || 0)), 0);
      const totalR = matching.reduce((acc, t) => acc + (Number(t.rMultiple) || 0), 0);
      const avgR = count > 0 ? Number((totalR / count).toFixed(2)) : 0;

      const grossProfit = matching
        .filter((t) => t.pnl > 0)
        .reduce((acc, t) => acc + t.pnl, 0);
      const grossLoss = Math.abs(
        matching.filter((t) => t.pnl < 0).reduce((acc, t) => acc + t.pnl, 0)
      );
      const profitFactor =
        grossLoss > 0
          ? Number((grossProfit / grossLoss).toFixed(2))
          : grossProfit > 0
          ? 99.9
          : 0;

      return {
        name,
        trades: count,
        wins,
        losses,
        be,
        winRate,
        netPnL,
        avgR,
        profitFactor,
      };
    });

    // Sort confluences: those with trades first (sorted by Win Rate desc, then Net P&L desc), then alphabetical
    return statsList.sort((a, b) => {
      if (a.trades > 0 && b.trades === 0) return -1;
      if (a.trades === 0 && b.trades > 0) return 1;
      if (a.trades > 0 && b.trades > 0) {
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        if (b.netPnL !== a.netPnL) return b.netPnL - a.netPnL;
        return b.trades - a.trades;
      }
      return a.name.localeCompare(b.name);
    });
  }, [trades, selectedAccountId, directionFilter, sessionFilter, strategyFilter]);

  const activeConfluencesWithTrades = useMemo(
    () => confluenceStats.filter((c) => c.trades > 0),
    [confluenceStats]
  );

  const surfableConfluences = useMemo(
    () => (showAllConfluencesInSurf || activeConfluencesWithTrades.length === 0 ? confluenceStats : activeConfluencesWithTrades),
    [showAllConfluencesInSurf, activeConfluencesWithTrades, confluenceStats]
  );

  const selectedConfluenceStat = useMemo(
    () =>
      confluenceFilter === "all"
        ? null
        : confluenceStats.find((c) => c.name.toLowerCase() === confluenceFilter.toLowerCase()) || null,
    [confluenceFilter, confluenceStats]
  );

  const bestConfluence = useMemo(
    () => (activeConfluencesWithTrades.length > 0 ? activeConfluencesWithTrades[0] : null),
    [activeConfluencesWithTrades]
  );

  const handleCycleConfluence = (dir: "prev" | "next") => {
    const options = ["all", ...surfableConfluences.map((c) => c.name)];
    const currentIndex = options.findIndex(
      (opt) => opt.toLowerCase() === confluenceFilter.toLowerCase()
    );
    const safeIdx = currentIndex === -1 ? 0 : currentIndex;
    const nextIdx =
      dir === "next"
        ? (safeIdx + 1) % options.length
        : (safeIdx - 1 + options.length) % options.length;
    setConfluenceFilter(options[nextIdx]);
  };

  // Filtering and Sorting
  const filteredTrades = useMemo(() => {
    return trades
      .filter((t) => {
        // Account filter
        if (selectedAccountId !== "all" && t.accountId !== selectedAccountId) return false;

        // Search term
        if (searchTerm.trim()) {
          const s = searchTerm.toLowerCase();
          const matchSym = t.symbol.toLowerCase().includes(s);
          const matchStrat = t.strategyName.toLowerCase().includes(s);
          const matchNotes = (t.mentalStateNotes || "").toLowerCase().includes(s);
          const matchReason = (t.noTradeReason || "").toLowerCase().includes(s);
          const matchWell = (t.whatWentWell || "").toLowerCase().includes(s);
          const matchConfluences = (t.confluences || []).some((c) => c.toLowerCase().includes(s));
          if (!matchSym && !matchStrat && !matchNotes && !matchReason && !matchWell && !matchConfluences) return false;
        }

        const isNoTrade = Boolean(t.isNoTradeDay || t.entryType === "no_trade");

        // Outcome
        if (outcomeFilter === "no_trade" && !isNoTrade) return false;
        if (outcomeFilter === "executed" && isNoTrade) return false;
        if (outcomeFilter === "win" && (isNoTrade || t.pnl <= 0)) return false;
        if (outcomeFilter === "loss" && (isNoTrade || t.pnl >= 0)) return false;
        if (outcomeFilter === "be" && (isNoTrade || t.pnl !== 0)) return false;

        // Direction
        if (directionFilter !== "all" && t.direction !== directionFilter) return false;

        // Session
        if (sessionFilter !== "all" && t.session !== sessionFilter) return false;

        // Strategy
        if (strategyFilter !== "all" && t.strategyId !== strategyFilter && t.strategyName !== strategyFilter) return false;

        // Confluence Filter
        if (confluenceFilter !== "all") {
          const hasConfluence = (t.confluences || []).some(
            (c) => c.toLowerCase() === confluenceFilter.toLowerCase()
          );
          if (!hasConfluence) return false;
        }

        return true;
      })
      .sort((a, b) => {
        let valA: any = a[sortBy];
        let valB: any = b[sortBy];

        if (sortBy === "date") {
          valA = a.date + a.entryTime;
          valB = b.date + b.entryTime;
        }

        if (valA < valB) return sortOrder === "asc" ? -1 : 1;
        if (valA > valB) return sortOrder === "asc" ? 1 : -1;
        return 0;
      });
  }, [
    trades,
    selectedAccountId,
    searchTerm,
    outcomeFilter,
    directionFilter,
    sessionFilter,
    strategyFilter,
    confluenceFilter,
    sortBy,
    sortOrder,
  ]);

  // Export CSV feature
  const exportToCSV = () => {
    const headers = [
      "Date",
      "Time",
      "Symbol",
      "Direction",
      "Contracts",
      "Entry",
      "Exit",
      "P&L ($)",
      "R:R",
      "Session",
      "Strategy",
      "Plan Followed",
      "Emotions",
    ];

    const rows = filteredTrades.map((t) => [
      t.date,
      `${t.entryTime}-${t.exitTime}`,
      t.symbol,
      t.direction,
      t.contractsOrLots,
      t.entryPrice,
      t.exitPrice,
      t.pnl,
      t.rMultiple,
      t.session,
      `"${t.strategyName}"`,
      t.planFollowed ? "YES" : "NO",
      `"${(t.emotionalState || []).join(", ")}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `prop_trades_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Quick stats for filtered view
  const executedFilteredTrades = filteredTrades.filter((t) => !t.isNoTradeDay && t.entryType !== "no_trade");
  const noTradeDaysCount = filteredTrades.filter((t) => t.isNoTradeDay || t.entryType === "no_trade").length;
  const totalFilteredPnL = executedFilteredTrades.reduce((acc, t) => acc + (t.pnl - t.commission), 0);
  const totalWins = executedFilteredTrades.filter((t) => t.pnl > 0).length;
  const filteredWinRate =
    executedFilteredTrades.length > 0 ? Math.round((totalWins / executedFilteredTrades.length) * 100) : 0;

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Top Banner */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded flex items-center justify-center border ${
                theme === "dark"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-emerald-100 text-emerald-700 border-emerald-300"
              }`}>
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <h1 className={`text-base sm:text-lg font-bold tracking-tight ${
                  theme === "dark" ? "text-white" : "text-slate-900"
                }`}>Trade Journal &amp; Daily Execution Log</h1>
                <p className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                  {executedFilteredTrades.length} trades &bull;{" "}
                  <span className={theme === "dark" ? "text-amber-400" : "text-amber-700 font-semibold"}>
                    {noTradeDaysCount} no-trade journal {noTradeDaysCount === 1 ? "day" : "days"}
                  </span>{" "}
                  &bull; Net P&amp;L:{" "}
                  <span
                    className={`font-mono font-bold ${
                      totalFilteredPnL >= 0
                        ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                        : theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
                    }`}
                  >
                    {totalFilteredPnL >= 0 ? "+" : ""}${totalFilteredPnL.toLocaleString()}
                  </span>{" "}
                  &bull; Win Rate: <span className={`font-mono font-bold ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`}>{filteredWinRate}%</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={exportToCSV}
              className={`px-3 py-1.5 rounded border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 border-slate-800 text-slate-300"
                  : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              id="btn-log-no-trade-day"
              onClick={() => (onOpenNoTradeLog ? onOpenNoTradeLog() : onOpenQuickLog())}
              className={`px-3.5 py-1.5 rounded border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-amber-500/15 hover:bg-amber-500/25 border-amber-500/40 text-amber-300"
                  : "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800"
              }`}
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>+ Log No-Trade Day</span>
            </button>

            <button
              onClick={onOpenQuickLog}
              className="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>+ Log Trade</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Toolbar */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 mt-4 pt-3 border-t text-xs ${
          theme === "dark" ? "border-slate-800" : "border-slate-200"
        }`}>
          {/* Search Input */}
          <div className="lg:col-span-2 relative">
            <Search className={`w-3.5 h-3.5 absolute left-3 top-2.5 ${
              theme === "dark" ? "text-slate-400" : "text-slate-500"
            }`} />
            <input
              type="text"
              placeholder="Search symbol, strategy, confluences..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`w-full border rounded-md pl-8 pr-3 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs transition-colors ${
                theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100 placeholder-slate-500"
                  : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
              }`}
            />
          </div>

          {/* Outcome Filter */}
          <div>
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as any)}
              className={`w-full border rounded-md px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs transition-colors ${
                theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            >
              <option value="all">All Journal Entries</option>
              <option value="executed">Executed Trades Only</option>
              <option value="no_trade">No-Trade Days (Sit-Out Log)</option>
              <option value="win">Winners Only</option>
              <option value="loss">Losses Only</option>
              <option value="be">Breakeven Trades Only</option>
            </select>
          </div>

          {/* Confluence Filter Dropdown */}
          <div>
            <select
              value={confluenceFilter}
              onChange={(e) => setConfluenceFilter(e.target.value)}
              className={`w-full border rounded-md px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs font-medium transition-colors ${
                confluenceFilter !== "all"
                  ? theme === "dark"
                    ? "bg-emerald-950/40 border-emerald-500/60 text-emerald-300"
                    : "bg-emerald-50 border-emerald-400 text-emerald-900"
                  : theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
              title="Filter by Institutional Confluence"
            >
              <option value="all">All Confluences</option>
              {activeConfluencesWithTrades.length > 0 && (
                <optgroup label="Used in Trades (Ranked by Win Rate)">
                  {activeConfluencesWithTrades.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} — {c.winRate}% WR ({c.wins}W/{c.losses}L)
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Other Confluences">
                {confluenceStats
                  .filter((c) => c.trades === 0)
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} (0 trades)
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>

          {/* Direction Filter */}
          <div>
            <select
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value as any)}
              className={`w-full border rounded-md px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs transition-colors ${
                theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            >
              <option value="all">All Directions</option>
              <option value="LONG">LONG Only</option>
              <option value="SHORT">SHORT Only</option>
            </select>
          </div>

          {/* Session Filter */}
          <div>
            <select
              value={sessionFilter}
              onChange={(e) => setSessionFilter(e.target.value)}
              className={`w-full border rounded-md px-2.5 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs transition-colors ${
                theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            >
              <option value="all">All Sessions</option>
              <option value="London">London</option>
              <option value="NY AM">NY AM</option>
              <option value="NY PM">NY PM</option>
              <option value="Asia">Asia</option>
              <option value="Pre-Market">Pre-Market</option>
            </select>
          </div>

          {/* Sort Control */}
          <div className="flex items-center gap-1">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={`flex-1 border rounded-md px-2 py-1.5 focus:border-emerald-500 focus:outline-hidden text-xs transition-colors ${
                theme === "dark"
                  ? "bg-[#181818] border-slate-800 text-slate-100"
                  : "bg-white border-slate-300 text-slate-900"
              }`}
            >
              <option value="date">Date</option>
              <option value="pnl">Net P&L</option>
              <option value="rMultiple">R:R Multiple</option>
            </select>
            <button
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
              className={`p-1.5 rounded-md border cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
              title="Toggle Sort Order"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
            <div className={`flex border rounded-md overflow-hidden ${
              theme === "dark" ? "border-slate-800" : "border-slate-300"
            }`}>
              <button
                onClick={() => setViewMode("table")}
                className={`p-1.5 cursor-pointer ${
                  viewMode === "table"
                    ? "bg-emerald-600 text-white"
                    : theme === "dark"
                    ? "bg-[#181818] text-slate-400 hover:text-slate-200"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
                title="Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode("grid")}
                className={`p-1.5 cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-emerald-600 text-white"
                    : theme === "dark"
                    ? "bg-[#181818] text-slate-400 hover:text-slate-200"
                    : "bg-slate-100 text-slate-600 hover:text-slate-900"
                }`}
                title="Cards Grid View"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Confluence Surf & Edge Explorer Strip */}
        <div
          className={`mt-3 pt-3 border-t space-y-2.5 ${
            theme === "dark" ? "border-slate-800/80" : "border-slate-200"
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="flex items-center gap-1 mr-1">
                <Layers
                  className={`w-3.5 h-3.5 ${
                    theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                  }`}
                />
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider font-mono ${
                    theme === "dark" ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  Surf Confluences:
                </span>
                <div className="flex items-center gap-0.5 ml-1">
                  <button
                    type="button"
                    onClick={() => handleCycleConfluence("prev")}
                    className={`p-1 rounded border cursor-pointer transition-colors ${
                      theme === "dark"
                        ? "bg-[#181818] hover:bg-slate-800 border-slate-800 text-slate-300"
                        : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                    }`}
                    title="Previous Confluence"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleConfluence("next")}
                    className={`p-1 rounded border cursor-pointer transition-colors ${
                      theme === "dark"
                        ? "bg-[#181818] hover:bg-slate-800 border-slate-800 text-slate-300"
                        : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                    }`}
                    title="Next Confluence"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* All Confluences Button */}
              <button
                type="button"
                onClick={() => setConfluenceFilter("all")}
                className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold border transition-colors cursor-pointer ${
                  confluenceFilter === "all"
                    ? "bg-emerald-600 border-emerald-500 text-white"
                    : theme === "dark"
                    ? "bg-[#161616] hover:bg-slate-800 border-slate-800 text-slate-300"
                    : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
                }`}
              >
                All Confluences
              </button>

              {/* Individual Confluence Surf Buttons */}
              {surfableConfluences.map((c) => {
                const isSelected =
                  confluenceFilter.toLowerCase() === c.name.toLowerCase();
                const isBest =
                  bestConfluence &&
                  bestConfluence.trades > 0 &&
                  bestConfluence.name === c.name;

                return (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() =>
                      setConfluenceFilter(isSelected ? "all" : c.name)
                    }
                    className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors cursor-pointer flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-emerald-600 border-emerald-500 text-white font-bold"
                        : c.trades > 0
                        ? theme === "dark"
                          ? "bg-[#161616] hover:bg-slate-800 border-slate-800 text-slate-200"
                          : "bg-white hover:bg-slate-100 border-slate-300 text-slate-800"
                        : theme === "dark"
                        ? "bg-[#141414] hover:bg-slate-800/60 border-slate-800/60 text-slate-500"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-400"
                    }`}
                  >
                    {isBest && (
                      <Award
                        className={`w-3 h-3 shrink-0 ${
                          isSelected
                            ? "text-amber-200"
                            : theme === "dark"
                            ? "text-amber-400"
                            : "text-amber-600"
                        }`}
                      />
                    )}
                    <span>{c.name}</span>
                    {c.trades > 0 && (
                      <span
                        className={`text-[10px] ${
                          isSelected
                            ? "text-emerald-100"
                            : c.winRate >= 50
                            ? theme === "dark"
                              ? "text-emerald-400"
                              : "text-emerald-600 font-semibold"
                            : theme === "dark"
                            ? "text-rose-400"
                            : "text-rose-600 font-semibold"
                        }`}
                      >
                        · {c.winRate}% ({c.trades})
                      </span>
                    )}
                  </button>
                );
              })}

              {activeConfluencesWithTrades.length > 0 &&
                confluenceStats.length > activeConfluencesWithTrades.length && (
                  <button
                    type="button"
                    onClick={() => setShowAllConfluencesInSurf((prev) => !prev)}
                    className={`px-2 py-1 rounded text-[10px] font-mono underline cursor-pointer ${
                      theme === "dark"
                        ? "text-slate-400 hover:text-slate-200"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {showAllConfluencesInSurf
                      ? "Show Traded Only"
                      : `+${confluenceStats.length - activeConfluencesWithTrades.length} Untraded`}
                  </button>
                )}
            </div>

            {(confluenceFilter !== "all" ||
              outcomeFilter !== "all" ||
              directionFilter !== "all" ||
              sessionFilter !== "all" ||
              searchTerm.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setConfluenceFilter("all");
                  setOutcomeFilter("all");
                  setDirectionFilter("all");
                  setSessionFilter("all");
                  setStrategyFilter("all");
                  setSearchTerm("");
                }}
                className={`self-start lg:self-auto px-2.5 py-1 rounded border text-[11px] font-mono font-semibold flex items-center gap-1 cursor-pointer shrink-0 ${
                  theme === "dark"
                    ? "bg-slate-800/80 hover:bg-slate-700 border-slate-700 text-slate-200"
                    : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>

          {/* Confluence Performance Telemetry Readout */}
          {selectedConfluenceStat ? (
            <div
              className={`px-3 py-2 rounded-md border flex flex-wrap items-center justify-between gap-3 text-xs font-mono ${
                theme === "dark"
                  ? "bg-[#151A17] border-emerald-500/30 text-slate-200"
                  : "bg-emerald-50/70 border-emerald-300 text-slate-800"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] uppercase tracking-wider font-bold ${
                    theme === "dark" ? "text-emerald-400" : "text-emerald-700"
                  }`}
                >
                  Active Confluence Edge:
                </span>
                <span className="font-bold text-sm">{selectedConfluenceStat.name}</span>
                {bestConfluence &&
                  bestConfluence.trades > 0 &&
                  bestConfluence.name === selectedConfluenceStat.name && (
                    <span
                      className={`text-[10px] font-bold flex items-center gap-1 ${
                        theme === "dark" ? "text-amber-400" : "text-amber-700"
                      }`}
                    >
                      · #1 Highest Win-Rate Setup
                    </span>
                  )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div>
                  <span className={theme === "dark" ? "text-slate-400" : "text-slate-600"}>
                    Win Rate:{" "}
                  </span>
                  <span
                    className={`font-bold ${
                      selectedConfluenceStat.winRate >= 50
                        ? theme === "dark"
                          ? "text-emerald-400"
                          : "text-emerald-700"
                        : theme === "dark"
                        ? "text-rose-400"
                        : "text-rose-700"
                    }`}
                  >
                    {selectedConfluenceStat.winRate}%
                  </span>{" "}
                  <span className={theme === "dark" ? "text-slate-500" : "text-slate-500"}>
                    ({selectedConfluenceStat.wins}W / {selectedConfluenceStat.losses}L
                    {selectedConfluenceStat.be > 0 ? ` / ${selectedConfluenceStat.be}BE` : ""})
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <div>
                  <span className={theme === "dark" ? "text-slate-400" : "text-slate-600"}>
                    Avg R:R:{" "}
                  </span>
                  <span
                    className={`font-bold ${
                      selectedConfluenceStat.avgR >= 0
                        ? theme === "dark"
                          ? "text-emerald-400"
                          : "text-emerald-700"
                        : theme === "dark"
                        ? "text-rose-400"
                        : "text-rose-700"
                    }`}
                  >
                    {selectedConfluenceStat.avgR >= 0 ? "+" : ""}
                    {selectedConfluenceStat.avgR}R
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <div>
                  <span className={theme === "dark" ? "text-slate-400" : "text-slate-600"}>
                    Profit Factor:{" "}
                  </span>
                  <span className="font-bold">
                    {selectedConfluenceStat.profitFactor === 99.9
                      ? "∞"
                      : selectedConfluenceStat.profitFactor.toFixed(2)}
                  </span>
                </div>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <div>
                  <span className={theme === "dark" ? "text-slate-400" : "text-slate-600"}>
                    Net P&amp;L:{" "}
                  </span>
                  <span
                    className={`font-bold ${
                      selectedConfluenceStat.netPnL >= 0
                        ? theme === "dark"
                          ? "text-emerald-400"
                          : "text-emerald-700"
                        : theme === "dark"
                        ? "text-rose-400"
                        : "text-rose-700"
                    }`}
                  >
                    {selectedConfluenceStat.netPnL >= 0 ? "+" : ""}$
                    {selectedConfluenceStat.netPnL.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ) : bestConfluence ? (
            <div
              className={`px-3 py-1.5 rounded border flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono ${
                theme === "dark"
                  ? "bg-[#141414] border-slate-800/80 text-slate-400"
                  : "bg-slate-50 border-slate-200 text-slate-600"
              }`}
            >
              <div className="flex items-center gap-1.5">
                <Award
                  className={`w-3.5 h-3.5 ${
                    theme === "dark" ? "text-amber-400" : "text-amber-600"
                  }`}
                />
                <span>Top Performing Confluence:</span>
                <button
                  type="button"
                  onClick={() => setConfluenceFilter(bestConfluence.name)}
                  className={`font-bold underline cursor-pointer ${
                    theme === "dark"
                      ? "text-emerald-400 hover:text-emerald-300"
                      : "text-emerald-700 hover:text-emerald-800"
                  }`}
                >
                  {bestConfluence.name}
                </button>
                <span>
                  — {bestConfluence.winRate}% Win Rate ({bestConfluence.wins}W/
                  {bestConfluence.losses}L) · Avg{" "}
                  {bestConfluence.avgR >= 0 ? "+" : ""}
                  {bestConfluence.avgR}R · Net{" "}
                  {bestConfluence.netPnL >= 0 ? "+" : ""}$
                  {bestConfluence.netPnL.toLocaleString()}
                </span>
              </div>
              <span className="text-[10px]">
                Click any confluence above or use ◀ ▶ to surf setup win rates
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Trades List View */}
      {filteredTrades.length === 0 ? (
        <div
          className={`p-12 text-center rounded-lg border ${
            theme === "dark" ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-sm"
          }`}
        >
          <BookOpen className={`w-8 h-8 mx-auto mb-2 ${theme === "dark" ? "text-slate-600" : "text-slate-400"}`} />
          <h3 className={`text-sm font-bold ${theme === "dark" ? "text-slate-300" : "text-slate-800"}`}>No trades matching your filters</h3>
          <p className={`text-xs mt-1 font-mono ${theme === "dark" ? "text-slate-500" : "text-slate-600"}`}>Try resetting filters or log a new trade.</p>
        </div>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <div
          className={`rounded-lg border overflow-hidden transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-sm"
          }`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className={`border-b font-bold text-[10px] uppercase tracking-wider font-mono ${
                  theme === "dark" ? "border-slate-800 bg-[#0E0E0E] text-slate-400" : "border-slate-200 bg-slate-50 text-slate-600"
                }`}>
                  <th className="py-2.5 px-3">Asset / Date</th>
                  <th className="py-2.5 px-3">Direction</th>
                  <th className="py-2.5 px-3">Account Desk</th>
                  <th className="py-2.5 px-3">Session & Time</th>
                  <th className="py-2.5 px-3">Playbook Strategy</th>
                  <th className="py-2.5 px-3">Emotions</th>
                  <th className="py-2.5 px-3">Plan</th>
                  <th className="py-2.5 px-3 text-right">R:R</th>
                  <th className="py-2.5 px-3 text-right">Net P&L</th>
                  <th className="py-2.5 px-3 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-medium ${
                theme === "dark" ? "divide-slate-800/50" : "divide-slate-200"
              }`}>
                {filteredTrades.map((t) => {
                  const isNoTrade = Boolean(t.isNoTradeDay || t.entryType === "no_trade");
                  const isWin = !isNoTrade && t.pnl > 0;
                  const isBE = !isNoTrade && t.pnl === 0;
                  const acc = accounts.find((a) => a.id === t.accountId);

                  return (
                    <tr
                      key={t.id}
                      onClick={() => onOpenTradeDetail(t)}
                      className={`group transition-colors cursor-pointer ${
                        isNoTrade
                          ? theme === "dark"
                            ? "bg-amber-950/10 hover:bg-amber-950/20 text-slate-200"
                            : "bg-amber-50/40 hover:bg-amber-50/80 text-slate-800"
                          : theme === "dark"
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
                        {isNoTrade ? (
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider font-mono inline-flex items-center gap-1 ${
                              theme === "dark"
                                ? "bg-amber-950/60 text-amber-400 border border-amber-500/30"
                                : "bg-amber-100 text-amber-800 border border-amber-300"
                            }`}
                          >
                            <Coffee className="w-2.5 h-2.5" />
                            <span>NO TRADE</span>
                          </span>
                        ) : (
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
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <span className={`font-medium truncate max-w-[130px] block text-xs ${
                          theme === "dark" ? "text-slate-300" : "text-slate-700"
                        }`}>
                          {acc?.name || "Prop Account"}
                        </span>
                        {t.isCopyTrade && (
                          <span
                            className={`inline-flex items-center gap-1 text-[9px] font-mono px-1.5 py-0.2 rounded font-bold mt-1 ${
                              theme === "dark"
                                ? "bg-purple-950/60 text-purple-300 border border-purple-500/40"
                                : "bg-purple-100 text-purple-800 border border-purple-300"
                            }`}
                            title="Replicated multi-account copy trade"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>Copy Trade {t.copiedAccountsCount ? `(${t.copiedAccountsCount})` : ""}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className={`text-xs ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>{t.session}</div>
                        <div className={`text-[10px] font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
                          {t.entryTime} - {t.exitTime}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        {isNoTrade ? (
                          <div className="max-w-[200px]">
                            <span className={`font-semibold truncate block text-xs ${
                              theme === "dark" ? "text-amber-300" : "text-amber-800"
                            }`}>
                              {t.noTradeReason || "No-Trade Day Journal"}
                            </span>
                            {t.mentalStateNotes && (
                              <div className={`text-[10px] truncate font-mono mt-0.5 ${
                                theme === "dark" ? "text-slate-400" : "text-slate-600"
                              }`}>
                                &ldquo;{t.mentalStateNotes}&rdquo;
                              </div>
                            )}
                          </div>
                        ) : (
                          <>
                            <span className={`font-medium truncate max-w-[160px] block text-xs ${
                              theme === "dark" ? "text-slate-300" : "text-slate-800"
                            }`}>
                              {t.strategyName}
                            </span>
                            {t.confluences && t.confluences.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1 max-w-[200px]">
                                {t.confluences.slice(0, 2).map((c) => {
                                  const isMatch = confluenceFilter === c;
                                  return (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfluenceFilter(isMatch ? "all" : c);
                                      }}
                                      title={`Filter by ${c}`}
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-mono transition-colors cursor-pointer truncate max-w-[130px] ${
                                        isMatch
                                          ? "bg-emerald-500 text-slate-950 font-bold"
                                          : theme === "dark"
                                          ? "bg-slate-800/80 text-slate-300 hover:bg-slate-700 border border-slate-700/70"
                                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200"
                                      }`}
                                    >
                                      {c}
                                    </button>
                                  );
                                })}
                                {t.confluences.length > 2 && (
                                  <span
                                    className={`px-1 py-0.5 rounded text-[9px] font-mono ${
                                      theme === "dark" ? "text-slate-400" : "text-slate-500"
                                    }`}
                                    title={t.confluences.slice(2).join(", ")}
                                  >
                                    +{t.confluences.length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                          </>
                        )}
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
                        {isNoTrade ? (
                          <span className="text-amber-400/80 text-[10px]">FLAT</span>
                        ) : (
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
                        )}
                      </td>

                      <td className="py-3 px-3 text-right font-mono font-bold text-xs">
                        {isNoTrade ? (
                          <span className={`text-[11px] ${theme === "dark" ? "text-amber-400" : "text-amber-700"}`}>
                            $0 (No Trade)
                          </span>
                        ) : (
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
                        )}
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
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTrades.map((t) => {
            const isNoTrade = Boolean(t.isNoTradeDay || t.entryType === "no_trade");
            const isWin = !isNoTrade && t.pnl > 0;
            const isBE = !isNoTrade && t.pnl === 0;
            const acc = accounts.find((a) => a.id === t.accountId);

            return (
              <div
                key={t.id}
                onClick={() => onOpenTradeDetail(t)}
                className={`p-4 rounded-lg border transition-all cursor-pointer space-y-3 ${
                  isNoTrade
                    ? theme === "dark"
                      ? "bg-[#111111] border-amber-500/40 hover:border-amber-400 text-slate-100"
                      : "bg-amber-50/30 border-amber-300 hover:border-amber-500 text-slate-900 shadow-sm"
                    : theme === "dark"
                    ? "bg-[#111111] border-slate-800 hover:border-slate-700 text-slate-100"
                    : "bg-white border-slate-200 hover:border-slate-300 text-slate-900 shadow-sm"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`p-1.5 rounded ${
                        isNoTrade
                          ? theme === "dark"
                            ? "bg-amber-950/60 text-amber-400 border border-amber-500/30"
                            : "bg-amber-100 text-amber-800 border border-amber-300"
                          : t.direction === "LONG"
                          ? theme === "dark"
                            ? "bg-emerald-950/60 text-emerald-400 border border-emerald-500/30"
                            : "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : theme === "dark"
                          ? "bg-rose-950/60 text-rose-400 border border-rose-500/30"
                          : "bg-rose-100 text-rose-800 border border-rose-300"
                      }`}
                    >
                      {isNoTrade ? (
                        <Coffee className="w-3.5 h-3.5" />
                      ) : t.direction === "LONG" ? (
                        <TrendingUp className="w-3.5 h-3.5" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div>
                      <div className={`font-bold text-sm ${theme === "dark" ? "text-white" : "text-slate-900"}`}>
                        {isNoTrade ? `NO-TRADE DAY (${t.symbol})` : t.symbol}
                      </div>
                      <div className={`text-[10px] font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-500"}`}>
                        {t.date} • {t.session}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    {isNoTrade ? (
                      <>
                        <div className="text-xs font-bold font-mono text-amber-400">
                          $0 (Sit-Out)
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          0 Trades
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          className={`text-base font-bold font-mono ${
                            isWin
                              ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                              : isBE
                              ? theme === "dark" ? "text-slate-300" : "text-slate-600"
                              : theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
                          }`}
                        >
                          {t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString()}
                        </div>
                        <div className={`text-[10px] font-mono ${
                          t.rMultiple >= 0
                            ? theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                            : theme === "dark" ? "text-rose-400" : "text-rose-600"
                        }`}>
                          {t.rMultiple >= 0 ? "+" : ""}
                          {t.rMultiple}R
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {isNoTrade ? (
                  <div className={`p-2.5 rounded border text-xs space-y-1.5 ${
                    theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-amber-50/60 border-amber-200"
                  }`}>
                    <div className="flex justify-between gap-2">
                      <span className={`font-mono text-[10px] uppercase shrink-0 ${theme === "dark" ? "text-amber-400" : "text-amber-700 font-bold"}`}>
                        Stand-Down Reason:
                      </span>
                      <span className={`font-semibold text-right truncate ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>
                        {t.noTradeReason || "No A+ Setup"}
                      </span>
                    </div>
                    {t.mentalStateNotes && (
                      <p className={`text-[11px] line-clamp-2 italic ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                        &ldquo;{t.mentalStateNotes}&rdquo;
                      </p>
                    )}
                  </div>
                ) : (
                  <div className={`p-2.5 rounded border text-xs space-y-1 ${
                    theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
                  }`}>
                    <div className="flex justify-between">
                      <span className={`font-mono text-[11px] ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>Strategy:</span>
                      <span className={`font-semibold ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>{t.strategyName}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className={`font-mono text-[11px] ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>Account:</span>
                      <div className="flex items-center gap-1.5">
                        <span className={`truncate max-w-[130px] font-medium ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>{acc?.name}</span>
                        {t.isCopyTrade && (
                          <span
                            className="px-1 py-0.2 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[9px] font-mono font-bold flex items-center gap-0.5"
                            title="Replicated Copy Trade"
                          >
                            <Copy className="w-2.5 h-2.5" />
                            <span>Copied</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex justify-between">
                      <span className={`font-mono text-[11px] ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>Price In/Out:</span>
                      <span className={`font-mono ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                        {t.entryPrice} → {t.exitPrice}
                      </span>
                    </div>
                    {t.confluences && t.confluences.length > 0 && (
                      <div className="pt-1.5 mt-1 border-t border-slate-800/50 flex flex-wrap gap-1">
                        {t.confluences.map((c) => {
                          const isMatch = confluenceFilter === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfluenceFilter(isMatch ? "all" : c);
                              }}
                              title={`Filter by ${c}`}
                              className={`px-1.5 py-0.5 rounded text-[9px] font-mono transition-colors cursor-pointer ${
                                isMatch
                                  ? "bg-emerald-500 text-slate-950 font-bold"
                                  : theme === "dark"
                                  ? "bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700/70"
                                  : "bg-white text-slate-700 hover:bg-slate-100 border border-slate-200"
                              }`}
                            >
                              {c}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {t.screenshots && t.screenshots.length > 0 && (
                  <div className={`h-24 rounded overflow-hidden border ${
                    theme === "dark" ? "border-slate-800" : "border-slate-200"
                  }`}>
                    <img
                      src={t.screenshots[0].url}
                      alt="Chart"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className={`flex items-center justify-between pt-2 border-t text-[11px] ${
                  theme === "dark" ? "border-slate-800" : "border-slate-200"
                }`}>
                  <div className="flex items-center gap-1">
                    {t.planFollowed ? (
                      <span className={`flex items-center gap-1 font-mono text-[10px] font-semibold ${
                        theme === "dark" ? "text-emerald-400" : "text-emerald-700"
                      }`}>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Plan Followed
                      </span>
                    ) : (
                      <span className={`flex items-center gap-1 font-mono text-[10px] font-semibold ${
                        theme === "dark" ? "text-rose-400" : "text-rose-700"
                      }`}>
                        <XCircle className="w-3.5 h-3.5" /> Rule Breached
                      </span>
                    )}
                  </div>
                  <span className={`flex items-center gap-1 text-[10px] font-mono ${
                    theme === "dark" ? "text-slate-400 hover:text-emerald-400" : "text-slate-600 hover:text-emerald-700"
                  }`}>
                    <Eye className="w-3 h-3" /> Forensic Review
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
