import React, { useState } from "react";
import { askAICoach } from "../lib/api";
import { Bot, Sparkles, Send, X, ShieldAlert, Brain, Zap, CheckCircle } from "lucide-react";

interface AICoachModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedAccountId: string;
  theme: "dark" | "light";
}

const PRESET_PROMPTS = [
  "Identify my #1 psychological profit leak across all recent trades.",
  "Audit my risk-reward (R:R) and drawdown metrics against prop firm rules.",
  "Which trading session (London vs NY AM vs NY PM) provides my greatest edge?",
  "Give me 3 strict prop firm rules to protect my funded evaluation accounts.",
];

export const AICoachModal: React.FC<AICoachModalProps> = ({
  isOpen,
  onClose,
  selectedAccountId,
  theme,
}) => {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [coachResponse, setCoachResponse] = useState<{
    advice: string;
    keyObservations?: string[];
    actionableRules?: string[];
  } | null>(null);

  if (!isOpen) return null;

  const handleAsk = async (queryToAsk?: string) => {
    const q = queryToAsk || question;
    if (!q.trim() && !queryToAsk) return;

    setLoading(true);
    try {
      const res = await askAICoach(q, selectedAccountId, 15);
      setCoachResponse(res);
    } catch (err) {
      console.error("Coach query error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs overflow-y-auto">
      <div
        id="ai-coach-modal-box"
        className={`w-full max-w-2xl rounded-lg border p-5 sm:p-6 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150 ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <Bot className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold text-sm sm:text-base text-white font-mono">
                <span>AI Prop Risk & Psychology Coach</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Gemini 2.5 Flash
                </span>
              </div>
              <div className="text-xs text-slate-500 font-mono">
                Institutional forensic analysis of your real trade logs & discipline
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#181818] text-slate-400 hover:text-white transition-colors cursor-pointer border border-transparent hover:border-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="py-4 space-y-4 max-h-[68vh] overflow-y-auto pr-1">
          {/* Preset Prompts Carousel */}
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Instant Forensic Prompts</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PRESET_PROMPTS.map((promptText, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setQuestion(promptText);
                    handleAsk(promptText);
                  }}
                  disabled={loading}
                  className="p-2.5 rounded-md bg-[#161616] hover:bg-[#1c1c1c] border border-slate-800 text-left text-xs text-slate-300 transition-all flex items-start gap-2 cursor-pointer font-mono"
                >
                  <Brain className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2 text-slate-300 text-xs">{promptText}</span>
                </button>
              ))}
            </div>
          </div>

          {/* AI Response Output */}
          {coachResponse && (
            <div className="p-4 rounded-md border border-slate-800 bg-[#0D0D0D] space-y-3 animate-in fade-in duration-200 text-xs">
              <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs font-mono">
                <Zap className="w-3.5 h-3.5" />
                <span>Coach Analysis & Gameplan</span>
              </div>

              {coachResponse.keyObservations && coachResponse.keyObservations.length > 0 && (
                <div className="space-y-1">
                  <div className="font-semibold text-slate-400 font-mono text-[11px] uppercase">Key Forensic Observations:</div>
                  <ul className="space-y-1">
                    {coachResponse.keyObservations.map((obs, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-slate-300">
                        <span className="text-emerald-400 font-bold">•</span>
                        <span>{obs}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-slate-300 leading-relaxed whitespace-pre-line pt-2 border-t border-slate-800 font-mono text-xs">
                {coachResponse.advice}
              </div>

              {coachResponse.actionableRules && coachResponse.actionableRules.length > 0 && (
                <div className="pt-2 border-t border-slate-800 space-y-1.5">
                  <div className="font-bold text-amber-400 flex items-center gap-1.5 font-mono text-[11px]">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Mandatory Prop Firm Action Rules:</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {coachResponse.actionableRules.map((rule, idx) => (
                      <div
                        key={idx}
                        className="p-2 rounded-md bg-[#161616] border border-slate-800 text-slate-200 flex items-start gap-2 font-mono text-xs"
                      >
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{rule}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {loading && (
            <div className="p-8 rounded-md bg-[#0D0D0D] border border-slate-800 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-6 h-6 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <div className="text-xs text-slate-400 font-mono">
                Auditing trading confluences, emotion tags & prop risk parameters...
              </div>
            </div>
          )}
        </div>

        {/* Input Footer */}
        <div className="pt-3 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              placeholder="Ask coach about your risk limits, psychology, or specific setup..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="flex-1 bg-[#0D0D0D] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-hidden font-mono"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-3 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask Coach</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
