import React, { useState, useEffect } from "react";
import { AuthUser, TraderProfile } from "../types";
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  TrendingUp,
  Brain,
  Quote,
  RefreshCw,
  Trash2,
  Layers,
  CheckCircle2,
} from "lucide-react";

export interface MotivationalQuote {
  quote: string;
  author: string;
  context: string;
}

export const TRADING_MOTIVATIONAL_QUOTES: MotivationalQuote[] = [
  {
    quote: "The goal of a successful trader is to make the best trades. Money is secondary.",
    author: "Dr. Alexander Elder",
    context: "Trading for a Living",
  },
  {
    quote: "In trading, you have to be defensive and aggressive at the same time. If you are not aggressive, you are not going to make money; and if you are not defensive, you are not going to keep it.",
    author: "Ray Dalio",
    context: "Founder of Bridgewater Associates",
  },
  {
    quote: "The elements of good trading are: 1. Cutting losses, 2. Cutting losses, and 3. Cutting losses. If you follow these three rules, you may have a chance.",
    author: "Ed Seykota",
    context: "Market Wizards",
  },
  {
    quote: "The market is a device for transferring money from the impatient to the patient.",
    author: "Warren Buffett",
    context: "Berkshire Hathaway",
  },
  {
    quote: "Trading is not about predicting the future. It is about risk management and pristine execution according to your probabilistic edge.",
    author: "Mark Douglas",
    context: "Trading in the Zone",
  },
  {
    quote: "Don't focus on making money; focus on protecting what you have.",
    author: "Paul Tudor Jones",
    context: "Legendary Macro Prop Trader",
  },
  {
    quote: "The market can remain irrational longer than you can remain solvent. Respect your invalidation.",
    author: "John Maynard Keynes",
    context: "Market Psychology",
  },
];

interface WelcomeMotivationModalProps {
  user: AuthUser;
  profile?: TraderProfile | null;
  onStartTour: () => void;
  onSkipTour: (deleteDemoTrades?: boolean) => void;
  theme: "dark" | "light";
}

export const WelcomeMotivationModal: React.FC<WelcomeMotivationModalProps> = ({
  user,
  profile,
  onStartTour,
  onSkipTour,
  theme,
}) => {
  const [quoteIndex, setQuoteIndex] = useState(() =>
    Math.floor(Math.random() * TRADING_MOTIVATIONAL_QUOTES.length)
  );
  const [isRotating, setIsRotating] = useState(false);
  const [shouldDeleteDemoTrades, setShouldDeleteDemoTrades] = useState(false);

  const currentQuote = TRADING_MOTIVATIONAL_QUOTES[quoteIndex];

  const handleNextQuote = () => {
    setIsRotating(true);
    setTimeout(() => {
      setQuoteIndex((prev) => (prev + 1) % TRADING_MOTIVATIONAL_QUOTES.length);
      setIsRotating(false);
    }, 150);
  };

  return (
    <div
      id="welcome-motivation-modal-overlay"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-200"
    >
      <div
        id="welcome-motivation-modal-card"
        className={`w-full max-w-2xl rounded-2xl border p-5 sm:p-8 shadow-2xl relative overflow-hidden my-auto transition-all ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* Subtle Background Glows */}
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header Badge & User Welcome */}
        <div className="relative z-10 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-emerald-400 animate-pulse" />
                Account Connected Successfully
              </span>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-1 rounded bg-slate-800 text-slate-300">
                {user.provider.toUpperCase()} AUTH
              </span>
            </div>
            <button
              onClick={() => onSkipTour(shouldDeleteDemoTrades)}
              className="text-xs font-mono text-slate-400 hover:text-slate-200 transition-colors p-1"
              title="Skip"
            >
              Skip
            </button>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2">
              <span>Welcome to Journal.Pro,</span>
              <span className="text-emerald-400 truncate max-w-[240px] sm:max-w-xs">
                {user.name.split(" ")[0]}!
              </span>
              <span className="text-xl">👋</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 leading-relaxed">
              Your institutional prop firm risk desk and AI trading journal workspace is ready.
            </p>
          </div>

          {/* Motivational Quote Box */}
          <div
            className={`p-4 sm:p-5 rounded-xl border relative transition-all duration-200 ${
              theme === "dark"
                ? "bg-[#181818] border-slate-800/80 text-slate-200"
                : "bg-slate-50 border-slate-200 text-slate-800"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <Quote className="w-6 h-6 text-emerald-400/60 shrink-0 mt-0.5" />
              <div className={`flex-1 transition-opacity ${isRotating ? "opacity-30" : "opacity-100"}`}>
                <p className="text-xs sm:text-sm italic font-medium leading-relaxed">
                  "{currentQuote.quote}"
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold text-emerald-400">— {currentQuote.author}</span>
                  <span className="text-slate-500 text-[10px] hidden sm:inline">{currentQuote.context}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleNextQuote}
                className="p-1.5 rounded-lg hover:bg-slate-800/60 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer shrink-0"
                title="New quote"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRotating ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Features Initialized Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-black/20 border border-slate-800/60 text-xs">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-slate-300">Live Daily Loss & Max DD Radar</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-black/20 border border-slate-800/60 text-xs">
              <Zap className="w-4 h-4 text-purple-400 shrink-0" />
              <span className="text-slate-300">AI Vision Chart Screenshot OCR</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-black/20 border border-slate-800/60 text-xs">
              <Layers className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="text-slate-300">Multi-Desk Support (FTMO, Topstep)</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-black/20 border border-slate-800/60 text-xs">
              <Brain className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="text-slate-300">Gemini 3.7 AI Psychology Coach</span>
            </div>
          </div>

          {/* Demo Trades Notice */}
          <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1 text-[11px] sm:text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-emerald-300">Starter Demo Trades Preloaded: </span>
              We loaded 5 sample prop executions so you can immediately test equity curves, win-rate charts, and AI analysis.
            </div>
          </div>

          {/* Clean Slate Checkbox Option */}
          <div className="flex items-center gap-2 pt-1 px-1">
            <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shouldDeleteDemoTrades}
                onChange={(e) => setShouldDeleteDemoTrades(e.target.checked)}
                className="w-3.5 h-3.5 accent-emerald-500 rounded border-slate-700 cursor-pointer"
              />
              <span className="text-[11px] font-mono">
                Delete starter demo trades immediately (Start with 0 trades)
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              id="btn-start-interactive-tour"
              type="button"
              onClick={onStartTour}
              className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm font-mono flex items-center justify-center gap-2 shadow-lg shadow-emerald-950/50 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Start Interactive Feature Tour</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <button
              id="btn-skip-welcome-tour"
              type="button"
              onClick={() => onSkipTour(shouldDeleteDemoTrades)}
              className={`py-3 px-4 rounded-xl border text-xs sm:text-sm font-mono font-semibold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-700"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
            >
              <span>{shouldDeleteDemoTrades ? "Skip & Wipe Demo Trades" : "Skip Tour & Enter Journal"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
