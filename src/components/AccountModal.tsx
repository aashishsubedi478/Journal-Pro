import React, { useState, useEffect } from "react";
import { PropAccount, AccountType, AccountStatus } from "../types";
import { X, Landmark, Shield, Check, Plus, FlaskConical } from "lucide-react";

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<PropAccount>) => void;
  initialData?: PropAccount | null;
  theme: "dark" | "light";
}

const DEFAULT_PROP_FIRMS = [
  "Apex Trader Funding",
  "FTMO",
  "Topstep",
  "FundedNext",
  "The Funded Trader",
  "MyForexFunds",
  "Bulenox",
  "TradeDay",
  "MFFU (MyFundedFutures)",
  "Alpha Capital Group",
  "Funding Pips",
  "Goat Funded Trader",
  "Interactive Brokers",
  "Tradovate",
  "NinjaTrader",
  "Self-Directed / Personal Broker",
  "TradingView Bar Replay",
  "Historical Backtest Lab",
  "ForexTester / Soft4FX",
];

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  theme,
}) => {
  const [name, setName] = useState("");
  const [propFirm, setPropFirm] = useState("Apex Trader Funding");
  const [isCustomBroker, setIsCustomBroker] = useState(false);
  const [newBrokerName, setNewBrokerName] = useState("");
  const [customBrokers, setCustomBrokers] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("proptrade_custom_brokers");
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  });

  const [accountType, setAccountType] = useState<AccountType>("funded");
  const [accountNumber, setAccountNumber] = useState("");
  const [initialBalance, setInitialBalance] = useState("50000");
  const [currentBalance, setCurrentBalance] = useState("50000");
  const [dailyLossLimitPercent, setDailyLossLimitPercent] = useState("4");
  const [maxDrawdownPercent, setMaxDrawdownPercent] = useState("5");
  const [riskPerTradePercent, setRiskPerTradePercent] = useState("1");
  const [profitTarget, setProfitTarget] = useState("");
  const [status, setStatus] = useState<AccountStatus>("active");
  const [currency, setCurrency] = useState("USD");

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
      setPropFirm(initialData.propFirm || DEFAULT_PROP_FIRMS[0]);
      setIsCustomBroker(false);
      setNewBrokerName("");
      if (
        initialData.propFirm &&
        !DEFAULT_PROP_FIRMS.includes(initialData.propFirm) &&
        Array.isArray(customBrokers) &&
        !customBrokers.includes(initialData.propFirm)
      ) {
        setCustomBrokers((prev) => {
          const safePrev = Array.isArray(prev) ? prev : [];
          const updated = [...safePrev, initialData.propFirm];
          try {
            localStorage.setItem("proptrade_custom_brokers", JSON.stringify(updated));
          } catch (e) {
            console.error(e);
          }
          return updated;
        });
      }
      setAccountType(initialData.accountType || "funded");
      setAccountNumber(initialData.accountNumber || "");
      setInitialBalance(String(initialData.initialBalance ?? 50000));
      setCurrentBalance(String(initialData.currentBalance ?? 50000));
      setDailyLossLimitPercent(String(initialData.dailyLossLimitPercent ?? 4));
      setMaxDrawdownPercent(String(initialData.maxDrawdownPercent ?? 5));
      setRiskPerTradePercent(String(initialData.riskPerTradePercent ?? 1));
      setProfitTarget(initialData.profitTarget ? String(initialData.profitTarget) : "");
      setStatus(initialData.status || "active");
      setCurrency(initialData.currency || "USD");
    } else {
      setName("");
      setPropFirm("Apex Trader Funding");
      setIsCustomBroker(false);
      setNewBrokerName("");
      setAccountType("funded");
      setAccountNumber(`PA-${Math.floor(10000 + Math.random() * 90000)}`);
      setInitialBalance("50000");
      setCurrentBalance("50000");
      setDailyLossLimitPercent("4");
      setMaxDrawdownPercent("5");
      setRiskPerTradePercent("1");
      setProfitTarget("");
      setStatus("active");
      setCurrency("USD");
    }
  }, [initialData, isOpen]);

  // Handle Escape key to dismiss
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const initBal = Number(initialBalance) || 50000;
  const dailyLoss$ = (initBal * (Number(dailyLossLimitPercent) || 4)) / 100;
  const maxDd$ = (initBal * (Number(maxDrawdownPercent) || 5)) / 100;
  const riskPerTrade$ = (initBal * (Number(riskPerTradePercent) || 1)) / 100;

  const handleAddNewBroker = () => {
    if (newBrokerName.trim()) {
      const trimmed = newBrokerName.trim();
      const safeCustomBrokers = Array.isArray(customBrokers) ? customBrokers : [];
      if (!DEFAULT_PROP_FIRMS.includes(trimmed) && !safeCustomBrokers.includes(trimmed)) {
        const updated = [...safeCustomBrokers, trimmed];
        setCustomBrokers(updated);
        try {
          localStorage.setItem("proptrade_custom_brokers", JSON.stringify(updated));
        } catch (e) {
          console.error(e);
        }
      }
      setPropFirm(trimmed);
      setIsCustomBroker(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalPropFirm = propFirm;
    if (isCustomBroker && newBrokerName.trim()) {
      finalPropFirm = newBrokerName.trim();
      const safeCustomBrokers = Array.isArray(customBrokers) ? customBrokers : [];
      if (!DEFAULT_PROP_FIRMS.includes(finalPropFirm) && !safeCustomBrokers.includes(finalPropFirm)) {
        const updated = [...safeCustomBrokers, finalPropFirm];
        setCustomBrokers(updated);
        try {
          localStorage.setItem("proptrade_custom_brokers", JSON.stringify(updated));
        } catch (err) {
          console.error(err);
        }
      }
    }

    onSave({
      name: name || `${finalPropFirm} $${Number(initialBalance) / 1000}k`,
      propFirm: finalPropFirm,
      accountType,
      accountNumber,
      initialBalance: Number(initialBalance),
      currentBalance: Number(currentBalance),
      dailyLossLimitPercent: Number(dailyLossLimitPercent),
      maxDrawdownPercent: Number(maxDrawdownPercent),
      riskPerTradePercent: Number(riskPerTradePercent),
      profitTarget: profitTarget ? Number(profitTarget) : undefined,
      status,
      currency,
    });
    onClose();
  };

  const isDark = theme === "dark";

  return (
    <div
      id="account-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto cursor-pointer"
    >
      <div
        id="account-modal-box"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-xl border p-5 sm:p-6 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150 cursor-default ${
          isDark
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-xl"
        }`}
      >
        {/* Header */}
        <div className={`flex items-center justify-between pb-3 border-b ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2.5 font-bold text-sm sm:text-base font-mono">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
              accountType === "backtesting"
                ? "bg-purple-500/15 text-purple-400 border-purple-500/30"
                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            }`}>
              {accountType === "backtesting" ? (
                <FlaskConical className="w-4 h-4" />
              ) : (
                <Landmark className="w-4 h-4" />
              )}
            </div>
            <span className={isDark ? "text-white" : "text-slate-900"}>
              {initialData ? "Edit Prop Account Desk" : "Add Funded Prop Account Desk"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer border ${
              isDark
                ? "hover:bg-slate-800 text-slate-400 hover:text-white border-transparent"
                : "hover:bg-slate-100 text-slate-500 hover:text-slate-900 border-slate-200"
            }`}
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="py-3 space-y-3.5 text-xs font-mono">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Account Label</label>
              <input
                type="text"
                required
                placeholder="e.g. Apex 50k NQ PA or ICT Backtest Lab"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full rounded-md px-3 py-2 border focus:outline-hidden transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className={`block text-[11px] uppercase font-semibold ${
                  isDark ? "text-slate-400" : "text-slate-600"
                }`}>Prop Firm / Broker</label>
                {!isCustomBroker ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomBroker(true);
                      setNewBrokerName("");
                    }}
                    className="text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5 cursor-pointer font-bold"
                  >
                    <Plus className="w-3 h-3" /> Add New
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomBroker(false);
                      setPropFirm(DEFAULT_PROP_FIRMS[0]);
                    }}
                    className={`text-[10px] cursor-pointer ${
                      isDark ? "text-slate-400 hover:text-slate-200" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Select list
                  </button>
                )}
              </div>

              {!isCustomBroker ? (
                <select
                  value={propFirm}
                  onChange={(e) => {
                    if (e.target.value === "__ADD_NEW_BROKER__") {
                      setIsCustomBroker(true);
                      setNewBrokerName("");
                    } else {
                      setPropFirm(e.target.value);
                    }
                  }}
                  className={`w-full rounded-md px-3 py-2 border focus:outline-hidden transition-colors ${
                    isDark
                      ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                      : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                  }`}
                >
                  <optgroup label="Default Brokers & Prop Firms">
                    {DEFAULT_PROP_FIRMS.map((firm) => (
                      <option key={firm} value={firm}>
                        {firm}
                      </option>
                    ))}
                  </optgroup>
                  {Array.isArray(customBrokers) && customBrokers.length > 0 && (
                    <optgroup label="Custom Added Brokers">
                      {customBrokers.map((firm) => (
                        <option key={firm} value={firm}>
                          {firm}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <option value="__ADD_NEW_BROKER__" className="text-emerald-500 font-bold">
                    + Add New Broker / Prop Firm...
                  </option>
                </select>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Enter broker/firm name..."
                    value={newBrokerName}
                    onChange={(e) => {
                      setNewBrokerName(e.target.value);
                      setPropFirm(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddNewBroker();
                      }
                    }}
                    className={`flex-1 rounded-md px-2.5 py-2 border focus:outline-hidden ${
                      isDark
                        ? "bg-[#0D0D0D] border-emerald-500/60 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                        : "bg-white border-emerald-500 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={handleAddNewBroker}
                    disabled={!newBrokerName.trim()}
                    title="Set Broker"
                    className="px-2.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white transition-colors cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomBroker(false);
                      setPropFirm(DEFAULT_PROP_FIRMS[0]);
                    }}
                    title="Cancel"
                    className={`px-2 py-2 rounded-md transition-colors cursor-pointer border shrink-0 ${
                      isDark
                        ? "bg-[#181818] hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-300"
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Account Type</label>
              <select
                value={accountType}
                onChange={(e) => {
                  const newType = e.target.value as AccountType;
                  setAccountType(newType);
                  if (newType === "backtesting" && (!name || name.startsWith("Apex") || name.startsWith("FTMO"))) {
                    setName("ICT Strategy Backtest Desk");
                    setPropFirm("TradingView Bar Replay");
                    setAccountNumber(`BT-${Math.floor(1000 + Math.random() * 9000)}`);
                    setInitialBalance("100000");
                    setCurrentBalance("100000");
                  }
                }}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              >
                <option value="funded">Funded (Live PA)</option>
                <option value="evaluation">Evaluation / Challenge</option>
                <option value="personal">Personal Broker</option>
                <option value="backtesting">Backtesting / Strategy Lab</option>
              </select>
            </div>
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Account Number / ID</label>
              <input
                type="text"
                placeholder="PA-88412"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Desk Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden capitalize transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              >
                <option value="active">Active</option>
                <option value="passed">Passed</option>
                <option value="paused">Paused</option>
                <option value="breached">Breached</option>
              </select>
            </div>
          </div>

          {accountType === "backtesting" && (
            <div className={`p-3 rounded-lg border text-[11px] leading-relaxed flex items-start gap-2.5 ${
              isDark
                ? "bg-purple-950/30 border-purple-800/40 text-purple-200"
                : "bg-purple-50 border-purple-200 text-purple-900"
            }`}>
              <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-400 font-bold uppercase text-[9px] tracking-wider shrink-0 mt-0.5 border border-purple-500/30">
                Backtest Lab
              </span>
              <span>
                This account desk will be permanently featured in your <strong>Backtesting Lab</strong>. Trades logged or imported here will calculate dedicated Win Factor, Expectancy R, and historical equity curves.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Initial Starting Capital ($)</label>
              <input
                type="number"
                required
                min="1000"
                step="1000"
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                className={`w-full rounded-md px-3 py-2 border focus:outline-hidden font-mono transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Current Balance ($)</label>
              <input
                type="number"
                required
                step="any"
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                className={`w-full rounded-md px-3 py-2 border font-bold font-mono focus:outline-hidden transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-emerald-400 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-emerald-600 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>
          </div>

          {/* Prop Firm Risk Limits Matrix */}
          <div className={`p-3.5 rounded-lg border space-y-2.5 ${
            isDark ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
          }`}>
            <div className={`text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 font-mono ${
              isDark ? "text-emerald-400" : "text-emerald-700"
            }`}>
              <Shield className="w-3.5 h-3.5" />
              <span>Prop Firm Risk Parameters</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className={`block text-[10px] uppercase mb-0.5 font-semibold ${
                  isDark ? "text-slate-500" : "text-slate-600"
                }`}>Daily Loss Limit (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={dailyLossLimitPercent}
                  onChange={(e) => setDailyLossLimitPercent(e.target.value)}
                  className={`w-full rounded px-2.5 py-1.5 text-xs font-mono border focus:outline-hidden ${
                    isDark
                      ? "bg-[#161616] border-slate-800 text-slate-200 focus:border-emerald-500"
                      : "bg-white border-slate-300 text-slate-900 focus:border-emerald-600"
                  }`}
                />
                <div className="text-[10px] text-rose-500 font-mono mt-0.5">-${dailyLoss$.toLocaleString()} max</div>
              </div>

              <div>
                <label className={`block text-[10px] uppercase mb-0.5 font-semibold ${
                  isDark ? "text-slate-500" : "text-slate-600"
                }`}>Max Total DD (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={maxDrawdownPercent}
                  onChange={(e) => setMaxDrawdownPercent(e.target.value)}
                  className={`w-full rounded px-2.5 py-1.5 text-xs font-mono border focus:outline-hidden ${
                    isDark
                      ? "bg-[#161616] border-slate-800 text-slate-200 focus:border-emerald-500"
                      : "bg-white border-slate-300 text-slate-900 focus:border-emerald-600"
                  }`}
                />
                <div className="text-[10px] text-amber-500 font-mono mt-0.5">-${maxDd$.toLocaleString()} cushion</div>
              </div>

              <div>
                <label className={`block text-[10px] uppercase mb-0.5 font-semibold ${
                  isDark ? "text-slate-500" : "text-slate-600"
                }`}>Risk / Trade Limit (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={riskPerTradePercent}
                  onChange={(e) => setRiskPerTradePercent(e.target.value)}
                  className={`w-full rounded px-2.5 py-1.5 text-xs font-mono border focus:outline-hidden ${
                    isDark
                      ? "bg-[#161616] border-slate-800 text-slate-200 focus:border-emerald-500"
                      : "bg-white border-slate-300 text-slate-900 focus:border-emerald-600"
                  }`}
                />
                <div className="text-[10px] text-cyan-500 font-mono mt-0.5">${riskPerTrade$.toLocaleString()} / trade</div>
              </div>
            </div>

            <div>
              <label className={`block text-[10px] uppercase mb-0.5 font-semibold ${
                isDark ? "text-slate-500" : "text-slate-600"
              }`}>Profit Target ($ for evaluations - optional)</label>
              <input
                type="number"
                placeholder="e.g. 3000"
                value={profitTarget}
                onChange={(e) => setProfitTarget(e.target.value)}
                className={`w-full rounded px-2.5 py-1.5 text-xs font-mono border focus:outline-hidden ${
                  isDark
                    ? "bg-[#161616] border-slate-800 text-slate-200 placeholder-slate-600 focus:border-emerald-500"
                    : "bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600"
                }`}
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className={`flex justify-end gap-2.5 pt-3 border-t ${
            isDark ? "border-slate-800" : "border-slate-200"
          }`}>
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                isDark
                  ? "text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-slate-300"
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg font-bold bg-emerald-600 hover:bg-emerald-500 text-white text-xs transition-colors cursor-pointer shadow-md"
            >
              {initialData ? "Save Changes" : "Create Account Desk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
