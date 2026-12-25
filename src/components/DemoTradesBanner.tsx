import React, { useState } from "react";
import { Sparkles, Trash2, X, Compass } from "lucide-react";

interface DemoTradesBannerProps {
  demoTradesCount: number;
  onDeleteDemoTrades: () => void;
  onStartTour?: () => void;
  theme: "dark" | "light";
}

export const DemoTradesBanner: React.FC<DemoTradesBannerProps> = ({
  demoTradesCount,
  onDeleteDemoTrades,
  onStartTour,
  theme,
}) => {
  const [dismissed, setDismissed] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  if (dismissed || demoTradesCount === 0) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await onDeleteDemoTrades();
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      id="demo-trades-workspace-banner"
      className={`px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono transition-all animate-in fade-in duration-150 ${
        theme === "dark"
          ? "bg-amber-950/20 border-amber-500/30 text-amber-200"
          : "bg-amber-50 border-amber-200 text-amber-900 shadow-2xs"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
        <span className="truncate">
          <span className="font-bold">Starter Demo Trades Active: </span>
          {demoTradesCount} sample trades loaded to demonstrate performance metrics.
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onStartTour && (
          <button
            id="btn-start-tour-from-banner"
            type="button"
            onClick={onStartTour}
            className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 hover:text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Interactive Tour</span>
          </button>
        )}

        <button
          id="btn-delete-demo-trades-banner"
          type="button"
          onClick={handleDelete}
          disabled={isDeleting}
          className="px-2.5 py-1 rounded bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 hover:text-rose-200 text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          title="Wipe all demo trades and start with a clean 0-trade ledger"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{isDeleting ? "Deleting..." : "Delete All Demo Trades"}</span>
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="p-1 text-amber-400/70 hover:text-amber-300 rounded transition-colors cursor-pointer"
          title="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
