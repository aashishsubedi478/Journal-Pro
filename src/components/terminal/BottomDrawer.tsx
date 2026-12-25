import React, { useState } from "react";
import {
  BacktestStrategyId,
  ClosedPaperTrade,
  OHLCVBar,
  PaperOrder,
  PaperPosition,
  PriceAlert,
  StrategyBacktestResult,
  TerminalTimeframe,
  WatchlistQuote,
} from "../../types/terminal";
import { getSymbolInfo } from "../../lib/marketData";
import { runStrategyBacktest } from "../../lib/indicators";
import {
  Activity,
  Bell,
  BookPlus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Play,
  Plus,
  Trash2,
  TrendingUp,
  Volume2,
  X,
} from "lucide-react";

export type BottomDrawerTab = "tester" | "alerts" | "positions";

interface BottomDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: BottomDrawerTab;
  onTabChange: (tab: BottomDrawerTab) => void;
  activeSymbol: string;
  activeTimeframe: TerminalTimeframe;
  activeBars: OHLCVBar[];
  quotes: Record<string, WatchlistQuote>;
  // Strategy Tester
  backtestResult: StrategyBacktestResult | null;
  onBacktestComplete: (result: StrategyBacktestResult) => void;
  showStrategySignals: boolean;
  onToggleStrategySignals: () => void;
  // Alerts
  alerts: PriceAlert[];
  onOpenAlertModal: () => void;
  onToggleAlert: (id: string) => void;
  onDeleteAlert: (id: string) => void;
  onTestAlertChime: () => void;
  // Paper Trading
  positions: PaperPosition[];
  orders: PaperOrder[];
  closedTrades: ClosedPaperTrade[];
  onClosePosition: (id: string) => void;
  onCancelOrder: (id: string) => void;
  onLogTradeToJournal: (trade: ClosedPaperTrade) => void;
  onLogCurrentSetupToJournal: () => void;
}

export const BottomDrawer: React.FC<BottomDrawerProps> = ({
  isOpen,
  onToggleOpen,
  activeTab,
  onTabChange,
  activeSymbol,
  activeTimeframe,
  activeBars,
  quotes,
  backtestResult,
  onBacktestComplete,
  showStrategySignals,
  onToggleStrategySignals,
  alerts,
  onOpenAlertModal,
  onToggleAlert,
  onDeleteAlert,
  onTestAlertChime,
  positions,
  orders,
  closedTrades,
  onClosePosition,
  onCancelOrder,
  onLogTradeToJournal,
  onLogCurrentSetupToJournal,
}) => {
  const [strategyId, setStrategyId] = useState<BacktestStrategyId>("ema_cross");
  const [initialCapital, setInitialCapital] = useState<number>(100000);
  const [riskPercent, setRiskPercent] = useState<number>(1);
  const [rrRatio, setRrRatio] = useState<number>(2);

  const handleRunBacktest = () => {
    const res = runStrategyBacktest(
      activeBars,
      activeSymbol,
      activeTimeframe,
      strategyId,
      { initialCapital, riskPercent, rrRatio }
    );
    onBacktestComplete(res);
  };

  // Equity curve SVG points
  const renderEquityCurve = (res: StrategyBacktestResult) => {
    const pts = res.equityCurve;
    if (pts.length < 2) {
      return (
        <div className="h-24 flex items-center justify-center text-[11px] text-slate-500 font-mono">
          Not enough trades for equity curve
        </div>
      );
    }
    const w = 360;
    const h = 88;
    const minEq = Math.min(...pts.map((p) => p.equity));
    const maxEq = Math.max(...pts.map((p) => p.equity));
    const span = Math.max(1, maxEq - minEq);
    const poly = pts
      .map((p, i) => {
        const x = (i / (pts.length - 1)) * w;
        const y = h - 6 - ((p.equity - minEq) / span) * (h - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    const isPositive = res.netProfit >= 0;

    return (
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-24 bg-[#0b0e11] rounded border border-[#2a2e39]">
        <polyline
          fill="none"
          stroke={isPositive ? "#26a69a" : "#ef5350"}
          strokeWidth="2"
          points={poly}
        />
      </svg>
    );
  };

  return (
    <div className="bg-[#131722] border-t border-[#2a2e39] flex flex-col shrink-0">
      {/* Drawer Tab Header */}
      <div className="flex items-center justify-between px-3 h-9 border-b border-[#2a2e39] bg-[#0b0e11]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              {
                id: "positions",
                label: `Paper Positions (${positions.length}) · History (${closedTrades.length})`,
                icon: <Activity className="w-3.5 h-3.5" />,
              },
              {
                id: "tester",
                label: "Strategy Tester",
                icon: <TrendingUp className="w-3.5 h-3.5" />,
              },
              {
                id: "alerts",
                label: `Alerts Manager (${alerts.filter((a) => a.active).length})`,
                icon: <Bell className="w-3.5 h-3.5" />,
              },
            ] as { id: BottomDrawerTab; label: string; icon: React.ReactNode }[]
          ).map((t) => {
            const active = isOpen && activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (!isOpen) onToggleOpen();
                  onTabChange(t.id);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[#131722] text-white border border-[#2a2e39]"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLogCurrentSetupToJournal}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded bg-[#26a69a]/15 hover:bg-[#26a69a]/25 text-[#26a69a] border border-[#26a69a]/30 text-[11px] font-semibold cursor-pointer"
          >
            <BookPlus className="w-3 h-3" /> Log Setup to Journal
          </button>
          <button
            type="button"
            onClick={onToggleOpen}
            className="p-1 rounded hover:bg-[#1e222d] text-slate-400 hover:text-white cursor-pointer"
            title={isOpen ? "Collapse bottom drawer" : "Expand bottom drawer"}
          >
            {isOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronUp className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Body */}
      {isOpen && (
        <div className="h-[200px] overflow-y-auto p-3">
          {activeTab === "tester" && (
            <div className="space-y-3">
              {/* Controls Bar */}
              <div className="flex flex-wrap items-center gap-2 pb-2 border-b border-[#2a2e39] text-xs">
                <select
                  value={strategyId}
                  onChange={(e) => setStrategyId(e.target.value as BacktestStrategyId)}
                  className="bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 text-slate-100 font-medium"
                >
                  <option value="ema_cross">EMA 9 / 20 Momentum Crossover</option>
                  <option value="session_breakout">Asian Range Liquidity Breakout</option>
                  <option value="rsi_reversion">RSI (30/70) Mean Reversion</option>
                  <option value="bb_breakout">Bollinger Band Volatility Breakout</option>
                </select>

                <div className="flex items-center gap-1 bg-[#0b0e11] border border-[#2a2e39] rounded px-2 py-1 font-mono text-[11px]">
                  <span className="text-slate-400">Cap $</span>
                  <input
                    type="number"
                    value={initialCapital}
                    onChange={(e) => setInitialCapital(Math.max(1000, Number(e.target.value) || 100000))}
                    className="w-20 bg-transparent text-slate-100 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center gap-1 bg-[#0b0e11] border border-[#2a2e39] rounded px-2 py-1 font-mono text-[11px]">
                  <span className="text-slate-400">Risk%</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0.25}
                    max={5}
                    value={riskPercent}
                    onChange={(e) => setRiskPercent(Math.max(0.25, Number(e.target.value) || 1))}
                    className="w-12 bg-transparent text-slate-100 focus:outline-hidden"
                  />
                </div>

                <div className="flex items-center gap-1 bg-[#0b0e11] border border-[#2a2e39] rounded px-2 py-1 font-mono text-[11px]">
                  <span className="text-slate-400">Target R:R 1:</span>
                  <input
                    type="number"
                    step={0.5}
                    min={1}
                    max={10}
                    value={rrRatio}
                    onChange={(e) => setRrRatio(Math.max(1, Number(e.target.value) || 2))}
                    className="w-12 bg-transparent text-slate-100 focus:outline-hidden"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleRunBacktest}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#2962ff] hover:bg-blue-600 text-white font-semibold cursor-pointer"
                >
                  <Play className="w-3 h-3" /> Run Backtest ({activeSymbol} {activeTimeframe})
                </button>

                {backtestResult && (
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer ml-auto">
                    <input
                      type="checkbox"
                      checked={showStrategySignals}
                      onChange={onToggleStrategySignals}
                    />
                    <span>Plot Buy/Sell Signals on Chart</span>
                  </label>
                )}
              </div>

              {!backtestResult ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Select a quantitative strategy above and click{" "}
                  <span className="text-white font-semibold">Run Backtest</span> to simulate performance over the loaded{" "}
                  {activeBars.length} candles.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                  {/* KPIs + Equity Curve */}
                  <div className="lg:col-span-5 space-y-2">
                    <div className="grid grid-cols-4 gap-2 text-xs font-mono tabular-nums">
                      <div className="p-2 rounded bg-[#0b0e11] border border-[#2a2e39]">
                        <div className="text-[10px] text-slate-400">Net Profit</div>
                        <div
                          className={`font-bold ${
                            backtestResult.netProfit >= 0 ? "text-[#26a69a]" : "text-[#ef5350]"
                          }`}
                        >
                          {backtestResult.netProfit >= 0 ? "+" : ""}$
                          {backtestResult.netProfit.toLocaleString()}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[#0b0e11] border border-[#2a2e39]">
                        <div className="text-[10px] text-slate-400">Win Rate</div>
                        <div className="font-bold text-white">
                          {backtestResult.winRate}%
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[#0b0e11] border border-[#2a2e39]">
                        <div className="text-[10px] text-slate-400">Profit Factor</div>
                        <div className="font-bold text-amber-300">
                          {backtestResult.profitFactor}
                        </div>
                      </div>
                      <div className="p-2 rounded bg-[#0b0e11] border border-[#2a2e39]">
                        <div className="text-[10px] text-slate-400">Max DD</div>
                        <div className="font-bold text-[#ef5350]">
                          -{backtestResult.maxDrawdownPct}%
                        </div>
                      </div>
                    </div>
                    {renderEquityCurve(backtestResult)}
                  </div>

                  {/* Trade Breakdown Table */}
                  <div className="lg:col-span-7 overflow-x-auto border border-[#2a2e39] rounded bg-[#0b0e11]">
                    <table className="w-full text-left text-[11px] font-mono tabular-nums">
                      <thead className="border-b border-[#2a2e39] text-slate-400 bg-[#131722]">
                        <tr>
                          <th className="px-2.5 py-1.5">Side</th>
                          <th className="px-2.5 py-1.5">Entry</th>
                          <th className="px-2.5 py-1.5">Exit</th>
                          <th className="px-2.5 py-1.5">Reason</th>
                          <th className="px-2.5 py-1.5 text-right">R</th>
                          <th className="px-2.5 py-1.5 text-right">P&L</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1e222d]">
                        {backtestResult.trades.slice(0, 30).map((t) => (
                          <tr key={t.id} className="hover:bg-[#1e222d]/60">
                            <td
                              className={`px-2.5 py-1.5 font-bold ${
                                t.direction === "LONG" ? "text-[#26a69a]" : "text-[#ef5350]"
                              }`}
                            >
                              {t.direction}
                            </td>
                            <td className="px-2.5 py-1.5 text-slate-200">{t.entryPrice}</td>
                            <td className="px-2.5 py-1.5 text-slate-200">{t.exitPrice}</td>
                            <td className="px-2.5 py-1.5 text-slate-400">{t.exitReason}</td>
                            <td
                              className={`px-2.5 py-1.5 text-right font-bold ${
                                t.rMultiple >= 0 ? "text-[#26a69a]" : "text-[#ef5350]"
                              }`}
                            >
                              {t.rMultiple >= 0 ? "+" : ""}
                              {t.rMultiple}R
                            </td>
                            <td
                              className={`px-2.5 py-1.5 text-right font-bold ${
                                t.pnl >= 0 ? "text-[#26a69a]" : "text-[#ef5350]"
                              }`}
                            >
                              {t.pnl >= 0 ? "+" : ""}${t.pnl.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "alerts" && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs text-slate-300">
                  Real-time browser price alerts persisted to localStorage
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTestAlertChime}
                    className="flex items-center gap-1 px-2.5 py-1 rounded border border-[#2a2e39] text-[11px] text-slate-300 hover:bg-[#1e222d] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Test Chime
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAlertModal}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#2962ff] hover:bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> New Alert
                  </button>
                </div>
              </div>

              {alerts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No alerts configured. Click &ldquo;New Alert&rdquo; to watch a key liquidity level.
                </div>
              ) : (
                <div className="border border-[#2a2e39] rounded bg-[#0b0e11] overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#2a2e39] bg-[#131722] text-[10px] font-mono text-slate-400">
                      <tr>
                        <th className="px-3 py-1.5">Symbol</th>
                        <th className="px-3 py-1.5">Condition</th>
                        <th className="px-3 py-1.5">Target Price</th>
                        <th className="px-3 py-1.5">Note</th>
                        <th className="px-3 py-1.5">Status</th>
                        <th className="px-3 py-1.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e222d]">
                      {alerts.map((al) => (
                        <tr key={al.id} className="hover:bg-[#1e222d]/50">
                          <td className="px-3 py-1.5 font-bold font-mono text-white">
                            {al.symbol}
                          </td>
                          <td className="px-3 py-1.5 text-slate-300 capitalize">
                            {al.condition.replace("_", " ")}
                          </td>
                          <td className="px-3 py-1.5 font-mono tabular-nums text-purple-300 font-semibold">
                            {al.targetPrice}
                          </td>
                          <td className="px-3 py-1.5 text-slate-300 truncate max-w-[220px]">
                            {al.note}
                          </td>
                          <td className="px-3 py-1.5 font-mono text-[10px]">
                            {al.triggered ? (
                              <span className="text-[#26a69a] font-bold">TRIGGERED</span>
                            ) : al.active ? (
                              <span className="text-blue-400 font-bold">ARMED</span>
                            ) : (
                              <span className="text-slate-500">PAUSED</span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onToggleAlert(al.id)}
                                className="px-2 py-0.5 rounded bg-[#131722] border border-[#2a2e39] text-[10px] text-slate-300 hover:text-white cursor-pointer"
                              >
                                {al.active ? "Pause" : "Re-Arm"}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteAlert(al.id)}
                                className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === "positions" && (
            <div className="space-y-3">
              {/* Open Positions & Pending Limit Orders */}
              {(positions.length > 0 || orders.length > 0) && (
                <div className="border border-[#2a2e39] rounded bg-[#0b0e11] overflow-x-auto">
                  <table className="w-full text-left text-[11px] font-mono tabular-nums">
                    <thead className="border-b border-[#2a2e39] bg-[#131722] text-slate-400">
                      <tr>
                        <th className="px-3 py-1.5">Symbol</th>
                        <th className="px-3 py-1.5">Type / Side</th>
                        <th className="px-3 py-1.5">Size</th>
                        <th className="px-3 py-1.5">Entry</th>
                        <th className="px-3 py-1.5">SL / TP</th>
                        <th className="px-3 py-1.5 text-right">Unrealized P&L</th>
                        <th className="px-3 py-1.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e222d]">
                      {positions.map((pos) => {
                        const info = getSymbolInfo(pos.symbol);
                        const cur = quotes[pos.symbol]?.price ?? pos.entryPrice;
                        const diff =
                          pos.direction === "LONG"
                            ? cur - pos.entryPrice
                            : pos.entryPrice - cur;
                        const riskDist = Math.max(
                          1e-9,
                          Math.abs(pos.entryPrice - pos.stopLoss)
                        );
                        const rVal = diff / riskDist;
                        const pnlVal = rVal * pos.riskAmount;

                        return (
                          <tr key={pos.id} className="hover:bg-[#1e222d]/50">
                            <td className="px-3 py-1.5 font-bold text-white">
                              {pos.symbol}
                              {pos.isReplay && (
                                <span className="ml-1.5 text-[9px] text-amber-400">
                                  REPLAY
                                </span>
                              )}
                            </td>
                            <td
                              className={`px-3 py-1.5 font-bold ${
                                pos.direction === "LONG"
                                  ? "text-[#26a69a]"
                                  : "text-[#ef5350]"
                              }`}
                            >
                              OPEN {pos.direction}
                            </td>
                            <td className="px-3 py-1.5 text-slate-300">
                              {pos.units} {info.unitLabel}
                            </td>
                            <td className="px-3 py-1.5 text-slate-200">
                              {pos.entryPrice.toFixed(info.decimals)}
                            </td>
                            <td className="px-3 py-1.5 text-slate-400">
                              {pos.stopLoss.toFixed(info.decimals)} /{" "}
                              {pos.takeProfit.toFixed(info.decimals)}
                            </td>
                            <td
                              className={`px-3 py-1.5 text-right font-bold ${
                                pnlVal >= 0 ? "text-[#26a69a]" : "text-[#ef5350]"
                              }`}
                            >
                              {pnlVal >= 0 ? "+" : ""}${pnlVal.toFixed(2)} (
                              {rVal >= 0 ? "+" : ""}
                              {rVal.toFixed(2)}R)
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => onClosePosition(pos.id)}
                                className="px-2 py-0.5 rounded bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/30 cursor-pointer"
                              >
                                Close
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {orders.map((ord) => {
                        const info = getSymbolInfo(ord.symbol);
                        return (
                          <tr key={ord.id} className="hover:bg-[#1e222d]/50">
                            <td className="px-3 py-1.5 font-bold text-white">
                              {ord.symbol}
                            </td>
                            <td className="px-3 py-1.5 font-bold text-amber-400">
                              LIMIT {ord.direction}
                            </td>
                            <td className="px-3 py-1.5 text-slate-300">
                              {ord.units} {info.unitLabel}
                            </td>
                            <td className="px-3 py-1.5 text-slate-200">
                              {ord.entryPrice.toFixed(info.decimals)}
                            </td>
                            <td className="px-3 py-1.5 text-slate-400">
                              {ord.stopLoss.toFixed(info.decimals)} /{" "}
                              {ord.takeProfit.toFixed(info.decimals)}
                            </td>
                            <td className="px-3 py-1.5 text-right text-slate-500">
                              Pending Fill
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => onCancelOrder(ord.id)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1e222d] text-slate-300 hover:text-white cursor-pointer"
                              >
                                <X className="w-3 h-3" /> Cancel
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Closed Paper & Replay Trades with JournalPro Sync */}
              <div className="border border-[#2a2e39] rounded bg-[#0b0e11] overflow-x-auto">
                <div className="px-3 py-1.5 border-b border-[#2a2e39] bg-[#131722] flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-slate-200">
                    Closed Paper & Replay Trades
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Sync closed setups directly into JournalPro
                  </span>
                </div>
                {closedTrades.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    No closed paper trades yet. Execute trades from the right Trade ticket or during Bar Replay.
                  </div>
                ) : (
                  <table className="w-full text-left text-[11px] font-mono tabular-nums">
                    <thead className="border-b border-[#2a2e39] text-slate-400">
                      <tr>
                        <th className="px-3 py-1.5">Symbol</th>
                        <th className="px-3 py-1.5">Side</th>
                        <th className="px-3 py-1.5">Entry → Exit</th>
                        <th className="px-3 py-1.5">Outcome</th>
                        <th className="px-3 py-1.5 text-right">R / P&L</th>
                        <th className="px-3 py-1.5 text-right">JournalPro Sync</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1e222d]">
                      {closedTrades.map((ct) => {
                        const info = getSymbolInfo(ct.symbol);
                        return (
                          <tr key={ct.id} className="hover:bg-[#1e222d]/50">
                            <td className="px-3 py-1.5 font-bold text-white">
                              {ct.symbol}
                              {ct.isReplay && (
                                <span className="ml-1.5 text-[9px] text-amber-400">
                                  REPLAY
                                </span>
                              )}
                            </td>
                            <td
                              className={`px-3 py-1.5 font-bold ${
                                ct.direction === "LONG"
                                  ? "text-[#26a69a]"
                                  : "text-[#ef5350]"
                              }`}
                            >
                              {ct.direction}
                            </td>
                            <td className="px-3 py-1.5 text-slate-300">
                              {ct.entryPrice.toFixed(info.decimals)} →{" "}
                              {ct.exitPrice.toFixed(info.decimals)}
                            </td>
                            <td className="px-3 py-1.5 text-slate-400">
                              {ct.exitReason}
                            </td>
                            <td
                              className={`px-3 py-1.5 text-right font-bold ${
                                ct.pnl >= 0 ? "text-[#26a69a]" : "text-[#ef5350]"
                              }`}
                            >
                              {ct.rMultiple >= 0 ? "+" : ""}
                              {ct.rMultiple.toFixed(2)}R ({ct.pnl >= 0 ? "+" : ""}$
                              {ct.pnl.toFixed(0)})
                            </td>
                            <td className="px-3 py-1.5 text-right">
                              {ct.loggedToJournal ? (
                                <span className="inline-flex items-center gap-1 text-[#26a69a] text-[10px]">
                                  <CheckCircle2 className="w-3 h-3" /> Synced
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onLogTradeToJournal(ct)}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#2962ff] hover:bg-blue-600 text-white text-[10px] font-sans font-semibold cursor-pointer"
                                >
                                  <BookPlus className="w-3 h-3" /> Log to Journal
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
