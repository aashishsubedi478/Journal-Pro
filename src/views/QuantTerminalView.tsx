import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  ChartDrawing,
  ChartPaneConfig,
  ClosedPaperTrade,
  DrawingTool,
  IndicatorConfig,
  LayoutMode,
  OHLCVBar,
  PaperOrder,
  PaperPosition,
  PriceAlert,
  StrategyBacktestResult,
  TerminalChartType,
  TerminalTimeframe,
  WatchlistQuote,
  mapTerminalTimeframeToJournal,
} from "../types/terminal";
import { Trade } from "../types";
import {
  TERMINAL_SYMBOLS,
  fetchTerminalCandles,
  getActiveGlobalSession,
  getSymbolInfo,
  roundPrice,
  simulateNextTick,
} from "../lib/marketData";
import {
  ChartTimezone,
  TerminalChartCanvas,
} from "../components/terminal/TerminalChartCanvas";
import { IndicatorsModal } from "../components/terminal/IndicatorsModal";
import { AlertCreatorModal } from "../components/terminal/AlertCreatorModal";
import {
  RightSidebar,
  RightSidebarTab,
} from "../components/terminal/RightSidebar";
import {
  BottomDrawer,
  BottomDrawerTab,
} from "../components/terminal/BottomDrawer";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  Bell,
  CandlestickChart,
  ChevronDown,
  Columns2,
  Grid2x2,
  LineChart,
  Magnet,
  Minus,
  MousePointer2,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Percent,
  Play,
  Rewind,
  RotateCcw,
  Scissors,
  Search,
  SkipBack,
  SkipForward,
  Square,
  TrendingUp,
  Type,
  Trash2,
  X,
} from "lucide-react";

interface QuantTerminalViewProps {
  onLogTradeToJournal: (prefill: Partial<Trade>) => void;
}

const LS_KEYS = {
  LAYOUT: "journalpro_terminal_layout_v1",
  PANES: "journalpro_terminal_panes_v1",
  WATCHLIST: "journalpro_terminal_watchlist_v1",
  DRAWINGS: "journalpro_terminal_drawings_v1",
  ALERTS: "journalpro_terminal_alerts_v1",
  PAPER_BAL: "journalpro_terminal_paper_balance_v1",
  PAPER_POS: "journalpro_terminal_paper_positions_v1",
  PAPER_ORD: "journalpro_terminal_paper_orders_v1",
  PAPER_HIST: "journalpro_terminal_paper_history_v1",
  TIMEZONE: "journalpro_terminal_timezone_v1",
};

const DEFAULT_INDICATORS: IndicatorConfig[] = [
  {
    id: "ind-ema20-default",
    type: "EMA",
    label: "EMA 20",
    pane: "overlay",
    visible: true,
    color: "#38bdf8",
    params: { period: 20 },
  },
  {
    id: "ind-ema50-default",
    type: "EMA",
    label: "EMA 50",
    pane: "overlay",
    visible: true,
    color: "#f59e0b",
    params: { period: 50 },
  },
  {
    id: "ind-vol-default",
    type: "VOLUME",
    label: "Volume",
    pane: "subpane",
    visible: true,
    color: "#26a69a",
    params: {},
  },
];

const DEFAULT_PANES: ChartPaneConfig[] = [
  {
    id: "pane-1",
    symbol: "BTCUSDT",
    timeframe: "15m",
    chartType: "candles",
    indicators: DEFAULT_INDICATORS,
  },
  {
    id: "pane-2",
    symbol: "EURUSD",
    timeframe: "15m",
    chartType: "candles",
    indicators: DEFAULT_INDICATORS,
  },
  {
    id: "pane-3",
    symbol: "NAS100",
    timeframe: "1H",
    chartType: "candles",
    indicators: DEFAULT_INDICATORS,
  },
  {
    id: "pane-4",
    symbol: "NVDA",
    timeframe: "1H",
    chartType: "hollow",
    indicators: DEFAULT_INDICATORS,
  },
];

const TIMEFRAMES: TerminalTimeframe[] = ["1m", "5m", "15m", "1H", "4H", "1D", "1W"];

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function playAlertChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.08, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.26);
    });
  } catch {
    // Audio playback blocked
  }
}

export const QuantTerminalView: React.FC<QuantTerminalViewProps> = ({
  onLogTradeToJournal,
}) => {
  // Layout & Panes
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(() =>
    loadJSON<LayoutMode>(LS_KEYS.LAYOUT, "1")
  );
  const [panes, setPanes] = useState<ChartPaneConfig[]>(() =>
    loadJSON<ChartPaneConfig[]>(LS_KEYS.PANES, DEFAULT_PANES)
  );
  const [activePaneId, setActivePaneId] = useState<string>("pane-1");
  const [syncCrosshair, setSyncCrosshair] = useState<boolean>(true);
  const [syncedCrosshairTime, setSyncedCrosshairTime] = useState<number | null>(null);
  const [timezone, setTimezone] = useState<ChartTimezone>(() =>
    loadJSON<ChartTimezone>(LS_KEYS.TIMEZONE, "local")
  );

  // Sidebars & Drawers
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [rightTab, setRightTab] = useState<RightSidebarTab>("watchlist");
  const [bottomOpen, setBottomOpen] = useState(true);
  const [bottomTab, setBottomTab] = useState<BottomDrawerTab>("positions");

  // Top Bar Dropdowns anchored cleanly via fixed rects (never clipped by overflow-x-auto)
  const symbolBtnRef = useRef<HTMLButtonElement>(null);
  const chartTypeBtnRef = useRef<HTMLButtonElement>(null);
  const [symbolMenuRect, setSymbolMenuRect] = useState<{ top: number; left: number } | null>(null);
  const [chartTypeMenuRect, setChartTypeMenuRect] = useState<{ top: number; left: number } | null>(null);
  const [symbolSearch, setSymbolSearch] = useState("");

  // Modals & Quick Price Triggers
  const [indicatorsModalOpen, setIndicatorsModalOpen] = useState(false);
  const [alertModalOpen, setAlertModalOpen] = useState(false);
  const [alertTargetOverride, setAlertTargetOverride] = useState<number | null>(null);
  const [prefillLimitRequest, setPrefillLimitRequest] = useState<{
    price: number;
    nonce: number;
  } | null>(null);

  // Drawing Tools
  const [activeTool, setActiveTool] = useState<DrawingTool>("cursor");
  const [magnetEnabled, setMagnetEnabled] = useState<boolean>(false);
  const [drawings, setDrawings] = useState<ChartDrawing[]>(() =>
    loadJSON<ChartDrawing[]>(LS_KEYS.DRAWINGS, [])
  );

  // Market Data Cache
  const [candlesMap, setCandlesMap] = useState<Record<string, OHLCVBar[]>>({});
  const fetchingKeysRef = useRef<Set<string>>(new Set());

  const [quotes, setQuotes] = useState<Record<string, WatchlistQuote>>(() => {
    const init: Record<string, WatchlistQuote> = {};
    for (const s of TERMINAL_SYMBOLS) {
      init[s.symbol] = {
        symbol: s.symbol,
        price: s.basePrice,
        prevClose: s.basePrice,
        change: 0,
        changePct: 0,
        high24h: s.basePrice * 1.01,
        low24h: s.basePrice * 0.99,
        source: "sim",
      };
    }
    return init;
  });

  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>(() =>
    loadJSON<string[]>(
      LS_KEYS.WATCHLIST,
      TERMINAL_SYMBOLS.map((s) => s.symbol)
    )
  );

  // Bar Replay State
  const [isSelectingReplayCut, setIsSelectingReplayCut] = useState(false);
  const [replayState, setReplayState] = useState<{
    active: boolean;
    paneId: string;
    key: string;
    fullBars: OHLCVBar[];
    currentIndex: number;
    playing: boolean;
    speed: 1 | 2 | 5;
  } | null>(null);

  // Paper Trading State
  const [paperBalance, setPaperBalance] = useState<number>(() =>
    loadJSON<number>(LS_KEYS.PAPER_BAL, 100000)
  );
  const [positions, setPositions] = useState<PaperPosition[]>(() =>
    loadJSON<PaperPosition[]>(LS_KEYS.PAPER_POS, [])
  );
  const [orders, setOrders] = useState<PaperOrder[]>(() =>
    loadJSON<PaperOrder[]>(LS_KEYS.PAPER_ORD, [])
  );
  const [closedTrades, setClosedTrades] = useState<ClosedPaperTrade[]>(() =>
    loadJSON<ClosedPaperTrade[]>(LS_KEYS.PAPER_HIST, [])
  );

  // Alerts State & Toasts
  const [alerts, setAlerts] = useState<PriceAlert[]>(() =>
    loadJSON<PriceAlert[]>(LS_KEYS.ALERTS, [])
  );
  const [alertToasts, setAlertToasts] = useState<{ id: string; message: string }[]>([]);

  // Strategy Backtester
  const [backtestResult, setBacktestResult] = useState<StrategyBacktestResult | null>(null);
  const [showStrategySignals, setShowStrategySignals] = useState(true);

  const prevPricesRef = useRef<Record<string, number>>({});

  // Persist state to localStorage
  useEffect(() => {
    localStorage.setItem(LS_KEYS.LAYOUT, JSON.stringify(layoutMode));
  }, [layoutMode]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.PANES, JSON.stringify(panes));
  }, [panes]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.WATCHLIST, JSON.stringify(watchlistSymbols));
  }, [watchlistSymbols]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.DRAWINGS, JSON.stringify(drawings));
  }, [drawings]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.ALERTS, JSON.stringify(alerts));
  }, [alerts]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.PAPER_BAL, JSON.stringify(paperBalance));
  }, [paperBalance]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.PAPER_POS, JSON.stringify(positions));
  }, [positions]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.PAPER_ORD, JSON.stringify(orders));
  }, [orders]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.PAPER_HIST, JSON.stringify(closedTrades));
  }, [closedTrades]);
  useEffect(() => {
    localStorage.setItem(LS_KEYS.TIMEZONE, JSON.stringify(timezone));
  }, [timezone]);

  const visiblePanesCount = layoutMode === "1" ? 1 : layoutMode === "2" ? 2 : 4;
  const visiblePanes = useMemo(
    () => panes.slice(0, visiblePanesCount),
    [panes, visiblePanesCount]
  );

  const activePane = useMemo(
    () => visiblePanes.find((p) => p.id === activePaneId) || visiblePanes[0],
    [visiblePanes, activePaneId]
  );

  useEffect(() => {
    if (!visiblePanes.some((p) => p.id === activePaneId) && visiblePanes[0]) {
      setActivePaneId(visiblePanes[0].id);
    }
  }, [visiblePanes, activePaneId]);

  // Close top bar dropdowns on outside click
  useEffect(() => {
    if (!symbolMenuRect && !chartTypeMenuRect) return;
    const handleOutside = () => {
      setSymbolMenuRect(null);
      setChartTypeMenuRect(null);
    };
    window.addEventListener("click", handleOutside);
    return () => window.removeEventListener("click", handleOutside);
  }, [symbolMenuRect, chartTypeMenuRect]);

  // Load historical candles for visible panes (deduped via fetchingKeysRef)
  useEffect(() => {
    visiblePanes.forEach((pane) => {
      const key = `${pane.symbol}:${pane.timeframe}`;
      if (candlesMap[key] || fetchingKeysRef.current.has(key)) return;
      fetchingKeysRef.current.add(key);

      fetchTerminalCandles(pane.symbol, pane.timeframe, 320)
        .then(({ bars, source }) => {
          setCandlesMap((prev) => ({ ...prev, [key]: bars }));
          if (bars.length > 1) {
            const first = bars[0].open;
            const last = bars[bars.length - 1].close;
            const chg = last - first;
            const chgPct = first !== 0 ? (chg / first) * 100 : 0;
            setQuotes((prev) => ({
              ...prev,
              [pane.symbol]: {
                symbol: pane.symbol,
                price: last,
                prevClose: first,
                change: chg,
                changePct: chgPct,
                high24h: Math.max(...bars.slice(-96).map((b) => b.high)),
                low24h: Math.min(...bars.slice(-96).map((b) => b.low)),
                source,
              },
            }));
          }
        })
        .finally(() => {
          fetchingKeysRef.current.delete(key);
        });
    });
  }, [visiblePanes, candlesMap]);

  // Evaluate Alerts, Limit Orders & Open Positions
  const evaluateMarketTick = useCallback(
    (
      symbol: string,
      price: number,
      high: number,
      low: number,
      isReplayTick = false
    ) => {
      const prevPrice = prevPricesRef.current[symbol] ?? price;
      prevPricesRef.current[symbol] = price;
      const info = getSymbolInfo(symbol);

      // 1. Check Alerts
      setAlerts((prevAlerts) => {
        let changed = false;
        const next = prevAlerts.map((al) => {
          if (!al.active || al.symbol !== symbol) return al;
          let hit = false;
          if (al.condition === "crossing") {
            hit =
              (prevPrice < al.targetPrice && price >= al.targetPrice) ||
              (prevPrice > al.targetPrice && price <= al.targetPrice) ||
              (low <= al.targetPrice && high >= al.targetPrice);
          } else if (al.condition === "crossing_up") {
            hit =
              (prevPrice < al.targetPrice && price >= al.targetPrice) ||
              high >= al.targetPrice;
          } else if (al.condition === "crossing_down") {
            hit =
              (prevPrice > al.targetPrice && price <= al.targetPrice) ||
              low <= al.targetPrice;
          }
          if (hit) {
            changed = true;
            if (al.playSound) playAlertChime();
            const toastId = `toast-${Date.now()}-${Math.random()}`;
            setAlertToasts((t) => [
              ...t.slice(-3),
              {
                id: toastId,
                message: `Alert Triggered: ${al.symbol} @ ${al.targetPrice.toFixed(
                  info.decimals
                )} — ${al.note}`,
              },
            ]);
            window.setTimeout(() => {
              setAlertToasts((t) => t.filter((item) => item.id !== toastId));
            }, 6000);
            return {
              ...al,
              active: false,
              triggered: true,
              triggeredAt: new Date().toISOString(),
            };
          }
          return al;
        });
        return changed ? next : prevAlerts;
      });

      // 2. Fill pending LIMIT orders
      setOrders((prevOrders) => {
        const remaining: PaperOrder[] = [];
        const filled: PaperPosition[] = [];
        for (const ord of prevOrders) {
          if (ord.symbol !== symbol) {
            remaining.push(ord);
            continue;
          }
          const touched = low <= ord.entryPrice && high >= ord.entryPrice;
          if (touched) {
            filled.push({
              id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              symbol: ord.symbol,
              direction: ord.direction,
              entryPrice: ord.entryPrice,
              stopLoss: ord.stopLoss,
              takeProfit: ord.takeProfit,
              units: ord.units,
              riskPercent: ord.riskPercent,
              riskAmount: ord.riskAmount,
              openedAt: new Date().toISOString(),
              timeframe: ord.timeframe,
              isReplay: isReplayTick,
              notes: ord.notes,
            });
          } else {
            remaining.push(ord);
          }
        }
        if (filled.length > 0) {
          setPositions((p) => [...filled, ...p]);
        }
        return filled.length > 0 ? remaining : prevOrders;
      });

      // 3. Check Open Paper Positions SL / TP
      setPositions((prevPositions) => {
        const remaining: PaperPosition[] = [];
        const newlyClosed: ClosedPaperTrade[] = [];

        for (const pos of prevPositions) {
          if (pos.symbol !== symbol) {
            remaining.push(pos);
            continue;
          }
          let exitPrice: number | null = null;
          let reason: "TP" | "SL" | null = null;

          if (pos.direction === "LONG") {
            if (low <= pos.stopLoss) {
              exitPrice = pos.stopLoss;
              reason = "SL";
            } else if (high >= pos.takeProfit) {
              exitPrice = pos.takeProfit;
              reason = "TP";
            }
          } else {
            if (high >= pos.stopLoss) {
              exitPrice = pos.stopLoss;
              reason = "SL";
            } else if (low <= pos.takeProfit) {
              exitPrice = pos.takeProfit;
              reason = "TP";
            }
          }

          if (exitPrice !== null && reason !== null) {
            const riskDist = Math.max(1e-9, Math.abs(pos.entryPrice - pos.stopLoss));
            const diff =
              pos.direction === "LONG"
                ? exitPrice - pos.entryPrice
                : pos.entryPrice - exitPrice;
            const rMult = Math.round((diff / riskDist) * 100) / 100;
            const pnl = Math.round(rMult * pos.riskAmount * 100) / 100;

            newlyClosed.push({
              id: `ct-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              symbol: pos.symbol,
              direction: pos.direction,
              entryPrice: pos.entryPrice,
              exitPrice: roundPrice(exitPrice, info.decimals),
              stopLoss: pos.stopLoss,
              takeProfit: pos.takeProfit,
              units: pos.units,
              pnl,
              rMultiple: rMult,
              riskAmount: pos.riskAmount,
              openedAt: pos.openedAt,
              closedAt: new Date().toISOString(),
              timeframe: pos.timeframe,
              exitReason: reason,
              isReplay: pos.isReplay || isReplayTick,
              notes: pos.notes,
            });
          } else {
            remaining.push(pos);
          }
        }

        if (newlyClosed.length > 0) {
          const totalPnl = newlyClosed.reduce((s, t) => s + t.pnl, 0);
          setPaperBalance((b) => Math.round((b + totalPnl) * 100) / 100);
          setClosedTrades((hist) => [...newlyClosed, ...hist]);
        }

        return newlyClosed.length > 0 ? remaining : prevPositions;
      });
    },
    []
  );

  // Binance Public WebSocket for live crypto ticks (BTCUSDT, ETHUSDT, SOLUSDT)
  useEffect(() => {
    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(
        "wss://stream.binance.com:9443/stream?streams=btcusdt@trade/ethusdt@trade/solusdt@trade"
      );
      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(evt.data);
          const d = payload?.data;
          if (!d || !d.s || !d.p) return;
          const sym = String(d.s).toUpperCase();
          const price = roundPrice(parseFloat(d.p), 2);
          if (!isFinite(price)) return;

          setQuotes((prev) => {
            const cur = prev[sym];
            const prevClose = cur?.prevClose || price;
            const chg = price - prevClose;
            const chgPct = prevClose !== 0 ? (chg / prevClose) * 100 : 0;
            return {
              ...prev,
              [sym]: {
                symbol: sym,
                price,
                prevClose,
                change: chg,
                changePct: chgPct,
                high24h: Math.max(cur?.high24h || price, price),
                low24h: Math.min(cur?.low24h || price, price),
                source: "live",
              },
            };
          });

          setCandlesMap((prev) => {
            const nextMap = { ...prev };
            for (const key of Object.keys(nextMap)) {
              if (!key.startsWith(`${sym}:`)) continue;
              const arr = nextMap[key];
              if (!arr || arr.length === 0) continue;
              const last = arr[arr.length - 1];
              const updated: OHLCVBar = {
                ...last,
                high: Math.max(last.high, price),
                low: Math.min(last.low, price),
                close: price,
              };
              nextMap[key] = [...arr.slice(0, -1), updated];
            }
            return nextMap;
          });

          evaluateMarketTick(sym, price, price, price, false);
        } catch {
          // Ignore malformed frame
        }
      };
    } catch {
      // Simulation interval handles fallback
    }

    return () => {
      if (ws && ws.readyState < 2) {
        ws.close();
      }
    };
  }, [evaluateMarketTick]);

  // Simulated Live Market Feed
  useEffect(() => {
    const id = window.setInterval(() => {
      setQuotes((prev) => {
        const next = { ...prev };
        for (const symInfo of TERMINAL_SYMBOLS) {
          const cur = next[symInfo.symbol];
          if (cur?.source === "live" && symInfo.binanceSymbol) continue;
          const base = cur?.price ?? symInfo.basePrice;
          const delta =
            (Math.random() - 0.496) * base * symInfo.volatility * 0.25;
          const nextPrice = roundPrice(
            Math.max(symInfo.basePrice * 0.3, base + delta),
            symInfo.decimals
          );
          const prevClose = cur?.prevClose || symInfo.basePrice;
          const chg = nextPrice - prevClose;
          const chgPct = prevClose !== 0 ? (chg / prevClose) * 100 : 0;
          next[symInfo.symbol] = {
            symbol: symInfo.symbol,
            price: nextPrice,
            prevClose,
            change: chg,
            changePct: chgPct,
            high24h: Math.max(cur?.high24h || nextPrice, nextPrice),
            low24h: Math.min(cur?.low24h || nextPrice, nextPrice),
            source: cur?.source || "sim",
          };
        }
        return next;
      });

      visiblePanes.forEach((pane) => {
        if (replayState?.active && replayState.paneId === pane.id) return;
        const info = getSymbolInfo(pane.symbol);
        if (quotes[pane.symbol]?.source === "live" && info.binanceSymbol) return;
        const key = `${pane.symbol}:${pane.timeframe}`;
        setCandlesMap((prev) => {
          const arr = prev[key];
          if (!arr || arr.length === 0) return prev;
          const updated = simulateNextTick(arr, pane.symbol, pane.timeframe);
          const last = updated[updated.length - 1];
          evaluateMarketTick(
            pane.symbol,
            last.close,
            last.high,
            last.low,
            false
          );
          return { ...prev, [key]: updated };
        });
      });
    }, 1300);

    return () => window.clearInterval(id);
  }, [visiblePanes, replayState, quotes, evaluateMarketTick]);

  // Bar Replay Auto-Playback Loop
  useEffect(() => {
    if (!replayState?.active || !replayState.playing) return;
    const intervalMs =
      replayState.speed === 5 ? 160 : replayState.speed === 2 ? 420 : 850;
    const timer = window.setInterval(() => {
      setReplayState((prev) => {
        if (!prev || !prev.active || !prev.playing) return prev;
        if (prev.currentIndex >= prev.fullBars.length - 1) {
          return { ...prev, playing: false };
        }
        const nextIdx = prev.currentIndex + 1;
        const steppedBar = prev.fullBars[nextIdx];
        const sym = prev.key.split(":")[0];
        if (steppedBar) {
          evaluateMarketTick(
            sym,
            steppedBar.close,
            steppedBar.high,
            steppedBar.low,
            true
          );
        }
        return { ...prev, currentIndex: nextIdx };
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [replayState?.active, replayState?.playing, replayState?.speed, evaluateMarketTick]);

  const updateActivePane = (updates: Partial<ChartPaneConfig>) => {
    setPanes((prev) =>
      prev.map((p) => (p.id === activePane.id ? { ...p, ...updates } : p))
    );
  };

  const getBarsForPane = useCallback(
    (pane: ChartPaneConfig): OHLCVBar[] => {
      const key = `${pane.symbol}:${pane.timeframe}`;
      if (
        replayState?.active &&
        replayState.paneId === pane.id &&
        replayState.key === key
      ) {
        return replayState.fullBars.slice(0, replayState.currentIndex + 1);
      }
      return candlesMap[key] || [];
    },
    [candlesMap, replayState]
  );

  // Replay Actions
  const handleToggleReplayMode = () => {
    if (replayState?.active) {
      setReplayState(null);
      setIsSelectingReplayCut(false);
    } else {
      setIsSelectingReplayCut((prev) => !prev);
      setActiveTool("cursor");
    }
  };

  const handleSelectReplayCutIndex = (idx: number) => {
    const key = `${activePane.symbol}:${activePane.timeframe}`;
    const fullBars = candlesMap[key] || [];
    if (fullBars.length < 20) return;
    setReplayState({
      active: true,
      paneId: activePane.id,
      key,
      fullBars,
      currentIndex: Math.max(15, Math.min(fullBars.length - 1, idx)),
      playing: false,
      speed: 1,
    });
    setIsSelectingReplayCut(false);
  };

  const handleStepForward = () => {
    setReplayState((prev) => {
      if (!prev || prev.currentIndex >= prev.fullBars.length - 1) return prev;
      const nextIdx = prev.currentIndex + 1;
      const bar = prev.fullBars[nextIdx];
      const sym = prev.key.split(":")[0];
      if (bar) {
        evaluateMarketTick(sym, bar.close, bar.high, bar.low, true);
      }
      return { ...prev, currentIndex: nextIdx };
    });
  };

  const handleStepBackward = () => {
    setReplayState((prev) => {
      if (!prev || prev.currentIndex <= 15) return prev;
      return { ...prev, playing: false, currentIndex: prev.currentIndex - 1 };
    });
  };

  // Paper Trading Actions
  const handlePlacePaperOrder = (
    orderData: Omit<PaperOrder, "id" | "createdAt">
  ) => {
    if (orderData.orderType === "MARKET") {
      const newPos: PaperPosition = {
        id: `pos-${Date.now()}`,
        symbol: orderData.symbol,
        direction: orderData.direction,
        entryPrice: orderData.entryPrice,
        stopLoss: orderData.stopLoss,
        takeProfit: orderData.takeProfit,
        units: orderData.units,
        riskPercent: orderData.riskPercent,
        riskAmount: orderData.riskAmount,
        openedAt: new Date().toISOString(),
        timeframe: orderData.timeframe,
        isReplay: Boolean(replayState?.active),
        notes: orderData.notes,
      };
      setPositions((prev) => [newPos, ...prev]);
    } else {
      const newOrd: PaperOrder = {
        ...orderData,
        id: `ord-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setOrders((prev) => [newOrd, ...prev]);
    }
    setBottomOpen(true);
    setBottomTab("positions");
  };

  const handleClosePositionManual = (posId: string) => {
    const pos = positions.find((p) => p.id === posId);
    if (!pos) return;
    const info = getSymbolInfo(pos.symbol);
    const activeBars = getBarsForPane(activePane);
    const liveOrReplayPrice =
      pos.symbol === activePane.symbol && activeBars.length > 0
        ? activeBars[activeBars.length - 1].close
        : quotes[pos.symbol]?.price ?? pos.entryPrice;

    const riskDist = Math.max(1e-9, Math.abs(pos.entryPrice - pos.stopLoss));
    const diff =
      pos.direction === "LONG"
        ? liveOrReplayPrice - pos.entryPrice
        : pos.entryPrice - liveOrReplayPrice;
    const rMult = Math.round((diff / riskDist) * 100) / 100;
    const pnl = Math.round(rMult * pos.riskAmount * 100) / 100;

    const closed: ClosedPaperTrade = {
      id: `ct-${Date.now()}`,
      symbol: pos.symbol,
      direction: pos.direction,
      entryPrice: pos.entryPrice,
      exitPrice: roundPrice(liveOrReplayPrice, info.decimals),
      stopLoss: pos.stopLoss,
      takeProfit: pos.takeProfit,
      units: pos.units,
      pnl,
      rMultiple: rMult,
      riskAmount: pos.riskAmount,
      openedAt: pos.openedAt,
      closedAt: new Date().toISOString(),
      timeframe: pos.timeframe,
      exitReason: "MANUAL",
      isReplay: pos.isReplay,
      notes: pos.notes,
    };

    setPositions((prev) => prev.filter((p) => p.id !== posId));
    setPaperBalance((b) => Math.round((b + pnl) * 100) / 100);
    setClosedTrades((prev) => [closed, ...prev]);
  };

  const handleSyncClosedTradeToJournal = (ct: ClosedPaperTrade) => {
    const info = getSymbolInfo(ct.symbol);
    const sess = getActiveGlobalSession();
    const openD = new Date(ct.openedAt);
    const closeD = new Date(ct.closedAt);
    const fmtHM = (d: Date) =>
      `${String(d.getHours()).padStart(2, "0")}:${String(
        d.getMinutes()
      ).padStart(2, "0")}`;

    setClosedTrades((prev) =>
      prev.map((item) =>
        item.id === ct.id ? { ...item, loggedToJournal: true } : item
      )
    );

    onLogTradeToJournal({
      symbol: ct.symbol,
      direction: ct.direction,
      assetClass: info.assetClass,
      session:
        sess.name === "London"
          ? "London"
          : sess.name === "NY PM"
          ? "NY PM"
          : sess.name === "Asian"
          ? "Asia"
          : "NY AM",
      date: closeD.toISOString().slice(0, 10),
      entryTime: fmtHM(openD),
      exitTime: fmtHM(closeD),
      timeframe: mapTerminalTimeframeToJournal(ct.timeframe),
      contractsOrLots: ct.units,
      entryPrice: ct.entryPrice,
      exitPrice: ct.exitPrice,
      stopLoss: ct.stopLoss,
      takeProfit: ct.takeProfit,
      pnl: ct.pnl,
      pnlPercentage: Math.round((ct.pnl / Math.max(1, paperBalance)) * 10000) / 100,
      rMultiple: ct.rMultiple,
      riskedAmount: ct.riskAmount,
      isBacktest: ct.isReplay,
      lessonsLearned: ct.notes
        ? `Terminal ${ct.isReplay ? "Replay" : "Paper"} Trade (${ct.exitReason}): ${ct.notes}`
        : `Executed in Quant Terminal (${ct.exitReason} @ ${ct.rMultiple}R).`,
      tags: ["Quant-Terminal", ct.isReplay ? "Bar-Replay" : "Paper-Trade", ct.symbol],
    });
  };

  const handleLogCurrentSetupToJournal = () => {
    const info = getSymbolInfo(activePane.symbol);
    const bars = getBarsForPane(activePane);
    const lastPrice = bars[bars.length - 1]?.close || info.basePrice;
    const symDrawings = drawings.filter((d) => d.symbol === activePane.symbol);

    const posDrawing = [...symDrawings]
      .reverse()
      .find((d) => d.type === "long_pos" || d.type === "short_pos");

    let direction: "LONG" | "SHORT" = "LONG";
    let entryPrice = lastPrice;
    let stopLoss = roundPrice(lastPrice * 0.995, info.decimals);
    let takeProfit = roundPrice(lastPrice * 1.01, info.decimals);

    if (posDrawing && posDrawing.points.length >= 2) {
      direction = posDrawing.type === "long_pos" ? "LONG" : "SHORT";
      entryPrice = posDrawing.points[0].price;
      stopLoss = posDrawing.points[1].price;
      const dist = Math.abs(entryPrice - stopLoss);
      takeProfit =
        direction === "LONG"
          ? roundPrice(entryPrice + dist * 2, info.decimals)
          : roundPrice(entryPrice - dist * 2, info.decimals);
    }

    const drawingNotes = symDrawings
      .filter((d) => d.label)
      .map((d) => d.label)
      .join(" · ");

    onLogTradeToJournal({
      symbol: activePane.symbol,
      direction,
      assetClass: info.assetClass,
      timeframe: mapTerminalTimeframeToJournal(activePane.timeframe),
      date: new Date().toISOString().slice(0, 10),
      entryPrice,
      exitPrice: takeProfit,
      stopLoss,
      takeProfit,
      rMultiple: 2.0,
      isBacktest: Boolean(replayState?.active),
      lessonsLearned: drawingNotes
        ? `Quant Terminal chart setup (${activePane.timeframe}): ${drawingNotes}`
        : `Captured from Quant Terminal (${activePane.symbol} ${activePane.timeframe})`,
      tags: ["Quant-Terminal", activePane.symbol],
    });
  };

  const activeBars = getBarsForPane(activePane);
  const activeQuote = quotes[activePane.symbol];
  const activeSymbolInfo = getSymbolInfo(activePane.symbol);
  const currentPrice =
    activeBars.length > 0
      ? activeBars[activeBars.length - 1].close
      : activeQuote?.price ?? activeSymbolInfo.basePrice;

  const filteredModalSymbols = TERMINAL_SYMBOLS.filter(
    (s) =>
      s.symbol.toLowerCase().includes(symbolSearch.toLowerCase()) ||
      s.displayName.toLowerCase().includes(symbolSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(symbolSearch.toLowerCase())
  );

  const drawingToolsList: {
    id: DrawingTool;
    label: string;
    icon: React.ReactNode;
  }[] = [
    { id: "cursor", label: "Cursor / Pan", icon: <MousePointer2 className="w-4 h-4" /> },
    { id: "trendline", label: "Trendline (2 clicks)", icon: <TrendingUp className="w-4 h-4" /> },
    { id: "hline", label: "Horizontal Level (1 click)", icon: <Minus className="w-4 h-4" /> },
    { id: "fib", label: "Fib Retracement + OTE 0.618–0.786", icon: <Percent className="w-4 h-4" /> },
    { id: "long_pos", label: "Long Position R:R (1:2 & 1:3)", icon: <ArrowUpRight className="w-4 h-4 text-[#26a69a]" /> },
    { id: "short_pos", label: "Short Position R:R (1:2 & 1:3)", icon: <ArrowDownRight className="w-4 h-4 text-[#ef5350]" /> },
    { id: "rect", label: "Highlight Zone (OB / FVG)", icon: <Square className="w-4 h-4" /> },
    { id: "text", label: "Text Annotation", icon: <Type className="w-4 h-4" /> },
  ];

  const cycleTimezone = () => {
    setTimezone((prev) =>
      prev === "local" ? "ny" : prev === "ny" ? "utc" : "local"
    );
  };

  return (
    <div className="flex flex-col w-full h-full bg-[#0b0e11] text-slate-100 overflow-hidden select-none">
      {/* Alert Trigger Toast Stack */}
      {alertToasts.length > 0 && (
        <div className="fixed bottom-16 right-6 z-50 space-y-2 max-w-sm">
          {alertToasts.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded bg-[#131722] border border-purple-500 shadow-2xl text-xs text-white"
            >
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-purple-400 shrink-0" />
                <span>{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setAlertToasts((prev) => prev.filter((item) => item.id !== t.id))
                }
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Fixed-Position Dropdowns (Never clipped by overflow-x-auto) */}
      {symbolMenuRect && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            top: symbolMenuRect.top,
            left: Math.min(window.innerWidth - 300, symbolMenuRect.left),
          }}
          className="fixed z-50 w-72 bg-[#131722] border border-[#2a2e39] rounded-lg shadow-2xl overflow-hidden"
        >
          <div className="p-2 border-b border-[#2a2e39]">
            <input
              autoFocus
              type="text"
              value={symbolSearch}
              onChange={(e) => setSymbolSearch(e.target.value)}
              placeholder="Search EURUSD, NAS100, BTCUSDT, XAU..."
              className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-2.5 py-1.5 text-xs text-white focus:outline-hidden focus:border-[#2962ff]"
            />
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-[#1e222d]">
            {filteredModalSymbols.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => {
                  updateActivePane({ symbol: s.symbol });
                  setSymbolMenuRect(null);
                  setSymbolSearch("");
                }}
                className="w-full flex items-center justify-between px-3 py-2 text-left text-xs hover:bg-[#1e222d] cursor-pointer"
              >
                <div>
                  <div className="font-bold text-white">{s.symbol}</div>
                  <div className="text-[10px] text-slate-400">{s.description}</div>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  {s.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {chartTypeMenuRect && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            top: chartTypeMenuRect.top,
            left: Math.min(window.innerWidth - 190, chartTypeMenuRect.left),
          }}
          className="fixed z-50 w-44 bg-[#131722] border border-[#2a2e39] rounded shadow-2xl py-1"
        >
          {(
            [
              { id: "candles", label: "Candlesticks" },
              { id: "hollow", label: "Hollow Candles" },
              { id: "line", label: "Line Chart" },
              { id: "area", label: "Area Chart" },
            ] as { id: TerminalChartType; label: string }[]
          ).map((ct) => (
            <button
              key={ct.id}
              type="button"
              onClick={() => {
                updateActivePane({ chartType: ct.id });
                setChartTypeMenuRect(null);
              }}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-[#1e222d] cursor-pointer ${
                activePane.chartType === ct.id
                  ? "text-[#2962ff] font-bold"
                  : "text-slate-200"
              }`}
            >
              {ct.label}
            </button>
          ))}
        </div>
      )}

      {/* TOP CONTROL BAR (#131722, 1px #2a2e39 border) */}
      <div className="h-11 shrink-0 bg-[#131722] border-b border-[#2a2e39] px-2.5 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Symbol Search & Switcher */}
          <button
            ref={symbolBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setChartTypeMenuRect(null);
              if (symbolMenuRect) {
                setSymbolMenuRect(null);
              } else {
                const r = e.currentTarget.getBoundingClientRect();
                setSymbolMenuRect({ top: r.bottom + 4, left: r.left });
              }
            }}
            className="flex items-center gap-2 px-2.5 py-1 rounded bg-[#0b0e11] border border-[#2a2e39] hover:border-slate-500 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span>{activePane.symbol}</span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          <div className="h-5 w-px bg-[#2a2e39] mx-0.5" />

          {/* Timeframe Selector */}
          <div className="flex items-center gap-0.5">
            {TIMEFRAMES.map((tf) => {
              const active = activePane.timeframe === tf;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => updateActivePane({ timeframe: tf })}
                  className={`px-2 py-1 rounded text-[11px] font-mono font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#2962ff] text-white"
                      : "text-slate-300 hover:bg-[#1e222d] hover:text-white"
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-[#2a2e39] mx-0.5" />

          {/* Chart Type Toggle */}
          <button
            ref={chartTypeBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSymbolMenuRect(null);
              if (chartTypeMenuRect) {
                setChartTypeMenuRect(null);
              } else {
                const r = e.currentTarget.getBoundingClientRect();
                setChartTypeMenuRect({ top: r.bottom + 4, left: r.left });
              }
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-[#1e222d] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
            title="Chart Style"
          >
            {activePane.chartType === "line" || activePane.chartType === "area" ? (
              <LineChart className="w-3.5 h-3.5 text-[#2962ff]" />
            ) : (
              <CandlestickChart className="w-3.5 h-3.5 text-[#26a69a]" />
            )}
            <span className="hidden md:inline capitalize">
              {activePane.chartType === "hollow"
                ? "Hollow Candles"
                : activePane.chartType}
            </span>
            <ChevronDown className="w-3 h-3 text-slate-400" />
          </button>

          <div className="h-5 w-px bg-[#2a2e39] mx-0.5" />

          {/* Indicators Modal Trigger */}
          <button
            type="button"
            onClick={() => setIndicatorsModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-[#1e222d] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <BarChart2 className="w-3.5 h-3.5 text-sky-400" />
            <span>Indicators ({activePane.indicators.length})</span>
          </button>

          {/* Alert Creator Trigger */}
          <button
            type="button"
            onClick={() => {
              setAlertTargetOverride(null);
              setAlertModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-[#1e222d] text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5 text-purple-400" />
            <span>Alert</span>
          </button>

          {/* Bar Replay Button */}
          <button
            type="button"
            onClick={handleToggleReplayMode}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
              replayState?.active || isSelectingReplayCut
                ? "bg-amber-500 text-slate-950"
                : "hover:bg-[#1e222d] text-slate-200"
            }`}
          >
            <Rewind className="w-3.5 h-3.5" />
            <span>
              {replayState?.active
                ? "Exit Replay"
                : isSelectingReplayCut
                ? "Cancel Cut"
                : "Bar Replay"}
            </span>
          </button>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setRightSidebarOpen(true);
              setRightTab("order");
            }}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0b0e11] border border-[#2a2e39] hover:border-[#26a69a] text-[11px] font-mono tabular-nums cursor-pointer whitespace-nowrap"
            title="Open Paper Execution Ticket"
          >
            <Activity className="w-3.5 h-3.5 text-[#26a69a]" />
            <span className="text-slate-400">Paper:</span>
            <span className="font-bold text-white">
              ${paperBalance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </span>
          </button>

          <div className="h-5 w-px bg-[#2a2e39] mx-0.5" />

          {/* Multi-Chart Layout Switcher (1 / 2 / 4) */}
          <div className="flex items-center gap-0.5 bg-[#0b0e11] p-0.5 rounded border border-[#2a2e39]">
            {(
              [
                { id: "1", label: "Single", icon: <Square className="w-3.5 h-3.5" /> },
                { id: "2", label: "Split", icon: <Columns2 className="w-3.5 h-3.5" /> },
                { id: "4", label: "Quad", icon: <Grid2x2 className="w-3.5 h-3.5" /> },
              ] as { id: LayoutMode; label: string; icon: React.ReactNode }[]
            ).map((lm) => (
              <button
                key={lm.id}
                type="button"
                onClick={() => setLayoutMode(lm.id)}
                title={`${lm.label} Chart Layout`}
                className={`p-1 rounded cursor-pointer transition-colors ${
                  layoutMode === lm.id
                    ? "bg-[#2962ff] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {lm.icon}
              </button>
            ))}
          </div>

          {layoutMode !== "1" && (
            <button
              type="button"
              onClick={() => setSyncCrosshair((v) => !v)}
              title="Synchronize crosshair across charts"
              className={`px-2 py-1 rounded text-[10px] font-mono font-semibold border cursor-pointer whitespace-nowrap ${
                syncCrosshair
                  ? "bg-[#2962ff]/20 border-[#2962ff] text-blue-300"
                  : "bg-[#0b0e11] border-[#2a2e39] text-slate-400"
              }`}
            >
              Sync
            </button>
          )}

          <button
            type="button"
            onClick={() => setRightSidebarOpen((v) => !v)}
            className="p-1.5 rounded hover:bg-[#1e222d] text-slate-300 hover:text-white cursor-pointer"
            title="Toggle Watchlist & Order Sidebar"
          >
            {rightSidebarOpen ? (
              <PanelRightClose className="w-4 h-4" />
            ) : (
              <PanelRightOpen className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* BAR REPLAY PLAYBACK CONTROLS BAR */}
      {replayState?.active && (
        <div className="h-10 shrink-0 bg-[#181c28] border-b border-amber-500/40 px-3 flex items-center justify-between gap-3 text-xs overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="flex items-center gap-1.5 font-bold text-amber-400 font-mono">
              <Scissors className="w-3.5 h-3.5" /> BAR REPLAY
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Bar {replayState.currentIndex + 1} / {replayState.fullBars.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleStepBackward}
              className="p-1.5 rounded bg-[#0b0e11] border border-[#2a2e39] text-slate-200 hover:border-slate-500 cursor-pointer"
              title="Step Back 1 Candle"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setReplayState((prev) =>
                  prev ? { ...prev, playing: !prev.playing } : prev
                )
              }
              className="flex items-center gap-1 px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
            >
              {replayState.playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Play
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleStepForward}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#0b0e11] border border-[#2a2e39] text-slate-200 hover:border-slate-500 cursor-pointer font-mono text-[11px]"
              title="Step Forward 1 Candle"
            >
              <SkipForward className="w-3.5 h-3.5" /> Step
            </button>

            <div className="flex items-center gap-0.5 ml-2 bg-[#0b0e11] p-0.5 rounded border border-[#2a2e39]">
              {([1, 2, 5] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() =>
                    setReplayState((prev) => (prev ? { ...prev, speed: spd } : prev))
                  }
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold cursor-pointer ${
                    replayState.speed === spd
                      ? "bg-[#2962ff] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSelectingReplayCut(true)}
              className="px-2.5 py-1 rounded border border-[#2a2e39] text-[11px] text-slate-300 hover:text-white cursor-pointer"
            >
              Re-Cut
            </button>
            <button
              type="button"
              onClick={() => setReplayState(null)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-[11px] font-semibold cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Jump to Live
            </button>
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE BODY */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
          {/* LEFT DRAWING TOOLBAR (44px) */}
          <aside className="w-11 shrink-0 bg-[#131722] border-r border-[#2a2e39] py-2 flex flex-col items-center gap-1 overflow-y-auto">
            {drawingToolsList.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setActiveTool(tool.id);
                    setIsSelectingReplayCut(false);
                  }}
                  title={tool.label}
                  className={`w-8 h-8 rounded flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    active
                      ? "bg-[#2962ff] text-white"
                      : "text-slate-400 hover:bg-[#1e222d] hover:text-white"
                  }`}
                >
                  {tool.icon}
                </button>
              );
            })}

            <div className="w-6 h-px bg-[#2a2e39] my-1 shrink-0" />

            <button
              type="button"
              onClick={() => setMagnetEnabled((v) => !v)}
              title="Magnet Snap to Candle OHLC"
              className={`w-8 h-8 rounded flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                magnetEnabled
                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                  : "text-slate-400 hover:bg-[#1e222d] hover:text-white"
              }`}
            >
              <Magnet className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setDrawings((prev) =>
                  prev.filter((d) => d.symbol !== activePane.symbol)
                )
              }
              title={`Clear all drawings on ${activePane.symbol}`}
              className="w-8 h-8 rounded flex items-center justify-center text-slate-400 hover:bg-rose-500/20 hover:text-rose-400 transition-colors cursor-pointer mt-auto shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </aside>

          {/* CENTER: MULTI-CHART GRID + BOTTOM DRAWER */}
          <div className="flex-1 flex flex-col min-w-0 min-h-0">
            <div
              className={`flex-1 min-h-0 grid gap-px bg-[#2a2e39] ${
                layoutMode === "1"
                  ? "grid-cols-1 grid-rows-1"
                  : layoutMode === "2"
                  ? "grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1"
                  : "grid-cols-1 md:grid-cols-2 grid-rows-4 md:grid-rows-2"
              }`}
            >
              {visiblePanes.map((pane) => {
                const pBars = getBarsForPane(pane);
                const paneIsActive = pane.id === activePane.id;
                return (
                  <div key={pane.id} className="relative min-h-0 min-w-0">
                    <TerminalChartCanvas
                      pane={pane}
                      bars={pBars}
                      isActive={paneIsActive}
                      onActivate={() => setActivePaneId(pane.id)}
                      activeTool={paneIsActive ? activeTool : "cursor"}
                      magnetEnabled={magnetEnabled}
                      drawings={drawings}
                      onAddDrawing={(d) => setDrawings((prev) => [...prev, d])}
                      onUpdateDrawing={(updated) =>
                        setDrawings((prev) =>
                          prev.map((d) => (d.id === updated.id ? updated : d))
                        )
                      }
                      onDeleteDrawing={(id) =>
                        setDrawings((prev) => prev.filter((d) => d.id !== id))
                      }
                      onToolComplete={() => setActiveTool("cursor")}
                      syncedCrosshairTime={syncCrosshair ? syncedCrosshairTime : null}
                      onCrosshairTimeChange={(t) => {
                        if (syncCrosshair) setSyncedCrosshairTime(t);
                      }}
                      isSelectingReplayCut={paneIsActive && isSelectingReplayCut}
                      onSelectReplayCutIndex={handleSelectReplayCutIndex}
                      isReplayActive={
                        Boolean(replayState?.active) && replayState?.paneId === pane.id
                      }
                      positions={positions}
                      orders={orders}
                      alerts={alerts}
                      strategySignals={
                        backtestResult && backtestResult.symbol === pane.symbol
                          ? backtestResult.signals
                          : []
                      }
                      showStrategySignals={showStrategySignals}
                      onQuickCreateAlert={(price) => {
                        setAlertTargetOverride(price);
                        setAlertModalOpen(true);
                      }}
                      onQuickLimitPrice={(price) => {
                        setRightSidebarOpen(true);
                        setRightTab("order");
                        setPrefillLimitRequest({ price, nonce: Date.now() });
                      }}
                      timezone={timezone}
                      onToggleTimezone={cycleTimezone}
                    />
                  </div>
                );
              })}
            </div>

            <BottomDrawer
              isOpen={bottomOpen}
              onToggleOpen={() => setBottomOpen((v) => !v)}
              activeTab={bottomTab}
              onTabChange={setBottomTab}
              activeSymbol={activePane.symbol}
              activeTimeframe={activePane.timeframe}
              activeBars={activeBars}
              quotes={quotes}
              backtestResult={backtestResult}
              onBacktestComplete={(res) => {
                setBacktestResult(res);
                setShowStrategySignals(true);
              }}
              showStrategySignals={showStrategySignals}
              onToggleStrategySignals={() => setShowStrategySignals((v) => !v)}
              alerts={alerts}
              onOpenAlertModal={() => {
                setAlertTargetOverride(null);
                setAlertModalOpen(true);
              }}
              onToggleAlert={(id) =>
                setAlerts((prev) =>
                  prev.map((a) =>
                    a.id === id ? { ...a, active: !a.active, triggered: false } : a
                  )
                )
              }
              onDeleteAlert={(id) =>
                setAlerts((prev) => prev.filter((a) => a.id !== id))
              }
              onTestAlertChime={playAlertChime}
              positions={positions}
              orders={orders}
              closedTrades={closedTrades}
              onClosePosition={handleClosePositionManual}
              onCancelOrder={(id) =>
                setOrders((prev) => prev.filter((o) => o.id !== id))
              }
              onLogTradeToJournal={handleSyncClosedTradeToJournal}
              onLogCurrentSetupToJournal={handleLogCurrentSetupToJournal}
            />
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        {rightSidebarOpen && (
          <RightSidebar
            activeTab={rightTab}
            onTabChange={setRightTab}
            activeSymbol={activePane.symbol}
            activeTimeframe={activePane.timeframe}
            currentChartPrice={currentPrice}
            isReplayActive={
              Boolean(replayState?.active) && replayState?.paneId === activePane.id
            }
            prefillLimitRequest={prefillLimitRequest}
            onSelectSymbol={(sym) => updateActivePane({ symbol: sym })}
            quotes={quotes}
            watchlistSymbols={watchlistSymbols}
            onToggleWatchlistSymbol={(sym) =>
              setWatchlistSymbols((prev) =>
                prev.includes(sym)
                  ? prev.filter((s) => s !== sym)
                  : [...prev, sym]
              )
            }
            paperBalance={paperBalance}
            onPlacePaperOrder={handlePlacePaperOrder}
            openPositionsCount={positions.length}
          />
        )}
      </div>

      {/* MODALS */}
      <IndicatorsModal
        isOpen={indicatorsModalOpen}
        onClose={() => setIndicatorsModalOpen(false)}
        activeIndicators={activePane.indicators}
        onAddIndicator={(ind) =>
          updateActivePane({ indicators: [...activePane.indicators, ind] })
        }
        onUpdateIndicator={(id, updates) =>
          updateActivePane({
            indicators: activePane.indicators.map((item) =>
              item.id === id ? { ...item, ...updates } : item
            ),
          })
        }
        onRemoveIndicator={(id) =>
          updateActivePane({
            indicators: activePane.indicators.filter((item) => item.id !== id),
          })
        }
      />

      <AlertCreatorModal
        isOpen={alertModalOpen}
        onClose={() => setAlertModalOpen(false)}
        defaultSymbol={activePane.symbol}
        currentPrice={alertTargetOverride ?? currentPrice}
        onCreateAlert={(al) => {
          setAlerts((prev) => [al, ...prev]);
          setBottomOpen(true);
          setBottomTab("alerts");
        }}
      />
    </div>
  );
};
