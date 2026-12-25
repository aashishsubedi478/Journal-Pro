import React from "react";
import { Strategy, Trade } from "../types";
import {
  BookMarked,
  Plus,
  Target,
  CheckCircle2,
  Trash2,
  Edit3,
  TrendingUp,
  Award,
  Layers,
} from "lucide-react";

interface StrategiesViewProps {
  strategies: Strategy[];
  trades: Trade[];
  onOpenStrategyModal: (strategy?: Strategy) => void;
  onDeleteStrategy: (id: string) => void;
  theme: "dark" | "light";
}

export const StrategiesView: React.FC<StrategiesViewProps> = ({
  strategies,
  trades,
  onOpenStrategyModal,
  onDeleteStrategy,
  theme,
}) => {
  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-xs"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <BookMarked className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Trading Playbook & Edge Library ({strategies.length})
              </h1>
              <p className="text-xs text-slate-500 font-mono">
                Institutional setups, mandatory execution checklists, and verified historical edge
              </p>
            </div>
          </div>

          <button
            onClick={() => onOpenStrategyModal()}
            className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Strategy Model</span>
          </button>
        </div>
      </div>

      {/* Strategies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {strategies.map((strat) => {
          const stratTrades = trades.filter(
            (t) => t.strategyId === strat.id || t.strategyName === strat.name
          );
          const totalPnL = stratTrades.reduce((acc, t) => acc + (t.pnl - t.commission), 0);
          const winCount = stratTrades.filter((t) => t.pnl > 0).length;
          const actualWinRate =
            stratTrades.length > 0 ? Math.round((winCount / stratTrades.length) * 100) : 0;
          const avgR =
            stratTrades.length > 0
              ? (stratTrades.reduce((acc, t) => acc + t.rMultiple, 0) / stratTrades.length).toFixed(2)
              : strat.defaultRiskReward;

          return (
            <div
              key={strat.id}
              className={`p-4 sm:p-5 rounded-lg border transition-all space-y-3.5 ${
                theme === "dark"
                  ? "bg-[#111111] border-slate-800 hover:border-slate-700 text-slate-100"
                  : "bg-white border-slate-200 hover:border-slate-300 text-slate-900 shadow-xs"
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm sm:text-base text-white">{strat.name}</span>
                    <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-[#181818] text-slate-400 border border-slate-800 font-mono">
                      {strat.category}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{strat.description}</p>
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-2">
                  <button
                    onClick={() => onOpenStrategyModal(strat)}
                    className="p-1.5 rounded hover:bg-[#181818] text-slate-400 hover:text-white transition-colors cursor-pointer border border-transparent hover:border-slate-800"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {strategies.length > 1 && (
                    <button
                      onClick={() => {
                        if (confirm(`Delete strategy ${strat.name}?`)) {
                          onDeleteStrategy(strat.id);
                        }
                      }}
                      className="p-1.5 rounded hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer border border-transparent hover:border-rose-900/50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Edge Performance Bar */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="p-2 rounded-md bg-[#0D0D0D] border border-slate-800">
                  <div className="text-[9px] text-slate-500 font-mono uppercase">Win Rate</div>
                  <div className="font-mono font-bold text-emerald-400 mt-0.5 text-xs">
                    {actualWinRate}%
                  </div>
                  <div className="text-[9px] text-slate-600 font-mono">Target: {strat.winRateTarget}%</div>
                </div>

                <div className="p-2 rounded-md bg-[#0D0D0D] border border-slate-800">
                  <div className="text-[9px] text-slate-500 font-mono uppercase">Net P&L</div>
                  <div
                    className={`font-mono font-bold mt-0.5 text-xs ${
                      totalPnL >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {totalPnL >= 0 ? "+" : ""}${totalPnL.toLocaleString()}
                  </div>
                  <div className="text-[9px] text-slate-600 font-mono">{stratTrades.length} trades</div>
                </div>

                <div className="p-2 rounded-md bg-[#0D0D0D] border border-slate-800">
                  <div className="text-[9px] text-slate-500 font-mono uppercase">Avg R:R</div>
                  <div className="font-mono font-bold text-amber-400 mt-0.5 text-xs">+{avgR}R</div>
                  <div className="text-[9px] text-slate-600 font-mono">Base: {strat.defaultRiskReward}R</div>
                </div>
              </div>

              {/* Rules Checklist */}
              {strat.rulesChecklist && strat.rulesChecklist.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
                  <span className="font-semibold text-slate-500 text-[10px] font-mono uppercase">
                    Mandatory Execution Rules:
                  </span>
                  <div className="space-y-1">
                    {strat.rulesChecklist.map((rule, idx) => (
                      <div key={idx} className="flex items-start gap-1.5 text-slate-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-1 text-xs">{rule}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
