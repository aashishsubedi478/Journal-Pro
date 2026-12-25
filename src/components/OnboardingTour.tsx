import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  Trash2,
  CheckCircle2,
  MousePointerClick,
  HelpCircle,
  Zap,
  Shield,
  Layers,
  Bot,
  PenTool,
} from "lucide-react";
import { ActivePage } from "../types";

export interface TourStep {
  id: string;
  targetSelector: string;
  fallbackSelector?: string;
  title: string;
  category: string;
  description: string;
  actionHint: string;
  preferredPosition?: "bottom" | "top" | "left" | "right";
  navigateToPage?: ActivePage;
  actionCallback?: () => void;
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: "account-switcher",
    targetSelector: "#header-account-selector",
    fallbackSelector: "#main-navbar",
    title: "Prop Desk Switcher & Portfolios",
    category: "Prop Account Management",
    description:
      "Switch between your funded accounts and challenge combines (FTMO 100k, Topstep 50k, Apex) or inspect your consolidated portfolio in aggregate with live balance tracking.",
    actionHint: "Click here anytime to switch desks or add a new prop challenge.",
    preferredPosition: "bottom",
    navigateToPage: "dashboard",
  },
  {
    id: "risk-radar",
    targetSelector: "#dashboard-risk-radar",
    fallbackSelector: "#dashboard-risk-meters",
    title: "AI Risk Health & Drawdown Radar",
    category: "Prop Firm Guardrails",
    description:
      "Real-time monitoring of your daily loss limit, maximum trailing drawdown buffer, and risk per trade to prevent catastrophic account breaches on evaluation rules.",
    actionHint: "Keep an eye on the green/amber drawdown cushions during live sessions.",
    preferredPosition: "bottom",
    navigateToPage: "dashboard",
  },
  {
    id: "vision-import",
    targetSelector: "#navbar-vision-import-btn",
    fallbackSelector: "#main-navbar",
    title: "AI Vision Screenshot Auto-Import",
    category: "Multimodal AI OCR",
    description:
      "Upload or paste any TradingView, MT4/5, or NinjaTrader chart screenshot. Gemini 3.7 AI Vision instantly extracts ticker, direction, entry, stop loss, take profit, and ICT setups.",
    actionHint: "Click to launch the AI Vision Chart Scanner.",
    preferredPosition: "bottom",
  },
  {
    id: "log-trade",
    targetSelector: "#navbar-quick-log-btn",
    fallbackSelector: "#nav-tab-log-trade",
    title: "Precision Trade Logging",
    category: "Execution & Psychology",
    description:
      "Log manual executions with precise entry/exit ticks, contract lot sizes, R-multiples, and mental state tags (FOMO, Discipline, Patience) to build forensic habit tracking.",
    actionHint: "Click to open the institutional trade log form.",
    preferredPosition: "bottom",
  },
  {
    id: "playbook-matrix",
    targetSelector: "#nav-tab-strategies",
    fallbackSelector: "#main-navbar",
    title: "Strategy Edge Matrix & Playbooks",
    category: "Edge Verification",
    description:
      "Audit which setups (ICT Silver Bullet, London Judas, Opening Range Breakout) produce your highest win rates, profit factors, and mathematical expectancy.",
    actionHint: "Click to review your verified strategy playbooks.",
    preferredPosition: "bottom",
    navigateToPage: "strategies",
  },
  {
    id: "ai-coach",
    targetSelector: "#nav-tab-ai-coach",
    fallbackSelector: "#main-navbar",
    title: "Gemini AI Trading Coach",
    category: "Psychological Auditing",
    description:
      "Receive personalized forensic critiques from Gemini 3.7 on emotional discipline, revenge trading habits, over-leveraging risks, and prop evaluation survival odds.",
    actionHint: "Click to ask the AI coach for a personalized trade audit.",
    preferredPosition: "bottom",
    navigateToPage: "ai-coach",
  },
];

interface OnboardingTourProps {
  isOpen: boolean;
  onClose: (deleteDemoTrades?: boolean) => void;
  setActivePage: (page: ActivePage) => void;
  onOpenVisionImport?: () => void;
  onOpenQuickLog?: () => void;
  theme: "dark" | "light";
  hasDemoTrades?: boolean;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  isOpen,
  onClose,
  setActivePage,
  onOpenVisionImport,
  onOpenQuickLog,
  theme,
  hasDemoTrades = true,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [popoverPos, setPopoverPos] = useState<{ top: number; left: number }>({ top: 100, left: 100 });
  const [arrowPos, setArrowPos] = useState<"top" | "bottom" | "left" | "right">("top");

  const currentStep = TOUR_STEPS[currentStepIndex];

  // Update target element positioning
  const updateTargetPosition = useCallback(() => {
    if (!isOpen || showCompletionModal) return;

    const selector = currentStep.targetSelector;
    let el = document.querySelector(selector);
    if (!el && currentStep.fallbackSelector) {
      el = document.querySelector(currentStep.fallbackSelector);
    }

    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      const rect = el.getBoundingClientRect();
      setTargetRect(rect);

      // Calculate popover coordinates
      const popoverWidth = Math.min(380, window.innerWidth - 32);
      const popoverHeight = 240;

      let top = rect.bottom + 16;
      let left = Math.max(16, Math.min(rect.left + rect.width / 2 - popoverWidth / 2, window.innerWidth - popoverWidth - 16));
      let arrow: "top" | "bottom" | "left" | "right" = "top";

      // If bottom overflows viewport, place on top
      if (top + popoverHeight > window.innerHeight && rect.top - popoverHeight - 16 > 0) {
        top = rect.top - popoverHeight - 16;
        arrow = "bottom";
      }

      setPopoverPos({ top, left });
      setArrowPos(arrow);
    } else {
      // Fallback center
      setTargetRect(null);
      setPopoverPos({
        top: window.innerHeight / 2 - 120,
        left: window.innerWidth / 2 - 180,
      });
      setArrowPos("top");
    }
  }, [isOpen, showCompletionModal, currentStep]);

  useEffect(() => {
    if (currentStep.navigateToPage) {
      setActivePage(currentStep.navigateToPage);
    }

    // Small delay to allow page render
    const timer = setTimeout(() => {
      updateTargetPosition();
    }, 120);

    window.addEventListener("resize", updateTargetPosition);
    window.addEventListener("scroll", updateTargetPosition, true);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", updateTargetPosition);
      window.removeEventListener("scroll", updateTargetPosition, true);
    };
  }, [currentStepIndex, updateTargetPosition, currentStep.navigateToPage, setActivePage]);

  if (!isOpen) return null;

  const handleNext = () => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      setShowCompletionModal(true);
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  const handleSkip = () => {
    setShowCompletionModal(true);
  };

  const handlePerformStepAction = () => {
    if (currentStep.id === "vision-import" && onOpenVisionImport) {
      onOpenVisionImport();
    } else if (currentStep.id === "log-trade" && onOpenQuickLog) {
      onOpenQuickLog();
    } else if (currentStep.navigateToPage) {
      setActivePage(currentStep.navigateToPage);
    }
    handleNext();
  };

  return (
    <div id="onboarding-tour-container" className="fixed inset-0 z-50 pointer-events-none">
      {/* Semi-transparent backdrop with click capture */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-2xs pointer-events-auto transition-opacity duration-200"
        onClick={handleSkip}
      />

      {/* Target Highlight Box & Pointer Arrow */}
      {targetRect && !showCompletionModal && (
        <div
          id="tour-spotlight-highlight"
          className="fixed pointer-events-none transition-all duration-300 z-50"
          style={{
            top: `${Math.max(0, targetRect.top - 6)}px`,
            left: `${Math.max(0, targetRect.left - 6)}px`,
            width: `${targetRect.width + 12}px`,
            height: `${targetRect.height + 12}px`,
          }}
        >
          {/* Glowing Animated Ring */}
          <div className="w-full h-full rounded-xl border-2 border-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.6)] animate-pulse" />

          {/* Pointing Badge with Arrow */}
          <div
            className={`absolute z-50 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500 text-black font-black text-[10px] font-mono uppercase shadow-lg ${
              arrowPos === "top"
                ? "top-full mt-2 left-1/2 -translate-x-1/2"
                : "-top-8 left-1/2 -translate-x-1/2"
            }`}
          >
            <Sparkles className="w-3 h-3 animate-spin" />
            <span>Look Here</span>
          </div>
        </div>
      )}

      {/* Floating Guided Tour Card */}
      {!showCompletionModal && (
        <div
          id="tour-popover-card"
          className={`fixed pointer-events-auto w-[360px] max-w-[calc(100vw-32px)] rounded-xl border p-4 sm:p-5 shadow-2xl z-50 transition-all duration-200 animate-in fade-in zoom-in-95 ${
            theme === "dark"
              ? "bg-[#141414] border-slate-700 text-slate-100 shadow-black/80"
              : "bg-white border-slate-300 text-slate-900 shadow-xl"
          }`}
          style={{
            top: `${popoverPos.top}px`,
            left: `${popoverPos.left}px`,
          }}
        >
          {/* Arrow indicator pointing to target */}
          <div
            className={`absolute w-3 h-3 rotate-45 border-l border-t ${
              theme === "dark" ? "bg-[#141414] border-slate-700" : "bg-white border-slate-300"
            } ${
              arrowPos === "top"
                ? "-top-1.5 left-1/2 -translate-x-1/2"
                : "-bottom-1.5 left-1/2 -translate-x-1/2 border-l-0 border-t-0 border-r border-b"
            }`}
          />

          {/* Card Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                {currentStep.category}
              </span>
              <span className="text-[10px] font-mono text-slate-400 font-bold">
                Step {currentStepIndex + 1} of {TOUR_STEPS.length}
              </span>
            </div>
            <button
              id="btn-skip-tour-header"
              onClick={handleSkip}
              className="text-slate-400 hover:text-white text-xs font-mono flex items-center gap-1 transition-colors p-1 cursor-pointer"
              title="Skip guided tour"
            >
              <span>Skip</span>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Step Body */}
          <div className="space-y-2">
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-white flex items-center gap-2">
              <span>{currentStep.title}</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {currentStep.description}
            </p>

            {/* Action prompt */}
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-300 flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
              <span>{currentStep.actionHint}</span>
            </div>
          </div>

          {/* Navigation Footer */}
          <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentStepIndex === 0}
              className="py-1.5 px-3 rounded-md border border-slate-800 bg-[#1e1e1e] hover:bg-slate-800 disabled:opacity-40 text-xs font-mono text-slate-300 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePerformStepAction}
                className="py-1.5 px-3 rounded-md bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 font-bold text-xs font-mono transition-colors cursor-pointer"
              >
                Try Action
              </button>

              <button
                id="btn-tour-next-step"
                type="button"
                onClick={handleNext}
                className="py-1.5 px-3.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs font-mono flex items-center gap-1.5 shadow-sm cursor-pointer transition-colors"
              >
                <span>{currentStepIndex === TOUR_STEPS.length - 1 ? "Finish Tour" : "Next"}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tour Completed / Skip Dialog with Demo Trades Management */}
      {showCompletionModal && (
        <div
          id="tour-completion-dialog"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-auto"
        >
          <div
            className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-200 ${
              theme === "dark"
                ? "bg-[#141414] border-slate-800 text-slate-100"
                : "bg-white border-slate-200 text-slate-900 shadow-2xl"
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight">
                  You're Ready to Trade!
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Tour finished • Manage your workspace demo data
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              We loaded 5 sample demo trades across your FTMO & Topstep desks so you could test the charts, risk meters, and AI coach.
            </p>

            <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
              <div className="text-xs font-bold font-mono text-slate-200 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>What would you like to do with the demo trades?</span>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  id="btn-delete-demo-trades-finish"
                  type="button"
                  onClick={() => onClose(true)}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 hover:text-rose-200 text-xs font-bold font-mono flex items-center justify-center gap-2 transition-all cursor-pointer text-left"
                >
                  <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>Delete All Demo Trades (Start with 0 Trades)</span>
                </button>

                <button
                  id="btn-keep-demo-trades-finish"
                  type="button"
                  onClick={() => onClose(false)}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Keep Demo Trades for Now (Explore First)</span>
                </button>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 text-center font-mono">
              You can delete demo trades at any time from your journal or settings.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
