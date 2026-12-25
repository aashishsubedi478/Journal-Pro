import React, { useState, useMemo, useEffect } from "react";
import {
  PropAccount,
  Trade,
  Strategy,
  TradeDirection,
} from "../types";
import {
  FlaskConical,
  Plus,
  FileSpreadsheet,
  TrendingUp,
  TrendingDown,
  Target,
  Percent,
  Flame,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Filter,
  Search,
  Trash2,
  Layers,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  RotateCcw,
  Tag,
  SlidersHorizontal,
  Compass,
  Zap,
  Pencil,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import {
  computeBacktestMetrics,
  computeBacktestEquityPoints,
  computeFilteredBacktestStats,
  calculateTradeDurationMinutes,
  formatDurationMinutes,
} from "../lib/backtestMetrics";
import { BacktestImportModal } from "../components/BacktestImportModal";

interface BacktestViewProps {
  accounts: PropAccount[];
  trades: Trade[];
  strategies: Strategy[];
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  onOpenNewAccountModal: () => void;
  onSaveTrade: (trade: Partial<Trade>) => Promise<void>;
  onBatchImportTrades: (trades: Partial<Trade>[]) => Promise<void>;
  onDeleteTrade: (id: string) => Promise<void>;
  theme: "dark" | "light";
}

export const BacktestView: React.FC<BacktestViewProps> = ({
  accounts,
  trades,
  strategies,
  selectedAccountId,
  onSelectAccount,
  onOpenNewAccountModal,
  onSaveTrade,
  onBatchImportTrades,
  onDeleteTrade,
  theme,
}) => {
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importModalTab, setImportModalTab] = useState<"manual-fast" | "bulk-csv">("manual-fast");
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [activeChartMetric, setActiveChartMetric] = useState<"r" | "pnl">("r");

  // Advanced Table Filters
  const [filterOutcome, setFilterOutcome] = useState<"ALL" | "WIN" | "LOSS" | "BE">("ALL");
  const [filterDirection, setFilterDirection] = useState<"ALL" | "LONG" | "SHORT">("ALL");
  const [filterStrategy, setFilterStrategy] = useState<string>("ALL");
  const [filterSession, setFilterSession] = useState<string>("ALL");
  const [filterSymbol, setFilterSymbol] = useState<string>("ALL");
  const [filterConfluence, setFilterConfluence] = useState<string>("ALL");
  const [filterRR, setFilterRR] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const isDark = theme === "dark";

  // Filter accounts: show all accounts, but highlight backtesting desks
  const backtestAccounts = accounts.filter((a) => a.accountType === "backtesting");
  const activeAccount =
    selectedAccountId === "all"
      ? null
      : accounts.find((a) => a.id === selectedAccountId);

  // Requirement 1: Always choose the backtesting account when chosen or entering backtesting
  useEffect(() => {
    if (backtestAccounts.length === 0) return;

    const savedBtId = localStorage.getItem("proptrade_preferred_backtest_account");
    const foundSaved = backtestAccounts.find((a) => a.id === savedBtId);

    if (foundSaved) {
      if (selectedAccountId !== foundSaved.id) {
        onSelectAccount(foundSaved.id);
      }
      return;
    }

    // If current selection is not a backtesting account, auto-switch to first backtesting account
    const isCurrentBt = backtestAccounts.some((a) => a.id === selectedAccountId);
    if (!isCurrentBt) {
      const firstBt = backtestAccounts[0];
      onSelectAccount(firstBt.id);
      localStorage.setItem("proptrade_preferred_backtest_account", firstBt.id);
    }
  }, [accounts, selectedAccountId, onSelectAccount, backtestAccounts]);

  const handleSelectDesk = (id: string) => {
    onSelectAccount(id);
    if (id !== "all") {
      localStorage.setItem("proptrade_preferred_backtest_account", id);
    }
  };

  // Filter trades:
  // If a specific account is selected, use that account's trades.
  // If "all" is selected, prefer trades that belong to backtest accounts or marked isBacktest.
  const relevantTrades = useMemo(() => {
    let filtered = trades;
    if (selectedAccountId !== "all") {
      filtered = trades.filter((t) => t.accountId === selectedAccountId);
    } else {
      const btAccountIds = new Set(backtestAccounts.map((a) => a.id));
      const btTrades = trades.filter((t) => btAccountIds.has(t.accountId) || t.isBacktest);
      filtered = btTrades.length > 0 ? btTrades : trades;
    }
    return filtered;
  }, [trades, selectedAccountId, backtestAccounts]);

  // Overall metrics and equity points for the baseline dataset
  const metrics = useMemo(() => {
    return computeBacktestMetrics(relevantTrades, activeAccount);
  }, [relevantTrades, activeAccount]);

  const equityPoints = useMemo(() => {
    return computeBacktestEquityPoints(relevantTrades, activeAccount);
  }, [relevantTrades, activeAccount]);

  // Extract all available Confluences across the dataset with counts
  const availableConfluences = useMemo(() => {
    const counts: Record<string, number> = {};
    relevantTrades.forEach((t) => {
      (t.confluences || []).forEach((c) => {
        const trimmed = c.trim();
        if (trimmed) {
          counts[trimmed] = (counts[trimmed] || 0) + 1;
        }
      });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [relevantTrades]);

  // Extract all available Symbols across the dataset with counts
  const availableSymbols = useMemo(() => {
    const counts: Record<string, number> = {};
    relevantTrades.forEach((t) => {
      if (t.symbol) {
        counts[t.symbol] = (counts[t.symbol] || 0) + 1;
      }
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [relevantTrades]);

  // Extract all available Strategies with counts
  const availableStrategies = useMemo(() => {
    const counts: Record<string, number> = {};
    relevantTrades.forEach((t) => {
      const s = t.strategyName || "ICT Discretionary";
      counts[s] = (counts[s] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [relevantTrades]);

  // Extract all available Sessions with counts
  const availableSessions = useMemo(() => {
    const counts: Record<string, number> = {};
    relevantTrades.forEach((t) => {
      if (t.session) {
        counts[t.session] = (counts[t.session] || 0) + 1;
      }
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [relevantTrades]);

  // Filtered trades for the table & progress tracking
  const tableTrades = useMemo(() => {
    return relevantTrades.filter((t) => {
      const r = Number(t.rMultiple) || 0;
      const pnl = Number(t.pnl) || 0;
      const isWin = r > 0 || pnl > 0;
      const isLoss = r < 0 || pnl < 0;
      const isBE = r === 0 && pnl === 0;

      // Outcome filter
      if (filterOutcome === "WIN" && !isWin) return false;
      if (filterOutcome === "LOSS" && !isLoss) return false;
      if (filterOutcome === "BE" && !isBE) return false;

      // Direction filter
      if (filterDirection !== "ALL" && t.direction !== filterDirection) return false;

      // Strategy filter
      if (filterStrategy !== "ALL" && (t.strategyName || "ICT Discretionary") !== filterStrategy) return false;

      // Session filter
      if (filterSession !== "ALL" && (t.session || "") !== filterSession) return false;

      // Symbol filter
      if (filterSymbol !== "ALL" && t.symbol !== filterSymbol) return false;

      // Confluence filter
      if (filterConfluence !== "ALL") {
        const hasConf = (t.confluences || []).some(
          (c) => c.toLowerCase() === filterConfluence.toLowerCase()
        );
        if (!hasConf) return false;
      }

      // Risk-Reward (RR) filter
      if (filterRR !== "ALL") {
        if (filterRR === "WIN_3R_PLUS" && r < 2.95) return false;
        if (filterRR === "WIN_2R_PLUS" && r < 1.95) return false;
        if (filterRR === "WIN_1R_PLUS" && r < 0.95) return false;
        if (filterRR === "WIN_SMALL" && (r <= 0 || r >= 1.0)) return false;
        if (filterRR === "BE" && !isBE) return false;
        if (filterRR === "LOSS" && !isLoss) return false;
        if (filterRR === "LOSS_FULL" && r > -0.95) return false;
      }

      // Search Query
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const sMatch = t.symbol.toLowerCase().includes(q);
        const stratMatch = (t.strategyName || "").toLowerCase().includes(q);
        const confMatch = (t.confluences || []).some((c) => c.toLowerCase().includes(q));
        const notesMatch = (t.mentalStateNotes || t.lessonsLearned || "").toLowerCase().includes(q);
        if (!sMatch && !stratMatch && !confMatch && !notesMatch) return false;
      }

      return true;
    });
  }, [
    relevantTrades,
    filterOutcome,
    filterDirection,
    filterStrategy,
    filterSession,
    filterSymbol,
    filterConfluence,
    filterRR,
    searchQuery,
  ]);

  // Requirement 2: Dynamically calculate win rate, loss rate, avg win R, avg loss R, and time hold for progress tracking
  const filteredStats = useMemo(() => {
    return computeFilteredBacktestStats(tableTrades, relevantTrades);
  }, [tableTrades, relevantTrades]);

  // Check if any filter is active
  const hasActiveFilters =
    filterOutcome !== "ALL" ||
    filterDirection !== "ALL" ||
    filterStrategy !== "ALL" ||
    filterSession !== "ALL" ||
    filterSymbol !== "ALL" ||
    filterConfluence !== "ALL" ||
    filterRR !== "ALL" ||
    Boolean(searchQuery.trim());

  const resetAllFilters = () => {
    setFilterOutcome("ALL");
    setFilterDirection("ALL");
    setFilterStrategy("ALL");
    setFilterSession("ALL");
    setFilterSymbol("ALL");
    setFilterConfluence("ALL");
    setFilterRR("ALL");
    setSearchQuery("");
  };

  // R-Multiple distribution data
  const rDistributionData = useMemo(() => {
    const buckets = [
      { name: "Loss (-1R)", count: 0, color: "#f43f5e" },
      { name: "Loss (< -1R)", count: 0, color: "#e11d48" },
      { name: "Breakeven (0R)", count: 0, color: "#64748b" },
      { name: "Small Win (+1R)", count: 0, color: "#34d399" },
      { name: "Medium Win (+2R)", count: 0, color: "#10b981" },
      { name: "Target (+3R)", count: 0, color: "#059669" },
      { name: "Runner (+4R+)", count: 0, color: "#8b5cf6" },
    ];

    relevantTrades.forEach((t) => {
      const r = Number(t.rMultiple) || 0;
      if (r <= -1.05) buckets[1].count++;
      else if (r < -0.05) buckets[0].count++;
      else if (r <= 0.05) buckets[2].count++;
      else if (r < 1.95) buckets[3].count++;
      else if (r < 2.95) buckets[4].count++;
      else if (r < 3.95) buckets[5].count++;
      else buckets[6].count++;
    });

    return buckets;
  }, [relevantTrades]);

  // Strategy performance breakdown
  const strategyBreakdown = useMemo(() => {
    const map: Record<
      string,
      { name: string; trades: number; wins: number; totalR: number; pnl: number }
    > = {};

    relevantTrades.forEach((t) => {
      const sName = t.strategyName || "ICT Discretionary";
      if (!map[sName]) {
        map[sName] = { name: sName, trades: 0, wins: 0, totalR: 0, pnl: 0 };
      }
      const r = Number(t.rMultiple) || 0;
      const pnl = Number(t.pnl) || 0;
      map[sName].trades++;
      map[sName].totalR += r;
      map[sName].pnl += pnl;
      if (r > 0 || pnl > 0) map[sName].wins++;
    });

    return Object.values(map).sort((a, b) => b.totalR - a.totalR);
  }, [relevantTrades]);

  // Reliable Excel-Compatible CSV Export with UTF-8 BOM & Blob URL
  const handleExportCSV = () => {
    // Choose tableTrades if available, otherwise relevantTrades
    const exportDataset =
      tableTrades.length > 0
        ? tableTrades
        : relevantTrades.length > 0
        ? relevantTrades
        : [];

    if (exportDataset.length === 0) {
      window.alert("No backtest trades found to export. Log or import replay trades first!");
      return;
    }

    const deskTitle = activeAccount ? activeAccount.name : "All Desks";
    const todayDateStr = new Date().toISOString().split("T")[0];

    // Compute summary metrics for the exported sample
    const wins = exportDataset.filter(
      (t) => (Number(t.rMultiple) || Number(t.pnl) || 0) > 0
    ).length;
    const losses = exportDataset.filter(
      (t) => (Number(t.rMultiple) || Number(t.pnl) || 0) < 0
    ).length;
    const winRate =
      exportDataset.length > 0
        ? ((wins / exportDataset.length) * 100).toFixed(1)
        : "0.0";
    const totalR = exportDataset
      .reduce((acc, t) => acc + (Number(t.rMultiple) || 0), 0)
      .toFixed(2);
    const totalPnL = exportDataset
      .reduce((acc, t) => acc + (Number(t.pnl) || 0), 0)
      .toFixed(2);

    // Escape and format CSV cells cleanly for Excel & Google Sheets
    const formatCell = (val: unknown): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val);
      // Always quote cells containing commas, quotes, or newlines
      return `"${str.replace(/"/g, '""')}"`;
    };

    // Performance CSV Headers (First line must be headers so Excel parses columns correctly)
    const headers = [
      "Trade #",
      "Date",
      "Entry Time",
      "Exit Time",
      "Symbol",
      "Direction",
      "Outcome",
      "R-Multiple",
      "PnL ($)",
      "Holding Duration (mins)",
      "Strategy Playbook",
      "Confluences",
      "Session",
      "Timeframe",
      "Plan Followed",
      "Risk Amount ($)",
      "Contracts / Lots",
      "Market Condition",
      "Mental State Notes",
      "Lessons Learned",
    ];

    const rows = exportDataset.map((t, idx) => {
      const r = Number(t.rMultiple) || 0;
      const pnl = Number(t.pnl) || 0;
      const outcome = r > 0 || pnl > 0 ? "WIN" : r < 0 || pnl < 0 ? "LOSS" : "BE";
      const duration = calculateTradeDurationMinutes(t);
      const confluencesStr = (t.confluences || []).join("; ");

      return [
        idx + 1,
        t.date || "",
        t.entryTime || "10:00",
        t.exitTime || "10:45",
        t.symbol || "",
        t.direction || "",
        outcome,
        r >= 0 ? `+${r}R` : `${r}R`,
        pnl >= 0 ? `+$${pnl.toLocaleString()}` : `-$${Math.abs(pnl).toLocaleString()}`,
        duration !== null ? `${duration}m` : "45m",
        t.strategyName || "ICT Discretionary",
        confluencesStr,
        t.session || "",
        t.timeframe || "5m",
        t.planFollowed ? "YES" : "NO",
        t.riskedAmount !== undefined ? `$${t.riskedAmount}` : "",
        t.contractsOrLots !== undefined ? t.contractsOrLots : 1,
        t.marketCondition || "Trending",
        t.mentalStateNotes || "",
        t.lessonsLearned || "",
      ];
    });

    // Summary Row for Excel at the bottom
    const summaryRow = [
      "TOTALS & SUMMARY",
      `Exported: ${todayDateStr}`,
      "",
      "",
      `Trades: ${exportDataset.length}`,
      "",
      `Win Rate: ${winRate}% (${wins}W / ${losses}L)`,
      `${totalR}R Net`,
      `$${Number(totalPnL).toLocaleString()} Net`,
      "",
      `Desk: ${deskTitle}`,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
    ];

    // Combine headers, data rows, and summary row
    const csvLines = [
      headers.map(formatCell).join(","),
      ...rows.map((row) => row.map(formatCell).join(",")),
      summaryRow.map(formatCell).join(","),
    ];

    // Use CRLF (\r\n) for maximum Microsoft Excel compatibility
    const csvContent = csvLines.join("\r\n");

    // Add \uFEFF (UTF-8 Byte Order Mark) so Excel interprets the CSV as UTF-8 immediately
    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const safeDesk = deskTitle.replace(/[^a-zA-Z0-9_-]/g, "_").toLowerCase();
    link.download = `backtest_performance_${safeDesk}_${todayDateStr}.csv`;
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 200);
  };

  return (
    <div className="space-y-6 pb-12 animate-fade-in font-sans">
      {/* Top Banner & Control Bar */}
      <div
        className={`p-5 rounded-xl border transition-colors shadow-sm ${
          isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400 shrink-0">
              <FlaskConical className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className={`text-xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                  Backtesting & Strategy Replay Lab
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Precision Edge Analytics
                </span>
                {activeAccount?.accountType === "backtesting" && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Active Lab Desk: {activeAccount.name}
                  </span>
                )}
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Analyze historical edge, R:R distributions, win factors, and hold durations without mock distortion.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="backtest-log-replay-btn"
              onClick={() => {
                setEditingTrade(null);
                setImportModalTab("manual-fast");
                setIsImportModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Log Replay Trade</span>
            </button>

            <button
              id="backtest-import-csv-btn"
              onClick={() => {
                setImportModalTab("bulk-csv");
                setIsImportModalOpen(true);
              }}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-purple-400" />
              <span>Import CSV / Sheets</span>
            </button>

            {/* REQUIREMENT 1: Dedicated Export to CSV Button */}
            <button
              id="backtest-export-csv-btn"
              onClick={handleExportCSV}
              className={`px-3.5 py-2 rounded-lg border text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
                isDark
                  ? "bg-emerald-950/40 hover:bg-emerald-900/60 text-emerald-300 border-emerald-700/50 hover:border-emerald-500"
                  : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
              }`}
              title="Download backtest performance data as CSV for external analysis (Excel, Python, TradingView)"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export to CSV</span>
            </button>

            <button
              onClick={onOpenNewAccountModal}
              className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                isDark
                  ? "bg-slate-800/80 hover:bg-slate-700 text-slate-300 border-slate-700/80"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
              title="Create a new Backtesting or Prop Account Desk"
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>New Desk</span>
            </button>
          </div>
        </div>

        {/* Desk Switcher Strip */}
        <div className={`mt-4 pt-4 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
          isDark ? "border-slate-800/60" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`font-medium ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Active Replay Desk:
            </span>
            <select
              value={selectedAccountId}
              onChange={(e) => handleSelectDesk(e.target.value)}
              className={`border rounded-md px-3 py-1.5 text-xs font-semibold focus:outline-hidden focus:border-purple-500 ${
                isDark
                  ? "bg-slate-900 border-slate-700 text-slate-200"
                  : "bg-slate-50 border-slate-300 text-slate-900"
              }`}
            >
              {backtestAccounts.length > 0 && (
                <optgroup label="🔬 Dedicated Backtest Desks">
                  {backtestAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      ★ {acc.name} (${acc.initialBalance?.toLocaleString()} starting cap)
                    </option>
                  ))}
                </optgroup>
              )}
              <option value="all">
                All Backtest Trades ({relevantTrades.length} Trades Combined)
              </option>
              {accounts.filter((a) => a.accountType !== "backtesting").length > 0 && (
                <optgroup label="💼 Prop & Personal Desks">
                  {accounts
                    .filter((a) => a.accountType !== "backtesting")
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.accountType} • ${acc.initialBalance?.toLocaleString()})
                      </option>
                    ))}
                </optgroup>
              )}
            </select>

            {backtestAccounts.length === 0 && (
              <button
                onClick={onOpenNewAccountModal}
                className="text-[11px] font-bold text-purple-400 hover:text-purple-300 underline cursor-pointer"
              >
                + Create dedicated backtest desk
              </button>
            )}
          </div>

          <div className={`flex items-center gap-3 text-[11px] font-mono ${
            isDark ? "text-slate-400" : "text-slate-600"
          }`}>
            <span>
              Sample Size: <strong className={isDark ? "text-white" : "text-slate-900"}>{metrics.totalTrades} trades</strong>
            </span>
            <span>•</span>
            <span>
              Starting Capital:{" "}
              <strong className="text-emerald-500">
                ${(activeAccount?.initialBalance || 100000).toLocaleString()}
              </strong>
            </span>
            <span>•</span>
            <span>
              Risk / Trade:{" "}
              <strong className="text-purple-400">
                {activeAccount?.riskPerTradePercent || 1}% ($
                {(
                  ((activeAccount?.initialBalance || 100000) *
                    (activeAccount?.riskPerTradePercent || 1)) /
                  100
                ).toFixed(0)}
                )
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* No Backtest Desk Alert Card (when user hasn't made one yet) */}
      {backtestAccounts.length === 0 && (
        <div className={`p-4 rounded-xl border flex items-center justify-between gap-4 ${
          isDark
            ? "bg-purple-950/20 border-purple-800/40 text-purple-200"
            : "bg-purple-50 border-purple-200 text-purple-900"
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs">No Dedicated Backtesting Desk Found</div>
              <div className="text-[11px] text-slate-400">
                Create a Backtesting Desk in the Accounts section or right here to automatically keep historical simulation data isolated from live funded accounts.
              </div>
            </div>
          </div>
          <button
            onClick={onOpenNewAccountModal}
            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
          >
            + Create Backtest Lab Desk
          </button>
        </div>
      )}

      {/* Executive KPI Stats Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Win Factor / Profit Factor */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-purple-400" /> Win Factor
            </span>
            <span className="text-[10px] font-mono text-slate-500">Gross W/L</span>
          </div>
          <div className={`text-2xl font-black font-mono tracking-tight ${
            metrics.profitFactor >= 1.5
              ? "text-emerald-400"
              : metrics.profitFactor >= 1.0
              ? "text-amber-400"
              : "text-rose-400"
          }`}>
            {metrics.profitFactor > 50 ? "50.00+" : metrics.profitFactor.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono flex items-center justify-between">
            <span>+${metrics.grossProfit.toFixed(0)}</span>
            <span>-${metrics.grossLoss.toFixed(0)}</span>
          </div>
        </div>

        {/* Win Rate */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <Percent className="w-3.5 h-3.5 text-emerald-400" /> Win Rate
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {metrics.wins}W - {metrics.losses}L
            </span>
          </div>
          <div className={`text-2xl font-black font-mono tracking-tight ${
            metrics.winRate >= 50 ? "text-emerald-400" : "text-amber-400"
          }`}>
            {metrics.winRate}%
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono flex items-center justify-between">
            <span>BE: {metrics.breakevens}</span>
            <span>Excl. BE: {metrics.winRateExcludingBE}%</span>
          </div>
        </div>

        {/* Cumulative R Multiple */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-400" /> Total R
            </span>
            <span className="text-[10px] font-mono text-slate-500">Risk Units</span>
          </div>
          <div className={`text-2xl font-black font-mono tracking-tight ${
            metrics.totalR >= 0 ? "text-purple-400" : "text-rose-400"
          }`}>
            {metrics.totalR >= 0 ? `+${metrics.totalR}R` : `${metrics.totalR}R`}
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono flex items-center justify-between">
            <span>Peak: <strong className="text-emerald-400">+{metrics.bestTradeR}R</strong></span>
            <span>Worst: <strong className="text-rose-400">{metrics.worstTradeR}R</strong></span>
          </div>
        </div>

        {/* Expectancy */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <BarChart3 className="w-3.5 h-3.5 text-blue-400" /> Expectancy
            </span>
            <span className="text-[10px] font-mono text-slate-500">Per Setup</span>
          </div>
          <div className={`text-2xl font-black font-mono tracking-tight ${
            metrics.expectancyR >= 0 ? "text-emerald-400" : "text-rose-400"
          }`}>
            {metrics.expectancyR >= 0 ? `+${metrics.expectancyR}R` : `${metrics.expectancyR}R`}
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono">
            Avg Edge:{" "}
            <strong className={metrics.expectancyDollar >= 0 ? "text-emerald-400" : "text-rose-400"}>
              {metrics.expectancyDollar >= 0 ? `+$${metrics.expectancyDollar}` : `-$${Math.abs(metrics.expectancyDollar)}`}
            </strong>{" "}
            / trade
          </div>
        </div>

        {/* Asymmetry */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" /> Asymmetry
            </span>
            <span className="text-[10px] font-mono text-slate-500">R:R</span>
          </div>
          <div className={`text-xl font-black font-mono tracking-tight flex items-center gap-1.5 ${
            isDark ? "text-white" : "text-slate-900"
          }`}>
            <span className="text-emerald-400">+{metrics.avgWinR}R</span>
            <span className="text-slate-500">/</span>
            <span className="text-rose-400">-{metrics.avgLossR}R</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono">
            Avg Win: ${metrics.avgWinDollar.toFixed(0)} • Loss: ${metrics.avgLossDollar.toFixed(0)}
          </div>
        </div>

        {/* Max Drawdown */}
        <div
          className={`p-3.5 rounded-xl border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-xs mb-1">
            <span className="font-semibold flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Drawdown
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              {metrics.maxDrawdownPercent}%
            </span>
          </div>
          <div className="text-2xl font-black font-mono tracking-tight text-rose-400">
            -{metrics.maxDrawdownR}R
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-mono flex items-center justify-between">
            <span>Streak: <strong className="text-emerald-400">{metrics.maxWinStreak}W</strong></span>
            <span>Max Loss: <strong className="text-rose-400">{metrics.maxLossStreak}L</strong></span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Row: Equity & Cumulative R Curve + R-Distribution */}
      {relevantTrades.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Chart 1: Cumulative Curve (2 Cols) */}
          <div
            className={`lg:col-span-2 p-5 rounded-xl border transition-colors shadow-xs ${
              isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200"
            }`}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className={`text-sm font-bold flex items-center gap-2 ${isDark ? "text-white" : "text-slate-900"}`}>
                  <span>Backtested Equity & Cumulative R Curve</span>
                  <span className="text-xs font-mono font-normal text-slate-400">
                    ({equityPoints.length - 1} data points)
                  </span>
                </h3>
                <p className="text-xs text-slate-400">
                  Visual growth trajectory across historical trade sequences.
                </p>
              </div>

              {/* Curve Metric Toggle */}
              <div className={`flex items-center gap-1 p-1 rounded-lg border text-xs font-mono ${
                isDark ? "bg-slate-900 border-slate-800" : "bg-slate-100 border-slate-300"
              }`}>
                <button
                  onClick={() => setActiveChartMetric("r")}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeChartMetric === "r"
                      ? "bg-purple-600 text-white font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  R-Multiple (+R)
                </button>
                <button
                  onClick={() => setActiveChartMetric("pnl")}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeChartMetric === "pnl"
                      ? "bg-purple-600 text-white font-bold"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Dollar PnL ($)
                </button>
              </div>
            </div>

            {/* Line Chart */}
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={equityPoints} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#1f2937" : "#e2e8f0"} vertical={false} />
                  <XAxis
                    dataKey="index"
                    stroke="#64748b"
                    fontSize={11}
                    tickFormatter={(val) => (val === 0 ? "Start" : `#${val}`)}
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickFormatter={(val) =>
                      activeChartMetric === "r" ? `${val}R` : `$${val.toLocaleString()}`
                    }
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className={`border p-2.5 rounded-lg shadow-xl text-xs font-mono space-y-1 ${
                            isDark ? "bg-slate-900 border-slate-700 text-slate-200" : "bg-white border-slate-300 text-slate-900"
                          }`}>
                            <div className="text-slate-400 font-bold border-b border-slate-800 pb-1 flex justify-between gap-4">
                              <span>Trade #{data.index} ({data.date})</span>
                              <span className={data.direction === "LONG" ? "text-emerald-500 font-bold" : "text-rose-500 font-bold"}>
                                {data.direction} {data.symbol}
                              </span>
                            </div>
                            <div className="flex justify-between gap-4">
                              <span className="text-slate-400">Result:</span>
                              <span
                                className={
                                  data.rMultiple > 0
                                    ? "text-emerald-500 font-bold"
                                    : data.rMultiple < 0
                                    ? "text-rose-500 font-bold"
                                    : "text-slate-400"
                                }
                              >
                                {data.rMultiple > 0 ? `+${data.rMultiple}R` : `${data.rMultiple}R`} (
                                ${data.pnl >= 0 ? `+${data.pnl}` : data.pnl})
                              </span>
                            </div>
                            <div className="flex justify-between gap-4 pt-1 border-t border-slate-800">
                              <span className="text-slate-400">Cumulative R:</span>
                              <span className="text-purple-400 font-bold">
                                {data.cumulativeR > 0 ? `+${data.cumulativeR}R` : `${data.cumulativeR}R`}
                              </span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={0} stroke="#475569" strokeDasharray="2 2" />
                  <Line
                    type="monotone"
                    dataKey={activeChartMetric === "r" ? "cumulativeR" : "cumulativePnL"}
                    stroke="#a855f7"
                    strokeWidth={2.5}
                    dot={{ fill: "#a855f7", r: 2.5 }}
                    activeDot={{ r: 6, fill: "#c084fc" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Outcome & R-Distribution (1 Col) */}
          <div
            className={`p-5 rounded-xl border transition-colors shadow-xs flex flex-col justify-between ${
              isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200"
            }`}
          >
            <div>
              <h3 className={`text-sm font-bold flex items-center justify-between ${isDark ? "text-white" : "text-slate-900"}`}>
                <span>R-Multiple Distribution</span>
                <span className="text-xs text-purple-400 font-mono">Edge Profile</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Frequency breakdown across loss, breakeven, and win tiers.
              </p>

              <div className="h-48 w-full mt-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={rDistributionData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#1f2937" : "#e2e8f0"} vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="#64748b"
                      fontSize={9}
                      interval={0}
                      tickFormatter={(val) => val.split(" ")[0]}
                    />
                    <YAxis stroke="#64748b" fontSize={10} allowDecimals={false} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const item = payload[0].payload;
                          return (
                            <div className="bg-slate-900 border border-slate-700 px-2.5 py-1.5 rounded text-xs font-mono">
                              <span className="text-slate-300 font-bold">{item.name}:</span>{" "}
                              <strong className="text-white">{item.count} setups</strong>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {rDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Long vs Short Comparison Pill */}
            <div className={`mt-3 pt-3 border-t grid grid-cols-2 gap-2 text-xs font-mono ${
              isDark ? "border-slate-800/80" : "border-slate-200"
            }`}>
              <div className={`p-2 rounded border ${
                isDark ? "bg-slate-900/80 border-slate-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className="text-slate-400 text-[10px]">LONG SETUPS</div>
                <div className="font-bold text-emerald-500 text-sm mt-0.5">
                  {metrics.longWinRate}% WR
                </div>
                <div className="text-[10px] text-slate-500">
                  {metrics.longWins} / {metrics.longTrades} Wins
                </div>
              </div>
              <div className={`p-2 rounded border ${
                isDark ? "bg-slate-900/80 border-slate-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className="text-slate-400 text-[10px]">SHORT SETUPS</div>
                <div className="font-bold text-rose-500 text-sm mt-0.5">
                  {metrics.shortWinRate}% WR
                </div>
                <div className="text-[10px] text-slate-500">
                  {metrics.shortWins} / {metrics.shortTrades} Wins
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Backtested Trades Journal Table Section */}
      <div
        className={`rounded-xl border transition-colors shadow-sm overflow-hidden ${
          isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200"
        }`}
      >
        {/* Table Filters & Toolbar */}
        <div className={`p-4 border-b space-y-3 ${
          isDark ? "border-slate-800/80 bg-slate-900/50" : "border-slate-200 bg-slate-50/80"
        }`}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-purple-400" />
              <h2 className={`font-bold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>
                Multi-Dimensional Edge Filter &amp; Progress Tracker
              </h2>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
              <button
                onClick={handleExportCSV}
                className={`px-2.5 py-1 rounded border text-xs font-bold font-mono transition-colors flex items-center gap-1 cursor-pointer ${
                  isDark
                    ? "bg-slate-800 hover:bg-slate-700 text-emerald-400 border-slate-700 hover:border-emerald-500/50"
                    : "bg-white hover:bg-emerald-50 text-emerald-700 border-slate-300 hover:border-emerald-400"
                }`}
                title="Download currently filtered backtest performance data as CSV"
              >
                <Download className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export to CSV ({tableTrades.length})</span>
              </button>

              {hasActiveFilters && (
                <button
                  onClick={resetAllFilters}
                  className="text-xs text-purple-400 hover:text-purple-300 font-mono font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All Filters</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter Controls Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2 text-xs font-mono">
            {/* 1. Confluence Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">
                Confluence ({availableConfluences.length})
              </label>
              <select
                value={filterConfluence}
                onChange={(e) => setFilterConfluence(e.target.value)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterConfluence !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">All Confluences</option>
                {availableConfluences.map(([conf, count]) => (
                  <option key={conf} value={conf}>
                    {conf} ({count})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. RR (Risk:Reward) Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">
                R-Multiple / R:R
              </label>
              <select
                value={filterRR}
                onChange={(e) => setFilterRR(e.target.value)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterRR !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">All R:R Ratios</option>
                <option value="WIN_3R_PLUS">&ge; +3.0R (Runners)</option>
                <option value="WIN_2R_PLUS">&ge; +2.0R (Targets)</option>
                <option value="WIN_1R_PLUS">&ge; +1.0R (Base Wins)</option>
                <option value="WIN_SMALL">+0.1R to +1.0R (Small)</option>
                <option value="BE">0.0R (Breakeven)</option>
                <option value="LOSS">&lt; 0.0R (All Losses)</option>
                <option value="LOSS_FULL">&le; -1.0R (Full Stopout)</option>
              </select>
            </div>

            {/* 3. Symbol Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">
                Symbol ({availableSymbols.length})
              </label>
              <select
                value={filterSymbol}
                onChange={(e) => setFilterSymbol(e.target.value)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterSymbol !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">All Symbols</option>
                {availableSymbols.map(([sym, count]) => (
                  <option key={sym} value={sym}>
                    {sym} ({count})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Outcome Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">Outcome</label>
              <select
                value={filterOutcome}
                onChange={(e) => setFilterOutcome(e.target.value as any)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterOutcome !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">All Outcomes</option>
                <option value="WIN">Wins Only (+R)</option>
                <option value="LOSS">Losses Only (-R)</option>
                <option value="BE">Breakeven Only (0R)</option>
              </select>
            </div>

            {/* 5. Direction Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">Side / Direction</label>
              <select
                value={filterDirection}
                onChange={(e) => setFilterDirection(e.target.value as any)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterDirection !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">Long &amp; Short</option>
                <option value="LONG">Longs Only</option>
                <option value="SHORT">Shorts Only</option>
              </select>
            </div>

            {/* 6. Session Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">Session</label>
              <select
                value={filterSession}
                onChange={(e) => setFilterSession(e.target.value)}
                className={`w-full rounded-md px-2 py-1.5 border text-xs focus:outline-hidden focus:border-purple-500 ${
                  isDark
                    ? "bg-slate-900 border-slate-700 text-slate-200"
                    : "bg-white border-slate-300 text-slate-800"
                } ${filterSession !== "ALL" ? "border-purple-500 font-bold text-purple-300" : ""}`}
              >
                <option value="ALL">All Sessions</option>
                {availableSessions.map(([sess, count]) => (
                  <option key={sess} value={sess}>
                    {sess} ({count})
                  </option>
                ))}
              </select>
            </div>

            {/* 7. Search Filter */}
            <div>
              <label className="block text-[10px] uppercase text-slate-400 mb-1">Keywords</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2 top-2 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Notes, ticker..."
                  className={`w-full pl-7 pr-2 py-1.5 rounded-md border text-xs focus:outline-hidden focus:border-purple-500 ${
                    isDark
                      ? "bg-slate-900 border-slate-700 text-slate-200 placeholder-slate-500"
                      : "bg-white border-slate-300 text-slate-900 placeholder-slate-400"
                  } ${searchQuery ? "border-purple-500" : ""}`}
                />
              </div>
            </div>
          </div>

          {/* REQUIREMENT 2: Real-time Filtered Progress & Performance KPI Tracker Bar */}
          <div className={`p-3.5 rounded-lg border space-y-2.5 ${
            isDark ? "bg-[#090909] border-purple-900/30" : "bg-purple-50/50 border-purple-200"
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-purple-400 flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" />
                  <span>FILTERED PROGRESS KPI:</span>
                </span>
                <span className={isDark ? "text-slate-300" : "text-slate-800"}>
                  <strong>{filteredStats.totalTrades}</strong> trades matching
                  {relevantTrades.length > 0 && (
                    <span className="text-slate-500 ml-1">
                      ({((filteredStats.totalTrades / relevantTrades.length) * 100).toFixed(0)}% of dataset)
                    </span>
                  )}
                </span>
              </div>

              {relevantTrades.length > 0 && (
                <div className="flex items-center gap-2 text-[11px]">
                  {filteredStats.winRateDelta !== 0 && (
                    <span className={`px-1.5 py-0.5 rounded font-bold ${
                      filteredStats.winRateDelta > 0
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                    }`}>
                      {filteredStats.winRateDelta > 0 ? "+" : ""}
                      {filteredStats.winRateDelta}% WR vs Baseline ({filteredStats.baselineWinRate}%)
                    </span>
                  )}
                  {filteredStats.avgRDelta !== 0 && (
                    <span className={`px-1.5 py-0.5 rounded font-bold ${
                      filteredStats.avgRDelta > 0
                        ? "bg-purple-500/20 text-purple-300 border border-purple-500/30"
                        : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    }`}>
                      {filteredStats.avgRDelta > 0 ? "+" : ""}
                      {filteredStats.avgRDelta}R Expectancy vs Baseline
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Filtered Metrics Matrix */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-xs font-mono">
              {/* Filtered Win Rate */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase">Filtered Win Rate</div>
                <div className={`text-lg font-black mt-0.5 ${
                  filteredStats.winRate >= 50 ? "text-emerald-500" : "text-amber-500"
                }`}>
                  {filteredStats.winRate}%
                </div>
                <div className="text-[10px] text-slate-500">
                  {filteredStats.wins}W • {filteredStats.losses}L • {filteredStats.breakevens}BE
                </div>
              </div>

              {/* Filtered Loss Rate */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase">Loss &amp; BE Rate</div>
                <div className="text-lg font-black text-rose-500 mt-0.5">
                  {filteredStats.lossRate}% <span className="text-xs text-slate-400 font-normal">({filteredStats.losses})</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  BE Rate: {filteredStats.breakevenRate}%
                </div>
              </div>

              {/* Filtered Average Win R */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase">Avg Win R</div>
                <div className="text-lg font-black text-emerald-500 mt-0.5">
                  +{filteredStats.avgWinR}R
                </div>
                <div className="text-[10px] text-slate-500">
                  Across {filteredStats.wins} winning setups
                </div>
              </div>

              {/* Filtered Average Loss R */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase">Avg Loss R</div>
                <div className="text-lg font-black text-rose-500 mt-0.5">
                  -{filteredStats.avgLossR}R
                </div>
                <div className="text-[10px] text-slate-500">
                  Across {filteredStats.losses} losing setups
                </div>
              </div>

              {/* REQUIREMENT 2: Hold Duration for Wins vs Losses */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3 text-purple-400" />
                  <span>Avg Time Hold</span>
                </div>
                <div className={`text-base font-bold mt-0.5 ${isDark ? "text-white" : "text-slate-900"}`}>
                  {formatDurationMinutes(filteredStats.avgHoldMinutes)}
                </div>
                <div className="text-[10px] text-slate-500">
                  Overall hold duration
                </div>
              </div>

              {/* Win vs Loss Time Hold Split */}
              <div className={`p-2 rounded border ${
                isDark ? "bg-[#141414] border-slate-800" : "bg-white border-slate-200"
              }`}>
                <div className="text-[10px] text-slate-400 uppercase">Win vs Loss Hold</div>
                <div className="text-xs font-bold mt-1 flex items-center justify-between">
                  <span className="text-emerald-500">W: {formatDurationMinutes(filteredStats.winHoldMinutes)}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-rose-500">L: {formatDurationMinutes(filteredStats.lossHoldMinutes)}</span>
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Cut losers vs let winners run
                </div>
              </div>
            </div>

            {/* Visual Win / Loss / BE Progress Bar */}
            {filteredStats.totalTrades > 0 && (
              <div className="space-y-1">
                <div className="h-2 w-full rounded-full overflow-hidden bg-slate-800 flex">
                  <div
                    style={{ width: `${filteredStats.winRate}%` }}
                    className="bg-emerald-500 h-full transition-all duration-300"
                    title={`Wins: ${filteredStats.winRate}%`}
                  />
                  <div
                    style={{ width: `${filteredStats.breakevenRate}%` }}
                    className="bg-slate-500 h-full transition-all duration-300"
                    title={`Breakeven: ${filteredStats.breakevenRate}%`}
                  />
                  <div
                    style={{ width: `${filteredStats.lossRate}%` }}
                    className="bg-rose-500 h-full transition-all duration-300"
                    title={`Losses: ${filteredStats.lossRate}%`}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono">
                  <span className="text-emerald-500 font-bold">{filteredStats.winRate}% Win</span>
                  <span>{filteredStats.breakevenRate}% Breakeven</span>
                  <span className="text-rose-500 font-bold">{filteredStats.lossRate}% Loss</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className={`text-[10px] uppercase border-b ${
              isDark ? "bg-slate-900/80 text-slate-400 border-slate-800" : "bg-slate-100 text-slate-600 border-slate-200"
            }`}>
              <tr>
                <th className="px-3.5 py-2.5">#</th>
                <th className="px-3.5 py-2.5">Date &amp; Time</th>
                <th className="px-3.5 py-2.5">Symbol</th>
                <th className="px-3.5 py-2.5">Side</th>
                <th className="px-3.5 py-2.5">Outcome</th>
                <th className="px-3.5 py-2.5">R-Multiple</th>
                <th className="px-3.5 py-2.5">PnL ($)</th>
                <th className="px-3.5 py-2.5">Hold Duration</th>
                <th className="px-3.5 py-2.5">Strategy</th>
                <th className="px-3.5 py-2.5">Confluences</th>
                <th className="px-3.5 py-2.5">Notes</th>
                <th className="px-3.5 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDark ? "divide-slate-800/60" : "divide-slate-200"}`}>
              {tableTrades.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-12 text-center text-slate-500 space-y-2">
                    <div>No backtested trades matched the selected filters.</div>
                    {hasActiveFilters && (
                      <button
                        onClick={resetAllFilters}
                        className="px-3 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> Reset Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                tableTrades.map((t, index) => {
                  const r = Number(t.rMultiple) || 0;
                  const pnl = Number(t.pnl) || 0;
                  const isWin = r > 0 || pnl > 0;
                  const isLoss = r < 0 || pnl < 0;
                  const duration = calculateTradeDurationMinutes(t);

                  return (
                    <tr
                      key={t.id}
                      className={`transition-colors ${
                        isDark
                          ? isWin
                            ? "hover:bg-emerald-950/15 bg-emerald-950/5"
                            : isLoss
                            ? "hover:bg-rose-950/15 bg-rose-950/5"
                            : "hover:bg-slate-800/30"
                          : isWin
                          ? "hover:bg-emerald-50 bg-emerald-50/30"
                          : isLoss
                          ? "hover:bg-rose-50 bg-rose-50/30"
                          : "hover:bg-slate-100"
                      }`}
                    >
                      <td className="px-3.5 py-2.5 text-slate-500">{index + 1}</td>
                      <td className={`px-3.5 py-2.5 whitespace-nowrap ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                        <div>{t.date}</div>
                        {t.entryTime && (
                          <div className="text-[10px] text-slate-500">
                            {t.entryTime} {t.exitTime ? `&rarr; ${t.exitTime}` : ""}
                          </div>
                        )}
                      </td>
                      <td className={`px-3.5 py-2.5 font-bold ${isDark ? "text-white" : "text-slate-900"}`}>
                        {t.symbol}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            t.direction === "LONG"
                              ? "bg-emerald-500/20 text-emerald-400"
                              : "bg-rose-500/20 text-rose-400"
                          }`}
                        >
                          {t.direction === "LONG" ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {t.direction}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            isWin
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                              : isLoss
                              ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                              : "bg-slate-500/20 text-slate-400 border border-slate-500/30"
                          }`}
                        >
                          {isWin ? "WIN" : isLoss ? "LOSS" : "BE"}
                        </span>
                      </td>
                      <td
                        className={`px-3.5 py-2.5 font-bold text-sm ${
                          isWin ? "text-emerald-500" : isLoss ? "text-rose-500" : "text-slate-400"
                        }`}
                      >
                        {r > 0 ? `+${r}R` : `${r}R`}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 font-bold ${
                          pnl >= 0 ? "text-emerald-500" : "text-rose-500"
                        }`}
                      >
                        {pnl >= 0 ? `+$${pnl.toLocaleString()}` : `-$${Math.abs(pnl).toLocaleString()}`}
                      </td>
                      {/* Hold Duration Column */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                          duration !== null
                            ? isDark ? "bg-slate-800 text-slate-300" : "bg-slate-100 text-slate-700"
                            : "text-slate-500"
                        }`}>
                          <Clock className="w-3 h-3 text-purple-400" />
                          <span>{formatDurationMinutes(duration)}</span>
                        </span>
                      </td>
                      <td className={`px-3.5 py-2.5 truncate max-w-[130px] ${isDark ? "text-slate-300" : "text-slate-700"}`}>
                        {t.strategyName || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 max-w-[160px]">
                        <div className="flex flex-wrap gap-1">
                          {(t.confluences || []).slice(0, 2).map((c, i) => (
                            <span
                              key={i}
                              className={`px-1.5 py-0.2 rounded text-[9px] border truncate max-w-[100px] ${
                                isDark
                                  ? "bg-purple-950/60 text-purple-300 border-purple-800/40"
                                  : "bg-purple-50 text-purple-800 border-purple-200"
                              }`}
                            >
                              {c}
                            </span>
                          ))}
                          {(t.confluences || []).length > 2 && (
                            <span className="text-[9px] text-slate-500 font-bold">
                              +{(t.confluences || []).length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className="px-3.5 py-2.5 text-slate-400 truncate max-w-[180px]"
                        title={t.mentalStateNotes || t.lessonsLearned}
                      >
                        {t.mentalStateNotes || t.lessonsLearned || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => {
                              setEditingTrade(t);
                              setImportModalTab("manual-fast");
                              setIsImportModalOpen(true);
                            }}
                            className="p-1.5 rounded text-slate-400 hover:text-purple-400 hover:bg-purple-950/30 transition-colors cursor-pointer"
                            title="Edit trade details & confluences"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              if (window.confirm("Delete this backtest trade record?")) {
                                onDeleteTrade(t.id);
                              }
                            }}
                            className="p-1.5 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-950/30 transition-colors cursor-pointer"
                            title="Delete trade"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Backtest Import & Entry Modal */}
      <BacktestImportModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setEditingTrade(null);
        }}
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        strategies={strategies}
        theme={theme}
        initialTab={importModalTab}
        editingTrade={editingTrade}
        onSaveSingleTrade={onSaveTrade}
        onBatchImportTrades={onBatchImportTrades}
      />
    </div>
  );
};
