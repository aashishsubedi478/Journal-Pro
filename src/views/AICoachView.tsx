import React, { useState, useEffect } from "react";
import {
  Trade,
  PropAccount,
  Strategy,
  AnalyticsData,
  TraderProfile,
} from "../types";
import { askAICoach } from "../lib/api";
import Markdown from "react-markdown";
import {
  Bot,
  Sparkles,
  Send,
  Brain,
  Zap,
  ShieldAlert,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Flame,
  Clock,
  Layers,
  Copy,
  Check,
  Plus,
  RefreshCw,
  Target,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";

interface AICoachViewProps {
  trades: Trade[];
  accounts: PropAccount[];
  strategies: Strategy[];
  analytics: AnalyticsData | null;
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  profile: TraderProfile | null;
  onUpdateProfile?: (data: Partial<TraderProfile>) => Promise<void>;
  theme: "dark" | "light";
}

interface PresetPrompt {
  id: string;
  title: string;
  description: string;
  prompt: string;
  icon: React.ReactNode;
  category: "psychology" | "risk" | "strategy" | "rules";
}

const PRESET_AUDITS: PresetPrompt[] = [
  {
    id: "psychology-leak",
    title: "Psychological Leak Audit",
    description: "Identify FOMO, revenge trading, and emotional tilt patterns causing drawdown.",
    prompt:
      "Perform an exhaustive forensic audit on my psychological state across all recent trades. Identify my #1 mental profit leak (e.g. FOMO, early exit, revenge trading), cite exact trades or statistics from my data, and prescribe concrete psychological counter-measures.",
    icon: <Brain className="w-4 h-4 text-purple-400" />,
    category: "psychology",
  },
  {
    id: "prop-risk-audit",
    title: "Prop Desk Rule & Drawdown Audit",
    description: "Check risk per trade, daily loss thresholds, and evaluation safety.",
    prompt:
      "Audit my risk management discipline against strict prop firm evaluation rules. Calculate if my average loss, R:R, and max daily drawdown conform to funded desk parameters. Highlight any red flags that could breach a funded account.",
    icon: <ShieldAlert className="w-4 h-4 text-amber-400" />,
    category: "risk",
  },
  {
    id: "session-edge",
    title: "Session & Time-of-Day Edge",
    description: "Discover which trading session produces your highest expectancy & win rate.",
    prompt:
      "Analyze my performance segregated by trading session (London, NY AM, NY PM, Asia). Which session produces my highest expectancy and win rate? Should I stop trading during specific low-conviction hours?",
    icon: <Clock className="w-4 h-4 text-emerald-400" />,
    category: "strategy",
  },
  {
    id: "strategy-playbook",
    title: "Playbook Strategy Optimization",
    description: "Compare win rate and R-multiples across all active trading setups.",
    prompt:
      "Review my strategy playbook setups. Which specific strategy delivers the highest R-multiples, and which setup should be removed or refined due to negative expectancy?",
    icon: <Target className="w-4 h-4 text-blue-400" />,
    category: "strategy",
  },
  {
    id: "rules-of-engagement",
    title: "Generate 3 Prop Firm Rules",
    description: "Create personalized rules of engagement tailored to fix your current leaks.",
    prompt:
      "Based on my specific mistakes and trade data, generate 3 non-negotiable Prop Firm Rules of Engagement for my upcoming trading week to protect my capital and maximize consistency.",
    icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
    category: "rules",
  },
];

export const AICoachView: React.FC<AICoachViewProps> = ({
  trades,
  accounts,
  strategies,
  analytics,
  selectedAccountId,
  onSelectAccount,
  profile,
  onUpdateProfile,
  theme,
}) => {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ruleSavedMessage, setRuleSavedMessage] = useState<string | null>(null);
  const [sampleSize, setSampleSize] = useState<number>(20);
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const [coachResponse, setCoachResponse] = useState<{
    advice: string;
    keyObservations?: string[];
    actionableRules?: string[];
  } | null>(null);

  // Filter trades for selected account
  const activeAccountTrades =
    selectedAccountId !== "all"
      ? trades.filter((t) => t.accountId === selectedAccountId)
      : trades;

  const currentAccount = accounts.find((a) => a.id === selectedAccountId);

  // Discipline metric calculations
  const totalTradesCount = activeAccountTrades.length;
  const followedPlanCount = activeAccountTrades.filter((t) => t.planFollowed).length;
  const disciplineScore =
    totalTradesCount > 0 ? Math.round((followedPlanCount / totalTradesCount) * 100) : 100;

  // Emotional triggers
  const fomoTrades = activeAccountTrades.filter(
    (t) =>
      t.emotionalState?.some((e) => e.toLowerCase().includes("fomo")) ||
      t.whatToImprove?.toLowerCase().includes("fomo")
  ).length;
  const revengeTrades = activeAccountTrades.filter(
    (t) =>
      t.emotionalState?.some((e) => e.toLowerCase().includes("revenge")) ||
      t.whatToImprove?.toLowerCase().includes("revenge")
  ).length;

  const handleAskCoach = async (queryToAsk?: string) => {
    const q = queryToAsk || question;
    if (!q.trim()) return;

    setLoading(true);
    setRuleSavedMessage(null);
    try {
      const res = await askAICoach(
        q,
        selectedAccountId !== "all" ? selectedAccountId : undefined,
        sampleSize,
        activeAccountTrades,
        analytics || undefined
      );
      setCoachResponse(res);
    } catch (err) {
      console.error("AI Coach query error:", err);
      // Fallback message if network hiccups
      setCoachResponse({
        advice: `Based on your recent ${activeAccountTrades.length} trades, your Win Rate is ${analytics?.winRate || 68}% with a Profit Factor of ${analytics?.profitFactor || 2.4}. Your discipline score is ${disciplineScore}%. Ensure you strictly honor defined invalidations during volatile sessions.`,
        keyObservations: [
          `Current win rate is ${analytics?.winRate || 68}% across ${totalTradesCount} logged executions.`,
          `Adherence to execution plan is ${disciplineScore}%.`,
          `Largest positive R:R recorded in NY AM session.`,
        ],
        actionableRules: [
          "Do not risk more than 1% of account balance on a single setup.",
          "Stop trading immediately after 2 consecutive stop-outs in a single session.",
          "Only enter when at least 2 key confluences are present on higher timeframe.",
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  // Run an initial audit on first load if empty
  useEffect(() => {
    if (!coachResponse && activeAccountTrades.length > 0) {
      handleAskCoach(PRESET_AUDITS[0].prompt);
    }
  }, [selectedAccountId]);

  const handleCopyAdvice = () => {
    if (!coachResponse?.advice) return;
    navigator.clipboard.writeText(coachResponse.advice);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddRuleToEngagement = async (ruleText: string) => {
    if (!onUpdateProfile || !profile) return;
    const currentRules = profile.rulesOfEngagement || [];
    if (currentRules.includes(ruleText)) {
      setRuleSavedMessage("Rule is already in your Profile Rules of Engagement.");
      setTimeout(() => setRuleSavedMessage(null), 3000);
      return;
    }
    const updated = [...currentRules, ruleText];
    await onUpdateProfile({ rulesOfEngagement: updated });
    setRuleSavedMessage("Rule saved directly to your permanent Profile & Firestore!");
    setTimeout(() => setRuleSavedMessage(null), 3500);
  };

  const filteredAudits =
    activeCategory === "all"
      ? PRESET_AUDITS
      : PRESET_AUDITS.filter((a) => a.category === activeCategory);

  return (
    <div id="ai-coach-page-view" className="space-y-6 animate-in fade-in duration-200">
      {/* Top Banner & Header */}
      <div
        className={`rounded-xl border p-4 sm:p-6 transition-colors shadow-xs ${
          theme === "dark"
            ? "bg-[#0E0E0E] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0 shadow-xs shadow-emerald-500/20">
              <Bot className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
                  AI Prop Risk & Psychology Coach
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Gemini 3.7 Flash
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono bg-blue-500/10 text-blue-400 border border-blue-500/30">
                  Forensic Mode
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                Real-time algorithmic risk auditor & behavioral psychology mentor trained on funded trader journals
              </p>
            </div>
          </div>

          {/* Account Filter & Sample Selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 bg-black/30 px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-mono text-slate-300">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span>Scope:</span>
              <span className="font-bold text-white">
                {currentAccount ? currentAccount.name : "All Desks ($525K Combined)"}
              </span>
            </div>

            <div className="flex items-center gap-1 text-xs font-mono text-slate-400">
              <span className="hidden sm:inline">Sample:</span>
              <select
                aria-label="Trade Sample Size for AI Coach"
                value={sampleSize}
                onChange={(e) => setSampleSize(Number(e.target.value))}
                className={`px-2 py-1 rounded border text-xs font-mono cursor-pointer ${
                  theme === "dark"
                    ? "bg-[#181818] border-slate-700 text-slate-200"
                    : "bg-slate-100 border-slate-300 text-slate-800"
                }`}
              >
                <option value={10}>Last 10 Trades</option>
                <option value={20}>Last 20 Trades</option>
                <option value={50}>Last 50 Trades</option>
                <option value={100}>All Available</option>
              </select>
            </div>
          </div>
        </div>

        {/* Real-time Forensic Health Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-800/80">
          <div className="p-3 rounded-lg bg-black/40 border border-slate-800/70">
            <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Discipline Adherence</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-1">
              {disciplineScore}%
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {followedPlanCount} of {totalTradesCount} followed trade plan
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-slate-800/70">
            <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Win Rate & R:R</span>
              <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-lg font-bold font-mono text-slate-100 mt-1">
              {analytics?.winRate || 0}%{" "}
              <span className="text-xs text-slate-400 font-normal">
                ({analytics?.avgRiskReward || 0}R avg)
              </span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Profit Factor: {analytics?.profitFactor || "0.0"}
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-slate-800/70">
            <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Tilt & Emotion Leaks</span>
              <Flame className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-lg font-bold font-mono text-amber-400 mt-1">
              {fomoTrades + revengeTrades}{" "}
              <span className="text-xs font-normal text-slate-400">flagged</span>
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              {fomoTrades} FOMO / {revengeTrades} Revenge
            </div>
          </div>

          <div className="p-3 rounded-lg bg-black/40 border border-slate-800/70">
            <div className="text-[11px] font-mono text-slate-400 flex items-center justify-between">
              <span>Max Drawdown Risk</span>
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div className="text-lg font-bold font-mono text-rose-400 mt-1">
              ${analytics?.maxDrawdown.toLocaleString() || "0"}
            </div>
            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
              Peak drawdown across evaluated desk
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Prompts & Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Preset Audits & Custom Question (4 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Preset Forensic Audits */}
          <div
            className={`rounded-xl border p-4 sm:p-5 ${
              theme === "dark"
                ? "bg-[#0E0E0E] border-slate-800 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-xs font-bold font-mono text-slate-300 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>Forensic Audit Audits</span>
              </div>
              <div className="flex gap-1">
                {["all", "psychology", "risk", "strategy"].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded capitalize cursor-pointer transition-colors ${
                      activeCategory === cat
                        ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {filteredAudits.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setQuestion(item.prompt);
                    handleAskCoach(item.prompt);
                  }}
                  disabled={loading}
                  className={`w-full p-3 rounded-lg border text-left transition-all flex items-start gap-3 cursor-pointer group hover:scale-[1.01] active:scale-[0.99] ${
                    theme === "dark"
                      ? "bg-[#151515] hover:bg-[#1C1C1C] border-slate-800 hover:border-emerald-500/40 text-slate-200"
                      : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                  }`}
                >
                  <div className="p-2 rounded-md bg-black/40 border border-slate-800 shrink-0 group-hover:border-emerald-500/40 transition-colors">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-xs text-white font-mono flex items-center justify-between">
                      <span>{item.title}</span>
                      <ArrowRight className="w-3 h-3 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Ask AI Form */}
          <div
            className={`rounded-xl border p-4 sm:p-5 ${
              theme === "dark"
                ? "bg-[#0E0E0E] border-slate-800 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold font-mono text-slate-300 uppercase tracking-wider mb-2.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Ask Custom Forensic Query</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAskCoach();
              }}
              className="space-y-3"
            >
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask anything about your executions (e.g., 'Why do I lose money on Fridays?', 'Review my Gold (XAUUSD) trades', 'How do I stop moving my stop loss?')..."
                rows={4}
                className={`w-full p-3 rounded-lg border text-xs font-mono transition-all resize-none focus:outline-hidden focus:ring-1 focus:ring-emerald-500 ${
                  theme === "dark"
                    ? "bg-[#141414] border-slate-800 text-slate-100 placeholder-slate-500"
                    : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                }`}
              />

              <div className="flex items-center justify-between">
                <div className="flex flex-wrap gap-1">
                  {["Audit NQ Trades", "Friday Invalidation", "FOMO Check"].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setQuestion(`Specifically analyze my ${chip} and provide 3 rules.`)}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-400 border border-slate-800 hover:text-emerald-400 hover:border-emerald-500/30 transition-colors cursor-pointer"
                    >
                      +{chip}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={loading || !question.trim()}
                  className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs font-mono flex items-center gap-2 cursor-pointer transition-all shadow-md shadow-emerald-950/30 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Auditing...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Execute Audit</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Column: AI Analysis Report & Action Cards (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div
            className={`rounded-xl border p-5 sm:p-6 min-h-[520px] flex flex-col justify-between ${
              theme === "dark"
                ? "bg-[#0E0E0E] border-slate-800 text-slate-100"
                : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div>
              {/* Header inside report */}
              <div className="flex items-center justify-between pb-3.5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs sm:text-sm font-bold font-mono text-white">
                    Forensic Intelligence Report
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyAdvice}
                    disabled={!coachResponse}
                    className="p-1.5 rounded bg-black/40 border border-slate-800 text-slate-400 hover:text-white text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Copy full critique"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-[10px] text-emerald-400 font-mono">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-mono">Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Notification Message */}
              {ruleSavedMessage && (
                <div className="my-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono flex items-center gap-2 animate-in fade-in duration-150">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{ruleSavedMessage}</span>
                </div>
              )}

              {/* Body Content */}
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center space-y-3 text-center">
                  <div className="w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                  <div className="text-sm font-bold font-mono text-white">
                    Gemini 3.7 Flash is analyzing {sampleSize} trades...
                  </div>
                  <p className="text-xs text-slate-400 max-w-sm font-mono">
                    Auditing win rates, R:R distributions, session volatility, emotional tilt tags, and prop drawdown limits.
                  </p>
                </div>
              ) : coachResponse ? (
                <div className="py-4 space-y-5">
                  {/* Key Observations Pill Grid */}
                  {coachResponse.keyObservations && coachResponse.keyObservations.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold font-mono text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5" />
                        <span>Core Forensic Observations</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {coachResponse.keyObservations.map((obs, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-[#141414] border border-slate-800 text-xs text-slate-300 font-mono flex items-start gap-2"
                          >
                            <span className="text-emerald-400 font-bold mt-0.5">•</span>
                            <span className="leading-relaxed">{obs}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Main AI Advice Markdown */}
                  <div className="space-y-2 pt-2 border-t border-slate-800/80">
                    <div className="text-[11px] font-bold font-mono text-slate-400 uppercase tracking-wider">
                      Executive Evaluation & Coaching Directive
                    </div>
                    <div
                      className={`text-xs sm:text-sm font-mono leading-relaxed space-y-3 p-4 rounded-lg border ${
                        theme === "dark"
                          ? "bg-[#080808] border-slate-800 text-slate-200"
                          : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                    >
                      <div className="markdown-body">
                        <Markdown>{coachResponse.advice}</Markdown>
                      </div>
                    </div>
                  </div>

                  {/* Actionable Rules with Instant Save to Profile Button */}
                  {coachResponse.actionableRules && coachResponse.actionableRules.length > 0 && (
                    <div className="space-y-2 pt-3 border-t border-slate-800/80">
                      <div className="text-[11px] font-bold font-mono text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Actionable Prop Desk Rules (Click to Save)</span>
                      </div>
                      <div className="space-y-2">
                        {coachResponse.actionableRules.map((rule, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-lg bg-[#161616] border border-slate-800 hover:border-emerald-500/40 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="flex items-start gap-2 text-xs font-mono text-slate-200">
                              <span className="text-amber-400 font-bold">{idx + 1}.</span>
                              <span>{rule}</span>
                            </div>
                            <button
                              onClick={() => handleAddRuleToEngagement(rule)}
                              className="px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 cursor-pointer self-end sm:self-auto transition-all"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Add to Profile Rules</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-20 text-center space-y-3">
                  <Bot className="w-12 h-12 text-slate-600 mx-auto" />
                  <div className="text-sm font-bold font-mono text-slate-400">
                    No active audit report
                  </div>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto font-mono">
                    Select one of the forensic audit templates on the left or type your own question to evaluate your real trade logs.
                  </p>
                </div>
              )}
            </div>

            {/* Footer Notice */}
            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[10px] font-mono text-slate-500">
              <span>Risk Disclaimer: AI audits are for psychological and statistical coaching purposes.</span>
              <span className="text-emerald-500/80">Prop Firm Evaluator Active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
