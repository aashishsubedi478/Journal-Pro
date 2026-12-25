import React, { useState, useRef, useEffect } from "react";
import {
  PropAccount,
  Trade,
  Strategy,
  TradeDirection,
  SessionType,
  TimeFrame,
  BacktestImportRow,
} from "../types";
import {
  X,
  Upload,
  FileSpreadsheet,
  Plus,
  Check,
  AlertCircle,
  Sparkles,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  FlaskConical,
  Play,
  RotateCcw,
  Pencil,
  Trash2,
  Tag,
  Save,
} from "lucide-react";
import {
  parseBacktestText,
  convertImportRowToTrade,
  SAMPLE_BACKTEST_DATA,
} from "../lib/backtestParser";

export const DEFAULT_BACKTEST_CONFLUENCES = [
  "Liquidity Sweep",
  "Fair Value Gap (FVG)",
  "Market Structure Shift (MSS)",
  "Order Block (OB)",
  "Breaker Block",
  "Asian High/Low Raid",
  "London Open Judas Swing",
  "VWAP Reclaim",
  "Displacement",
  "Premium/Discount PD Array",
  "SMT Divergence",
  "Equal Highs/Lows (EQH/EQL)",
  "Change of Character (CHoCH)",
];

const getInitialConfluences = (): string[] => {
  try {
    const saved = localStorage.getItem("proptrade_backtest_confluences");
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.filter((c) => typeof c === "string" && c.trim().length > 0);
      }
    }
  } catch {}
  return DEFAULT_BACKTEST_CONFLUENCES;
};

interface BacktestImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: PropAccount[];
  selectedAccountId: string;
  strategies: Strategy[];
  theme: "dark" | "light";
  initialTab?: "manual-fast" | "bulk-csv";
  editingTrade?: Trade | null;
  onSaveSingleTrade: (tradeData: Partial<Trade>) => Promise<void>;
  onBatchImportTrades: (tradesData: Partial<Trade>[]) => Promise<void>;
}

export const BacktestImportModal: React.FC<BacktestImportModalProps> = ({
  isOpen,
  onClose,
  accounts,
  selectedAccountId,
  strategies,
  theme,
  initialTab = "manual-fast",
  editingTrade,
  onSaveSingleTrade,
  onBatchImportTrades,
}) => {
  // Tabs: "manual-fast" | "bulk-csv"
  const [activeTab, setActiveTab] = useState<"manual-fast" | "bulk-csv">(initialTab);

  // Sync activeTab whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Handle Escape key to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Determine target account
  const backtestAccounts = accounts.filter((a) => a.accountType === "backtesting");
  const fallbackAccountId =
    backtestAccounts.length > 0
      ? backtestAccounts[0].id
      : selectedAccountId !== "all"
      ? selectedAccountId
      : accounts[0]?.id || "";

  const [targetAccountId, setTargetAccountId] = useState<string>(fallbackAccountId);

  // Synchronize targetAccountId whenever the modal opens to prefer the backtesting account
  useEffect(() => {
    if (isOpen) {
      const btAccs = accounts.filter((a) => a.accountType === "backtesting");
      const savedBtId = localStorage.getItem("proptrade_preferred_backtest_account");
      const preferred = btAccs.find((a) => a.id === savedBtId);
      if (preferred) {
        setTargetAccountId(preferred.id);
      } else if (selectedAccountId !== "all" && accounts.some((a) => a.id === selectedAccountId)) {
        setTargetAccountId(selectedAccountId);
      } else if (btAccs.length > 0) {
        setTargetAccountId(btAccs[0].id);
      } else if (accounts.length > 0) {
        setTargetAccountId(accounts[0].id);
      }
    }
  }, [isOpen, selectedAccountId, accounts]);

  const isDark = theme === "dark";

  // Fast manual form states
  const [symbol, setSymbol] = useState("NQ");
  const [direction, setDirection] = useState<TradeDirection>("LONG");
  const [selectedR, setSelectedR] = useState<number>(2.0);
  const [customR, setCustomR] = useState<string>("2.0");
  const [strategyName, setStrategyName] = useState(
    strategies[0]?.name || "ICT Silver Bullet"
  );
  const [session, setSession] = useState<SessionType>("NY AM");
  const [timeframe, setTimeframe] = useState<TimeFrame>("5m");
  const [tradeDate, setTradeDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [selectedConfluences, setSelectedConfluences] = useState<string[]>([
    "Liquidity Sweep",
    "Fair Value Gap (FVG)",
  ]);
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fastSuccessMsg, setFastSuccessMsg] = useState("");

  // Confluences library & active editor state
  const [availableConfluences, setAvailableConfluences] = useState<string[]>(getInitialConfluences);
  const [confluenceInput, setConfluenceInput] = useState<string>("");
  const [editingConfluenceOriginal, setEditingConfluenceOriginal] = useState<string | null>(null);
  const confluenceInputRef = useRef<HTMLInputElement>(null);

  // Synchronize form states when editingTrade is passed
  useEffect(() => {
    if (isOpen && editingTrade) {
      setSymbol(editingTrade.symbol || "NQ");
      setDirection(editingTrade.direction || "LONG");
      const r = Number(editingTrade.rMultiple) || 2.0;
      setSelectedR(r);
      setCustomR(String(r));
      setStrategyName(editingTrade.strategyName || strategies[0]?.name || "ICT Silver Bullet");
      setSession((editingTrade.session as SessionType) || "NY AM");
      setTimeframe((editingTrade.timeframe as TimeFrame) || "5m");
      setTradeDate(editingTrade.date || new Date().toISOString().split("T")[0]);
      setSelectedConfluences(editingTrade.confluences || []);
      setNotes(editingTrade.lessonsLearned || editingTrade.mentalStateNotes || "");
      if (editingTrade.accountId) {
        setTargetAccountId(editingTrade.accountId);
      }
    }
  }, [isOpen, editingTrade, strategies]);

  // Bulk CSV / paste states
  const [rawText, setRawText] = useState("");
  const [parsedRows, setParsedRows] = useState<BacktestImportRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const targetAccount = accounts.find((a) => a.id === targetAccountId);
  const riskAmount =
    ((targetAccount?.initialBalance || 100000) *
      (targetAccount?.riskPerTradePercent || 1)) /
    100;

  const quickSymbols = ["NQ", "ES", "EURUSD", "GBPUSD", "XAUUSD", "BTC", "SPX"];

  const saveAvailableConfluences = (newList: string[]) => {
    setAvailableConfluences(newList);
    try {
      localStorage.setItem("proptrade_backtest_confluences", JSON.stringify(newList));
    } catch {}
  };

  const handleSelectR = (val: number) => {
    setSelectedR(val);
    setCustomR(val.toString());
  };

  const handleToggleConfluence = (item: string) => {
    if (selectedConfluences.includes(item)) {
      setSelectedConfluences(selectedConfluences.filter((c) => c !== item));
    } else {
      setSelectedConfluences([...selectedConfluences, item]);
    }
  };

  // Start editing a confluence before putting or saving
  const handleStartEditConfluence = (item: string) => {
    setEditingConfluenceOriginal(item);
    setConfluenceInput(item);
    setTimeout(() => {
      if (confluenceInputRef.current) {
        confluenceInputRef.current.focus();
        confluenceInputRef.current.select();
      }
    }, 50);
  };

  // Cancel confluence editing mode
  const handleCancelEdit = () => {
    setEditingConfluenceOriginal(null);
    setConfluenceInput("");
  };

  // Save the edited confluence (either update & put on trade, or just update in library)
  const handleSaveEditedConfluence = (putOnTrade: boolean = true) => {
    if (!editingConfluenceOriginal || !confluenceInput.trim()) return;
    const newName = confluenceInput.trim();
    const oldName = editingConfluenceOriginal;

    // Update in availableConfluences list
    const updatedAvailable = availableConfluences.map((c) => (c === oldName ? newName : c));
    if (!updatedAvailable.includes(newName)) {
      updatedAvailable.push(newName);
    }
    saveAvailableConfluences(updatedAvailable);

    // Update selectedConfluences if already selected
    let updatedSelected = selectedConfluences.map((c) => (c === oldName ? newName : c));
    if (putOnTrade && !updatedSelected.includes(newName)) {
      updatedSelected.push(newName);
    }
    setSelectedConfluences(updatedSelected);

    setEditingConfluenceOriginal(null);
    setConfluenceInput("");
  };

  // Add new typed confluence and put directly on current trade
  const handleAddAndPutConfluence = () => {
    const text = confluenceInput.trim();
    if (!text) return;

    if (!availableConfluences.includes(text)) {
      const updated = [text, ...availableConfluences];
      saveAvailableConfluences(updated);
    }
    if (!selectedConfluences.includes(text)) {
      setSelectedConfluences([...selectedConfluences, text]);
    }
    setConfluenceInput("");
  };

  // Add new confluence to library pool without putting immediately
  const handleAddConfluenceOnly = () => {
    const text = confluenceInput.trim();
    if (!text) return;

    if (!availableConfluences.includes(text)) {
      const updated = [text, ...availableConfluences];
      saveAvailableConfluences(updated);
    }
    setConfluenceInput("");
  };

  // Delete a confluence from the library
  const handleDeleteConfluence = (item: string) => {
    const updated = availableConfluences.filter((c) => c !== item);
    saveAvailableConfluences(updated);
    setSelectedConfluences(selectedConfluences.filter((c) => c !== item));
    if (editingConfluenceOriginal === item) {
      handleCancelEdit();
    }
  };

  // Reset back to institutional SMC/ICT presets
  const handleResetDefaultConfluences = () => {
    saveAvailableConfluences(DEFAULT_BACKTEST_CONFLUENCES);
  };

  const handleFastManualSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!targetAccountId) return;

    const rNum = parseFloat(customR) || selectedR;
    const pnl = Number((rNum * riskAmount).toFixed(2));

    const tradePayload: Partial<Trade> = {
      ...(editingTrade?.id ? { id: editingTrade.id } : {}),
      accountId: targetAccountId,
      symbol: symbol.toUpperCase(),
      direction,
      assetClass: symbol.includes("USD")
        ? "forex"
        : symbol.includes("BTC")
        ? "crypto"
        : "futures",
      session,
      date: tradeDate,
      entryTime: editingTrade?.entryTime || "10:00",
      exitTime: editingTrade?.exitTime || "10:45",
      timeframe,
      contractsOrLots: 1,
      rMultiple: rNum,
      pnl,
      pnlPercentage: Number(
        ((pnl / (targetAccount?.initialBalance || 100000)) * 100).toFixed(2)
      ),
      commission: 4.5,
      riskedAmount: riskAmount,
      strategyId: strategies.find((s) => s.name === strategyName)?.id || "",
      strategyName: strategyName || "ICT Silver Bullet",
      confluences: selectedConfluences,
      marketCondition: "trending",
      preConfidence: 4,
      emotionalState: ["Discipline"],
      mentalStateNotes: notes || "Recorded via Quick Backtest Replay Logger",
      entryQuality: 4,
      exitQuality: 4,
      planFollowed: true,
      whatWentWell: rNum > 0 ? "Followed model parameters and target was hit." : "Managed risk according to plan.",
      whatToImprove: rNum < 0 ? "Review liquidity context before execution." : "Trail runner if applicable.",
      lessonsLearned: notes || "",
      screenshots: editingTrade?.screenshots || [],
      tags: ["Backtest", symbol, direction],
      isBacktest: true,
      createdAt: editingTrade?.createdAt || new Date().toISOString(),
    };

    try {
      setIsSubmitting(true);
      await onSaveSingleTrade(tradePayload);
      const actionWord = editingTrade ? "Updated" : "Logged";
      setFastSuccessMsg(`${actionWord} ${symbol} (${rNum > 0 ? `+${rNum}R` : `${rNum}R`}) successfully!`);

      if (editingTrade) {
        setTimeout(() => {
          onClose();
        }, 600);
        return;
      }

      // Auto-increment date slightly for rapid replay or keep symbol
      const curDate = new Date(tradeDate);
      curDate.setDate(curDate.getDate() + 1);
      // Skip weekends if futures/forex
      if (curDate.getDay() === 6) curDate.setDate(curDate.getDate() + 2);
      if (curDate.getDay() === 0) curDate.setDate(curDate.getDate() + 1);
      setTradeDate(curDate.toISOString().split("T")[0]);

      // Reset notes & flash message
      setNotes("");
      setTimeout(() => setFastSuccessMsg(""), 3000);
    } catch (err: any) {
      alert("Error saving trade: " + (err?.message || "Unknown error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleParseText = (text: string) => {
    setRawText(text);
    if (!text.trim()) {
      setParsedRows([]);
      setParseErrors([]);
      return;
    }
    const { rows, errors } = parseBacktestText(text, targetAccountId, riskAmount);
    setParsedRows(rows);
    setParseErrors(errors);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleParseText(content);
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    handleParseText(SAMPLE_BACKTEST_DATA);
  };

  const handleExecuteBatchImport = async () => {
    if (parsedRows.length === 0 || !targetAccountId) return;

    try {
      setIsImporting(true);
      const tradesPayload = parsedRows.map((r) =>
        convertImportRowToTrade(r, targetAccountId, riskAmount)
      );
      await onBatchImportTrades(tradesPayload);
      onClose();
    } catch (err: any) {
      alert("Error importing trades: " + (err?.message || "Unknown error"));
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      id="backtest-import-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-xs overflow-y-auto cursor-pointer"
    >
      <div
        id="backtest-import-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-3xl rounded-xl border shadow-2xl overflow-hidden my-auto transition-colors flex flex-col max-h-[92vh] cursor-default ${
          theme === "dark"
            ? "bg-[#0F0F0F] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center gap-2">
                <span>Backtesting Data Entry & Import</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Manual Fast-Track
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Log bar replay setups or bulk import historical CSV / spreadsheets without AI.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="backtest-modal-header-close-btn"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 transition-colors cursor-pointer shadow-xs"
            title="Close modal (Esc or click outside)"
          >
            <X className="w-4 h-4" />
            <span>Close</span>
          </button>
        </div>

        {/* Target Account Selector Header Strip */}
        <div className="px-5 py-2.5 bg-slate-950/60 border-b border-slate-800/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium">Target Desk:</span>
            <select
              value={targetAccountId}
              onChange={(e) => {
                setTargetAccountId(e.target.value);
                if (rawText) {
                  const acc = accounts.find((a) => a.id === e.target.value);
                  const r$ =
                    ((acc?.initialBalance || 100000) *
                      (acc?.riskPerTradePercent || 1)) /
                    100;
                  const { rows, errors } = parseBacktestText(rawText, e.target.value, r$);
                  setParsedRows(rows);
                  setParseErrors(errors);
                }
              }}
              className="bg-slate-900 border border-slate-700/80 rounded px-2.5 py-1 text-slate-200 font-semibold focus:outline-hidden focus:border-purple-500"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.accountType === "backtesting" ? "Backtest Desk" : acc.accountType} • $
                  {acc.initialBalance?.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div className="text-slate-400 font-mono text-[11px] flex items-center gap-2">
            <span>Risk 1R = <strong className="text-emerald-400">${riskAmount.toFixed(0)}</strong></span>
            <span>•</span>
            <span>Starting: ${(targetAccount?.initialBalance || 100000).toLocaleString()}</span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-800/60 flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab("manual-fast")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "manual-fast"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
            }`}
          >
            <Play className="w-3.5 h-3.5" />
            <span>Fast Replay Logger (One-by-One)</span>
          </button>
          <button
            onClick={() => setActiveTab("bulk-csv")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "bulk-csv"
                ? "bg-purple-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Paste / Upload CSV / Sheets</span>
            {parsedRows.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-900 text-purple-200 font-bold">
                {parsedRows.length}
              </span>
            )}
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {activeTab === "manual-fast" ? (
            /* TAB 1: FAST MANUAL REPLAY LOGGER */
            <form onSubmit={handleFastManualSubmit} className="space-y-4">
              {fastSuccessMsg && (
                <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2 animate-fade-in">
                  <Check className="w-4 h-4" />
                  <span>{fastSuccessMsg}</span>
                </div>
              )}

              {/* Symbol & Direction */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                    Instrument / Symbol
                  </label>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {quickSymbols.map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setSymbol(s)}
                        className={`px-2 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer ${
                          symbol === s
                            ? "bg-purple-600 text-white shadow-xs"
                            : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                    placeholder="NQ, ES, EURUSD..."
                    className="w-full bg-[#141414] border border-slate-700 rounded-lg px-3 py-1.5 text-xs font-mono text-white focus:border-purple-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1.5">
                    Trade Direction
                  </label>
                  <div className="grid grid-cols-2 gap-2 h-10">
                    <button
                      type="button"
                      onClick={() => setDirection("LONG")}
                      className={`flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                        direction === "LONG"
                          ? "bg-emerald-600 text-white border-emerald-500 shadow-sm"
                          : "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800"
                      }`}
                    >
                      <ArrowUpRight className="w-4 h-4" /> LONG (Buy)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDirection("SHORT")}
                      className={`flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                        direction === "SHORT"
                          ? "bg-rose-600 text-white border-rose-500 shadow-sm"
                          : "bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800"
                      }`}
                    >
                      <ArrowDownRight className="w-4 h-4" /> SHORT (Sell)
                    </button>
                  </div>
                </div>
              </div>

              {/* R-Multiple Quick Pickers */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold uppercase text-slate-400">
                    Result / R-Multiple (Risk:Reward)
                  </label>
                  <span className="text-xs font-mono">
                    Estimated PnL:{" "}
                    <strong
                      className={
                        (parseFloat(customR) || 0) > 0
                          ? "text-emerald-400"
                          : (parseFloat(customR) || 0) < 0
                          ? "text-rose-400"
                          : "text-slate-400"
                      }
                    >
                      ${((parseFloat(customR) || 0) * riskAmount).toFixed(0)}
                    </strong>
                  </span>
                </div>

                {/* Quick Buttons */}
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 mb-2.5">
                  {/* Losses */}
                  <button
                    type="button"
                    onClick={() => handleSelectR(-1.0)}
                    className={`py-1.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                      customR === "-1" || customR === "-1.0"
                        ? "bg-rose-600 text-white border-rose-500 shadow-xs"
                        : "bg-rose-950/40 text-rose-300 border-rose-800/40 hover:bg-rose-900/50"
                    }`}
                  >
                    -1.0R
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectR(-0.5)}
                    className={`py-1.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                      customR === "-0.5"
                        ? "bg-rose-600 text-white border-rose-500 shadow-xs"
                        : "bg-rose-950/40 text-rose-300 border-rose-800/40 hover:bg-rose-900/50"
                    }`}
                  >
                    -0.5R
                  </button>
                  {/* BE */}
                  <button
                    type="button"
                    onClick={() => handleSelectR(0)}
                    className={`py-1.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                      customR === "0" || customR === "0.0"
                        ? "bg-slate-700 text-white border-slate-600 shadow-xs"
                        : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
                    }`}
                  >
                    0R (BE)
                  </button>
                  {/* Wins */}
                  {[1, 1.5, 2, 2.5, 3, 4, 5].map((w) => (
                    <button
                      type="button"
                      key={w}
                      onClick={() => handleSelectR(w)}
                      className={`py-1.5 rounded text-xs font-mono font-bold border cursor-pointer ${
                        customR === w.toString()
                          ? "bg-emerald-600 text-white border-emerald-500 shadow-xs"
                          : "bg-emerald-950/40 text-emerald-300 border-emerald-800/40 hover:bg-emerald-900/50"
                      }`}
                    >
                      +{w}R
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Custom R:</span>
                  <input
                    type="number"
                    step="0.1"
                    value={customR}
                    onChange={(e) => setCustomR(e.target.value)}
                    className="w-24 bg-[#141414] border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-white focus:border-purple-500 focus:outline-hidden"
                  />
                  <span className="text-xs text-slate-500">
                    (e.g., 2.3 for +2.3R, -1.0 for standard stop-loss)
                  </span>
                </div>
              </div>

              {/* Date, Session & Strategy */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Replay Date
                  </label>
                  <input
                    type="date"
                    value={tradeDate}
                    onChange={(e) => setTradeDate(e.target.value)}
                    className="w-full bg-[#141414] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Session
                  </label>
                  <select
                    value={session}
                    onChange={(e) => setSession(e.target.value as SessionType)}
                    className="w-full bg-[#141414] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-hidden"
                  >
                    <option value="London">London Open</option>
                    <option value="NY AM">NY AM (Silver Bullet)</option>
                    <option value="NY PM">NY PM (Afternoon)</option>
                    <option value="Asia">Asia Range</option>
                    <option value="Pre-Market">Pre-Market</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                    Strategy / Playbook
                  </label>
                  <input
                    type="text"
                    value={strategyName}
                    onChange={(e) => setStrategyName(e.target.value)}
                    placeholder="ICT Silver Bullet, FVG..."
                    list="strategies-datalist"
                    className="w-full bg-[#141414] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-hidden"
                  />
                  <datalist id="strategies-datalist">
                    {strategies.map((s) => (
                      <option key={s.id} value={s.name} />
                    ))}
                    <option value="ICT Silver Bullet" />
                    <option value="London Judas Swing" />
                    <option value="Opening Range Breakout" />
                    <option value="FVG Retest & Expansion" />
                    <option value="Breaker Block Reversal" />
                  </datalist>
                </div>
              </div>

              {/* Confluences Section: Edit Before Putting or Add New Confluence */}
              <div className={`space-y-3 p-3.5 rounded-xl border ${
                isDark ? "border-slate-800/80 bg-slate-900/40" : "border-slate-200 bg-slate-50/90"
              }`}>
                {/* Header & Status */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      isDark ? "text-slate-300" : "text-slate-700"
                    }`}>
                      <Tag className="w-3.5 h-3.5 text-purple-500" />
                      <span>Confluences / Execution Triggers</span>
                    </label>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                      {selectedConfluences.length} Selected
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10px]">
                    <button
                      type="button"
                      onClick={handleResetDefaultConfluences}
                      className={`transition-colors flex items-center gap-1 cursor-pointer ${
                        isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-500 hover:text-slate-800"
                      }`}
                      title="Reset confluence presets to default institutional SMC/ICT list"
                    >
                      <RotateCcw className="w-3 h-3 text-purple-500" />
                      <span>Reset Presets</span>
                    </button>
                  </div>
                </div>

                {/* Selected Confluences on this Trade (Attached Badges) */}
                {selectedConfluences.length > 0 && (
                  <div className={`p-2.5 rounded-lg border space-y-1.5 ${
                    isDark ? "bg-purple-950/30 border-purple-800/40" : "bg-purple-50 border-purple-200"
                  }`}>
                    <div className={`text-[10px] font-semibold flex items-center justify-between ${
                      isDark ? "text-purple-300" : "text-purple-900"
                    }`}>
                      <span className="flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-500" />
                        <span>Attached to Current Trade:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedConfluences([])}
                        className={`text-[10px] cursor-pointer transition-colors ${
                          isDark ? "text-slate-400 hover:text-rose-400" : "text-slate-500 hover:text-rose-600"
                        }`}
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedConfluences.map((c) => (
                        <span
                          key={c}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-600 text-white shadow-xs group"
                        >
                          <span>{c}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEditConfluence(c);
                            }}
                            className="ml-0.5 p-0.5 hover:bg-purple-700 rounded text-purple-200 hover:text-white transition-colors cursor-pointer"
                            title="Edit this confluence before putting on trade"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleConfluence(c);
                            }}
                            className="p-0.5 hover:bg-purple-700 rounded text-purple-200 hover:text-white transition-colors cursor-pointer"
                            title="Remove from this trade"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* REQUIREMENT: EDIT CONFLUENCE BEFORE I PUT OR ADD NEW CONFLUENCE BAR */}
                <div className={`p-3 rounded-lg border transition-all ${
                  editingConfluenceOriginal
                    ? isDark
                      ? "bg-amber-950/30 border-amber-500/50 shadow-sm"
                      : "bg-amber-50 border-amber-400 shadow-sm"
                    : isDark
                    ? "bg-[#141414] border-slate-700/80"
                    : "bg-white border-slate-300"
                }`}>
                  {editingConfluenceOriginal && (
                    <div className={`flex items-center justify-between gap-2 mb-2 text-xs font-mono ${
                      isDark ? "text-amber-300" : "text-amber-800 font-bold"
                    }`}>
                      <span className="flex items-center gap-1.5 font-bold">
                        <Pencil className="w-3.5 h-3.5 text-amber-500" />
                        <span>Editing Confluence: <span className="underline italic">"{editingConfluenceOriginal}"</span></span>
                      </span>
                      <button
                        type="button"
                        onClick={handleCancelEdit}
                        className={`text-[11px] flex items-center gap-0.5 cursor-pointer ${
                          isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        <X className="w-3 h-3" /> Cancel
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        ref={confluenceInputRef}
                        type="text"
                        value={confluenceInput}
                        onChange={(e) => setConfluenceInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (editingConfluenceOriginal) {
                              handleSaveEditedConfluence(true);
                            } else {
                              handleAddAndPutConfluence();
                            }
                          } else if (e.key === "Escape" && editingConfluenceOriginal) {
                            handleCancelEdit();
                          }
                        }}
                        placeholder={
                          editingConfluenceOriginal
                            ? "Edit confluence text, then click 'Update & Put on Trade'..."
                            : "Type confluence to edit before putting, or add new..."
                        }
                        className={`w-full rounded-lg px-3 py-1.5 text-xs focus:border-purple-500 focus:outline-hidden border ${
                          isDark
                            ? "bg-[#1c1c1c] border-slate-700 text-white placeholder-slate-500"
                            : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                        }`}
                      />
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-auto flex-wrap">
                      {editingConfluenceOriginal ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedConfluence(true)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                            title="Save edited confluence and immediately attach to trade"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Update &amp; Put on Trade</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveEditedConfluence(false)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                              isDark
                                ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
                                : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
                            }`}
                            title="Save name in library pool without selecting on this trade"
                          >
                            <span>Save in Library</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleAddAndPutConfluence}
                            disabled={!confluenceInput.trim()}
                            className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                            title="Attach this confluence directly onto trade and library"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Put on Trade</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleAddConfluenceOnly}
                            disabled={!confluenceInput.trim()}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer border flex items-center gap-1 ${
                              isDark
                                ? "bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border-slate-700"
                                : "bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 border-slate-300"
                            }`}
                            title="Add new confluence to library pool"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add New Confluence</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Confluences Library Chips */}
                <div>
                  <div className={`flex items-center justify-between mb-1.5 text-[10px] ${
                    isDark ? "text-slate-400" : "text-slate-500"
                  }`}>
                    <span>Click chip to toggle on/off trade • Click ✏️ to edit before putting:</span>
                    <span>{availableConfluences.length} available</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1">
                    {availableConfluences.map((c) => {
                      const active = selectedConfluences.includes(c);
                      const isBeingEdited = editingConfluenceOriginal === c;

                      return (
                        <div
                          key={c}
                          className={`inline-flex items-center rounded-full text-[11px] font-medium transition-all border ${
                            isBeingEdited
                              ? "bg-amber-950/70 text-amber-200 border-amber-500 shadow-sm ring-1 ring-amber-500"
                              : active
                              ? "bg-purple-900/70 text-purple-100 border-purple-500 shadow-xs"
                              : isDark
                              ? "bg-slate-800/60 text-slate-300 border-slate-700/80 hover:border-slate-600"
                              : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
                          }`}
                        >
                          {/* Toggle Button */}
                          <button
                            type="button"
                            onClick={() => handleToggleConfluence(c)}
                            className="pl-2.5 pr-1 py-1 cursor-pointer flex items-center gap-1"
                            title={active ? "Remove from trade" : "Put on trade"}
                          >
                            <span className={active ? "text-purple-300 font-bold" : isDark ? "text-slate-500" : "text-slate-400"}>
                              {active ? "✓" : "+"}
                            </span>
                            <span>{c}</span>
                          </button>

                          {/* Edit Before Put Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleStartEditConfluence(c);
                            }}
                            className={`p-1 mr-0.5 rounded-full hover:bg-black/20 transition-colors cursor-pointer ${
                              isBeingEdited
                                ? "text-amber-300"
                                : isDark
                                ? "text-slate-400 hover:text-white"
                                : "text-slate-400 hover:text-slate-900"
                            }`}
                            title="Edit this confluence before putting on trade"
                          >
                            <Pencil className="w-2.5 h-2.5" />
                          </button>

                          {/* Delete Confluence from library */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteConfluence(c);
                            }}
                            className="p-1 mr-1.5 rounded-full hover:bg-rose-950/50 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                            title="Delete from library"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Replay Notes / Execution Context
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 10:00 AM NY open liquidity swept previous hour high, rejected from 5m FVG. Clean displacement to opposite pool."
                  className="w-full bg-[#141414] border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-hidden resize-none"
                />
              </div>

              {/* Submit & Close Buttons */}
              <div className="pt-3 border-t border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[11px] text-slate-400 font-mono">
                  💡 Tip: Click <strong>"Log &amp; Advance Next"</strong> to keep journaling quickly without page reloads!
                </div>
                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    id="backtest-modal-tab1-close-btn"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                  <button
                    type="submit"
                    id="backtest-modal-tab1-submit-btn"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <span>Saving...</span>
                    ) : editingTrade ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Update Replay Trade</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-4 h-4" />
                        <span>Log Trade &amp; Advance Next</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* TAB 2: BULK CSV / SPREADSHEET IMPORTER */
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-300 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <FileSpreadsheet className="w-4 h-4 text-purple-400" />
                    How to import backtest data:
                  </span>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="px-2.5 py-1 rounded bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Load 15-Trade ICT Sample
                  </button>
                </div>
                <p className="text-slate-400 leading-relaxed">
                  Paste rows directly from <strong>Excel</strong>, <strong>Google Sheets</strong>, or <strong>TradingView Strategy Tester CSV</strong>. Auto-detects columns: <code className="text-purple-300">Date, Symbol, Direction, R_Multiple, Strategy, Notes</code>.
                </p>
              </div>

              {/* Drag & drop or File Input */}
              <div className="flex items-center gap-3">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".csv,.txt,.tsv"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-purple-400" />
                  <span>Upload .CSV / .TSV File</span>
                </button>
                {rawText && (
                  <button
                    type="button"
                    onClick={() => handleParseText("")}
                    className="text-xs text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Clear
                  </button>
                )}
              </div>

              {/* Textarea Paste Area */}
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Or Paste Raw Text / CSV Below:
                </label>
                <textarea
                  rows={5}
                  value={rawText}
                  onChange={(e) => handleParseText(e.target.value)}
                  placeholder="Date,Symbol,Direction,R_Multiple,Strategy,Notes&#10;2026-06-01,NQ,LONG,2.5,ICT Silver Bullet,Clean 10am sweep&#10;2026-06-02,ES,SHORT,-1.0,Opening Range,Stop hit early..."
                  className="w-full bg-[#141414] border border-slate-700 rounded-lg p-3 text-xs font-mono text-slate-200 placeholder-slate-600 focus:border-purple-500 focus:outline-hidden"
                />
              </div>

              {/* Parsing Warnings / Errors */}
              {parseErrors.length > 0 && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1">
                  <div className="flex items-center gap-1.5 font-bold">
                    <AlertCircle className="w-4 h-4" />
                    <span>Parsing Warnings ({parseErrors.length}):</span>
                  </div>
                  <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                    {parseErrors.slice(0, 3).map((e, idx) => (
                      <li key={idx}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Live Preview Table */}
              {parsedRows.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300 flex items-center gap-2">
                      <span>Detected Trades Preview</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold border border-emerald-500/30">
                        {parsedRows.length} Valid Rows
                      </span>
                    </span>
                    <span className="text-xs font-mono text-slate-400">
                      Total R:{" "}
                      <strong className="text-purple-300 font-bold">
                        {parsedRows
                          .reduce((acc, r) => acc + (r.rMultiple || 0), 0)
                          .toFixed(1)}
                        R
                      </strong>
                    </span>
                  </div>

                  <div className="border border-slate-800 rounded-lg overflow-hidden max-h-48 overflow-y-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead className="bg-slate-900/90 text-slate-400 text-[10px] uppercase sticky top-0">
                        <tr>
                          <th className="px-2.5 py-1.5">#</th>
                          <th className="px-2.5 py-1.5">Date</th>
                          <th className="px-2.5 py-1.5">Symbol</th>
                          <th className="px-2.5 py-1.5">Side</th>
                          <th className="px-2.5 py-1.5">R-Mult</th>
                          <th className="px-2.5 py-1.5">Est. PnL</th>
                          <th className="px-2.5 py-1.5">Strategy</th>
                          <th className="px-2.5 py-1.5">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {parsedRows.map((row, idx) => (
                          <tr
                            key={idx}
                            className={`hover:bg-slate-800/40 ${
                              row.rMultiple > 0
                                ? "bg-emerald-950/10"
                                : row.rMultiple < 0
                                ? "bg-rose-950/10"
                                : ""
                            }`}
                          >
                            <td className="px-2.5 py-1 text-slate-500">{idx + 1}</td>
                            <td className="px-2.5 py-1 text-slate-300 whitespace-nowrap">{row.date}</td>
                            <td className="px-2.5 py-1 font-bold text-white">{row.symbol}</td>
                            <td className="px-2.5 py-1">
                              <span
                                className={`px-1 rounded text-[10px] font-bold ${
                                  row.direction === "LONG"
                                    ? "bg-emerald-500/20 text-emerald-400"
                                    : "bg-rose-500/20 text-rose-400"
                                }`}
                              >
                                {row.direction}
                              </span>
                            </td>
                            <td
                              className={`px-2.5 py-1 font-bold ${
                                row.rMultiple > 0
                                  ? "text-emerald-400"
                                  : row.rMultiple < 0
                                  ? "text-rose-400"
                                  : "text-slate-400"
                              }`}
                            >
                              {row.rMultiple > 0 ? `+${row.rMultiple}R` : `${row.rMultiple}R`}
                            </td>
                            <td className="px-2.5 py-1 text-slate-300">
                              ${((row.rMultiple || 0) * riskAmount).toFixed(0)}
                            </td>
                            <td className="px-2.5 py-1 text-slate-400 truncate max-w-[120px]">
                              {row.strategyName || "—"}
                            </td>
                            <td className="px-2.5 py-1 text-slate-400 truncate max-w-[150px]">
                              {row.notes || "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Batch Import & Close Buttons */}
                  <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      id="backtest-modal-tab2-close-btn"
                      onClick={onClose}
                      className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Close</span>
                    </button>
                    <button
                      type="button"
                      id="backtest-modal-tab2-import-btn"
                      disabled={isImporting}
                      onClick={handleExecuteBatchImport}
                      className="px-6 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isImporting ? (
                        <span>Importing {parsedRows.length} Trades...</span>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>
                            Import All {parsedRows.length} Trades to{" "}
                            {targetAccount?.name || "Desk"}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom close button when no rows are parsed yet */}
              {parsedRows.length === 0 && (
                <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <button
                    type="button"
                    id="backtest-modal-tab2-empty-close-btn"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 text-[10px]">Esc</kbd> or click outside to dismiss
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
