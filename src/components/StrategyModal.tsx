import React, { useState, useEffect } from "react";
import { Strategy } from "../types";
import { X, BookMarked, Plus, Trash2, CheckCircle2 } from "lucide-react";

interface StrategyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Strategy>) => void;
  initialData?: Strategy | null;
  theme: "dark" | "light";
}

export const StrategyModal: React.FC<StrategyModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  theme,
}) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("ICT/SMC");
  const [winRateTarget, setWinRateTarget] = useState("65");
  const [defaultRiskReward, setDefaultRiskReward] = useState("2.5");
  const [rulesChecklist, setRulesChecklist] = useState<string[]>([
    "Wait for liquidity sweep on higher timeframe",
    "Confirm market structure shift with displacement",
    "Enter at Fair Value Gap (FVG) or Order Block retest",
  ]);
  const [newRuleInput, setNewRuleInput] = useState("");
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || "");
      setDescription(initialData.description || "");
      setCategory(initialData.category || "ICT/SMC");
      setWinRateTarget(String(initialData.winRateTarget ?? 65));
      setDefaultRiskReward(String(initialData.defaultRiskReward ?? 2.5));
      setRulesChecklist(initialData.rulesChecklist || []);
      setActive(initialData.active ?? true);
    } else {
      setName("");
      setDescription("");
      setCategory("ICT/SMC");
      setWinRateTarget("65");
      setDefaultRiskReward("2.5");
      setRulesChecklist([
        "Wait for liquidity sweep on higher timeframe",
        "Confirm market structure shift with displacement",
        "Enter at Fair Value Gap (FVG) or Order Block retest",
      ]);
      setActive(true);
    }
  }, [initialData, isOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleAddRule = () => {
    if (newRuleInput.trim()) {
      setRulesChecklist([...rulesChecklist, newRuleInput.trim()]);
      setNewRuleInput("");
    }
  };

  const handleRemoveRule = (index: number) => {
    setRulesChecklist(rulesChecklist.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name,
      description,
      category,
      winRateTarget: Number(winRateTarget),
      defaultRiskReward: Number(defaultRiskReward),
      rulesChecklist,
      active,
    });
    onClose();
  };

  const isDark = theme === "dark";

  return (
    <div
      id="strategy-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs overflow-y-auto cursor-pointer"
    >
      <div
        id="strategy-modal-box"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-lg rounded-xl border p-5 sm:p-6 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150 cursor-default ${
          isDark
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-xl"
        }`}
      >
        <div className={`flex items-center justify-between pb-3 border-b ${
          isDark ? "border-slate-800" : "border-slate-200"
        }`}>
          <div className="flex items-center gap-2.5 font-bold text-sm sm:text-base font-mono">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <BookMarked className="w-4 h-4" />
            </div>
            <span className={isDark ? "text-white" : "text-slate-900"}>
              {initialData ? "Edit Playbook Strategy" : "Create Playbook Strategy"}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer border ${
              isDark
                ? "hover:bg-slate-800 text-slate-400 hover:text-white border-transparent"
                : "hover:bg-slate-100 text-slate-500 hover:text-slate-900 border-slate-200"
            }`}
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="py-3 space-y-3.5 text-xs font-mono">
          <div>
            <label className={`block text-[11px] uppercase mb-1 font-semibold ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}>Strategy Name</label>
            <input
              type="text"
              required
              placeholder="e.g. ICT Silver Bullet 10am"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full rounded-md px-3 py-2 border focus:outline-hidden transition-colors ${
                isDark
                  ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white"
              }`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              >
                <option value="ICT/SMC">ICT / SMC</option>
                <option value="Price Action">Price Action</option>
                <option value="Breakout">Breakout</option>
                <option value="Trend Following">Trend Following</option>
                <option value="Mean Reversion">Mean Reversion</option>
                <option value="Scalping">Scalping</option>
              </select>
            </div>

            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Target Win Rate (%)</label>
              <input
                type="number"
                min="10"
                max="100"
                value={winRateTarget}
                onChange={(e) => setWinRateTarget(e.target.value)}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden font-mono transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>

            <div>
              <label className={`block text-[11px] uppercase mb-1 font-semibold ${
                isDark ? "text-slate-400" : "text-slate-600"
              }`}>Base Target R:R</label>
              <input
                type="number"
                step="0.1"
                value={defaultRiskReward}
                onChange={(e) => setDefaultRiskReward(e.target.value)}
                className={`w-full rounded-md px-2.5 py-2 border focus:outline-hidden font-mono transition-colors ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 focus:border-emerald-600 focus:bg-white"
                }`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-[11px] uppercase mb-1 font-semibold ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}>Strategy Core Logic & Description</label>
            <textarea
              rows={2}
              placeholder="e.g. 10:00 AM - 11:00 AM NY time liquidity sweep + Fair Value Gap displacement retest."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`w-full rounded-md px-3 py-2 border focus:outline-hidden resize-none font-mono transition-colors ${
                isDark
                  ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white"
              }`}
            />
          </div>

          {/* Rules Checklist */}
          <div>
            <label className={`block text-[11px] uppercase mb-1 font-semibold ${
              isDark ? "text-slate-400" : "text-slate-600"
            }`}>
              Execution Rules Checklist ({rulesChecklist.length})
            </label>
            <div className="space-y-1.5 mb-2 max-h-36 overflow-y-auto pr-1">
              {rulesChecklist.map((rule, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-2 rounded-md border text-xs ${
                    isDark
                      ? "bg-[#0D0D0D] border-slate-800 text-slate-200"
                      : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <span className="truncate text-xs">{rule}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveRule(idx)}
                    className="text-slate-400 hover:text-rose-500 p-0.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add another mandatory rule..."
                value={newRuleInput}
                onChange={(e) => setNewRuleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddRule();
                  }
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs border focus:outline-hidden font-mono ${
                  isDark
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500"
                    : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:bg-white"
                }`}
              />
              <button
                type="button"
                onClick={handleAddRule}
                className={`px-3 py-1.5 rounded-md border flex items-center gap-1 font-medium text-xs transition-colors cursor-pointer ${
                  isDark
                    ? "bg-[#181818] hover:bg-[#202020] border-slate-800 text-slate-200"
                    : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <div className={`flex justify-end gap-2.5 pt-3 border-t ${
            isDark ? "border-slate-800" : "border-slate-200"
          }`}>
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                isDark
                  ? "text-slate-400 hover:text-white hover:bg-slate-800 border-slate-800"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border-slate-300"
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg font-bold bg-emerald-600 hover:bg-emerald-500 text-white text-xs transition-colors cursor-pointer shadow-md"
            >
              {initialData ? "Save Strategy" : "Create Playbook"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
