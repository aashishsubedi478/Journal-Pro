import React, { useState, useEffect } from "react";
import { AlertCondition, PriceAlert } from "../../types/terminal";
import { TERMINAL_SYMBOLS, getSymbolInfo } from "../../lib/marketData";
import { Bell, X } from "lucide-react";

interface AlertCreatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultSymbol: string;
  currentPrice: number;
  onCreateAlert: (alert: PriceAlert) => void;
}

export const AlertCreatorModal: React.FC<AlertCreatorModalProps> = ({
  isOpen,
  onClose,
  defaultSymbol,
  currentPrice,
  onCreateAlert,
}) => {
  const [symbol, setSymbol] = useState(defaultSymbol);
  const [condition, setCondition] = useState<AlertCondition>("crossing");
  const [targetPrice, setTargetPrice] = useState<string>(String(currentPrice));
  const [note, setNote] = useState("");
  const [playSound, setPlaySound] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setSymbol(defaultSymbol);
      const info = getSymbolInfo(defaultSymbol);
      setTargetPrice(currentPrice.toFixed(info.decimals));
      setNote("");
    }
  }, [isOpen, defaultSymbol, currentPrice]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = parseFloat(targetPrice);
    if (!isFinite(numPrice) || numPrice <= 0) return;
    onCreateAlert({
      id: `alert-${Date.now()}`,
      symbol,
      condition,
      targetPrice: numPrice,
      note: note.trim() || `${symbol} ${condition.replace("_", " ")} ${numPrice}`,
      active: true,
      triggered: false,
      createdAt: new Date().toISOString(),
      playSound,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#131722] border border-[#2a2e39] rounded-lg shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2e39]">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-purple-400" />
            <h3 className="text-sm font-bold text-white">Create Price Alert</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#1e222d] text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div>
            <label className="block text-slate-400 mb-1">Symbol</label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-3 py-2 text-slate-100 font-mono"
            >
              {TERMINAL_SYMBOLS.map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.symbol} — {s.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-400 mb-1">Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as AlertCondition)}
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-3 py-2 text-slate-100"
              >
                <option value="crossing">Crossing</option>
                <option value="crossing_up">Crossing Up</option>
                <option value="crossing_down">Crossing Down</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-400 mb-1">Target Price</label>
              <input
                type="number"
                step="any"
                required
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-3 py-2 text-slate-100 font-mono tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Alert Message / Setup Note</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. London liquidity sweep level reached"
              className="w-full bg-[#0b0e11] border border-[#2a2e39] rounded px-3 py-2 text-slate-100"
            />
          </div>

          <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={playSound}
              onChange={(e) => setPlaySound(e.target.checked)}
            />
            <span>Play audio chime & visual banner when triggered</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-[#2a2e39] bg-[#0b0e11]/40">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded border border-[#2a2e39] text-xs text-slate-300 hover:bg-[#1e222d] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded bg-[#2962ff] hover:bg-blue-600 text-white text-xs font-semibold cursor-pointer"
          >
            Create Alert
          </button>
        </div>
      </form>
    </div>
  );
};
