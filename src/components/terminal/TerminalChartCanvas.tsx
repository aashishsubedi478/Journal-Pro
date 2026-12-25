import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  ChartDrawing,
  ChartPaneConfig,
  DrawingPoint,
  DrawingTool,
  OHLCVBar,
  PaperOrder,
  PaperPosition,
  PriceAlert,
  StrategySignal,
} from "../../types/terminal";
import { getSymbolInfo, timeframeToSeconds } from "../../lib/marketData";
import {
  calcATR,
  calcBollingerBands,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  calcVWAP,
  computeSessionBoxes,
} from "../../lib/indicators";
import { Bell, Maximize2, Plus, Scissors, Trash2, TrendingUp, X } from "lucide-react";

export type ChartTimezone = "local" | "utc" | "ny";

interface TerminalChartCanvasProps {
  pane: ChartPaneConfig;
  bars: OHLCVBar[];
  isActive: boolean;
  onActivate: () => void;
  activeTool: DrawingTool;
  magnetEnabled: boolean;
  drawings: ChartDrawing[];
  onAddDrawing: (drawing: ChartDrawing) => void;
  onUpdateDrawing?: (drawing: ChartDrawing) => void;
  onDeleteDrawing: (id: string) => void;
  onToolComplete: () => void;
  // Crosshair sync
  syncedCrosshairTime: number | null;
  onCrosshairTimeChange: (time: number | null) => void;
  // Bar replay
  isSelectingReplayCut: boolean;
  onSelectReplayCutIndex: (index: number) => void;
  isReplayActive: boolean;
  // Paper trading & alerts
  positions: PaperPosition[];
  orders: PaperOrder[];
  alerts: PriceAlert[];
  strategySignals?: StrategySignal[];
  showStrategySignals?: boolean;
  onQuickCreateAlert?: (price: number) => void;
  onQuickLimitPrice?: (price: number) => void;
  timezone?: ChartTimezone;
  onToggleTimezone?: () => void;
}

const PRICE_AXIS_WIDTH = 78;
const TIME_AXIS_HEIGHT = 26;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function getZonedDateParts(unixSec: number, tz: ChartTimezone) {
  const date = new Date(unixSec * 1000);
  if (tz === "utc") {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth(),
      day: date.getUTCDate(),
      weekday: date.getUTCDay(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      dayKey: `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`,
    };
  }
  if (tz === "ny") {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(date);
    const map: Record<string, string> = {};
    for (const p of parts) map[p.type] = p.value;
    const year = Number(map.year) || date.getUTCFullYear();
    const month = (Number(map.month) || 1) - 1;
    const day = Number(map.day) || date.getUTCDate();
    const hour = Number(map.hour) === 24 ? 0 : Number(map.hour) || 0;
    const minute = Number(map.minute) || 0;
    const wdIndex = DAYS.findIndex((d) => d === map.weekday);
    return {
      year,
      month,
      day,
      weekday: wdIndex >= 0 ? wdIndex : date.getUTCDay(),
      hour,
      minute,
      dayKey: `${year}-${month}-${day}`,
    };
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth(),
    day: date.getDate(),
    weekday: date.getDay(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    dayKey: `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`,
  };
}

function formatCrosshairTimestamp(
  unixSec: number,
  tf: string,
  tz: ChartTimezone
): string {
  const p = getZonedDateParts(unixSec, tz);
  const wd = DAYS[p.weekday];
  const mo = MONTHS[p.month];
  const yr = String(p.year).slice(-2);
  if (tf === "1D" || tf === "1W") {
    return `${wd} ${p.day} ${mo} '${yr}`;
  }
  const hh = String(p.hour).padStart(2, "0");
  const mm = String(p.minute).padStart(2, "0");
  return `${wd} ${p.day} ${mo} '${yr}  ${hh}:${mm}`;
}

function formatCountdown(remainingSec: number): string {
  const s = Math.max(0, Math.floor(remainingSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(
      2,
      "0"
    )}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const TerminalChartCanvas: React.FC<TerminalChartCanvasProps> = ({
  pane,
  bars,
  isActive,
  onActivate,
  activeTool,
  magnetEnabled,
  drawings,
  onAddDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onToolComplete,
  syncedCrosshairTime,
  onCrosshairTimeChange,
  isSelectingReplayCut,
  onSelectReplayCutIndex,
  isReplayActive,
  positions,
  orders,
  alerts,
  strategySignals = [],
  showStrategySignals = false,
  onQuickCreateAlert,
  onQuickLimitPrice,
  timezone = "local",
  onToggleTimezone,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 800, height: 480 });

  // Viewport: visibleCount & scrollOffset
  const [visibleCount, setVisibleCount] = useState<number>(90);
  const [scrollOffset, setScrollOffset] = useState<number>(-6);

  // Y-axis manual vs auto scaling (TradingView right-side price scale)
  const [priceScaleMode, setPriceScaleMode] = useState<"auto" | "manual">("auto");
  const [manualPriceRange, setManualPriceRange] = useState<{
    min: number;
    max: number;
  } | null>(null);

  // Live 1s clock tick for TradingView candle countdown timer
  const [nowSec, setNowSec] = useState<number>(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const t = window.setInterval(() => {
      setNowSec(Math.floor(Date.now() / 1000));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  // Mouse / interaction states
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverZone, setHoverZone] = useState<"plot" | "price" | "time" | "subpane">("plot");
  const [quickPriceMenu, setQuickPriceMenu] = useState<{
    price: number;
    y: number;
  } | null>(null);

  // Drag mode
  const dragModeRef = useRef<
    | null
    | {
        type: "pan";
        startX: number;
        startY: number;
        startOffset: number;
        startMin: number;
        startMax: number;
      }
    | {
        type: "price_scale";
        startY: number;
        startMin: number;
        startMax: number;
      }
    | {
        type: "time_scale";
        startX: number;
        startVisible: number;
      }
    | {
        type: "drawing_handle";
        drawingId: string;
        pointIndex: number;
      }
  >(null);

  const [isInteracting, setIsInteracting] = useState(false);

  // Drawing creation draft
  const [draftPoints, setDraftPoints] = useState<DrawingPoint[]>([]);
  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [pendingTextPoint, setPendingTextPoint] = useState<{
    point: DrawingPoint;
    x: number;
    y: number;
  } | null>(null);
  const [textInput, setTextInput] = useState("");
  const [rectTagPrompt, setRectTagPrompt] = useState<"OB" | "FVG" | "LIQ">("FVG");

  const symbolInfo = useMemo(() => getSymbolInfo(pane.symbol), [pane.symbol]);
  const stepSec = useMemo(() => timeframeToSeconds(pane.timeframe), [pane.timeframe]);

  // Reset manual Y-scale when switching symbol or timeframe
  useEffect(() => {
    setPriceScaleMode("auto");
    setManualPriceRange(null);
    setDraftPoints([]);
    setPendingTextPoint(null);
    setQuickPriceMenu(null);
  }, [pane.symbol, pane.timeframe]);

  useEffect(() => {
    setDraftPoints([]);
    setPendingTextPoint(null);
  }, [activeTool]);

  // ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(220, Math.floor(entry.contentRect.width));
        const h = Math.max(180, Math.floor(entry.contentRect.height));
        setSize({ width: w, height: h });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Precompute indicator series
  const computedIndicators = useMemo(() => {
    const closes = bars.map((b) => b.close);
    return pane.indicators
      .filter((ind) => ind.visible)
      .map((ind) => {
        if (ind.type === "EMA") {
          return { config: ind, values: calcEMA(closes, ind.params.period || 20) };
        }
        if (ind.type === "SMA") {
          return { config: ind, values: calcSMA(closes, ind.params.period || 50) };
        }
        if (ind.type === "BB") {
          return {
            config: ind,
            bb: calcBollingerBands(closes, ind.params.period || 20, ind.params.stdDev || 2),
          };
        }
        if (ind.type === "VWAP") {
          return { config: ind, values: calcVWAP(bars) };
        }
        if (ind.type === "SESSIONS") {
          return {
            config: ind,
            boxes: computeSessionBoxes(bars, {
              asian: ind.params.asian,
              london: ind.params.london,
              ny: ind.params.ny,
            }),
          };
        }
        if (ind.type === "RSI") {
          return { config: ind, values: calcRSI(closes, ind.params.period || 14) };
        }
        if (ind.type === "MACD") {
          return {
            config: ind,
            macd: calcMACD(
              closes,
              ind.params.fast || 12,
              ind.params.slow || 26,
              ind.params.signal || 9
            ),
          };
        }
        if (ind.type === "ATR") {
          return { config: ind, values: calcATR(bars, ind.params.period || 14) };
        }
        if (ind.type === "VOLUME") {
          return { config: ind, volume: bars.map((b) => b.volume) };
        }
        return { config: ind };
      });
  }, [bars, pane.indicators]);

  const subpaneIndicators = useMemo(
    () => computedIndicators.filter((c) => c.config.pane === "subpane"),
    [computedIndicators]
  );

  const overlayIndicators = useMemo(
    () => computedIndicators.filter((c) => c.config.pane === "overlay"),
    [computedIndicators]
  );

  // Geometry
  const plotWidth = Math.max(100, size.width - PRICE_AXIS_WIDTH);
  const totalPlotHeight = Math.max(100, size.height - TIME_AXIS_HEIGHT);
  const subpaneCount = subpaneIndicators.length;
  const subpaneHeight =
    subpaneCount > 0
      ? Math.min(78, Math.floor((totalPlotHeight * 0.36) / subpaneCount))
      : 0;
  const mainHeight = totalPlotHeight - subpaneCount * subpaneHeight;

  const endFloatIndex = bars.length - 1 - scrollOffset;
  const startFloatIndex = endFloatIndex - visibleCount;

  const indexToX = useCallback(
    (idx: number) => ((idx - startFloatIndex) / visibleCount) * plotWidth,
    [startFloatIndex, visibleCount, plotWidth]
  );

  const xToIndex = useCallback(
    (x: number) => startFloatIndex + (x / plotWidth) * visibleCount,
    [startFloatIndex, visibleCount, plotWidth]
  );

  const timeToIndex = useCallback(
    (t: number): number => {
      if (bars.length === 0) return 0;
      if (t <= bars[0].time) return (t - bars[0].time) / stepSec;
      if (t >= bars[bars.length - 1].time) {
        return bars.length - 1 + (t - bars[bars.length - 1].time) / stepSec;
      }
      let lo = 0;
      let hi = bars.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (bars[mid].time === t) return mid;
        if (bars[mid].time < t) lo = mid + 1;
        else hi = mid - 1;
      }
      const leftIdx = Math.max(0, hi);
      const rightIdx = Math.min(bars.length - 1, lo);
      const span = bars[rightIdx].time - bars[leftIdx].time;
      if (span <= 0) return leftIdx;
      return leftIdx + (t - bars[leftIdx].time) / span;
    },
    [bars, stepSec]
  );

  const indexToTime = useCallback(
    (idx: number): number => {
      if (bars.length === 0) return Math.floor(Date.now() / 1000);
      const rounded = Math.round(idx);
      if (rounded >= 0 && rounded < bars.length) return bars[rounded].time;
      if (rounded < 0) return bars[0].time + rounded * stepSec;
      return bars[bars.length - 1].time + (rounded - (bars.length - 1)) * stepSec;
    },
    [bars, stepSec]
  );

  // Auto-computed visible price range
  const autoPriceRange = useMemo(() => {
    const iStart = Math.max(0, Math.floor(startFloatIndex));
    const iEnd = Math.min(bars.length - 1, Math.ceil(endFloatIndex));
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = iStart; i <= iEnd; i++) {
      const b = bars[i];
      if (!b) continue;
      if (b.low < lo) lo = b.low;
      if (b.high > hi) hi = b.high;
    }
    if (!isFinite(lo) || !isFinite(hi)) {
      const ref = symbolInfo.basePrice;
      lo = ref * 0.98;
      hi = ref * 1.02;
    }
    const span = Math.max(hi - lo, symbolInfo.basePrice * 0.0005);
    return {
      min: lo - span * 0.1,
      max: hi + span * 0.1,
    };
  }, [bars, startFloatIndex, endFloatIndex, symbolInfo.basePrice]);

  const minPrice =
    priceScaleMode === "manual" && manualPriceRange
      ? manualPriceRange.min
      : autoPriceRange.min;
  const maxPrice =
    priceScaleMode === "manual" && manualPriceRange
      ? manualPriceRange.max
      : autoPriceRange.max;

  const priceToY = useCallback(
    (price: number) => {
      const span = maxPrice - minPrice || 1;
      return mainHeight - ((price - minPrice) / span) * mainHeight;
    },
    [minPrice, maxPrice, mainHeight]
  );

  const yToPrice = useCallback(
    (y: number) => {
      const span = maxPrice - minPrice || 1;
      return maxPrice - (y / mainHeight) * span;
    },
    [minPrice, maxPrice, mainHeight]
  );

  const hoveredIndex = useMemo(() => {
    if (hoverPos && hoverPos.x >= 0 && hoverPos.x <= plotWidth) {
      return Math.round(xToIndex(hoverPos.x));
    }
    if (syncedCrosshairTime !== null && bars.length > 0) {
      return Math.round(timeToIndex(syncedCrosshairTime));
    }
    return null;
  }, [hoverPos, plotWidth, xToIndex, syncedCrosshairTime, bars.length, timeToIndex]);

  const activeBar = useMemo(() => {
    if (hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < bars.length) {
      return bars[hoveredIndex];
    }
    return bars[bars.length - 1] || null;
  }, [hoveredIndex, bars]);

  const getPointFromMouse = useCallback(
    (x: number, y: number): DrawingPoint => {
      const rawIdx = xToIndex(x);
      const snappedIdx = Math.round(rawIdx);
      const time = indexToTime(snappedIdx);
      let price = yToPrice(Math.min(mainHeight, Math.max(0, y)));

      if (magnetEnabled && snappedIdx >= 0 && snappedIdx < bars.length) {
        const bar = bars[snappedIdx];
        const candidates = [bar.high, bar.low, bar.open, bar.close];
        let best = candidates[0];
        let bestDist = Infinity;
        for (const c of candidates) {
          const dist = Math.abs(priceToY(c) - y);
          if (dist < bestDist) {
            bestDist = dist;
            best = c;
          }
        }
        if (bestDist < 28) price = best;
      }
      return { time, price: Number(price.toFixed(symbolInfo.decimals)) };
    },
    [xToIndex, indexToTime, yToPrice, mainHeight, magnetEnabled, bars, priceToY, symbolInfo.decimals]
  );

  // Compute TradingView-style smart X-axis ticks
  const timeTicks = useMemo(() => {
    const ticks: { index: number; label: string; isMajor: boolean }[] = [];
    if (bars.length === 0) return ticks;
    const firstVisIdx = Math.max(0, Math.floor(startFloatIndex));
    const lastVisIdx = Math.min(bars.length - 1, Math.ceil(endFloatIndex));

    let lastLabelX = -100;
    let prevDayKey = "";
    let prevMonth = -1;

    for (let i = firstVisIdx; i <= lastVisIdx; i++) {
      const b = bars[i];
      if (!b) continue;
      const x = indexToX(i);
      const parts = getZonedDateParts(b.time, timezone);
      const dayChanged = prevDayKey !== "" && parts.dayKey !== prevDayKey;
      const monthChanged = prevMonth !== -1 && parts.month !== prevMonth;
      prevDayKey = parts.dayKey;
      prevMonth = parts.month;

      if (x < 28 || x > plotWidth - 28) continue;

      if (pane.timeframe === "1D" || pane.timeframe === "1W") {
        if (monthChanged && x - lastLabelX >= 68) {
          const label =
            parts.month === 0
              ? `${parts.year}`
              : `${MONTHS[parts.month]}`;
          ticks.push({ index: i, label, isMajor: parts.month === 0 });
          lastLabelX = x;
        } else if (x - lastLabelX >= 95 && i === firstVisIdx + 4) {
          ticks.push({
            index: i,
            label: `${parts.day} ${MONTHS[parts.month]}`,
            isMajor: false,
          });
          lastLabelX = x;
        }
      } else {
        if (dayChanged && x - lastLabelX >= 58) {
          ticks.push({
            index: i,
            label: `${parts.day} ${MONTHS[parts.month]}`,
            isMajor: true,
          });
          lastLabelX = x;
        } else if (x - lastLabelX >= 78) {
          const hh = String(parts.hour).padStart(2, "0");
          const mm = String(parts.minute).padStart(2, "0");
          ticks.push({
            index: i,
            label: `${hh}:${mm}`,
            isMajor: false,
          });
          lastLabelX = x;
        }
      }
    }
    return ticks;
  }, [bars, startFloatIndex, endFloatIndex, indexToX, plotWidth, pane.timeframe, timezone]);

  // Draw Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Background
    ctx.fillStyle = "#0b0e11";
    ctx.fillRect(0, 0, size.width, size.height);

    // 2. Grid lines (price + time ticks)
    ctx.strokeStyle = "#161b26";
    ctx.lineWidth = 1;

    const priceSteps = Math.max(4, Math.min(9, Math.floor(mainHeight / 58)));
    const priceStepVal = (maxPrice - minPrice) / priceSteps;
    for (let i = 0; i <= priceSteps; i++) {
      const p = minPrice + priceStepVal * i;
      const y = Math.round(priceToY(p)) + 0.5;
      if (y >= 0 && y <= mainHeight) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotWidth, y);
        ctx.stroke();
      }
    }

    for (const tk of timeTicks) {
      const x = Math.round(indexToX(tk.index)) + 0.5;
      ctx.strokeStyle = tk.isMajor ? "#1e2433" : "#161b26";
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, totalPlotHeight);
      ctx.stroke();
    }

    const barWidthPx = plotWidth / visibleCount;
    const firstVisIdx = Math.max(0, Math.floor(startFloatIndex));
    const lastVisIdx = Math.min(bars.length - 1, Math.ceil(endFloatIndex));

    // Clip to Main Chart Plot Area
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, plotWidth, mainHeight);
    ctx.clip();

    // 3. Session High/Low Killzone Boxes
    for (const ind of overlayIndicators) {
      if (ind.config.type === "SESSIONS" && "boxes" in ind && ind.boxes) {
        for (const box of ind.boxes) {
          if (box.endIdx < firstVisIdx || box.startIdx > lastVisIdx) continue;
          const x1 = indexToX(box.startIdx) - barWidthPx * 0.4;
          const x2 = indexToX(box.endIdx) + barWidthPx * 0.4;
          const y1 = priceToY(box.high);
          const y2 = priceToY(box.low);
          ctx.fillStyle = box.color;
          ctx.fillRect(x1, y1, Math.max(2, x2 - x1), Math.max(2, y2 - y1));
          ctx.strokeStyle =
            box.session === "Asian"
              ? "rgba(245, 158, 11, 0.45)"
              : box.session === "London"
              ? "rgba(59, 130, 246, 0.45)"
              : "rgba(16, 185, 129, 0.45)";
          ctx.setLineDash([3, 3]);
          ctx.strokeRect(x1, y1, Math.max(2, x2 - x1), Math.max(2, y2 - y1));
          ctx.setLineDash([]);
          ctx.fillStyle =
            box.session === "Asian"
              ? "#fbbf24"
              : box.session === "London"
              ? "#60a5fa"
              : "#34d399";
          ctx.font = "600 9px monospace";
          ctx.fillText(box.session.toUpperCase(), x1 + 4, y1 + 10);
        }
      }
    }

    // 4. Candles / Hollow Candles / Line / Area
    const candleBodyW = Math.max(1.5, Math.min(18, barWidthPx * 0.68));
    if (pane.chartType === "line" || pane.chartType === "area") {
      ctx.beginPath();
      let started = false;
      let firstX = 0;
      let lastX = 0;
      for (let i = firstVisIdx; i <= lastVisIdx; i++) {
        const b = bars[i];
        if (!b) continue;
        const x = indexToX(i);
        const y = priceToY(b.close);
        if (!started) {
          ctx.moveTo(x, y);
          firstX = x;
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
        lastX = x;
      }
      ctx.strokeStyle = "#2962ff";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (pane.chartType === "area" && started) {
        ctx.lineTo(lastX, mainHeight);
        ctx.lineTo(firstX, mainHeight);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 0, mainHeight);
        grad.addColorStop(0, "rgba(41, 98, 255, 0.32)");
        grad.addColorStop(1, "rgba(41, 98, 255, 0.01)");
        ctx.fillStyle = grad;
        ctx.fill();
      }
    } else {
      for (let i = firstVisIdx; i <= lastVisIdx; i++) {
        const b = bars[i];
        if (!b) continue;
        const x = indexToX(i);
        const isBull = b.close >= b.open;
        const color = isBull ? "#26a69a" : "#ef5350";

        const yHigh = priceToY(b.high);
        const yLow = priceToY(b.low);
        const yOpen = priceToY(b.open);
        const yClose = priceToY(b.close);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(x) + 0.5, yHigh);
        ctx.lineTo(Math.round(x) + 0.5, yLow);
        ctx.stroke();

        const top = Math.min(yOpen, yClose);
        const h = Math.max(1.5, Math.abs(yClose - yOpen));
        const left = x - candleBodyW / 2;

        if (pane.chartType === "hollow" && isBull) {
          ctx.fillStyle = "#0b0e11";
          ctx.fillRect(left, top, candleBodyW, h);
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(left, top, candleBodyW, h);
        } else {
          ctx.fillStyle = color;
          ctx.fillRect(left, top, candleBodyW, h);
        }
      }
    }

    // 5. Overlay Indicators
    for (const ind of overlayIndicators) {
      if (ind.config.type === "BB" && "bb" in ind && ind.bb) {
        const { upper, middle, lower } = ind.bb;
        ctx.beginPath();
        let started = false;
        const lowerPts: { x: number; y: number }[] = [];
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          if (upper[i] !== null && lower[i] !== null) {
            const x = indexToX(i);
            const yu = priceToY(upper[i] as number);
            const yl = priceToY(lower[i] as number);
            if (!started) {
              ctx.moveTo(x, yu);
              started = true;
            } else {
              ctx.lineTo(x, yu);
            }
            lowerPts.push({ x, y: yl });
          }
        }
        for (let k = lowerPts.length - 1; k >= 0; k--) {
          ctx.lineTo(lowerPts[k].x, lowerPts[k].y);
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(41, 98, 255, 0.08)";
        ctx.fill();

        const drawSeries = (arr: (number | null)[], col: string, dash: number[] = []) => {
          ctx.beginPath();
          ctx.setLineDash(dash);
          let st = false;
          for (let i = firstVisIdx; i <= lastVisIdx; i++) {
            const v = arr[i];
            if (v !== null && v !== undefined) {
              const x = indexToX(i);
              const y = priceToY(v);
              if (!st) {
                ctx.moveTo(x, y);
                st = true;
              } else ctx.lineTo(x, y);
            }
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.3;
          ctx.stroke();
          ctx.setLineDash([]);
        };
        drawSeries(upper, ind.config.color);
        drawSeries(middle, ind.config.secondaryColor || "#f59e0b", [3, 3]);
        drawSeries(lower, ind.config.color);
      } else if ("values" in ind && ind.values) {
        ctx.beginPath();
        let st = false;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const v = ind.values[i];
          if (v !== null && v !== undefined) {
            const x = indexToX(i);
            const y = priceToY(v);
            if (!st) {
              ctx.moveTo(x, y);
              st = true;
            } else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = ind.config.color;
        ctx.lineWidth = ind.config.type === "VWAP" ? 1.8 : 1.5;
        ctx.stroke();
      }
    }

    // 6. Strategy Signals
    if (showStrategySignals && strategySignals.length > 0) {
      for (const sig of strategySignals) {
        const idx = Math.round(timeToIndex(sig.time));
        if (idx < firstVisIdx || idx > lastVisIdx) continue;
        const bar = bars[idx];
        if (!bar) continue;
        const x = indexToX(idx);
        const isLong = sig.direction === "LONG";
        const y = isLong ? priceToY(bar.low) + 14 : priceToY(bar.high) - 14;

        ctx.fillStyle = isLong ? "#26a69a" : "#ef5350";
        ctx.beginPath();
        if (isLong) {
          ctx.moveTo(x, y - 8);
          ctx.lineTo(x - 5, y + 2);
          ctx.lineTo(x + 5, y + 2);
        } else {
          ctx.moveTo(x, y + 8);
          ctx.lineTo(x - 5, y - 2);
          ctx.lineTo(x + 5, y - 2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(sig.label, x, isLong ? y + 12 : y - 6);
        ctx.textAlign = "left";
      }
    }

    // 7. SMC Drawings + Draft
    const renderDrawing = (d: ChartDrawing, isDraft = false) => {
      const isSelected = d.id === selectedDrawingId;
      ctx.save();
      if (isDraft) ctx.globalAlpha = 0.85;

      const drawHandle = (hx: number, hy: number) => {
        if (!isSelected) return;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2962ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      };

      if (d.type === "trendline" && d.points.length >= 2) {
        const x1 = indexToX(timeToIndex(d.points[0].time));
        const y1 = priceToY(d.points[0].price);
        const x2 = indexToX(timeToIndex(d.points[1].time));
        const y2 = priceToY(d.points[1].price);

        ctx.strokeStyle = isSelected ? "#facc15" : d.color || "#38bdf8";
        ctx.lineWidth = isSelected ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        drawHandle(x1, y1);
        drawHandle(x2, y2);
      } else if (d.type === "hline" && d.points.length >= 1) {
        const y = priceToY(d.points[0].price);
        const xStart = Math.max(0, indexToX(timeToIndex(d.points[0].time)));
        ctx.strokeStyle = isSelected ? "#facc15" : d.color || "#f59e0b";
        ctx.lineWidth = isSelected ? 2 : 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(xStart, y);
        ctx.lineTo(plotWidth, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = d.color || "#f59e0b";
        ctx.font = "600 10px monospace";
        ctx.fillText(
          `${d.label || "LVL"} ${d.points[0].price.toFixed(symbolInfo.decimals)}`,
          Math.min(plotWidth - 110, xStart + 6),
          y - 4
        );
        drawHandle(xStart, y);
      } else if (d.type === "rect" && d.points.length >= 2) {
        const x1 = indexToX(timeToIndex(d.points[0].time));
        const y1 = priceToY(d.points[0].price);
        const x2 = indexToX(timeToIndex(d.points[1].time));
        const y2 = priceToY(d.points[1].price);
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.max(4, Math.abs(x2 - x1));
        const rh = Math.max(4, Math.abs(y2 - y1));

        ctx.fillStyle = "rgba(168, 85, 247, 0.16)";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeStyle = isSelected ? "#facc15" : "#a855f7";
        ctx.lineWidth = isSelected ? 2 : 1.2;
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.fillStyle = "#d8b4fe";
        ctx.font = "bold 10px monospace";
        ctx.fillText(d.label || "FVG / OB", rx + 5, ry + 13);
        drawHandle(x1, y1);
        drawHandle(x2, y2);
      } else if (d.type === "fib" && d.points.length >= 2) {
        const x1 = indexToX(timeToIndex(d.points[0].time));
        const x2 = Math.max(indexToX(timeToIndex(d.points[1].time)), x1 + 90);
        const pStart = d.points[0].price;
        const pEnd = d.points[1].price;
        const diff = pEnd - pStart;

        const levels = [
          { r: 0, col: "#94a3b8" },
          { r: 0.236, col: "#64748b" },
          { r: 0.382, col: "#38bdf8" },
          { r: 0.5, col: "#facc15" },
          { r: 0.618, col: "#26a69a" },
          { r: 0.705, col: "#10b981" },
          { r: 0.786, col: "#26a69a" },
          { r: 1.0, col: "#94a3b8" },
        ];

        const y618 = priceToY(pEnd - diff * 0.618);
        const y786 = priceToY(pEnd - diff * 0.786);
        ctx.fillStyle = "rgba(38, 166, 154, 0.16)";
        ctx.fillRect(
          Math.min(x1, x2),
          Math.min(y618, y786),
          Math.abs(x2 - x1),
          Math.abs(y786 - y618)
        );
        ctx.fillStyle = "#34d399";
        ctx.font = "bold 9px monospace";
        ctx.fillText(
          "OTE ZONE (0.618–0.786)",
          Math.min(x1, x2) + 6,
          (y618 + y786) / 2 + 3
        );

        for (const lvl of levels) {
          const price = pEnd - diff * lvl.r;
          const y = priceToY(price);
          ctx.strokeStyle = lvl.col;
          ctx.lineWidth = lvl.r === 0.618 || lvl.r === 0.786 ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(Math.min(x1, x2), y);
          ctx.lineTo(Math.max(x1, x2), y);
          ctx.stroke();
          ctx.fillStyle = lvl.col;
          ctx.font = "600 9px monospace";
          ctx.fillText(
            `${lvl.r} (${price.toFixed(symbolInfo.decimals)})`,
            Math.max(x1, x2) + 4,
            y + 3
          );
        }
        drawHandle(x1, priceToY(pStart));
        drawHandle(indexToX(timeToIndex(d.points[1].time)), priceToY(pEnd));
      } else if (
        (d.type === "long_pos" || d.type === "short_pos") &&
        d.points.length >= 2
      ) {
        const isLong = d.type === "long_pos";
        const entry = d.points[0].price;
        let sl = d.points[1].price;
        if (isLong && sl >= entry) sl = entry - Math.abs(entry - sl || entry * 0.004);
        if (!isLong && sl <= entry) sl = entry + Math.abs(sl - entry || entry * 0.004);
        const risk = Math.max(Math.abs(entry - sl), symbolInfo.basePrice * 0.0005);
        const tp2 = isLong ? entry + risk * 2 : entry - risk * 2;
        const tp3 = isLong ? entry + risk * 3 : entry - risk * 3;

        const x1 = indexToX(timeToIndex(d.points[0].time));
        const x2 = Math.max(indexToX(timeToIndex(d.points[1].time)), x1 + 115);
        const w = Math.max(95, x2 - x1);

        const yEntry = priceToY(entry);
        const ySl = priceToY(sl);
        const yTp2 = priceToY(tp2);
        const yTp3 = priceToY(tp3);

        ctx.fillStyle = "rgba(239, 83, 80, 0.20)";
        ctx.fillRect(x1, Math.min(yEntry, ySl), w, Math.abs(ySl - yEntry));
        ctx.fillStyle = "rgba(38, 166, 154, 0.20)";
        ctx.fillRect(x1, Math.min(yEntry, yTp2), w, Math.abs(yTp2 - yEntry));
        ctx.fillStyle = "rgba(16, 185, 129, 0.10)";
        ctx.fillRect(x1, Math.min(yTp2, yTp3), w, Math.abs(yTp3 - yTp2));

        ctx.strokeStyle = isSelected ? "#facc15" : "#94a3b8";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x1, yEntry);
        ctx.lineTo(x1 + w, yEntry);
        ctx.stroke();

        ctx.strokeStyle = "#ef5350";
        ctx.beginPath();
        ctx.moveTo(x1, ySl);
        ctx.lineTo(x1 + w, ySl);
        ctx.stroke();

        ctx.strokeStyle = "#26a69a";
        ctx.beginPath();
        ctx.moveTo(x1, yTp2);
        ctx.lineTo(x1 + w, yTp2);
        ctx.stroke();

        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x1, yTp3);
        ctx.lineTo(x1 + w, yTp3);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#34d399";
        ctx.fillText(
          `1:3 TP ${tp3.toFixed(symbolInfo.decimals)}`,
          x1 + 5,
          isLong ? yTp3 + 11 : yTp3 - 4
        );
        ctx.fillText(
          `1:2 TP ${tp2.toFixed(symbolInfo.decimals)}`,
          x1 + 5,
          isLong ? yTp2 + 11 : yTp2 - 4
        );
        ctx.fillStyle = "#fca5a5";
        ctx.fillText(
          `SL ${sl.toFixed(symbolInfo.decimals)}`,
          x1 + 5,
          isLong ? ySl - 4 : ySl + 11
        );
        ctx.fillStyle = "#f8fafc";
        ctx.fillText(
          `${isLong ? "LONG" : "SHORT"} @ ${entry.toFixed(symbolInfo.decimals)}`,
          x1 + 5,
          yEntry - 4
        );
        drawHandle(x1, yEntry);
        drawHandle(indexToX(timeToIndex(d.points[1].time)), ySl);
      } else if (d.type === "text" && d.points.length >= 1) {
        const x = indexToX(timeToIndex(d.points[0].time));
        const y = priceToY(d.points[0].price);
        const txt = d.label || "Note";
        ctx.font = "600 11px sans-serif";
        const tw = ctx.measureText(txt).width + 12;
        ctx.fillStyle = "rgba(19, 23, 34, 0.92)";
        ctx.strokeStyle = isSelected ? "#facc15" : "#2962ff";
        ctx.lineWidth = 1;
        ctx.fillRect(x, y - 18, tw, 20);
        ctx.strokeRect(x, y - 18, tw, 20);
        ctx.fillStyle = "#e2e8f0";
        ctx.fillText(txt, x + 6, y - 4);
        drawHandle(x, y);
      }

      ctx.restore();
    };

    for (const d of drawings) {
      if (d.symbol === pane.symbol) renderDrawing(d, false);
    }

    if (
      draftPoints.length === 1 &&
      hoverPos &&
      activeTool !== "cursor" &&
      activeTool !== "text" &&
      activeTool !== "hline"
    ) {
      const hoverPt = getPointFromMouse(hoverPos.x, hoverPos.y);
      renderDrawing(
        {
          id: "draft",
          type: activeTool,
          symbol: pane.symbol,
          points: [draftPoints[0], hoverPt],
          label: activeTool === "rect" ? rectTagPrompt : undefined,
        },
        true
      );
    }

    // 8. Alerts, Pending Limit Orders & Open Paper Positions
    const lastBar = bars[bars.length - 1];
    const currentPrice = lastBar?.close || symbolInfo.basePrice;

    for (const al of alerts) {
      if (!al.active || al.symbol !== pane.symbol) continue;
      const y = priceToY(al.targetPrice);
      if (y < 0 || y > mainHeight) continue;
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotWidth, y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#a855f7";
      ctx.fillRect(plotWidth - 102, y - 9, 100, 16);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px monospace";
      ctx.fillText(`ALERT ${al.targetPrice.toFixed(symbolInfo.decimals)}`, plotWidth - 98, y + 2);
    }

    for (const ord of orders) {
      if (ord.symbol !== pane.symbol) continue;
      const y = priceToY(ord.entryPrice);
      if (y >= 0 && y <= mainHeight) {
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotWidth, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(8, y - 17, 145, 16);
        ctx.fillStyle = "#0b0e11";
        ctx.font = "bold 9px monospace";
        ctx.fillText(
          `LIMIT ${ord.direction} @ ${ord.entryPrice.toFixed(symbolInfo.decimals)}`,
          12,
          y - 6
        );
      }
    }

    for (const pos of positions) {
      if (pos.symbol !== pane.symbol) continue;
      const drawTradeLine = (
        price: number,
        col: string,
        label: string,
        dashed = false
      ) => {
        const y = priceToY(price);
        if (y < 0 || y > mainHeight) return;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.4;
        if (dashed) ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotWidth, y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = "bold 9px monospace";
        const tw = ctx.measureText(label).width + 12;
        ctx.fillStyle = col;
        ctx.fillRect(10, y - 16, tw, 15);
        ctx.fillStyle = "#0b0e11";
        ctx.fillText(label, 15, y - 5);
      };

      const diff =
        pos.direction === "LONG"
          ? currentPrice - pos.entryPrice
          : pos.entryPrice - currentPrice;
      const riskDist = Math.max(1e-9, Math.abs(pos.entryPrice - pos.stopLoss));
      const liveR = diff / riskDist;
      const livePnl = liveR * pos.riskAmount;

      drawTradeLine(
        pos.entryPrice,
        "#38bdf8",
        `${pos.direction} ${pos.units} · ${livePnl >= 0 ? "+" : ""}$${livePnl.toFixed(0)} (${liveR >= 0 ? "+" : ""}${liveR.toFixed(2)}R)`
      );
      drawTradeLine(pos.stopLoss, "#ef5350", `SL ${pos.stopLoss.toFixed(symbolInfo.decimals)}`, true);
      drawTradeLine(pos.takeProfit, "#26a69a", `TP ${pos.takeProfit.toFixed(symbolInfo.decimals)}`, true);
    }

    // 9. Live Price Line
    const liveY = priceToY(currentPrice);
    if (liveY >= 0 && liveY <= mainHeight) {
      const isUp = lastBar ? lastBar.close >= lastBar.open : true;
      ctx.strokeStyle = isUp ? "rgba(38,166,154,0.65)" : "rgba(239,83,80,0.65)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(0, liveY);
      ctx.lineTo(plotWidth, liveY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 10. Bar Replay Scissors Cut Line Preview
    if (isSelectingReplayCut && hoverPos && hoverPos.x <= plotWidth) {
      const idx = Math.max(15, Math.min(bars.length - 1, Math.round(xToIndex(hoverPos.x))));
      const cx = indexToX(idx);
      ctx.fillStyle = "rgba(245, 158, 11, 0.12)";
      ctx.fillRect(cx, 0, plotWidth - cx, mainHeight);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, mainHeight);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(cx - 56, 12, 112, 20);
      ctx.fillStyle = "#0b0e11";
      ctx.font = "bold 10px monospace";
      ctx.fillText("CUT TO REPLAY", cx - 42, 25);
    }

    ctx.restore(); // End main plot clip

    // 11. Sub-Pane Oscillators
    subpaneIndicators.forEach((sub, sIdx) => {
      const topY = mainHeight + sIdx * subpaneHeight;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, topY, plotWidth, subpaneHeight);
      ctx.clip();

      ctx.strokeStyle = "#2a2e39";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, topY + 0.5);
      ctx.lineTo(size.width, topY + 0.5);
      ctx.stroke();

      const pad = 8;
      const innerH = subpaneHeight - pad * 2;

      if (sub.config.type === "VOLUME" && "volume" in sub && sub.volume) {
        let maxVol = 1;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          if ((sub.volume[i] || 0) > maxVol) maxVol = sub.volume[i];
        }
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const b = bars[i];
          if (!b) continue;
          const x = indexToX(i);
          const vh = (b.volume / maxVol) * (subpaneHeight - 16);
          ctx.fillStyle =
            b.close >= b.open
              ? "rgba(38, 166, 154, 0.45)"
              : "rgba(239, 83, 80, 0.45)";
          ctx.fillRect(
            x - candleBodyW / 2,
            topY + subpaneHeight - vh,
            candleBodyW,
            vh
          );
        }
        const curVol = activeBar ? activeBar.volume : 0;
        ctx.fillStyle = "#94a3b8";
        ctx.font = "600 10px monospace";
        ctx.fillText(`VOL ${curVol.toLocaleString()}`, 8, topY + 13);
      } else if (sub.config.type === "RSI" && "values" in sub && sub.values) {
        const y70 = topY + pad + ((100 - 70) / 100) * innerH;
        const y30 = topY + pad + ((100 - 30) / 100) * innerH;
        ctx.fillStyle = "rgba(168, 85, 247, 0.08)";
        ctx.fillRect(0, y70, plotWidth, y30 - y70);

        ctx.strokeStyle = "#334155";
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(0, y70);
        ctx.lineTo(plotWidth, y70);
        ctx.moveTo(0, y30);
        ctx.lineTo(plotWidth, y30);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        let st = false;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const v = sub.values[i];
          if (v !== null && v !== undefined) {
            const x = indexToX(i);
            const y = topY + pad + ((100 - v) / 100) * innerH;
            if (!st) {
              ctx.moveTo(x, y);
              st = true;
            } else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = sub.config.color || "#c084fc";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const idxVal =
          hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < bars.length
            ? sub.values[hoveredIndex]
            : sub.values[bars.length - 1];
        ctx.fillStyle = "#c084fc";
        ctx.font = "600 10px monospace";
        ctx.fillText(
          `RSI (${sub.config.params.period || 14}) ${idxVal !== null && idxVal !== undefined ? idxVal.toFixed(1) : "—"}`,
          8,
          topY + 13
        );
      } else if (sub.config.type === "MACD" && "macd" in sub && sub.macd) {
        const { macd, signal, histogram } = sub.macd;
        let maxAbs = 1e-6;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const m = macd[i],
            s = signal[i],
            h = histogram[i];
          if (m !== null) maxAbs = Math.max(maxAbs, Math.abs(m));
          if (s !== null) maxAbs = Math.max(maxAbs, Math.abs(s));
          if (h !== null) maxAbs = Math.max(maxAbs, Math.abs(h));
        }
        const midY = topY + subpaneHeight / 2;
        const mapM = (v: number) => midY - (v / maxAbs) * (innerH * 0.45);

        ctx.strokeStyle = "#2a2e39";
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(plotWidth, midY);
        ctx.stroke();

        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const h = histogram[i];
          if (h !== null && h !== undefined) {
            const x = indexToX(i);
            const y = mapM(h);
            ctx.fillStyle =
              h >= 0 ? "rgba(38, 166, 154, 0.55)" : "rgba(239, 83, 80, 0.55)";
            ctx.fillRect(
              x - candleBodyW / 2,
              Math.min(midY, y),
              candleBodyW,
              Math.max(1, Math.abs(y - midY))
            );
          }
        }

        const drawM = (arr: (number | null)[], col: string) => {
          ctx.beginPath();
          let st = false;
          for (let i = firstVisIdx; i <= lastVisIdx; i++) {
            const v = arr[i];
            if (v !== null && v !== undefined) {
              const x = indexToX(i);
              const y = mapM(v);
              if (!st) {
                ctx.moveTo(x, y);
                st = true;
              } else ctx.lineTo(x, y);
            }
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.3;
          ctx.stroke();
        };
        drawM(macd, "#38bdf8");
        drawM(signal, "#f59e0b");

        ctx.fillStyle = "#38bdf8";
        ctx.font = "600 10px monospace";
        ctx.fillText(
          `MACD (${sub.config.params.fast || 12},${sub.config.params.slow || 26},${sub.config.params.signal || 9})`,
          8,
          topY + 13
        );
      } else if (sub.config.type === "ATR" && "values" in sub && sub.values) {
        let minA = Infinity,
          maxA = -Infinity;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const v = sub.values[i];
          if (v !== null && v !== undefined) {
            minA = Math.min(minA, v);
            maxA = Math.max(maxA, v);
          }
        }
        const spanA = Math.max(1e-8, maxA - minA);
        ctx.beginPath();
        let st = false;
        for (let i = firstVisIdx; i <= lastVisIdx; i++) {
          const v = sub.values[i];
          if (v !== null && v !== undefined) {
            const x = indexToX(i);
            const y = topY + pad + innerH - ((v - minA) / spanA) * innerH;
            if (!st) {
              ctx.moveTo(x, y);
              st = true;
            } else ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = sub.config.color || "#f59e0b";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        const idxVal =
          hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < bars.length
            ? sub.values[hoveredIndex]
            : sub.values[bars.length - 1];
        ctx.fillStyle = "#f59e0b";
        ctx.font = "600 10px monospace";
        ctx.fillText(
          `ATR (${sub.config.params.period || 14}) ${idxVal !== null && idxVal !== undefined ? idxVal.toFixed(symbolInfo.decimals) : "—"}`,
          8,
          topY + 13
        );
      }
      ctx.restore();
    });

    // 12. Right Price Axis (#131722 interactive price scale)
    ctx.fillStyle = "#131722";
    ctx.fillRect(plotWidth, 0, PRICE_AXIS_WIDTH, size.height);
    if (hoverZone === "price") {
      ctx.fillStyle = "rgba(41, 98, 255, 0.06)";
      ctx.fillRect(plotWidth, 0, PRICE_AXIS_WIDTH, mainHeight);
    }
    ctx.strokeStyle = "#2a2e39";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotWidth + 0.5, 0);
    ctx.lineTo(plotWidth + 0.5, size.height);
    ctx.stroke();

    ctx.fillStyle = "#94a3b8";
    ctx.font = "500 10px monospace";
    for (let i = 0; i <= priceSteps; i++) {
      const p = minPrice + priceStepVal * i;
      const y = priceToY(p);
      if (y > 10 && y < mainHeight - 6) {
        ctx.fillText(p.toFixed(symbolInfo.decimals), plotWidth + 8, y + 3);
      }
    }

    // Subpane axis labels
    subpaneIndicators.forEach((sub, sIdx) => {
      const topY = mainHeight + sIdx * subpaneHeight;
      ctx.fillStyle = "#64748b";
      ctx.font = "500 9px monospace";
      if (sub.config.type === "RSI") {
        ctx.fillText("70", plotWidth + 10, topY + 20);
        ctx.fillText("30", plotWidth + 10, topY + subpaneHeight - 12);
      }
    });

    // Current Price Badge + Candle Close Countdown Timer on Price Axis
    if (liveY >= 0 && liveY <= mainHeight) {
      const isUp = lastBar ? lastBar.close >= lastBar.open : true;
      const tagCol = isUp ? "#26a69a" : "#ef5350";
      const remainingSec = lastBar
        ? Math.max(0, lastBar.time + stepSec - nowSec)
        : 0;
      const showCountdown = !isReplayActive && lastBar && remainingSec >= 0;

      ctx.fillStyle = tagCol;
      ctx.fillRect(
        plotWidth + 1,
        liveY - 9,
        PRICE_AXIS_WIDTH - 2,
        showCountdown ? 30 : 18
      );
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px monospace";
      ctx.fillText(
        currentPrice.toFixed(symbolInfo.decimals),
        plotWidth + 7,
        liveY + 3
      );
      if (showCountdown) {
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "600 9px monospace";
        ctx.fillText(formatCountdown(remainingSec), plotWidth + 7, liveY + 16);
      }
    }

    // 13. Bottom Time Axis (#131722)
    ctx.fillStyle = "#131722";
    ctx.fillRect(0, totalPlotHeight, plotWidth, TIME_AXIS_HEIGHT);
    ctx.strokeStyle = "#2a2e39";
    ctx.beginPath();
    ctx.moveTo(0, totalPlotHeight + 0.5);
    ctx.lineTo(size.width, totalPlotHeight + 0.5);
    ctx.stroke();

    ctx.textAlign = "center";
    for (const tk of timeTicks) {
      const x = indexToX(tk.index);
      ctx.fillStyle = tk.isMajor ? "#e2e8f0" : "#94a3b8";
      ctx.font = tk.isMajor ? "bold 10px monospace" : "500 10px monospace";
      ctx.fillText(tk.label, x, totalPlotHeight + 17);
    }
    ctx.textAlign = "left";

    // 14. Crosshair
    const chX =
      hoverPos && hoverPos.x <= plotWidth
        ? hoverPos.x
        : syncedCrosshairTime !== null
        ? indexToX(timeToIndex(syncedCrosshairTime))
        : null;
    const chY = hoverPos && hoverPos.y <= totalPlotHeight ? hoverPos.y : null;

    if (chX !== null && chX >= 0 && chX <= plotWidth && !isSelectingReplayCut) {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.48)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(Math.round(chX) + 0.5, 0);
      ctx.lineTo(Math.round(chX) + 0.5, totalPlotHeight);
      if (chY !== null) {
        ctx.moveTo(0, Math.round(chY) + 0.5);
        ctx.lineTo(plotWidth, Math.round(chY) + 0.5);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Price tag on Y-axis
      if (chY !== null && chY <= mainHeight) {
        const hoverPrice = yToPrice(chY);
        ctx.fillStyle = "#334155";
        ctx.fillRect(plotWidth + 1, chY - 9, PRICE_AXIS_WIDTH - 2, 18);
        ctx.fillStyle = "#f8fafc";
        ctx.font = "600 10px monospace";
        ctx.fillText(
          hoverPrice.toFixed(symbolInfo.decimals),
          plotWidth + 7,
          chY + 3
        );
      }

      // Full TradingView timestamp tag on X-axis
      const tSec = indexToTime(Math.round(xToIndex(chX)));
      const tLabel = formatCrosshairTimestamp(tSec, pane.timeframe, timezone);
      ctx.font = "600 10px monospace";
      const tW = Math.max(96, ctx.measureText(tLabel).width + 14);
      const tX = Math.max(0, Math.min(plotWidth - tW, chX - tW / 2));
      ctx.fillStyle = "#334155";
      ctx.fillRect(tX, totalPlotHeight + 1, tW, TIME_AXIS_HEIGHT - 2);
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(tLabel, tX + tW / 2, totalPlotHeight + 17);
      ctx.textAlign = "left";
    }
  }, [
    size,
    bars,
    pane,
    visibleCount,
    scrollOffset,
    minPrice,
    maxPrice,
    mainHeight,
    plotWidth,
    totalPlotHeight,
    subpaneHeight,
    overlayIndicators,
    subpaneIndicators,
    drawings,
    draftPoints,
    selectedDrawingId,
    hoverPos,
    hoverZone,
    syncedCrosshairTime,
    activeTool,
    positions,
    orders,
    alerts,
    strategySignals,
    showStrategySignals,
    isSelectingReplayCut,
    isReplayActive,
    symbolInfo,
    activeBar,
    hoveredIndex,
    indexToX,
    xToIndex,
    priceToY,
    yToPrice,
    timeToIndex,
    indexToTime,
    startFloatIndex,
    endFloatIndex,
    getPointFromMouse,
    rectTagPrompt,
    timeTicks,
    timezone,
    stepSec,
    nowSec,
  ]);

  // Hit test drawing handles & bounding boxes
  const hitTestHandle = useCallback(
    (x: number, y: number): { drawingId: string; pointIndex: number } | null => {
      if (!selectedDrawingId) return null;
      const d = drawings.find((dr) => dr.id === selectedDrawingId);
      if (!d) return null;
      for (let i = 0; i < d.points.length; i++) {
        const px = indexToX(timeToIndex(d.points[i].time));
        const py = priceToY(d.points[i].price);
        if (Math.hypot(px - x, py - y) <= 10) {
          return { drawingId: d.id, pointIndex: i };
        }
      }
      return null;
    },
    [selectedDrawingId, drawings, indexToX, timeToIndex, priceToY]
  );

  const hitTestDrawing = useCallback(
    (x: number, y: number): ChartDrawing | null => {
      const symDrawings = drawings.filter((d) => d.symbol === pane.symbol);
      for (let i = symDrawings.length - 1; i >= 0; i--) {
        const d = symDrawings[i];
        if (d.type === "hline" && d.points[0]) {
          if (Math.abs(priceToY(d.points[0].price) - y) < 8) return d;
        } else if (d.type === "text" && d.points[0]) {
          const dx = indexToX(timeToIndex(d.points[0].time));
          const dy = priceToY(d.points[0].price);
          if (x >= dx - 5 && x <= dx + 120 && y >= dy - 22 && y <= dy + 6) return d;
        } else if (d.points.length >= 2) {
          const x1 = indexToX(timeToIndex(d.points[0].time));
          const y1 = priceToY(d.points[0].price);
          const x2 = indexToX(timeToIndex(d.points[1].time));
          const y2 = priceToY(d.points[1].price);
          const minX = Math.min(x1, x2) - 8;
          const maxX = Math.max(x1, x2) + 8;
          const minY = Math.min(y1, y2) - 8;
          const maxY = Math.max(y1, y2) + 8;
          if (x >= minX && x <= maxX && y >= minY && y <= maxY) return d;
        }
      }
      return null;
    },
    [drawings, pane.symbol, priceToY, indexToX, timeToIndex]
  );

  // Mouse handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    onActivate();
    setQuickPriceMenu(null);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 1. Right Price Axis Drag -> Vertical Price Scaling
    if (x > plotWidth && y <= mainHeight) {
      setPriceScaleMode("manual");
      setManualPriceRange({ min: minPrice, max: maxPrice });
      dragModeRef.current = {
        type: "price_scale",
        startY: y,
        startMin: minPrice,
        startMax: maxPrice,
      };
      setIsInteracting(true);
      return;
    }

    // 2. Bottom Time Axis Drag -> Horizontal Time Scaling
    if (y > totalPlotHeight && x <= plotWidth) {
      dragModeRef.current = {
        type: "time_scale",
        startX: x,
        startVisible: visibleCount,
      };
      setIsInteracting(true);
      return;
    }

    if (isSelectingReplayCut && x <= plotWidth) {
      const idx = Math.max(15, Math.min(bars.length - 1, Math.round(xToIndex(x))));
      onSelectReplayCutIndex(idx);
      return;
    }

    if (x > plotWidth || y > mainHeight) return;

    if (activeTool === "cursor") {
      const handleHit = hitTestHandle(x, y);
      if (handleHit) {
        dragModeRef.current = { type: "drawing_handle", ...handleHit };
        setIsInteracting(true);
        return;
      }

      const hit = hitTestDrawing(x, y);
      setSelectedDrawingId(hit ? hit.id : null);
      dragModeRef.current = {
        type: "pan",
        startX: x,
        startY: y,
        startOffset: scrollOffset,
        startMin: minPrice,
        startMax: maxPrice,
      };
      setIsInteracting(true);
      return;
    }

    const pt = getPointFromMouse(x, y);

    if (activeTool === "hline") {
      onAddDrawing({
        id: `drw-${Date.now()}`,
        type: "hline",
        symbol: pane.symbol,
        points: [pt],
        color: "#f59e0b",
        label: "KEY LVL",
      });
      onToolComplete();
      return;
    }

    if (activeTool === "text") {
      setPendingTextPoint({ point: pt, x, y });
      setTextInput("");
      return;
    }

    if (draftPoints.length === 0) {
      setDraftPoints([pt]);
    } else {
      onAddDrawing({
        id: `drw-${Date.now()}`,
        type: activeTool,
        symbol: pane.symbol,
        points: [draftPoints[0], pt],
        label: activeTool === "rect" ? rectTagPrompt : undefined,
      });
      setDraftPoints([]);
      onToolComplete();
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setHoverPos({ x, y });

    if (x > plotWidth && y <= mainHeight) setHoverZone("price");
    else if (y > totalPlotHeight) setHoverZone("time");
    else if (y > mainHeight) setHoverZone("subpane");
    else setHoverZone("plot");

    if (x <= plotWidth) {
      const idx = Math.round(xToIndex(x));
      onCrosshairTimeChange(indexToTime(idx));
    } else {
      onCrosshairTimeChange(null);
    }

    const drag = dragModeRef.current;
    if (!drag) return;

    if (drag.type === "price_scale") {
      const dy = y - drag.startY;
      const factor = Math.max(0.2, Math.min(5.0, Math.exp(dy * 0.008)));
      const mid = (drag.startMin + drag.startMax) / 2;
      const halfSpan = ((drag.startMax - drag.startMin) / 2) * factor;
      setManualPriceRange({ min: mid - halfSpan, max: mid + halfSpan });
      return;
    }

    if (drag.type === "time_scale") {
      const dx = x - drag.startX;
      const factor = Math.max(0.25, Math.min(4.0, Math.exp(-dx * 0.007)));
      setVisibleCount(
        Math.max(15, Math.min(310, Math.round(drag.startVisible * factor)))
      );
      return;
    }

    if (drag.type === "drawing_handle" && onUpdateDrawing) {
      const drw = drawings.find((d) => d.id === drag.drawingId);
      if (drw) {
        const pt = getPointFromMouse(Math.min(plotWidth, Math.max(0, x)), y);
        const nextPts = drw.points.map((p, idx) =>
          idx === drag.pointIndex ? pt : p
        );
        onUpdateDrawing({ ...drw, points: nextPts });
      }
      return;
    }

    if (drag.type === "pan") {
      const dx = x - drag.startX;
      const barsMoved = (dx / plotWidth) * visibleCount;
      const maxOffset = Math.max(0, bars.length - 12);
      const nextOffset = Math.max(
        -40,
        Math.min(maxOffset, drag.startOffset + barsMoved)
      );
      setScrollOffset(nextOffset);

      if (priceScaleMode === "manual") {
        const dy = y - drag.startY;
        const span = drag.startMax - drag.startMin;
        const priceShift = (dy / mainHeight) * span;
        setManualPriceRange({
          min: drag.startMin + priceShift,
          max: drag.startMax + priceShift,
        });
      }
    }
  };

  const handleMouseUp = () => {
    dragModeRef.current = null;
    setIsInteracting(false);
  };

  const handleMouseLeave = () => {
    setHoverPos(null);
    dragModeRef.current = null;
    setIsInteracting(false);
    onCrosshairTimeChange(null);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x > plotWidth || y > totalPlotHeight) {
      setPriceScaleMode("auto");
      setManualPriceRange(null);
      if (y > totalPlotHeight) {
        setVisibleCount(90);
        setScrollOffset(-6);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;

    // 1. Wheel over right price axis -> zoom price scale vertically
    if (x > plotWidth) {
      const factor = e.deltaY > 0 ? 1.12 : 0.89;
      const mid = (minPrice + maxPrice) / 2;
      const halfSpan = ((maxPrice - minPrice) / 2) * factor;
      setPriceScaleMode("manual");
      setManualPriceRange({ min: mid - halfSpan, max: mid + halfSpan });
      return;
    }

    // 2. Horizontal trackpad swipe -> pan left/right
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const barsMoved = (e.deltaX / plotWidth) * visibleCount * 0.9;
      const maxOffset = Math.max(0, bars.length - 12);
      setScrollOffset((prev) =>
        Math.max(-40, Math.min(maxOffset, prev - barsMoved))
      );
      return;
    }

    // 3. Cursor-anchored horizontal zoom
    const cursorRatio = Math.max(0, Math.min(1, x / plotWidth));
    const factor = e.deltaY > 0 ? 1.12 : 0.89;
    const nextVisible = Math.max(15, Math.min(310, Math.round(visibleCount * factor)));
    const deltaBars = nextVisible - visibleCount;
    const maxOffset = Math.max(0, bars.length - 12);

    setVisibleCount(nextVisible);
    setScrollOffset((prev) =>
      Math.max(-40, Math.min(maxOffset, prev - deltaBars * (1 - cursorRatio)))
    );
  };

  const handleResetView = (e: React.MouseEvent) => {
    e.stopPropagation();
    setVisibleCount(90);
    setScrollOffset(-6);
    setPriceScaleMode("auto");
    setManualPriceRange(null);
  };

  const handleConfirmText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingTextPoint) return;
    if (textInput.trim()) {
      onAddDrawing({
        id: `drw-${Date.now()}`,
        type: "text",
        symbol: pane.symbol,
        points: [pendingTextPoint.point],
        label: textInput.trim(),
      });
    }
    setPendingTextPoint(null);
    setTextInput("");
    onToolComplete();
  };

  const ohlcChange = activeBar ? activeBar.close - activeBar.open : 0;
  const ohlcPct =
    activeBar && activeBar.open !== 0 ? (ohlcChange / activeBar.open) * 100 : 0;
  const isBullBar = ohlcChange >= 0;

  const hoverPriceValue =
    hoverPos && hoverPos.y <= mainHeight
      ? Number(yToPrice(hoverPos.y).toFixed(symbolInfo.decimals))
      : null;

  const cursorClass = isSelectingReplayCut
    ? "cursor-col-resize"
    : hoverZone === "price"
    ? "cursor-ns-resize"
    : hoverZone === "time"
    ? "cursor-ew-resize"
    : isInteracting
    ? "cursor-grabbing"
    : "cursor-crosshair";

  return (
    <div
      ref={containerRef}
      onClick={onActivate}
      className={`relative w-full h-full overflow-hidden select-none bg-[#0b0e11] transition-colors ${
        isActive ? "ring-1 ring-inset ring-[#2962ff]" : "border border-[#2a2e39]"
      }`}
    >
      {/* Loading state when candles haven't loaded yet */}
      {bars.length === 0 && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0b0e11]/90 text-xs font-mono text-slate-400 gap-2">
          <div className="w-5 h-5 border-2 border-[#2962ff] border-t-transparent rounded-full animate-spin" />
          <span>Loading {pane.symbol} ({pane.timeframe}) market data...</span>
        </div>
      )}

      {/* Top-Left Live OHLCV & Indicator Legend */}
      <div className="pointer-events-none absolute top-2 left-2.5 z-10 flex flex-col gap-1 max-w-[calc(100%-96px)]">
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums bg-[#0b0e11]/85 backdrop-blur-xs px-2 py-0.5 rounded border border-[#2a2e39]/70">
          <span className="font-bold text-slate-100">{pane.symbol}</span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300 font-semibold">{pane.timeframe}</span>
          {isReplayActive && (
            <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
              REPLAY
            </span>
          )}
          {activeBar && (
            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <span className="text-slate-400">
                O{" "}
                <span className={isBullBar ? "text-[#26a69a]" : "text-[#ef5350]"}>
                  {activeBar.open.toFixed(symbolInfo.decimals)}
                </span>
              </span>
              <span className="text-slate-400">
                H{" "}
                <span className={isBullBar ? "text-[#26a69a]" : "text-[#ef5350]"}>
                  {activeBar.high.toFixed(symbolInfo.decimals)}
                </span>
              </span>
              <span className="text-slate-400">
                L{" "}
                <span className={isBullBar ? "text-[#26a69a]" : "text-[#ef5350]"}>
                  {activeBar.low.toFixed(symbolInfo.decimals)}
                </span>
              </span>
              <span className="text-slate-400">
                C{" "}
                <span className={isBullBar ? "text-[#26a69a]" : "text-[#ef5350]"}>
                  {activeBar.close.toFixed(symbolInfo.decimals)}
                </span>
              </span>
              <span className={isBullBar ? "text-[#26a69a]" : "text-[#ef5350]"}>
                {ohlcChange >= 0 ? "+" : ""}
                {ohlcChange.toFixed(symbolInfo.decimals)} ({ohlcPct >= 0 ? "+" : ""}
                {ohlcPct.toFixed(2)}%)
              </span>
            </div>
          )}
        </div>

        {overlayIndicators.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums px-1">
            {overlayIndicators.map((ind) => {
              let valText = "";
              const idx =
                hoveredIndex !== null &&
                hoveredIndex >= 0 &&
                hoveredIndex < bars.length
                  ? hoveredIndex
                  : bars.length - 1;
              if (
                "values" in ind &&
                ind.values &&
                ind.values[idx] !== null &&
                ind.values[idx] !== undefined
              ) {
                valText = (ind.values[idx] as number).toFixed(symbolInfo.decimals);
              }
              return (
                <span key={ind.config.id} style={{ color: ind.config.color }}>
                  {ind.config.label}
                  {valText ? ` ${valText}` : ""}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Hover "+" Quick Action Button next to Price Axis (like TradingView) */}
      {hoverPos &&
        hoverPriceValue !== null &&
        hoverPos.y > 16 &&
        hoverPos.y < mainHeight - 16 &&
        !isInteracting &&
        !isSelectingReplayCut && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setQuickPriceMenu({ price: hoverPriceValue, y: hoverPos.y });
            }}
            style={{ top: hoverPos.y - 9, right: PRICE_AXIS_WIDTH + 3 }}
            title={`Quick action at ${hoverPriceValue.toFixed(symbolInfo.decimals)}`}
            className="absolute z-20 w-[18px] h-[18px] rounded bg-[#2962ff] hover:bg-blue-500 text-white flex items-center justify-center shadow cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        )}

      {/* Quick Price Menu (+ button popover) */}
      {quickPriceMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            top: Math.max(12, Math.min(mainHeight - 95, quickPriceMenu.y - 20)),
            right: PRICE_AXIS_WIDTH + 24,
          }}
          className="absolute z-30 w-52 bg-[#131722] border border-[#2a2e39] rounded shadow-2xl py-1 text-xs"
        >
          <div className="px-3 py-1 border-b border-[#2a2e39] font-mono text-[10px] text-slate-400 flex items-center justify-between">
            <span>@ {quickPriceMenu.price.toFixed(symbolInfo.decimals)}</span>
            <button
              type="button"
              onClick={() => setQuickPriceMenu(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          {onQuickCreateAlert && (
            <button
              type="button"
              onClick={() => {
                onQuickCreateAlert(quickPriceMenu.price);
                setQuickPriceMenu(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-[#1e222d] text-slate-200 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5 text-purple-400" />
              <span>Add Alert @ {quickPriceMenu.price.toFixed(symbolInfo.decimals)}</span>
            </button>
          )}
          {onQuickLimitPrice && (
            <button
              type="button"
              onClick={() => {
                onQuickLimitPrice(quickPriceMenu.price);
                setQuickPriceMenu(null);
              }}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-[#1e222d] text-slate-200 cursor-pointer"
            >
              <TrendingUp className="w-3.5 h-3.5 text-[#26a69a]" />
              <span>Trade Limit @ {quickPriceMenu.price.toFixed(symbolInfo.decimals)}</span>
            </button>
          )}
        </div>
      )}

      {/* Rectangle Zone Label Selector */}
      {isActive && activeTool === "rect" && (
        <div className="absolute top-2 right-24 z-20 flex items-center gap-1 bg-[#131722] border border-[#2a2e39] rounded px-1.5 py-0.5 text-[10px] font-mono">
          <span className="text-slate-400">Zone:</span>
          {(["FVG", "OB", "LIQ"] as const).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setRectTagPrompt(tag);
              }}
              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                rectTagPrompt === tag
                  ? "bg-purple-600 text-white font-bold"
                  : "text-slate-300 hover:bg-[#1e222d]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Selected Drawing Delete Action */}
      {selectedDrawingId && (
        <div className="absolute bottom-8 left-3 z-20 flex items-center gap-1.5 bg-[#131722] border border-[#2a2e39] rounded px-2 py-1 text-xs shadow-lg">
          <span className="text-[11px] text-slate-300 font-mono">
            Drawing selected (drag nodes to adjust)
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteDrawing(selectedDrawingId);
              setSelectedDrawingId(null);
            }}
            className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 cursor-pointer text-[11px]"
          >
            <Trash2 className="w-3 h-3" /> Delete
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedDrawingId(null);
            }}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Replay Selection Banner */}
      {isSelectingReplayCut && (
        <div className="pointer-events-none absolute top-11 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-amber-500 text-slate-950 font-bold text-xs px-3 py-1 rounded shadow-lg">
          <Scissors className="w-3.5 h-3.5" />
          <span>Click any candle on chart to cut future price action</span>
        </div>
      )}

      {/* Text Annotation Inline Popover */}
      {pendingTextPoint && (
        <form
          onSubmit={handleConfirmText}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: Math.min(size.width - 210, Math.max(10, pendingTextPoint.x)),
            top: Math.min(size.height - 60, Math.max(10, pendingTextPoint.y)),
          }}
          className="absolute z-30 flex items-center gap-1 bg-[#131722] border border-[#2962ff] rounded p-1 shadow-xl"
        >
          <input
            autoFocus
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder="Chart note (e.g. BSL Sweep)"
            className="bg-[#0b0e11] text-slate-100 text-xs px-2 py-1 rounded border border-[#2a2e39] focus:outline-hidden w-40"
          />
          <button
            type="submit"
            className="px-2 py-1 bg-[#2962ff] text-white text-xs font-semibold rounded cursor-pointer"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setPendingTextPoint(null)}
            className="p-1 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* Bottom-Right Timezone + Auto Scale + Reset Controls (just like TradingView) */}
      <div className="absolute bottom-7 right-[84px] z-10 flex items-center gap-1">
        {priceScaleMode === "manual" && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPriceScaleMode("auto");
              setManualPriceRange(null);
            }}
            className="px-1.5 py-0.5 rounded bg-[#2962ff] text-white text-[10px] font-mono font-bold cursor-pointer"
            title="Re-enable Auto Price Scale"
          >
            Auto
          </button>
        )}
        <button
          type="button"
          onClick={handleResetView}
          title="Reset chart zoom & fit candles"
          className="p-1.5 rounded bg-[#131722]/90 border border-[#2a2e39] text-slate-400 hover:text-white hover:border-slate-500 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom-Right Corner Timezone Button inside Price/Time Intersection */}
      {onToggleTimezone && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleTimezone();
          }}
          style={{ width: PRICE_AXIS_WIDTH - 4, height: TIME_AXIS_HEIGHT - 2 }}
          title="Switch Chart Timezone (Local / NY EST / UTC)"
          className="absolute bottom-[1px] right-[2px] z-10 flex items-center justify-center bg-[#131722] hover:bg-[#1e222d] text-[10px] font-mono font-semibold text-slate-300 cursor-pointer"
        >
          {timezone === "local" ? "LOCAL" : timezone === "ny" ? "EST" : "UTC"}
        </button>
      )}

      {/* Main High-DPI Canvas */}
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onDoubleClick={handleDoubleClick}
        onWheel={handleWheel}
        style={{ width: size.width, height: size.height }}
        className={`block ${cursorClass}`}
      />
    </div>
  );
};
