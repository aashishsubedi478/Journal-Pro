import React, { useState, useRef, useEffect } from "react";
import { PropAccount, AccountStatus, isBacktestAccount } from "../types";
import {
  ChevronDown,
  Check,
  Plus,
  Shield,
  Landmark,
  AlertTriangle,
  AlertOctagon,
  Layers,
  RotateCcw,
  Trash2,
  CheckCircle2,
  X,
  Play,
  Award,
  FlaskConical,
} from "lucide-react";
import confetti from "canvas-confetti";

interface AccountSwitcherProps {
  accounts: PropAccount[];
  selectedAccountId: string; // "all" or specific account ID
  onSelectAccount: (id: string) => void;
  onOpenNewAccountModal: () => void;
  onDeleteAccount?: (id: string) => void;
  onResetAccount?: (id: string, clearTrades?: boolean) => void;
  onUpdateStatus?: (id: string, status: AccountStatus) => void;
  theme: "dark" | "light";
}

export const AccountSwitcher: React.FC<AccountSwitcherProps> = ({
  accounts,
  selectedAccountId,
  onSelectAccount,
  onOpenNewAccountModal,
  onDeleteAccount,
  onResetAccount,
  onUpdateStatus,
  theme,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [resetModalAccount, setResetModalAccount] = useState<PropAccount | null>(null);
  const [deleteModalAccount, setDeleteModalAccount] = useState<PropAccount | null>(null);
  const [clearTradesOnReset, setClearTradesOnReset] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  // Prop accounts only (strictly exclude backtesting lab & breached accounts from consolidated portfolio totals)
  const propAccounts = accounts.filter((a) => !isBacktestAccount(a));
  const activePropAccounts = propAccounts.filter((a) => a.status !== "breached");
  const totalFundedCapital = activePropAccounts.reduce((acc, a) => acc + (a.currentBalance || 0), 0);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleStatusChange = (e: React.MouseEvent, account: PropAccount, newStatus: AccountStatus) => {
    e.stopPropagation();
    if (newStatus === "passed") {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.2 },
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

  const handleOpenResetDialog = (e: React.MouseEvent, account: PropAccount) => {
    e.stopPropagation();
    setResetModalAccount(account);
    setClearTradesOnReset(false);
  };

  const handleConfirmReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (resetModalAccount && onResetAccount) {
      onResetAccount(resetModalAccount.id, clearTradesOnReset);
      setResetModalAccount(null);
    }
  };

  const handleDelete = (e: React.MouseEvent, account: PropAccount) => {
    e.stopPropagation();
    setDeleteModalAccount(account);
  };

  const handleConfirmDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (deleteModalAccount && onDeleteAccount) {
      onDeleteAccount(deleteModalAccount.id);
      setDeleteModalAccount(null);
    }
  };

  const getStatusBadge = (status: AccountStatus) => {
    switch (status) {
      case "passed":
        return (
          <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold uppercase rounded font-mono border ${
            theme === "dark"
              ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
              : "bg-emerald-100 text-emerald-800 border-emerald-300"
          }`}>
            <CheckCircle2 className="w-2.5 h-2.5" /> PASSED
          </span>
        );
      case "breached":
        return (
          <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold uppercase rounded font-mono border ${
            theme === "dark"
              ? "bg-rose-500/20 text-rose-400 border-rose-500/30"
              : "bg-rose-100 text-rose-800 border-rose-300"
          }`}>
            <AlertOctagon className="w-2.5 h-2.5" /> BREACHED
          </span>
        );
      case "paused":
        return (
          <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold uppercase rounded font-mono border ${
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
          <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-bold uppercase rounded font-mono border ${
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
    <div id="header-account-selector" className="relative" ref={dropdownRef}>
      <button
        id="account-switcher-trigger"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-left transition-all cursor-pointer ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 hover:border-slate-700 text-slate-100"
            : "bg-white border-slate-200 hover:border-slate-300 text-slate-900 shadow-sm"
        }`}
      >
        <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 font-mono text-xs font-bold border ${
          theme === "dark"
            ? selectedAccount?.accountType === "backtesting"
              ? "bg-purple-500/15 text-purple-400 border-purple-500/30"
              : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            : selectedAccount?.accountType === "backtesting"
            ? "bg-purple-100 text-purple-700 border-purple-300"
            : "bg-emerald-100 text-emerald-700 border-emerald-300"
        }`}>
          {selectedAccountId === "all" ? (
            <Layers className="w-3.5 h-3.5" />
          ) : selectedAccount?.accountType === "backtesting" ? (
            <FlaskConical className="w-3.5 h-3.5" />
          ) : (
            <Landmark className="w-3.5 h-3.5" />
          )}
        </div>

        <div className="flex flex-col min-w-0 pr-1 text-xs">
          <div className="flex items-center gap-1.5">
            <span className={`font-semibold truncate max-w-[90px] sm:max-w-[120px] md:max-w-[140px] xl:max-w-[160px] text-xs ${
              theme === "dark" ? "text-slate-100" : "text-slate-900"
            }`}>
              {selectedAccountId === "all" ? "All Funded Accounts" : selectedAccount?.name || "Select Account"}
            </span>
            {selectedAccount && getStatusBadge(selectedAccount.status || "active")}
          </div>
          <div className={`flex items-center gap-1 text-[10px] font-mono ${
            theme === "dark" ? "text-slate-400" : "text-slate-500"
          }`}>
            <span className="truncate max-w-[110px] sm:max-w-[140px] xl:max-w-[160px]">
              {selectedAccountId === "all"
                ? `Cap: $${totalFundedCapital.toLocaleString()}`
                : `$${(selectedAccount?.currentBalance || 0).toLocaleString()} • ${selectedAccount?.propFirm || "Prop"}`}
            </span>
          </div>
        </div>

        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ml-auto ${
          theme === "dark" ? "text-slate-400" : "text-slate-500"
        } ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div
          id="account-switcher-dropdown"
          className={`absolute left-0 mt-1.5 w-80 sm:w-96 rounded-lg border p-2 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-100 ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-200 shadow-black/80"
              : "bg-white border-slate-200 text-slate-800 shadow-xl"
          }`}
        >
          <div className={`px-2 py-1.5 text-[10px] font-bold uppercase tracking-widest border-b mb-1 flex items-center justify-between font-mono ${
            theme === "dark" ? "text-slate-400 border-slate-800" : "text-slate-600 border-slate-200"
          }`}>
            <span>Switch & Manage Prop Desks</span>
            <span className={theme === "dark" ? "text-emerald-400" : "text-emerald-700 font-bold"}>
              {activePropAccounts.length} active / {propAccounts.length} prop
            </span>
          </div>

          <div className="max-h-[380px] overflow-y-auto space-y-2 py-1 pr-0.5">
            {/* All Accounts Option */}
            <div
              onClick={() => {
                onSelectAccount("all");
                setIsOpen(false);
              }}
              className={`p-2 rounded-md text-left text-xs transition-colors cursor-pointer border ${
                selectedAccountId === "all"
                  ? theme === "dark"
                    ? "bg-emerald-950/40 border-emerald-500/40 text-emerald-300"
                    : "bg-emerald-50 border-emerald-300 text-emerald-900"
                  : theme === "dark"
                  ? "bg-[#0D0D0D] border-slate-800/80 hover:border-slate-700 text-slate-300"
                  : "bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-7 h-7 rounded flex items-center justify-center border ${
                    theme === "dark"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : "bg-emerald-100 text-emerald-700 border-emerald-300"
                  }`}>
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className={`font-semibold text-xs ${
                      theme === "dark" ? "text-white" : "text-slate-900"
                    }`}>Consolidated Portfolio (Prop Desks Only)</div>
                    <div className={`text-[10px] font-mono ${
                      theme === "dark" ? "text-slate-400" : "text-slate-500"
                    }`}>
                      Combined across {activePropAccounts.length} active desk{activePropAccounts.length === 1 ? "" : "s"} • Breached & backtests excluded
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-mono font-bold text-xs ${
                    theme === "dark" ? "text-emerald-400" : "text-emerald-600 font-bold"
                  }`}>
                    ${totalFundedCapital.toLocaleString()}
                  </div>
                  {selectedAccountId === "all" && <Check className={`w-3.5 h-3.5 ml-auto mt-0.5 ${
                    theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                  }`} />}
                </div>
              </div>
            </div>

            {/* Individual Accounts with Quick Action Buttons */}
            {accounts.map((acc) => {
              const isSelected = selectedAccountId === acc.id;
              const pnlFromInitial = acc.currentBalance - acc.initialBalance;
              const isPositive = pnlFromInitial >= 0;
              const status = acc.status || "active";

              return (
                <div
                  key={acc.id}
                  id={`account-row-${acc.id}`}
                  onClick={() => {
                    onSelectAccount(acc.id);
                    setIsOpen(false);
                  }}
                  className={`p-2.5 rounded-md text-left text-xs transition-all border group cursor-pointer ${
                    isSelected
                      ? theme === "dark"
                        ? "border-emerald-500/80 bg-emerald-950/20 ring-1 ring-emerald-500/30"
                        : "border-emerald-400 bg-emerald-50/80 ring-1 ring-emerald-400/50"
                      : status === "breached"
                      ? theme === "dark"
                        ? "border-rose-900/40 bg-rose-950/10 hover:border-rose-700/60"
                        : "border-rose-300 bg-rose-50/50 hover:border-rose-400"
                      : status === "passed"
                      ? theme === "dark"
                        ? "border-emerald-900/40 bg-emerald-950/10 hover:border-emerald-700/60"
                        : "border-emerald-300 bg-emerald-50/50 hover:border-emerald-400"
                      : theme === "dark"
                      ? "border-slate-800 bg-[#0D0D0D] hover:border-slate-700"
                      : "border-slate-200 bg-slate-50/70 hover:border-slate-300"
                  }`}
                >
                  {/* Top row: Account Info & Balance */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-6 h-6 rounded flex items-center justify-center shrink-0 text-xs border ${
                          acc.accountType === "backtesting"
                            ? theme === "dark" ? "bg-purple-500/15 text-purple-400 border-purple-500/30" : "bg-purple-100 text-purple-800 border-purple-300"
                            : status === "breached"
                            ? theme === "dark" ? "bg-rose-500/15 text-rose-400 border-rose-500/30" : "bg-rose-100 text-rose-800 border-rose-300"
                            : status === "passed"
                            ? theme === "dark" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-emerald-100 text-emerald-800 border-emerald-300"
                            : acc.accountType === "funded"
                            ? theme === "dark" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-emerald-100 text-emerald-800 border-emerald-300"
                            : theme === "dark" ? "bg-amber-500/15 text-amber-400 border-amber-500/30" : "bg-amber-100 text-amber-800 border-amber-300"
                        }`}
                      >
                        {acc.accountType === "backtesting" ? (
                          <FlaskConical className="w-3.5 h-3.5" />
                        ) : (
                          <Shield className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className={`font-semibold truncate text-xs flex items-center gap-1.5 ${
                          theme === "dark" ? "text-white" : "text-slate-900"
                        }`}>
                          <span className="truncate">{acc.name}</span>
                          {acc.accountType === "backtesting" ? (
                            <span className="px-1.5 py-0.2 text-[9px] font-bold uppercase rounded font-mono border bg-purple-500/20 text-purple-300 border-purple-500/30">
                              LAB
                            </span>
                          ) : (
                            getStatusBadge(status)
                          )}
                        </div>
                        <div className={`text-[10px] font-mono flex items-center gap-1 ${
                          theme === "dark" ? "text-slate-400" : "text-slate-500"
                        }`}>
                          <span>{acc.propFirm}</span>
                          <span>•</span>
                          <span>{acc.accountNumber}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-2">
                      <div className={`font-mono font-bold text-xs ${
                        theme === "dark" ? "text-white" : "text-slate-900"
                      }`}>
                        ${acc.currentBalance.toLocaleString()}
                      </div>
                      <div
                        className={`text-[10px] font-mono font-bold ${
                          isPositive
                            ? theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                            : theme === "dark" ? "text-rose-400" : "text-rose-600"
                        }`}
                      >
                        {isPositive ? "+" : ""}
                        ${pnlFromInitial.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Bar: Passed | Breached | Reset | Delete */}
                  <div
                    className={`mt-2 pt-2 border-t flex items-center justify-between gap-1 text-[11px] font-mono ${
                      theme === "dark" ? "border-slate-800/80" : "border-slate-200"
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1 flex-wrap">
                      {/* Passed Button */}
                      <button
                        type="button"
                        id={`btn-passed-${acc.id}`}
                        onClick={(e) => handleStatusChange(e, acc, status === "passed" ? "active" : "passed")}
                        title={status === "passed" ? "Set back to Active" : "Mark as Passed (Funded Achieved)"}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
                          status === "passed"
                            ? theme === "dark"
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30"
                              : "bg-emerald-200 text-emerald-900 border-emerald-400 hover:bg-emerald-300"
                            : theme === "dark"
                            ? "bg-[#181818] hover:bg-emerald-950/40 text-emerald-400 border-slate-800 hover:border-emerald-800/50"
                            : "bg-white hover:bg-emerald-50 text-emerald-700 border-slate-300 hover:border-emerald-400"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{status === "passed" ? "Passed ✓" : "Passed"}</span>
                      </button>

                      {/* Breached Button */}
                      <button
                        type="button"
                        id={`btn-breached-${acc.id}`}
                        onClick={(e) => handleStatusChange(e, acc, status === "breached" ? "active" : "breached")}
                        title={status === "breached" ? "Reactivate Desk" : "Mark as Breached (Risk Limit Violated)"}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
                          status === "breached"
                            ? theme === "dark"
                              ? "bg-rose-500/20 text-rose-300 border-rose-500/50 hover:bg-rose-500/30"
                              : "bg-rose-200 text-rose-900 border-rose-400 hover:bg-rose-300"
                            : theme === "dark"
                            ? "bg-[#181818] hover:bg-rose-950/40 text-rose-400 border-slate-800 hover:border-rose-800/50"
                            : "bg-white hover:bg-rose-50 text-rose-700 border-slate-300 hover:border-rose-400"
                        }`}
                      >
                        <AlertOctagon className="w-3 h-3" />
                        <span>{status === "breached" ? "Breached ✕" : "Breached"}</span>
                      </button>

                      {/* Reset Button */}
                      <button
                        type="button"
                        id={`btn-reset-${acc.id}`}
                        onClick={(e) => handleOpenResetDialog(e, acc)}
                        title="Reset balance to initial and reactivate"
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer border ${
                          theme === "dark"
                            ? "bg-[#181818] hover:bg-amber-950/40 text-amber-400 border-slate-800 hover:border-amber-800/50"
                            : "bg-white hover:bg-amber-50 text-amber-700 border-slate-300 hover:border-amber-400"
                        }`}
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                    </div>

                    {/* Delete Button */}
                    <button
                      type="button"
                      id={`btn-delete-${acc.id}`}
                      onClick={(e) => handleDelete(e, acc)}
                      title="Delete this account desk"
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0 ml-auto border ${
                        theme === "dark"
                          ? "bg-[#181818] hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border-slate-800 hover:border-rose-900/50"
                          : "bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700 border-slate-300 hover:border-rose-400"
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className={`mt-1 pt-1.5 border-t ${theme === "dark" ? "border-slate-800" : "border-slate-200"}`}>
            <button
              id="add-account-from-switcher-btn"
              onClick={() => {
                onOpenNewAccountModal();
                setIsOpen(false);
              }}
              className={`w-full py-1.5 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer font-mono border ${
                theme === "dark"
                  ? "bg-slate-800 hover:bg-slate-700 text-emerald-400 border-slate-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add New Prop Account</span>
            </button>
          </div>
        </div>
      )}

      {/* Reset Account Confirmation Dialog Modal */}
      {resetModalAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-mono"
          onClick={(e) => {
            e.stopPropagation();
            setResetModalAccount(null);
          }}
        >
          <div
            id="reset-account-modal"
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
                <span>Reset Prop Account Desk</span>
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
                This will reset the balance back to the starting{" "}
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
                id="confirm-reset-desk-btn"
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

      {/* Delete Account Confirmation Dialog Modal */}
      {deleteModalAccount && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-mono"
          onClick={(e) => {
            e.stopPropagation();
            setDeleteModalAccount(null);
          }}
        >
          <div
            id="delete-account-modal"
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
                <span>Delete Prop Account Desk</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteModalAccount(null);
                }}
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
                Are you sure you want to permanently delete this account desk? This action cannot be undone.
              </p>
            </div>

            <div className={`flex items-center justify-end gap-2 pt-3 border-t ${
              theme === "dark" ? "border-slate-800" : "border-slate-200"
            }`}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteModalAccount(null);
                }}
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
                id="confirm-delete-desk-btn"
                onClick={handleConfirmDelete}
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
