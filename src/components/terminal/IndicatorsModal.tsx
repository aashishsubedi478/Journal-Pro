import React, { useState } from "react";
import { IndicatorConfig, IndicatorType } from "../../types/terminal";
import { Eye, EyeOff, Plus, Trash2, X } from "lucide-react";

interface IndicatorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeIndicators: IndicatorConfig[];
  onAddIndicator: (ind: IndicatorConfig) => void;
  onUpdateIndicator: (id: string, updates: Partial<IndicatorConfig>) => void;
  onRemoveIndicator: (id: string) => void;
}

const INDICATOR_CATALOG: {
  type: IndicatorType;
  name: string;
  desc: string;
  pane: "overlay" | "subpane";
  defaultColor: string;
  presets?: { label: string; period?: number; color?: string }[];
}[] = [
  {
    type: "EMA",
    name: "Exponential Moving Average (EMA)",
    desc: "Trend-following weighted moving average (stack any periods: 9, 20, 50, 200)",
    pane: "overlay",
    defaultColor: "#38bdf8",
    presets: [
      { label: "EMA 9", period: 9, color: "#38bdf8" },
      { label: "EMA 20", period: 20, color: "#f59e0b" },
      { label: "EMA 50", period: 50, color: "#a855f7" },
      { label: "EMA 200", period: 200, color: "#ec4899" },
    ],
  },
  {
    type: "SMA",
    name: "Simple Moving Average (SMA)",
    desc: "Classic arithmetic moving average overlay",
    pane: "overlay",
    defaultColor: "#22c55e",
  },
  {
    type: "BB",
    name: "Bollinger Bands",
    desc: "20-period SMA with upper/lower volatility standard deviation envelope",
    pane: "overlay",
    defaultColor: "#2962ff",
  },
  {
    type: "VWAP",
    name: "Session VWAP",
    desc: "Daily volume-weighted average price reset at UTC midnight",
    pane: "overlay",
    defaultColor: "#e879f9",
  },
  {
    type: "SESSIONS",
    name: "Session High / Low Killzones",
    desc: "Asian, London & New York killzone range boxes on chart",
    pane: "overlay",
    defaultColor: "#fbbf24",
  },
  {
    type: "VOLUME",
    name: "Volume Histogram",
    desc: "Bullish/bearish volume bars in sub-pane",
    pane: "subpane",
    defaultColor: "#26a69a",
  },
  {
    type: "RSI",
    name: "Relative Strength Index (RSI)",
    desc: "Momentum oscillator (0–100) with 70/30 overbought/oversold zones",
    pane: "subpane",
    defaultColor: "#c084fc",
  },
  {
    type: "MACD",
    name: "MACD (12, 26, 9)",
    desc: "Moving average convergence divergence with histogram",
    pane: "subpane",
    defaultColor: "#38bdf8",
  },
  {
    type: "ATR",
    name: "Average True Range (ATR)",
    desc: "Volatility measurement oscillator for stop placement",
    pane: "subpane",
    defaultColor: "#f59e0b",
  },
];

export const IndicatorsModal: React.FC<IndicatorsModalProps> = ({
  isOpen,
  onClose,
  activeIndicators,
  onAddIndicator,
  onUpdateIndicator,
  onRemoveIndicator,
}) => {
  const [search, setSearch] = useState("");
  const [customPeriod, setCustomPeriod] = useState<number>(21);

  if (!isOpen) return null;

  const filtered = INDICATOR_CATALOG.filter(
    (item) =>
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.type.toLowerCase().includes(search.toLowerCase())
  );

  const handleAdd = (
    type: IndicatorType,
    pane: "overlay" | "subpane",
    color: string,
    periodOverride?: number
  ) => {
    const id = `ind-${type.toLowerCase()}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const period = periodOverride ?? (type === "SMA" ? 50 : type === "BB" ? 20 : 14);

    let label = type as string;
    if (type === "EMA" || type === "SMA" || type === "RSI" || type === "ATR") {
      label = `${type} ${period}`;
    } else if (type === "BB") {
      label = `BB (${period}, 2)`;
    } else if (type === "MACD") {
      label = "MACD (12, 26, 9)";
    } else if (type === "SESSIONS") {
      label = "Killzones (Asia/LDN/NY)";
    }

    onAddIndicator({
      id,
      type,
      label,
      pane,
      visible: true,
      color,
      secondaryColor: type === "BB" ? "#f59e0b" : undefined,
      params:
        type === "BB"
          ? { period: 20, stdDev: 2 }
          : type === "MACD"
          ? { fast: 12, slow: 26, signal: 9 }
          : type === "SESSIONS"
          ? { asian: true, london: true, ny: true }
          : { period },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[#131722] border border-[#2a2e39] rounded-lg shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[85vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2e39]">
          <div>
            <h3 className="text-sm font-bold text-white">
              Indicators, Overlays & Oscillators
            </h3>
            <p className="text-[11px] text-slate-400">
              Stack unlimited overlays and sub-pane oscillators on the active chart
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#1e222d] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0">
          {/* Left: Catalog */}
          <div className="md:col-span-7 border-b md:border-b-0 md:border-r border-[#2a2e39] flex flex-col min-h-0">
            <div className="p-3 border-b border-[#2a2e39] flex items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search EMA, Bollinger, VWAP, RSI, MACD, Sessions..."
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-3 py-1.5 text-xs text-slate-100 focus:outline-hidden focus:border-[#2962ff]"
              />
            </div>

            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {filtered.map((item) => (
                <div
                  key={item.type}
                  className="p-2.5 rounded bg-[#0b0e11] border border-[#2a2e39] hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                    {!item.presets && (
                      <button
                        type="button"
                        onClick={() =>
                          handleAdd(
                            item.type,
                            item.pane,
                            item.defaultColor,
                            item.type === "SMA" ? customPeriod : undefined
                          )
                        }
                        className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded bg-[#2962ff] hover:bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    )}
                  </div>

                  {item.presets && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-[#1e222d]">
                      {item.presets.map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() =>
                            handleAdd(
                              item.type,
                              item.pane,
                              p.color || item.defaultColor,
                              p.period
                            )
                          }
                          className="flex items-center gap-1 px-2 py-1 rounded bg-[#1e222d] hover:bg-[#2a2e39] text-[11px] font-mono text-slate-200 cursor-pointer"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          <span>+{p.label}</span>
                        </button>
                      ))}
                      <div className="flex items-center gap-1 ml-auto">
                        <input
                          type="number"
                          min={2}
                          max={500}
                          value={customPeriod}
                          onChange={(e) =>
                            setCustomPeriod(Math.max(2, Number(e.target.value) || 9))
                          }
                          className="w-14 bg-[#131722] border border-[#2a2e39] rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            handleAdd(item.type, item.pane, "#38bdf8", customPeriod)
                          }
                          className="px-2 py-0.5 rounded bg-[#2962ff] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Custom
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right: Active Stacked Indicators */}
          <div className="md:col-span-5 flex flex-col min-h-0 bg-[#0b0e11]/40">
            <div className="px-3 py-2.5 border-b border-[#2a2e39] flex items-center justify-between">
              <span className="text-xs font-bold text-slate-200">
                Active on Chart ({activeIndicators.length})
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Overlay & Sub-Panes
              </span>
            </div>

            <div className="overflow-y-auto p-3 space-y-2 flex-1">
              {activeIndicators.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500">
                  No active indicators. Click an indicator on the left to add it.
                </div>
              ) : (
                activeIndicators.map((ind) => (
                  <div
                    key={ind.id}
                    className="p-2.5 rounded bg-[#131722] border border-[#2a2e39] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="color"
                          value={ind.color}
                          onChange={(e) =>
                            onUpdateIndicator(ind.id, { color: e.target.value })
                          }
                          className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer shrink-0"
                          title="Indicator color"
                        />
                        <span className="text-xs font-mono font-semibold text-slate-100 truncate">
                          {ind.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateIndicator(ind.id, { visible: !ind.visible })
                          }
                          className="p-1 rounded hover:bg-[#1e222d] text-slate-400 hover:text-white cursor-pointer"
                          title={ind.visible ? "Hide" : "Show"}
                        >
                          {ind.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveIndicator(ind.id)}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Remove"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Parameter controls */}
                    {(ind.type === "EMA" ||
                      ind.type === "SMA" ||
                      ind.type === "RSI" ||
                      ind.type === "ATR") && (
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-slate-400">Length:</span>
                        <input
                          type="number"
                          min={2}
                          max={500}
                          value={ind.params.period || 14}
                          onChange={(e) => {
                            const val = Math.max(2, Number(e.target.value) || 14);
                            onUpdateIndicator(ind.id, {
                              label: `${ind.type} ${val}`,
                              params: { ...ind.params, period: val },
                            });
                          }}
                          className="w-16 bg-[#0b0e11] border border-[#2a2e39] rounded px-2 py-0.5 text-slate-100 text-right"
                        />
                      </div>
                    )}

                    {ind.type === "BB" && (
                      <div className="flex items-center gap-2 text-[11px] font-mono">
                        <label className="text-slate-400">Len</label>
                        <input
                          type="number"
                          min={5}
                          max={200}
                          value={ind.params.period || 20}
                          onChange={(e) => {
                            const val = Math.max(5, Number(e.target.value) || 20);
                            onUpdateIndicator(ind.id, {
                              label: `BB (${val}, ${ind.params.stdDev || 2})`,
                              params: { ...ind.params, period: val },
                            });
                          }}
                          className="w-14 bg-[#0b0e11] border border-[#2a2e39] rounded px-1.5 py-0.5 text-slate-100"
                        />
                        <label className="text-slate-400">StdDev</label>
                        <input
                          type="number"
                          step={0.5}
                          min={0.5}
                          max={5}
                          value={ind.params.stdDev || 2}
                          onChange={(e) => {
                            const sd = Math.max(0.5, Number(e.target.value) || 2);
                            onUpdateIndicator(ind.id, {
                              label: `BB (${ind.params.period || 20}, ${sd})`,
                              params: { ...ind.params, stdDev: sd },
                            });
                          }}
                          className="w-14 bg-[#0b0e11] border border-[#2a2e39] rounded px-1.5 py-0.5 text-slate-100"
                        />
                      </div>
                    )}

                    {ind.type === "SESSIONS" && (
                      <div className="flex items-center gap-3 text-[11px]">
                        {(["asian", "london", "ny"] as const).map((sess) => (
                          <label
                            key={sess}
                            className="flex items-center gap-1 text-slate-300 cursor-pointer capitalize"
                          >
                            <input
                              type="checkbox"
                              checked={ind.params[sess] !== false}
                              onChange={(e) =>
                                onUpdateIndicator(ind.id, {
                                  params: { ...ind.params, [sess]: e.target.checked },
                                })
                              }
                            />
                            <span>{sess === "ny" ? "NY" : sess}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
