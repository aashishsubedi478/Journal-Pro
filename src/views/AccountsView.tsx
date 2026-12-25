import React, { useState } from "react";
import { PropAccount, Trade, AccountStatus } from "../types";
import {
  Layers,
  Plus,
  Shield,
  AlertTriangle,
  AlertOctagon,
  CheckCircle2,
  Trash2,
  Edit3,
  TrendingUp,
  DollarSign,
  Landmark,
  Target,
  RotateCcw,
  X,
  Award,
  FlaskConical,
  Wallet,
} from "lucide-react";
import confetti from "canvas-confetti";

interface AccountsViewProps {
  accounts: PropAccount[];
  trades: Trade[];
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  onOpenAccountModal: (account?: PropAccount) => void;
  onDeleteAccount: (id: string) => void;
  onResetAccount?: (id: string, clearTrades?: boolean) => void;
  onUpdateStatus?: (id: string, status: AccountStatus) => void;
  onOpenInvestments?: () => void;
  theme: "dark" | "light";
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  trades,
  selectedAccountId,
  onSelectAccount,
  onOpenAccountModal,
  onDeleteAccount,
  onResetAccount,
  onUpdateStatus,
  onOpenInvestments,
  theme,
}) => {
  const [resetModalAccount, setResetModalAccount] = useState<PropAccount | null>(null);
  const [deleteModalAccount, setDeleteModalAccount] = useState<PropAccount | null>(null);
  const [clearTradesOnReset, setClearTradesOnReset] = useState(false);

  const handleStatusChange = (account: PropAccount, newStatus: AccountStatus) => {
    if (newStatus === "passed") {
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.3 },
          colors: ["#10b981", "#34d399", "#fbbf24", "#60a5fa"],
        });
      } catch (err) {
        console.error(err);
      }
    }
    if (onUpdateStatus) {
      onUpdateStatus(account.id, newStatus);
    }
  };

  const handleConfirmReset = () => {
    if (resetModalAccount && onResetAccount) {
      onResetAccount(resetModalAccount.id, clearTradesOnReset);
      setResetModalAccount(null);
    }
  };

  const getStatusBadge = (status: AccountStatus) => {
    switch (status) {
      case "passed":
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded font-mono tracking-wider border ${
            theme === "dark"
              ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
              : "bg-emerald-100 text-emerald-800 border-emerald-300"
          }`}>
            <CheckCircle2 className="w-3 h-3" /> PASSED
          </span>
        );
      case "breached":
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded font-mono tracking-wider border ${
            theme === "dark"
              ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
              : "bg-rose-100 text-rose-800 border-rose-300"
          }`}>
            <AlertOctagon className="w-3 h-3" /> BREACHED
          </span>
        );
      case "paused":
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded font-mono tracking-wider border ${
            theme === "dark"
              ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
              : "bg-amber-100 text-amber-800 border-amber-300"
          }`}>
            PAUSED
          </span>
        );
      case "active":
      default:
        return (
          <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase rounded font-mono tracking-wider border ${
            theme === "dark"
              ? "bg-slate-800 text-slate-300 border-slate-700"
              : "bg-slate-100 text-slate-700 border-slate-300"
          }`}>
            ACTIVE
          </span>
        );
    }
  };

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded flex items-center justify-center border ${
              theme === "dark"
                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                : "bg-emerald-100 text-emerald-700 border-emerald-300"
            }`}>
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h1 className={`text-base sm:text-lg font-bold tracking-tight ${
                theme === "dark" ? "text-white" : "text-slate-900"
              }`}>
                Funded Prop Account Desks ({accounts.length})
              </h1>
              <p className={`text-xs font-mono ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                Manage Apex, FTMO, Topstep, FundedNext, and evaluation status in one dashboard
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => onOpenAccountModal()}
              className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Prop Account</span>
            </button>
            <button
              onClick={() => {
                onOpenAccountModal({
                  id: "",
                  name: "ICT Strategy Backtest Desk",
                  propFirm: "TradingView Bar Replay",
                  accountType: "backtesting",
                  accountNumber: `BT-${Math.floor(1000 + Math.random() * 9000)}`,
                  initialBalance: 100000,
                  currentBalance: 100000,
                  dailyLossLimitPercent: 4,
                  maxDrawdownPercent: 5,
                  riskPerTradePercent: 1,
                  status: "active",
                  currency: "USD",
                  createdAt: new Date().toISOString(),
                });
              }}
              className="px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <FlaskConical className="w-4 h-4" />
              <span>+ Add Backtest Desk</span>
            </button>
            {onOpenInvestments && (
              <button
                type="button"
                onClick={onOpenInvestments}
                className="px-3 py-1.5 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <Wallet className="w-4 h-4" />
                <span>Investments &amp; Payouts</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Account Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.length === 0 ? (
          <div
            id="empty-accounts-state"
            className={`col-span-full py-12 px-6 rounded-lg border text-center font-mono space-y-3.5 transition-all ${
              theme === "dark"
                ? "bg-[#111111] border-slate-800 text-slate-400"
                : "bg-white border-slate-200 text-slate-600 shadow-xs"
            }`}
          >
            <div
              className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${
                theme === "dark"
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                  : "bg-emerald-100 text-emerald-700 border-emerald-300"
              }`}
            >
              <Landmark className="w-6 h-6" />
            </div>
            <div>
              <div className={`font-bold text-sm sm:text-base ${theme === "dark" ? "text-slate-200" : "text-slate-800"}`}>
                No Active Prop Trading Desks
              </div>
              <p className="text-xs max-w-md mx-auto mt-1 text-slate-500">
                All accounts have been deleted. You can create a new funded desk, challenge evaluation, or personal account anytime.
              </p>
            </div>
            <button
              type="button"
              id="empty-state-add-account-btn"
              onClick={() => onOpenAccountModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add Your First Prop Account</span>
            </button>
          </div>
        ) : (
          accounts.map((acc) => {
          const accTrades = trades.filter((t) => t.accountId === acc.id);
          const totalPnL = acc.currentBalance - acc.initialBalance;
          const isSelected = selectedAccountId === acc.id;
          const status = acc.status || "active";

          const maxDailyLoss = (acc.initialBalance * acc.dailyLossLimitPercent) / 100;
          const maxDrawdown = (acc.initialBalance * acc.maxDrawdownPercent) / 100;
          const riskPerTrade = (acc.initialBalance * acc.riskPerTradePercent) / 100;

          const winCount = accTrades.filter((t) => t.pnl > 0).length;
          const winRate = accTrades.length > 0 ? Math.round((winCount / accTrades.length) * 100) : 0;

          return (
            <div
              key={acc.id}
              className={`p-4 sm:p-5 rounded-lg border transition-all space-y-3.5 ${
                isSelected
                  ? theme === "dark"
                    ? "border-emerald-500/80 ring-1 ring-emerald-500/30"
                    : "border-emerald-500 ring-2 ring-emerald-500/20"
                  : status === "breached"
                  ? theme === "dark"
                    ? "border-rose-900/50 bg-rose-950/10"
                    : "border-rose-300 bg-rose-50/50"
                  : status === "passed"
                  ? theme === "dark"
                    ? "border-emerald-900/50 bg-emerald-950/10"
                    : "border-emerald-300 bg-emerald-50/50"
                  : theme === "dark"
                  ? "border-slate-800 hover:border-slate-700"
                  : "border-slate-200 hover:border-slate-300"
              } ${
                theme === "dark"
                  ? "bg-[#111111] text-slate-100"
                  : "bg-white text-slate-900 shadow-sm"
              }`}
            >
              {/* Account Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-bold text-sm sm:text-base ${
                      theme === "dark" ? "text-white" : "text-slate-900"
                    }`}>{acc.name}</span>
                    <span
                      className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded font-mono tracking-wider border ${
                        acc.accountType === "backtesting"
                          ? theme === "dark"
                            ? "bg-purple-500/20 text-purple-300 border-purple-500/30"
                            : "bg-purple-100 text-purple-800 border-purple-300"
                          : acc.accountType === "funded"
                          ? theme === "dark"
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                            : "bg-emerald-100 text-emerald-800 border-emerald-300"
                          : theme === "dark"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                          : "bg-amber-100 text-amber-800 border-amber-300"
                      }`}
                    >
                      {acc.accountType === "backtesting" ? "Backtest Lab" : acc.accountType}
                    </span>
                    {getStatusBadge(status)}
                  </div>
                  <div className={`text-xs mt-1 flex items-center gap-1.5 font-mono ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}>
                    <Landmark className="w-3.5 h-3.5" />
                    <span>
                      {acc.propFirm} • #{acc.accountNumber}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onOpenAccountModal(acc)}
                    className={`p-1.5 rounded transition-colors cursor-pointer border ${
                      theme === "dark"
                        ? "hover:bg-[#181818] text-slate-400 hover:text-white border-transparent hover:border-slate-800"
                        : "hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300"
                    }`}
                    title="Edit Desk Settings"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setDeleteModalAccount(acc)}
                    className={`p-1.5 rounded transition-colors cursor-pointer border ${
                      theme === "dark"
                        ? "hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border-transparent hover:border-rose-900/50"
                        : "hover:bg-rose-100 text-slate-600 hover:text-rose-600 border-transparent hover:border-rose-300"
                    }`}
                    title="Delete Desk"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Balance Bar */}
              <div className={`p-3 rounded-md border ${
                theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className={`text-[10px] font-mono uppercase flex items-center justify-between ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>
                  <span>Current Balance</span>
                  <span>Initial: ${acc.initialBalance.toLocaleString()}</span>
                </div>
                <div className="flex items-baseline justify-between mt-0.5">
                  <span className={`text-xl font-bold font-mono ${
                    theme === "dark" ? "text-white" : "text-slate-900"
                  }`}>
                    ${acc.currentBalance.toLocaleString()}
                  </span>
                  <span
                    className={`text-xs font-mono font-bold ${
                      totalPnL >= 0
                        ? theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                        : theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
                    }`}
                  >
                    {totalPnL >= 0 ? "+" : ""}${totalPnL.toLocaleString()} (
                    {((totalPnL / acc.initialBalance) * 100).toFixed(2)}%)
                  </span>
                </div>
              </div>

              {/* Risk Limits Matrix */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className={`p-2 rounded-md border ${
                  theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
                }`}>
                  <div className={`text-[9px] font-mono uppercase ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}>Daily Loss</div>
                  <div className={`font-mono font-bold mt-0.5 text-xs ${
                    theme === "dark" ? "text-rose-400" : "text-rose-600 font-bold"
                  }`}>
                    -${maxDailyLoss.toLocaleString()}
                  </div>
                  <div className={`text-[9px] font-mono ${
                    theme === "dark" ? "text-slate-500" : "text-slate-600"
                  }`}>{acc.dailyLossLimitPercent}%</div>
                </div>

                <div className={`p-2 rounded-md border ${
                  theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
                }`}>
                  <div className={`text-[9px] font-mono uppercase ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}>Max DD</div>
                  <div className={`font-mono font-bold mt-0.5 text-xs ${
                    theme === "dark" ? "text-amber-400" : "text-amber-700 font-bold"
                  }`}>
                    -${maxDrawdown.toLocaleString()}
                  </div>
                  <div className={`text-[9px] font-mono ${
                    theme === "dark" ? "text-slate-500" : "text-slate-600"
                  }`}>{acc.maxDrawdownPercent}%</div>
                </div>

                <div className={`p-2 rounded-md border ${
                  theme === "dark" ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
                }`}>
                  <div className={`text-[9px] font-mono uppercase ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}>Risk/Trade</div>
                  <div className={`font-mono font-bold mt-0.5 text-xs ${
                    theme === "dark" ? "text-cyan-400" : "text-cyan-700 font-bold"
                  }`}>
                    ${riskPerTrade.toLocaleString()}
                  </div>
                  <div className={`text-[9px] font-mono ${
                    theme === "dark" ? "text-slate-500" : "text-slate-600"
                  }`}>{acc.riskPerTradePercent}%</div>
                </div>
              </div>

              {/* Quick Status Control Toolbar (Passed, Breached, Reset, Delete) */}
              <div className={`p-2 rounded-md border flex items-center justify-between gap-1 flex-wrap font-mono text-[11px] ${
                theme === "dark" ? "bg-[#0E0E0E] border-slate-800" : "bg-slate-100 border-slate-200"
              }`}>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Passed Button */}
                  <button
                    type="button"
                    onClick={() => handleStatusChange(acc, status === "passed" ? "active" : "passed")}
                    className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                      status === "passed"
                        ? theme === "dark"
                          ? "bg-emerald-500/25 text-emerald-300 border-emerald-500/60"
                          : "bg-emerald-200 text-emerald-900 border-emerald-400"
                        : theme === "dark"
                        ? "bg-[#181818] hover:bg-emerald-950/40 text-emerald-400 border-slate-800 hover:border-emerald-800/50"
                        : "bg-white hover:bg-emerald-50 text-emerald-700 border-slate-300 hover:border-emerald-400"
                    }`}
                    title={status === "passed" ? "Set back to Active" : "Mark as Passed Evaluation"}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{status === "passed" ? "Passed ✓" : "Passed"}</span>
                  </button>

                  {/* Breached Button */}
                  <button
                    type="button"
                    onClick={() => handleStatusChange(acc, status === "breached" ? "active" : "breached")}
                    className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                      status === "breached"
                        ? theme === "dark"
                          ? "bg-rose-500/25 text-rose-300 border-rose-500/60"
                          : "bg-rose-200 text-rose-900 border-rose-400"
                        : theme === "dark"
                        ? "bg-[#181818] hover:bg-rose-950/40 text-rose-400 border-slate-800 hover:border-rose-800/50"
                        : "bg-white hover:bg-rose-50 text-rose-700 border-slate-300 hover:border-rose-400"
                    }`}
                    title={status === "breached" ? "Reactivate Desk" : "Mark as Breached Rule"}
                  >
                    <AlertOctagon className="w-3 h-3" />
                    <span>{status === "breached" ? "Breached ✕" : "Breached"}</span>
                  </button>

                  {/* Reset Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setResetModalAccount(acc);
                      setClearTradesOnReset(false);
                    }}
                    className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                      theme === "dark"
                        ? "bg-[#181818] hover:bg-amber-950/40 text-amber-400 border-slate-800 hover:border-amber-800/50"
                        : "bg-white hover:bg-amber-50 text-amber-700 border-slate-300 hover:border-amber-400"
                    }`}
                    title="Reset account balance back to initial"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Delete Button */}
                <button
                  type="button"
                  id={`delete-account-btn-${acc.id}`}
                  onClick={() => setDeleteModalAccount(acc)}
                  className={`px-2 py-1 rounded text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer border ${
                    theme === "dark"
                      ? "bg-[#181818] hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border-slate-800 hover:border-rose-900/50"
                      : "bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border-slate-300 hover:border-rose-400"
                  }`}
                  title="Delete Desk"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Delete</span>
                </button>
              </div>

              {/* Quick Activity Stats & Active Desk Selector */}
              <div className={`flex items-center justify-between text-xs pt-2 border-t ${
                theme === "dark" ? "text-slate-400 border-slate-800" : "text-slate-600 border-slate-200"
              }`}>
                <span className={`font-mono text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>
                  {accTrades.length} trades ({winRate}% Win)
                </span>
                <button
                  onClick={() => onSelectAccount(acc.id)}
                  className={`font-semibold px-2.5 py-1 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                    isSelected
                      ? theme === "dark"
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                        : "bg-emerald-100 text-emerald-800 border border-emerald-400 font-bold"
                      : theme === "dark"
                      ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border border-slate-800"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300"
                  }`}
                >
                  {isSelected ? "Active Desk ✓" : "Select Desk"}
                </button>
              </div>
            </div>
          );
        })
        )}
      </div>

      {/* Reset Account Modal */}
      {resetModalAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-mono"
          onClick={() => setResetModalAccount(null)}
        >
          <div
            className={`w-full max-w-sm rounded-lg border p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
              theme === "dark"
                ? "border-slate-800 bg-[#111111] text-slate-100"
                : "border-slate-300 bg-white text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between pb-3 border-b ${
              theme === "dark" ? "border-slate-800 text-amber-400" : "border-slate-200 text-amber-700"
            }`}>
              <div className="flex items-center gap-2 text-sm font-bold">
                <RotateCcw className="w-4 h-4" />
                <span>Reset Account Balance</span>
              </div>
              <button
                type="button"
                onClick={() => setResetModalAccount(null)}
                className={`p-1 rounded cursor-pointer ${
                  theme === "dark" ? "text-slate-400 hover:text-white hover:bg-slate-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3.5 space-y-3 text-xs">
              <div className={`p-3 rounded-md border space-y-1.5 ${
                theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className={`text-[11px] uppercase ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>Account to Reset:</div>
                <div className={`font-bold text-sm ${
                  theme === "dark" ? "text-white" : "text-slate-900"
                }`}>{resetModalAccount.name}</div>
                <div className={`flex items-center justify-between text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>
                  <span>Current: ${resetModalAccount.currentBalance.toLocaleString()}</span>
                  <span className={`font-bold ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`}>
                    Target: ${resetModalAccount.initialBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              <p className={`text-xs ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                This will reset the desk balance back to starting{" "}
                <span className={`font-bold ${theme === "dark" ? "text-emerald-400" : "text-emerald-700"}`}>
                  ${resetModalAccount.initialBalance.toLocaleString()}
                </span>{" "}
                and reactivate its risk status to <strong>ACTIVE</strong>.
              </p>

              <label className={`flex items-center gap-2 p-2.5 rounded border cursor-pointer transition-colors ${
                theme === "dark"
                  ? "bg-[#161616] border-slate-800 hover:border-slate-700"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300"
              }`}>
                <input
                  type="checkbox"
                  checked={clearTradesOnReset}
                  onChange={(e) => setClearTradesOnReset(e.target.checked)}
                  className="rounded border-slate-400 text-emerald-600 focus:ring-emerald-500"
                />
                <span className={`text-[11px] ${theme === "dark" ? "text-slate-300" : "text-slate-700"}`}>
                  Also clear all historical logged trades for this desk
                </span>
              </label>
            </div>

            <div className={`flex items-center justify-end gap-2 pt-3 border-t ${
              theme === "dark" ? "border-slate-800" : "border-slate-200"
            }`}>
              <button
                type="button"
                onClick={() => setResetModalAccount(null)}
                className={`px-3 py-1.5 rounded text-xs transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "text-slate-400 hover:text-white hover:bg-slate-800"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-1.5 rounded text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Confirm Reset</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal */}
      {deleteModalAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-mono"
          onClick={() => setDeleteModalAccount(null)}
        >
          <div
            className={`w-full max-w-sm rounded-lg border p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-150 ${
              theme === "dark"
                ? "border-slate-800 bg-[#111111] text-slate-100"
                : "border-slate-300 bg-white text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between pb-3 border-b ${
              theme === "dark" ? "border-slate-800 text-rose-400" : "border-slate-200 text-rose-700"
            }`}>
              <div className="flex items-center gap-2 text-sm font-bold">
                <Trash2 className="w-4 h-4" />
                <span>Delete Account Desk</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalAccount(null)}
                className={`p-1 rounded cursor-pointer ${
                  theme === "dark" ? "text-slate-400 hover:text-white hover:bg-slate-800" : "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="py-3.5 space-y-3 text-xs">
              <div className={`p-3 rounded-md border space-y-1.5 ${
                theme === "dark" ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"
              }`}>
                <div className={`text-[11px] uppercase ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>Account to Delete:</div>
                <div className={`font-bold text-sm ${
                  theme === "dark" ? "text-white" : "text-slate-900"
                }`}>{deleteModalAccount.name}</div>
                <div className={`flex items-center justify-between text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}>
                  <span>{deleteModalAccount.propFirm} • #{deleteModalAccount.accountNumber}</span>
                  <span className="font-bold">
                    ${deleteModalAccount.currentBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              <p className={`text-xs ${theme === "dark" ? "text-rose-300/90" : "text-rose-700"}`}>
                Are you sure you want to permanently delete this account desk? This action will remove the account and update your active stats.
              </p>
            </div>

            <div className={`flex items-center justify-end gap-2 pt-3 border-t ${
              theme === "dark" ? "border-slate-800" : "border-slate-200"
            }`}>
              <button
                type="button"
                onClick={() => setDeleteModalAccount(null)}
                className={`px-3 py-1.5 rounded text-xs transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "text-slate-400 hover:text-white hover:bg-slate-800"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                id="confirm-delete-account-btn"
                onClick={() => {
                  onDeleteAccount(deleteModalAccount.id);
                  setDeleteModalAccount(null);
                }}
                className="px-4 py-1.5 rounded text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Account</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
