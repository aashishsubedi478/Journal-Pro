import React, { useState, useEffect, useRef } from "react";
import {
  EconomicEvent,
  OrderType,
  PaperOrder,
  TerminalTimeframe,
  WatchlistQuote,
} from "../../types/terminal";
import {
  TERMINAL_SYMBOLS,
  getActiveGlobalSession,
  getEconomicCalendarEvents,
  getSymbolInfo,
  roundPrice,
} from "../../lib/marketData";
import { TradeDirection } from "../../types";
import {
  Activity,
  ArrowUpDown,
  Calendar,
  Flame,
  LayoutList,
  Plus,
  RotateCcw,
  Search,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

export type RightSidebarTab = "watchlist" | "order" | "heatmap" | "calendar";

interface RightSidebarProps {
  activeTab: RightSidebarTab;
  onTabChange: (tab: RightSidebarTab) => void;
  activeSymbol: string;
  activeTimeframe: TerminalTimeframe;
  currentChartPrice: number;
  isReplayActive: boolean;
  prefillLimitRequest?: { price: number; nonce: number } | null;
  onSelectSymbol: (symbol: string) => void;
  quotes: Record<string, WatchlistQuote>;
  watchlistSymbols: string[];
  onToggleWatchlistSymbol: (symbol: string) => void;
  paperBalance: number;
  onPlacePaperOrder: (order: Omit<PaperOrder, "id" | "createdAt">) => void;
  openPositionsCount: number;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  activeTab,
  onTabChange,
  activeSymbol,
  activeTimeframe,
  currentChartPrice,
  isReplayActive,
  prefillLimitRequest,
  onSelectSymbol,
  quotes,
  watchlistSymbols,
  onToggleWatchlistSymbol,
  paperBalance,
  onPlacePaperOrder,
  openPositionsCount,
}) => {
  const symbolInfo = getSymbolInfo(activeSymbol);
  const livePrice = currentChartPrice || quotes[activeSymbol]?.price || symbolInfo.basePrice;
  const session = getActiveGlobalSession();
  const events: EconomicEvent[] = getEconomicCalendarEvents();

  // Watchlist search & sorting
  const [wlFilter, setWlFilter] = useState("");
  const [wlSortBy, setWlSortBy] = useState<"default" | "price" | "chg">("default");
  const [wlSortDesc, setWlSortDesc] = useState(true);
  const [impactFilter, setImpactFilter] = useState<"ALL" | "HIGH">("ALL");

  // Order Ticket state
  const [direction, setDirection] = useState<TradeDirection>("LONG");
  const [orderType, setOrderType] = useState<OrderType>("MARKET");
  const [limitPrice, setLimitPrice] = useState<string>(
    livePrice.toFixed(symbolInfo.decimals)
  );
  const [stopLoss, setStopLoss] = useState<string>("");
  const [takeProfit, setTakeProfit] = useState<string>("");
  const [riskPercent, setRiskPercent] = useState<number>(1.0);
  const [orderNotes, setOrderNotes] = useState<string>("");
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const lastResetKeyRef = useRef<string>("");

  const resetOrderLevels = (refPrice: number, dir: TradeDirection) => {
    const defaultStopDist =
      refPrice * (symbolInfo.category === "Forex" ? 0.002 : 0.006);
    const sl =
      dir === "LONG"
        ? roundPrice(refPrice - defaultStopDist, symbolInfo.decimals)
        : roundPrice(refPrice + defaultStopDist, symbolInfo.decimals);
    const tp =
      dir === "LONG"
        ? roundPrice(refPrice + defaultStopDist * 2, symbolInfo.decimals)
        : roundPrice(refPrice - defaultStopDist * 2, symbolInfo.decimals);
    setLimitPrice(refPrice.toFixed(symbolInfo.decimals));
    setStopLoss(sl.toFixed(symbolInfo.decimals));
    setTakeProfit(tp.toFixed(symbolInfo.decimals));
  };

  // Sync default SL/TP when symbol, direction, or source updates significantly
  useEffect(() => {
    const key = `${activeSymbol}:${direction}:${quotes[activeSymbol]?.source || "sim"}`;
    if (lastResetKeyRef.current !== key) {
      lastResetKeyRef.current = key;
      resetOrderLevels(livePrice, direction);
    }
  }, [activeSymbol, direction, quotes[activeSymbol]?.source]);

  // Handle quick Limit Price click from chart "+" button
  useEffect(() => {
    if (!prefillLimitRequest) return;
    const p = prefillLimitRequest.price;
    const dir: TradeDirection = p <= livePrice ? "LONG" : "SHORT";
    setDirection(dir);
    setOrderType("LIMIT");
    resetOrderLevels(p, dir);
  }, [prefillLimitRequest]);

  const entryNum =
    orderType === "MARKET" ? livePrice : parseFloat(limitPrice) || livePrice;
  const slNum = parseFloat(stopLoss) || entryNum;
  const tpNum = parseFloat(takeProfit) || entryNum;
  const stopDist = Math.abs(entryNum - slNum);
  const rewardDist = Math.abs(tpNum - entryNum);
  const rrRatio = stopDist > 0 ? rewardDist / stopDist : 0;
  const riskAmount = Math.round(((paperBalance * riskPercent) / 100) * 100) / 100;
  const rawUnits =
    stopDist > 0 ? riskAmount / (stopDist * symbolInfo.pipValuePerLot) : 1;
  const units = Math.max(0.01, Math.round(rawUnits * 100) / 100);

  const applyRR = (targetRR: number) => {
    const dist = Math.max(Math.abs(entryNum - slNum), entryNum * 0.0005);
    const nextTP =
      direction === "LONG"
        ? roundPrice(entryNum + dist * targetRR, symbolInfo.decimals)
        : roundPrice(entryNum - dist * targetRR, symbolInfo.decimals);
    setTakeProfit(nextTP.toFixed(symbolInfo.decimals));
  };

  const applyStopPct = (pct: number) => {
    const dist = entryNum * (pct / 100);
    const nextSL =
      direction === "LONG"
        ? roundPrice(entryNum - dist, symbolInfo.decimals)
        : roundPrice(entryNum + dist, symbolInfo.decimals);
    const nextTP =
      direction === "LONG"
        ? roundPrice(entryNum + dist * 2, symbolInfo.decimals)
        : roundPrice(entryNum - dist * 2, symbolInfo.decimals);
    setStopLoss(nextSL.toFixed(symbolInfo.decimals));
    setTakeProfit(nextTP.toFixed(symbolInfo.decimals));
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (stopDist <= 0) {
      setOrderFeedback("Set a valid Stop Loss away from entry.");
      return;
    }
    if (direction === "LONG" && slNum >= entryNum) {
      setOrderFeedback("Long Stop Loss must be below Entry.");
      return;
    }
    if (direction === "SHORT" && slNum <= entryNum) {
      setOrderFeedback("Short Stop Loss must be above Entry.");
      return;
    }

    onPlacePaperOrder({
      symbol: activeSymbol,
      direction,
      orderType,
      entryPrice: roundPrice(entryNum, symbolInfo.decimals),
      stopLoss: roundPrice(slNum, symbolInfo.decimals),
      takeProfit: roundPrice(tpNum, symbolInfo.decimals),
      units,
      riskPercent,
      riskAmount,
      timeframe: activeTimeframe,
      notes: orderNotes.trim() || undefined,
    });
    setOrderNotes("");
    setOrderFeedback(
      `${orderType === "MARKET" ? "Executed" : "Placed Limit"} ${direction} ${activeSymbol}`
    );
    window.setTimeout(() => setOrderFeedback(null), 2600);
  };

  const visibleSymbols = TERMINAL_SYMBOLS.filter(
    (s) =>
      (watchlistSymbols.includes(s.symbol) || wlFilter.trim() !== "") &&
      (s.symbol.toLowerCase().includes(wlFilter.toLowerCase()) ||
        s.displayName.toLowerCase().includes(wlFilter.toLowerCase()) ||
        s.category.toLowerCase().includes(wlFilter.toLowerCase()))
  ).sort((a, b) => {
    if (wlSortBy === "default") return 0;
    const qa = quotes[a.symbol];
    const qb = quotes[b.symbol];
    const va = wlSortBy === "price" ? qa?.price ?? a.basePrice : qa?.changePct ?? 0;
    const vb = wlSortBy === "price" ? qb?.price ?? b.basePrice : qb?.changePct ?? 0;
    return wlSortDesc ? vb - va : va - vb;
  });

  return (
    <aside className="w-full h-[300px] lg:h-full lg:w-[310px] shrink-0 bg-[#131722] border-t lg:border-t-0 lg:border-l border-[#2a2e39] flex flex-col min-h-0">
      {/* Sidebar Tabs */}
      <div className="grid grid-cols-4 border-b border-[#2a2e39] bg-[#0b0e11] shrink-0">
        {(
          [
            { id: "watchlist", label: "Watch", icon: <LayoutList className="w-3.5 h-3.5" /> },
            {
              id: "order",
              label: openPositionsCount > 0 ? `Trade (${openPositionsCount})` : "Trade",
              icon: <Activity className="w-3.5 h-3.5" />,
            },
            { id: "heatmap", label: "Heat", icon: <Flame className="w-3.5 h-3.5" /> },
            { id: "calendar", label: "News", icon: <Calendar className="w-3.5 h-3.5" /> },
          ] as { id: RightSidebarTab; label: string; icon: React.ReactNode }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`flex items-center justify-center gap-1 py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? "border-[#2962ff] text-white bg-[#131722]"
                  : "border-transparent text-slate-400 hover:text-slate-200 hover:bg-[#131722]/60"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Global Session Header */}
      <div className="px-3 py-1.5 border-b border-[#2a2e39] bg-[#0b0e11]/60 flex items-center justify-between text-[10px] font-mono shrink-0">
        <span className="text-slate-400">
          Session: <span className="text-emerald-400 font-bold">{session.name}</span>
        </span>
        <span className="text-slate-400">{session.killzone}</span>
      </div>

      {/* Tab Content — directly scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {activeTab === "watchlist" && (
          <div>
            <div className="sticky top-0 z-10 bg-[#131722]">
              <div className="p-2 border-b border-[#2a2e39]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={wlFilter}
                    onChange={(e) => setWlFilter(e.target.value)}
                    placeholder="Filter or add symbol (XAU, US30, SOL)..."
                    className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded pl-8 pr-2 py-1 text-xs text-slate-100 focus:outline-hidden focus:border-[#2962ff]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-12 px-3 py-1.5 text-[10px] font-mono text-slate-400 border-b border-[#2a2e39] bg-[#0b0e11]">
                <button
                  type="button"
                  onClick={() => setWlSortBy("default")}
                  className="col-span-5 text-left hover:text-white cursor-pointer"
                >
                  Symbol
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (wlSortBy === "price") setWlSortDesc((d) => !d);
                    else {
                      setWlSortBy("price");
                      setWlSortDesc(true);
                    }
                  }}
                  className="col-span-4 flex items-center justify-end gap-1 hover:text-white cursor-pointer"
                >
                  <span>Last</span>
                  <ArrowUpDown className="w-2.5 h-2.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (wlSortBy === "chg") setWlSortDesc((d) => !d);
                    else {
                      setWlSortBy("chg");
                      setWlSortDesc(true);
                    }
                  }}
                  className="col-span-3 flex items-center justify-end gap-1 hover:text-white cursor-pointer"
                >
                  <span>Chg%</span>
                  <ArrowUpDown className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            <div className="divide-y divide-[#1e222d]">
              {visibleSymbols.map((sym) => {
                const q = quotes[sym.symbol];
                const price = q?.price ?? sym.basePrice;
                const chgPct = q?.changePct ?? 0;
                const isUp = chgPct >= 0;
                const isSelected = activeSymbol === sym.symbol;
                const inWl = watchlistSymbols.includes(sym.symbol);

                return (
                  <div
                    key={sym.symbol}
                    onClick={() => onSelectSymbol(sym.symbol)}
                    className={`grid grid-cols-12 items-center px-3 py-2 text-xs cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-[#2962ff]/15 border-l-2 border-l-[#2962ff]"
                        : "hover:bg-[#1e222d]/70"
                    }`}
                  >
                    <div className="col-span-5 flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWatchlistSymbol(sym.symbol);
                        }}
                        className={`shrink-0 cursor-pointer ${
                          inWl ? "text-amber-400" : "text-slate-600 hover:text-slate-300"
                        }`}
                        title={inWl ? "Remove from watchlist" : "Add to watchlist"}
                      >
                        {inWl ? (
                          <Star className="w-3 h-3 fill-amber-400" />
                        ) : (
                          <Plus className="w-3 h-3" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-100 truncate">
                          {sym.symbol}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {sym.category}
                          {q?.source === "live" ? " · Live" : ""}
                        </div>
                      </div>
                    </div>

                    <div className="col-span-4 text-right font-mono tabular-nums text-slate-200 font-medium">
                      {price.toFixed(sym.decimals)}
                    </div>

                    <div
                      className={`col-span-3 text-right font-mono tabular-nums font-semibold ${
                        isUp ? "text-[#26a69a]" : "text-[#ef5350]"
                      }`}
                    >
                      {isUp ? "+" : ""}
                      {chgPct.toFixed(2)}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "order" && (
          <form onSubmit={handleSubmitOrder} className="p-3 space-y-3 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[#2a2e39]">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-white text-sm">{activeSymbol}</span>
                  {isReplayActive && (
                    <span className="text-[9px] font-mono font-bold text-amber-400">
                      REPLAY
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Paper Equity: $
                  {paperBalance.toLocaleString(undefined, {
                    maximumFractionDigits: 2,
                  })}
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-sm font-bold text-slate-100">
                  {livePrice.toFixed(symbolInfo.decimals)}
                </div>
                <button
                  type="button"
                  onClick={() => resetOrderLevels(livePrice, direction)}
                  className="inline-flex items-center gap-1 text-[10px] text-[#2962ff] hover:text-blue-400 cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Sync Price
                </button>
              </div>
            </div>

            {/* Buy / Sell Segmented Toggle */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#0b0e11] p-1 rounded border border-[#2a2e39]">
              <button
                type="button"
                onClick={() => setDirection("LONG")}
                className={`flex items-center justify-center gap-1 py-2 rounded text-xs font-bold transition-colors cursor-pointer ${
                  direction === "LONG"
                    ? "bg-[#26a69a] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" /> BUY / LONG
              </button>
              <button
                type="button"
                onClick={() => setDirection("SHORT")}
                className={`flex items-center justify-center gap-1 py-2 rounded text-xs font-bold transition-colors cursor-pointer ${
                  direction === "SHORT"
                    ? "bg-[#ef5350] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" /> SELL / SHORT
              </button>
            </div>

            {/* Order Type */}
            <div className="grid grid-cols-2 gap-1.5">
              {(["MARKET", "LIMIT"] as OrderType[]).map((ot) => (
                <button
                  key={ot}
                  type="button"
                  onClick={() => setOrderType(ot)}
                  className={`py-1.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                    orderType === ot
                      ? "bg-[#1e222d] border-[#2962ff] text-white"
                      : "bg-[#0b0e11] border-[#2a2e39] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {ot}
                </button>
              ))}
            </div>

            {/* Entry Price */}
            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                {orderType === "MARKET"
                  ? isReplayActive
                    ? "Replay Execution Price"
                    : "Market Execution Price"
                  : "Limit Entry Price"}
              </label>
              {orderType === "MARKET" ? (
                <div className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 font-mono tabular-nums text-slate-300">
                  {livePrice.toFixed(symbolInfo.decimals)} ({isReplayActive ? "Replay" : "Live"})
                </div>
              ) : (
                <input
                  type="number"
                  step="any"
                  value={limitPrice}
                  onChange={(e) => setLimitPrice(e.target.value)}
                  className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 font-mono tabular-nums text-white focus:outline-hidden focus:border-[#2962ff]"
                />
              )}
            </div>

            {/* Stop Loss & Quick Stop % */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-rose-400 font-semibold">
                  Stop Loss
                </label>
                <div className="flex items-center gap-1">
                  {[0.25, 0.5, 1].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => applyStopPct(pct)}
                      className="px-1.5 py-0.2 rounded bg-[#0b0e11] border border-[#2a2e39] text-[10px] font-mono text-slate-300 hover:border-slate-500 cursor-pointer"
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 font-mono tabular-nums text-white focus:outline-hidden focus:border-rose-500"
              />
            </div>

            {/* Take Profit & Auto R:R Buttons */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-[#26a69a] font-semibold">
                  Take Profit
                </label>
                <div className="flex items-center gap-1">
                  {[2, 3, 4].map((rr) => (
                    <button
                      key={rr}
                      type="button"
                      onClick={() => applyRR(rr)}
                      className="px-1.5 py-0.2 rounded bg-[#0b0e11] border border-[#2a2e39] text-[10px] font-mono text-[#26a69a] hover:border-[#26a69a] cursor-pointer"
                    >
                      1:{rr}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 font-mono tabular-nums text-white focus:outline-hidden focus:border-[#26a69a]"
              />
            </div>

            {/* Risk % Calculator */}
            <div className="p-2.5 rounded bg-[#0b0e11] border border-[#2a2e39] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">Risk % of Equity</span>
                <div className="flex items-center gap-1">
                  {[0.5, 1, 2].map((rp) => (
                    <button
                      key={rp}
                      type="button"
                      onClick={() => setRiskPercent(rp)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                        riskPercent === rp
                          ? "bg-[#2962ff] text-white font-bold"
                          : "bg-[#131722] text-slate-300 border border-[#2a2e39]"
                      }`}
                    >
                      {rp}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#1e222d] font-mono tabular-nums text-[10px]">
                <div>
                  <div className="text-slate-500">Risk ($)</div>
                  <div className="text-rose-400 font-bold">${riskAmount.toFixed(0)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Size</div>
                  <div className="text-slate-100 font-bold">
                    {units} {symbolInfo.unitLabel}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-slate-500">R:R</div>
                  <div className="text-[#26a69a] font-bold">1:{rrRatio.toFixed(2)}</div>
                </div>
              </div>
            </div>

            <div>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="Setup confluence note (optional)"
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 text-xs text-slate-100 focus:outline-hidden focus:border-[#2962ff]"
              />
            </div>

            {orderFeedback && (
              <div className="px-2.5 py-1.5 rounded bg-[#2962ff]/20 border border-[#2962ff]/40 text-blue-300 text-[11px] font-medium">
                {orderFeedback}
              </div>
            )}

            <button
              type="submit"
              className={`w-full py-2.5 rounded font-bold text-xs text-white transition-colors cursor-pointer ${
                direction === "LONG"
                  ? "bg-[#26a69a] hover:bg-emerald-600"
                  : "bg-[#ef5350] hover:bg-rose-600"
              }`}
            >
              {orderType === "MARKET"
                ? `Execute ${direction} ${activeSymbol}`
                : `Place Limit ${direction} Order`}
            </button>
          </form>
        )}

        {activeTab === "heatmap" && (
          <div className="p-2.5 space-y-3">
            <div className="text-[11px] text-slate-400 font-medium">
              Intraday Performance Heatmap (click tile to load)
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {TERMINAL_SYMBOLS.map((sym) => {
                const q = quotes[sym.symbol];
                const chg = q?.changePct ?? 0;
                const price = q?.price ?? sym.basePrice;
                const isUp = chg >= 0;
                const intensity = Math.min(0.85, 0.22 + Math.abs(chg) * 0.15);
                const bg = isUp
                  ? `rgba(38, 166, 154, ${intensity})`
                  : `rgba(239, 83, 80, ${intensity})`;

                return (
                  <button
                    key={sym.symbol}
                    type="button"
                    onClick={() => onSelectSymbol(sym.symbol)}
                    style={{ backgroundColor: bg }}
                    className={`p-2.5 rounded border text-left transition-transform hover:scale-[1.01] cursor-pointer ${
                      activeSymbol === sym.symbol
                        ? "border-white"
                        : "border-[#2a2e39]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {sym.symbol}
                      </span>
                      <span className="text-[10px] font-mono text-white/80">
                        {sym.category}
                      </span>
                    </div>
                    <div className="text-sm font-mono font-bold tabular-nums text-white mt-1">
                      {chg >= 0 ? "+" : ""}
                      {chg.toFixed(2)}%
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-white/80">
                      {price.toFixed(sym.decimals)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "calendar" && (
          <div className="flex flex-col">
            <div className="sticky top-0 z-10 bg-[#131722] px-3 py-2 border-b border-[#2a2e39] flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-300">
                Economic Releases
              </span>
              <div className="flex items-center gap-1">
                {(["ALL", "HIGH"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setImpactFilter(f)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                      impactFilter === f
                        ? "bg-[#2962ff] text-white font-bold"
                        : "bg-[#0b0e11] text-slate-400 border border-[#2a2e39]"
                    }`}
                  >
                    {f === "ALL" ? "All" : "High Impact"}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-[#1e222d]">
              {events
                .filter((ev) => impactFilter === "ALL" || ev.impact === "HIGH")
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="px-3 py-2.5 space-y-1 hover:bg-[#1e222d]/50"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">{ev.time}</span>
                        <span className="font-bold text-slate-200">{ev.currency}</span>
                      </div>
                      <span
                        className={`font-bold ${
                          ev.impact === "HIGH" ? "text-[#ef5350]" : "text-amber-400"
                        }`}
                      >
                        {ev.impact}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-100">
                      {ev.title}
                    </div>
                    <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                      <span>Fcst: {ev.forecast}</span>
                      <span>Prev: {ev.previous}</span>
                      {ev.actual && (
                        <span className="text-[#26a69a] font-bold">
                          Act: {ev.actual}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
