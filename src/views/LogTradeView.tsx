import React, { useState, useEffect } from "react";
import {
  PropAccount,
  Strategy,
  Trade,
  TradeDirection,
  AssetClass,
  SessionType,
  TimeFrame,
  MarketCondition,
  TradeScreenshot,
  VisionExtractedTrade,
} from "../types";
import { ImageUploadModal } from "../components/ImageUploadModal";
import { VisionImportModal } from "../components/VisionImportModal";
import confetti from "canvas-confetti";
import {
  PenTool,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Shield,
  Layers,
  Sparkles,
  CheckCircle2,
  XCircle,
  Star,
  Image as ImageIcon,
  Plus,
  Trash2,
  Clock,
  Calendar,
  Zap,
  Info,
  Check,
  UploadCloud,
  Eye,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Brain,
  Target,
  Copy,
  CheckSquare,
  Square,
  RotateCcw,
  Sliders,
  Calculator,
  BookOpen,
  ShieldCheck,
  Coffee,
} from "lucide-react";

interface LogTradeViewProps {
  accounts: PropAccount[];
  strategies: Strategy[];
  selectedAccountId: string;
  onSaveTrade: (data: Partial<Trade>, copyAccountTrades?: Partial<Trade>[]) => Promise<void>;
  editTradeData?: Trade | null;
  onCancelEdit?: () => void;
  initialEntryMode?: "trade" | "no_trade";
  theme: "dark" | "light";
}

const COMMON_SYMBOLS = ["NQ", "ES", "EURUSD", "GBPUSD", "XAUUSD", "BTCUSDT", "NVDA", "AAPL"];
const NO_TRADE_REASONS = [
  "No A+ Playbook Setup Formed",
  "Choppy / Low-Volume Consolidation",
  "High-Impact Red Folder News (CPI / FOMC / NFP)",
  "Price Missed Limit / Unfilled Order",
  "Avoided Late Entry / Chasing Price",
  "Daily / Weekly Profit Target Already Secured",
  "Suboptimal Mental State / Fatigue",
  "Daily Risk / Drawdown Protection Rule",
  "Bank Holiday / Thin Liquidity",
  "Higher Timeframe Bias Unclear / Conflicting",
];
const COMMON_CONFLUENCES = [
  "Liquidity Sweep",
  "Fair Value Gap (FVG)",
  "Order Block (OB)",
  "Market Structure Shift (MSS)",
  "Break of Structure (BOS)",
  "VWAP Alignment",
  "Key S/R Level",
  "Supply & Demand Zone",
  "Volume Delta Confirmation",
  "High Impact News Catalyst",
  "Judas Swing",
  "Fibonacci Golden Zone",
];
const EMOTIONAL_TAGS = [
  "Discipline",
  "Patience",
  "Calm",
  "Focused",
  "FOMO",
  "Revenge Trade",
  "Hesitation",
  "Overconfidence",
  "Fear of Loss",
  "Greed",
  "Impatience",
  "Boredom",
  "Distracted",
];

export const LogTradeView: React.FC<LogTradeViewProps> = ({
  accounts,
  strategies,
  selectedAccountId,
  onSaveTrade,
  editTradeData,
  onCancelEdit,
  initialEntryMode = "trade",
  theme,
}) => {
  // Entry Mode: Executed Trade vs Daily No-Trade Sit-Out Journal
  const [entryMode, setEntryMode] = useState<"trade" | "no_trade">(
    editTradeData?.isNoTradeDay || editTradeData?.entryType === "no_trade"
      ? "no_trade"
      : initialEntryMode
  );
  const [noTradeReason, setNoTradeReason] = useState<string>(
    editTradeData?.noTradeReason || "No A+ Playbook Setup Formed"
  );
  const [customNoTradeReason, setCustomNoTradeReason] = useState("");

  useEffect(() => {
    if (editTradeData) {
      if (editTradeData.isNoTradeDay || editTradeData.entryType === "no_trade") {
        setEntryMode("no_trade");
        if (editTradeData.noTradeReason) setNoTradeReason(editTradeData.noTradeReason);
      } else {
        setEntryMode("trade");
      }
    } else if (initialEntryMode) {
      setEntryMode(initialEntryMode);
    }
  }, [editTradeData, initialEntryMode]);

  // Section 1: Basic & Timing
  const [accountId, setAccountId] = useState(
    editTradeData?.accountId || (selectedAccountId !== "all" ? selectedAccountId : accounts[0]?.id || "")
  );
  const [symbol, setSymbol] = useState(editTradeData?.symbol || "NQ");
  const [direction, setDirection] = useState<TradeDirection>(editTradeData?.direction || "LONG");
  const [assetClass, setAssetClass] = useState<AssetClass>(editTradeData?.assetClass || "futures");
  const [session, setSession] = useState<SessionType>(editTradeData?.session || "NY AM");
  const [date, setDate] = useState(editTradeData?.date || new Date().toISOString().split("T")[0]);
  const [entryTime, setEntryTime] = useState(editTradeData?.entryTime || "09:45");
  const [exitTime, setExitTime] = useState(editTradeData?.exitTime || "10:15");
  const [timeframe, setTimeframe] = useState<TimeFrame>(editTradeData?.timeframe || "5m");

  // Section 2: Financials & Pricing
  const [contractsOrLots, setContractsOrLots] = useState(String(editTradeData?.contractsOrLots || "2"));
  const [entryPrice, setEntryPrice] = useState(String(editTradeData?.entryPrice || "19800.00"));
  const [exitPrice, setExitPrice] = useState(String(editTradeData?.exitPrice || "19850.00"));
  const [stopLoss, setStopLoss] = useState(String(editTradeData?.stopLoss || "19780.00"));
  const [takeProfit, setTakeProfit] = useState(String(editTradeData?.takeProfit || "19860.00"));
  const [commission, setCommission] = useState(String(editTradeData?.commission || "8.50"));
  const [customPnl, setCustomPnl] = useState(editTradeData ? String(editTradeData.pnl) : "");
  const [useCustomPnl, setUseCustomPnl] = useState(Boolean(editTradeData));

  // Section 3: Strategy & Confluence
  const [strategyId, setStrategyId] = useState(editTradeData?.strategyId || strategies[0]?.id || "");
  const [confluences, setConfluences] = useState<string[]>(
    editTradeData?.confluences || ["Liquidity Sweep", "Fair Value Gap (FVG)"]
  );
  const [availableConfluences, setAvailableConfluences] = useState<string[]>(() => {
    let savedCustom: string[] = [];
    try {
      const raw = localStorage.getItem("proptrade_custom_confluences");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          savedCustom = parsed.filter((item) => typeof item === "string" && item.trim().length > 0);
        }
      }
    } catch {}
    const initialFromEdit = (editTradeData?.confluences || []).filter(
      (c) => typeof c === "string" && c.trim().length > 0
    );
    const merged = [...COMMON_CONFLUENCES];
    [...savedCustom, ...initialFromEdit].forEach((c) => {
      const trimmed = c.trim();
      if (trimmed && !merged.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) {
        merged.push(trimmed);
      }
    });
    return merged;
  });
  const [customConfluenceInput, setCustomConfluenceInput] = useState("");
  const [marketCondition, setMarketCondition] = useState<MarketCondition>(editTradeData?.marketCondition || "trending");

  // Section 4: Psychology & Emotions
  const [preConfidence, setPreConfidence] = useState(editTradeData?.preConfidence || 4);
  const [emotionalState, setEmotionalState] = useState<string[]>(editTradeData?.emotionalState || ["Discipline", "Patience"]);
  const [mentalStateNotes, setMentalStateNotes] = useState(editTradeData?.mentalStateNotes || "");

  // Section 5: Execution Review & Screenshots
  const [entryQuality, setEntryQuality] = useState(editTradeData?.entryQuality || 4);
  const [exitQuality, setExitQuality] = useState(editTradeData?.exitQuality || 4);
  const [planFollowed, setPlanFollowed] = useState(editTradeData?.planFollowed !== undefined ? editTradeData.planFollowed : true);
  const [whatWentWell, setWhatWentWell] = useState(editTradeData?.whatWentWell || "");
  const [whatToImprove, setWhatToImprove] = useState(editTradeData?.whatToImprove || "");
  const [lessonsLearned, setLessonsLearned] = useState(editTradeData?.lessonsLearned || "");
  const [screenshots, setScreenshots] = useState<TradeScreenshot[]>(editTradeData?.screenshots || []);
  const [tags, setTags] = useState<string[]>(editTradeData?.tags || []);

  // Multi-Account Copy Trade State
  const [isCopyTradeMode, setIsCopyTradeMode] = useState(false);
  const [selectedCopyAccountIds, setSelectedCopyAccountIds] = useState<string[]>(() => {
    return accounts.map((a) => a.id);
  });
  const [copySizingMode, setCopySizingMode] = useState<"identical" | "proportional">("identical");
  const [accountAllocations, setAccountAllocations] = useState<
    Record<string, { pnl?: string; riskAmount?: string; contracts?: string }>
  >({});

  const [isScreenshotModalOpen, setIsScreenshotModalOpen] = useState(false);
  const [isVisionModalOpen, setIsVisionModalOpen] = useState(false);
  const [visionAppliedData, setVisionAppliedData] = useState<VisionExtractedTrade | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleApplyVisionData = (data: VisionExtractedTrade) => {
    setSymbol(data.symbol);
    setDirection(data.direction);
    setAssetClass(data.assetClass);
    setSession(data.session);
    setDate(data.date);
    setEntryTime(data.entryTime);
    setExitTime(data.exitTime);
    setTimeframe(data.timeframe);
    setContractsOrLots(String(data.contractsOrLots || 1));
    setEntryPrice(String(data.entryPrice));
    setExitPrice(String(data.exitPrice));
    setStopLoss(String(data.stopLoss));
    setTakeProfit(String(data.takeProfit));
    setCustomPnl(String(data.pnl));
    setUseCustomPnl(true);
    setConfluences(data.confluences);
    setMarketCondition(data.marketCondition);

    if (data.detectedPatterns && data.detectedPatterns.length > 0) {
      setWhatWentWell(data.detectedPatterns.join(". "));
    }
    if (data.potentialIssues && data.potentialIssues.length > 0) {
      setWhatToImprove(data.potentialIssues.join(". "));
    }
    if (data.rawSummary) {
      setLessonsLearned(data.rawSummary);
    }
    if (data.psychologyInsights) {
      setMentalStateNotes(data.psychologyInsights);
    }

    if (data.chartScreenshotUrl) {
      const newSc: TradeScreenshot = {
        id: `sc-vision-${Date.now()}`,
        type: "entry",
        url: data.chartScreenshotUrl,
        caption: `Claude Vision Analysis: ${data.symbol} ${data.direction} (${data.rMultiple}R)`,
      };
      setScreenshots((prev) => [...prev.filter((s) => s.url !== data.chartScreenshotUrl), newSc]);
    }

    const matchedStrat = strategies.find(
      (s) =>
        s.name.toLowerCase().includes(data.suggestedStrategy?.toLowerCase() || "") ||
        s.category.toLowerCase().includes(data.confluences[0]?.toLowerCase() || "")
    );
    if (matchedStrat) {
      setStrategyId(matchedStrat.id);
    }

    setVisionAppliedData(data);
  };

  // Dynamic Live Financials Calculation
  const entryP = parseFloat(entryPrice) || 0;
  const exitP = parseFloat(exitPrice) || 0;
  const slP = parseFloat(stopLoss) || 0;
  const tpP = parseFloat(takeProfit) || 0;
  const size = parseFloat(contractsOrLots) || 1;
  const comm = parseFloat(commission) || 0;

  // Auto-estimate PnL if not overridden
  let calculatedPnl = 0;
  let calculatedR = 0;
  let calculatedRiskAmount = 0;

  const pointDiff = direction === "LONG" ? exitP - entryP : entryP - exitP;
  const slDiff = direction === "LONG" ? entryP - slP : slP - entryP;

  // Multiplier heuristic based on asset
  let multiplier = 1;
  if (symbol.includes("NQ")) multiplier = 20; // $20/point per NQ contract
  else if (symbol.includes("ES")) multiplier = 50; // $50/point per ES contract
  else if (symbol.includes("XAU") || symbol.includes("GOLD")) multiplier = 100;
  else if (assetClass === "forex") multiplier = 100000; // standard lot
  else if (assetClass === "crypto") multiplier = 1;

  if (slDiff > 0) {
    calculatedRiskAmount = slDiff * size * multiplier;
  } else {
    calculatedRiskAmount = 500; // fallback
  }

  if (useCustomPnl && customPnl !== "") {
    calculatedPnl = parseFloat(customPnl) || 0;
  } else {
    calculatedPnl = pointDiff * size * multiplier;
  }

  if (calculatedRiskAmount > 0) {
    calculatedR = parseFloat((calculatedPnl / calculatedRiskAmount).toFixed(2));
  } else {
    calculatedR = calculatedPnl > 0 ? 2.0 : -1.0;
  }

  const toggleConfluence = (c: string) => {
    setConfluences((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const addCustomConfluence = () => {
    const trimmed = customConfluenceInput.trim();
    if (!trimmed) return;

    // Find if an existing confluence matches case-insensitively
    const existingMatch = availableConfluences.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    const targetConfluence = existingMatch || trimmed;

    if (!existingMatch) {
      const nextAvailable = [...availableConfluences, targetConfluence];
      setAvailableConfluences(nextAvailable);
      try {
        const customOnly = nextAvailable.filter(
          (item) => !COMMON_CONFLUENCES.some((base) => base.toLowerCase() === item.toLowerCase())
        );
        localStorage.setItem("proptrade_custom_confluences", JSON.stringify(customOnly));
      } catch {}
    }

    setConfluences((prev) =>
      prev.some((c) => c.toLowerCase() === targetConfluence.toLowerCase())
        ? prev
        : [...prev, targetConfluence]
    );
    setCustomConfluenceInput("");
  };

  const removeCustomConfluence = (c: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextAvailable = availableConfluences.filter((item) => item !== c);
    setAvailableConfluences(nextAvailable);
    setConfluences((prev) => prev.filter((item) => item !== c));
    try {
      const customOnly = nextAvailable.filter(
        (item) => !COMMON_CONFLUENCES.some((base) => base.toLowerCase() === item.toLowerCase())
      );
      localStorage.setItem("proptrade_custom_confluences", JSON.stringify(customOnly));
    } catch {}
  };

  const allDisplayedConfluences = React.useMemo(() => {
    const list = [...availableConfluences];
    confluences.forEach((c) => {
      if (c && !list.some((item) => item.toLowerCase() === c.toLowerCase())) {
        list.push(c);
      }
    });
    return list;
  }, [availableConfluences, confluences]);

  const toggleEmotion = (emo: string) => {
    if (emotionalState.includes(emo)) {
      setEmotionalState(emotionalState.filter((e) => e !== emo));
    } else {
      setEmotionalState([...emotionalState, emo]);
    }
  };

  const handleAddScreenshot = (sc: TradeScreenshot) => {
    setScreenshots([...screenshots, sc]);
  };

  const handleRemoveScreenshot = (id: string) => {
    setScreenshots(screenshots.filter((s) => s.id !== id));
  };

  // Helper to get allocation parameters for a given account (with fallback to master/proportional)
  const getAllocation = (targetAccId: string) => {
    const custom = accountAllocations[targetAccId];
    const targetAcc = accounts.find((a) => a.id === targetAccId);
    const primaryAcc = accounts.find((a) => a.id === (accountId || accounts[0]?.id));
    const primaryBalance = primaryAcc?.initialBalance || primaryAcc?.currentBalance || 50000;
    const targetBalance = targetAcc?.initialBalance || targetAcc?.currentBalance || 50000;
    const ratio = copySizingMode === "proportional" && primaryBalance > 0 ? targetBalance / primaryBalance : 1;

    const basePnl = Math.round(calculatedPnl * ratio * 100) / 100;
    const baseRisk = Math.round(calculatedRiskAmount * ratio * 100) / 100;
    const baseSize = Math.max(1, Math.round(size * ratio * 10) / 10);

    const effectivePnl = custom?.pnl !== undefined ? custom.pnl : String(basePnl);
    const effectiveRisk = custom?.riskAmount !== undefined ? custom.riskAmount : String(baseRisk);
    const effectiveContracts = custom?.contracts !== undefined ? custom.contracts : String(baseSize);

    const numericPnl = effectivePnl !== "" && !isNaN(parseFloat(effectivePnl)) ? parseFloat(effectivePnl) : basePnl;
    const numericRisk = effectiveRisk !== "" && !isNaN(parseFloat(effectiveRisk)) ? parseFloat(effectiveRisk) : baseRisk;
    const numericContracts =
      effectiveContracts !== "" && !isNaN(parseFloat(effectiveContracts)) ? parseFloat(effectiveContracts) : baseSize;

    return {
      pnl: effectivePnl,
      riskAmount: effectiveRisk,
      contracts: effectiveContracts,
      numericPnl,
      numericRisk,
      numericContracts,
    };
  };

  const updateAccountAllocation = (
    targetAccId: string,
    field: "pnl" | "riskAmount" | "contracts",
    value: string
  ) => {
    setAccountAllocations((prev) => {
      const cur = getAllocation(targetAccId);
      const currentEntry = prev[targetAccId] || {
        pnl: cur.pnl,
        riskAmount: cur.riskAmount,
        contracts: cur.contracts,
      };
      return {
        ...prev,
        [targetAccId]: {
          ...currentEntry,
          [field]: value,
        },
      };
    });
  };

  const handleSyncAllAllocationsWithMaster = () => {
    const next: Record<string, { pnl: string; riskAmount: string; contracts: string }> = {};
    for (const accId of selectedCopyAccountIds) {
      next[accId] = {
        pnl: String(calculatedPnl),
        riskAmount: String(Math.round(calculatedRiskAmount)),
        contracts: String(size),
      };
    }
    setAccountAllocations(next);
  };

  const handleDistributeProportionalAllocations = () => {
    const primaryAcc = accounts.find((a) => a.id === (accountId || accounts[0]?.id));
    const primaryBal = primaryAcc?.initialBalance || primaryAcc?.currentBalance || 50000;
    const next: Record<string, { pnl: string; riskAmount: string; contracts: string }> = {};
    for (const accId of selectedCopyAccountIds) {
      const acc = accounts.find((a) => a.id === accId);
      const bal = acc?.initialBalance || acc?.currentBalance || 50000;
      const ratio = primaryBal > 0 ? bal / primaryBal : 1;
      next[accId] = {
        pnl: String(Math.round(calculatedPnl * ratio * 100) / 100),
        riskAmount: String(Math.round(calculatedRiskAmount * ratio * 100) / 100),
        contracts: String(Math.max(1, Math.round(size * ratio * 10) / 10)),
      };
    }
    setAccountAllocations(next);
  };

  const handleClearAllocations = () => {
    setAccountAllocations({});
  };

  const totalCombinedPnl =
    isCopyTradeMode && selectedCopyAccountIds.length > 1
      ? selectedCopyAccountIds.reduce((sum, accId) => sum + getAllocation(accId).numericPnl, 0)
      : calculatedPnl;

  const totalCombinedRisk =
    isCopyTradeMode && selectedCopyAccountIds.length > 1
      ? selectedCopyAccountIds.reduce((sum, accId) => sum + getAllocation(accId).numericRisk, 0)
      : calculatedRiskAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const selectedStrat = strategies.find((s) => s.id === strategyId);

    // Primary account ID
    const primaryAccId = accountId || accounts[0]?.id || "acc-1";

    const isCopyBatch = isCopyTradeMode && selectedCopyAccountIds.length > 1 && !editTradeData;
    const copyGroupId = isCopyBatch ? `ctg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}` : undefined;

    // Helper to generate trade payload for a given account with individual custom PnL and risk amount
    const buildPayloadForAccount = (targetAccId: string): Partial<Trade> => {
      if (entryMode === "no_trade") {
        const effectiveReason = customNoTradeReason.trim() || noTradeReason || "No A+ Playbook Setup Formed";
        return {
          accountId: targetAccId,
          symbol: (symbol || "MARKET").toUpperCase(),
          direction,
          assetClass,
          session,
          date,
          entryTime,
          exitTime,
          timeframe,
          contractsOrLots: 0,
          entryPrice: 0,
          exitPrice: 0,
          stopLoss: 0,
          takeProfit: 0,
          pnl: 0,
          pnlPercentage: 0,
          rMultiple: 0,
          commission: 0,
          riskedAmount: 0,
          strategyId,
          strategyName: "No-Trade Day Journal",
          confluences,
          marketCondition,
          preConfidence,
          emotionalState: emotionalState.length > 0 ? emotionalState : ["Discipline", "Patience"],
          mentalStateNotes:
            mentalStateNotes.trim() ||
            `No trade taken on ${date} (${session}): ${effectiveReason}. Stayed flat to protect prop capital.`,
          entryQuality: preConfidence,
          exitQuality: preConfidence,
          planFollowed,
          whatWentWell:
            whatWentWell.trim() ||
            `Disciplined sit-out (${effectiveReason}). Protected evaluation/funded drawdown with zero forced trades.`,
          whatToImprove,
          lessonsLearned,
          screenshots,
          isNoTradeDay: true,
          entryType: "no_trade",
          noTradeReason: effectiveReason,
          tags: ["No-Trade Day", effectiveReason, symbol || "MARKET", session].filter(Boolean),
        };
      }

      const targetAcc = accounts.find((a) => a.id === targetAccId);
      const alloc = getAllocation(targetAccId);

      const accountSize = alloc.numericContracts;
      const accountPnl = alloc.numericPnl;
      const accountCommission = comm;
      const accountRisk = alloc.numericRisk;
      const targetBal = targetAcc?.initialBalance || targetAcc?.currentBalance || 50000;
      const accountPnlPercentage = Number(((accountPnl / targetBal) * 100).toFixed(2));
      const accountR =
        accountRisk > 0 ? parseFloat((accountPnl / accountRisk).toFixed(2)) : accountPnl >= 0 ? 2.0 : -1.0;

      return {
        accountId: targetAccId,
        symbol: symbol.toUpperCase(),
        direction,
        assetClass,
        session,
        date,
        entryTime,
        exitTime,
        timeframe,
        contractsOrLots: accountSize,
        entryPrice: entryP,
        exitPrice: exitP,
        stopLoss: slP,
        takeProfit: tpP,
        pnl: accountPnl,
        pnlPercentage: accountPnlPercentage,
        rMultiple: accountR,
        commission: accountCommission,
        riskedAmount: accountRisk,
        strategyId,
        strategyName: selectedStrat ? selectedStrat.name : "Discretionary",
        confluences,
        marketCondition,
        preConfidence,
        emotionalState,
        mentalStateNotes,
        entryQuality,
        exitQuality,
        planFollowed,
        whatWentWell,
        whatToImprove,
        lessonsLearned,
        screenshots,
        isNoTradeDay: false,
        entryType: "trade",
        tags: [symbol, session, selectedStrat?.name || "Strategy", isCopyBatch ? "CopyTrade" : ""].filter(Boolean),
        ...(isCopyBatch
          ? {
              isCopyTrade: true,
              copyTradeGroupId: copyGroupId,
              copiedAccountsCount: selectedCopyAccountIds.length,
            }
          : {}),
      };
    };

    try {
      if (isCopyBatch) {
        const batchPayloads = selectedCopyAccountIds.map((accId) => buildPayloadForAccount(accId));
        await onSaveTrade(batchPayloads[0], batchPayloads);
      } else {
        const singlePayload = buildPayloadForAccount(primaryAccId);
        await onSaveTrade(singlePayload);
      }

      // Trigger Confetti celebration
      confetti({
        particleCount: isCopyBatch ? 120 : 80,
        spread: 80,
        origin: { y: 0.6 },
        colors: ["#10B981", "#06B6D4", "#F59E0B", "#8B5CF6"],
      });
    } catch (err) {
      console.error("Trade submit error:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Header Banner & Entry Mode Switcher */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors space-y-4 ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-xs"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center border ${
                entryMode === "no_trade"
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              }`}
            >
              {entryMode === "no_trade" ? <BookOpen className="w-4 h-4" /> : <PenTool className="w-4 h-4" />}
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                {editTradeData
                  ? entryMode === "no_trade"
                    ? "Edit Daily No-Trade Journal Entry"
                    : "Edit Logged Trade"
                  : entryMode === "no_trade"
                  ? "Daily No-Trade Journal & Stand-Down Log"
                  : "5-Section Comprehensive Trade Logger"}
              </h1>
              <p className="text-xs text-slate-400 font-mono">
                {entryMode === "no_trade"
                  ? "Log your daily market attendance, document why you took 0 trades today, and build your discipline streak"
                  : "Institutional execution review, psychology tracking, and automated prop risk calculation"}
              </p>
            </div>
          </div>

          {editTradeData && onCancelEdit && (
            <button
              onClick={onCancelEdit}
              className="px-3 py-1.5 rounded text-xs font-semibold bg-[#181818] hover:bg-slate-800 border border-slate-800 text-slate-300 cursor-pointer shrink-0"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {/* Mode Selector: Executed Trade vs Daily No-Trade Journal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-800/80">
          <button
            type="button"
            id="mode-btn-executed-trade"
            onClick={() => setEntryMode("trade")}
            className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
              entryMode === "trade"
                ? "bg-emerald-950/30 border-emerald-500/50 text-white shadow-xs"
                : "bg-[#161616] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center font-mono font-bold text-xs ${
                  entryMode === "trade"
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-mono uppercase tracking-wide">
                  Log Executed Trade
                </div>
                <div className="text-[11px] text-slate-400">
                  Record entry/exit prices, P&amp;L, risk math &amp; execution review
                </div>
              </div>
            </div>
            {entryMode === "trade" && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          </button>

          <button
            type="button"
            id="mode-btn-no-trade-day"
            onClick={() => {
              setEntryMode("no_trade");
              setIsCopyTradeMode(false);
            }}
            className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
              entryMode === "no_trade"
                ? "bg-amber-950/30 border-amber-500/50 text-white shadow-xs"
                : "bg-[#161616] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-8 h-8 rounded-md flex items-center justify-center font-mono font-bold text-xs ${
                  entryMode === "no_trade"
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-400"
                }`}
              >
                <Coffee className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold font-mono uppercase tracking-wide flex items-center gap-1.5">
                  <span>No-Trade Day Journal</span>
                  <span className="text-[10px] font-mono text-amber-400 font-normal">
                    · Daily Sit-Out Log
                  </span>
                </div>
                <div className="text-[11px] text-slate-400">
                  Journal why you didn&apos;t take a trade on a particular day
                </div>
              </div>
            </div>
            {entryMode === "no_trade" && <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />}
          </button>
        </div>
      </div>

      {/* Claude Vision AI Screenshot Auto-Import Banner (Only in Executed Trade Mode) */}
      {entryMode === "trade" && (
      <div
        id="claude-vision-trade-banner"
        className={`p-4 sm:p-5 rounded-xl border transition-all ${
          theme === "dark"
            ? "bg-gradient-to-r from-purple-950/40 via-[#131313] to-slate-900 border-purple-500/30 text-slate-100 shadow-lg shadow-purple-950/20"
            : "bg-gradient-to-r from-purple-50 via-white to-slate-50 border-purple-200 text-slate-900 shadow-xs"
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center justify-center shrink-0 shadow-xs">
              <Sparkles className="w-5 h-5 animate-pulse text-purple-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold font-mono tracking-tight text-white flex items-center gap-1.5">
                  <span>AI Screenshot Auto-Import</span>
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-purple-400" /> Claude Vision API
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-1 leading-relaxed">
                Upload trading charts from TradingView, MT4/5, or NinjaTrader. Claude extracts entry/exit prices, P&L, timeframe, setups, and detects hidden execution flaws.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsVisionModalOpen(true)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs font-mono flex items-center justify-center gap-2 cursor-pointer transition-all shadow-md shadow-purple-950/30 shrink-0 hover:scale-[1.02] active:scale-[0.98]"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Scan Screenshot with Claude Vision</span>
          </button>
        </div>

        {/* Display Vision Applied Feedback if active */}
        {visionAppliedData && (
          <div className="mt-4 pt-3.5 border-t border-purple-500/20 space-y-2.5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
              <div className="flex items-center gap-2 text-emerald-400 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Extracted: {visionAppliedData.symbol} {visionAppliedData.direction} ({visionAppliedData.timeframe}) • {visionAppliedData.rMultiple}R • P&L: ${visionAppliedData.pnl.toLocaleString()}</span>
              </div>
              <button
                type="button"
                onClick={() => setVisionAppliedData(null)}
                className="text-[11px] text-slate-400 hover:text-white underline cursor-pointer"
              >
                Dismiss Banner
              </button>
            </div>

            {visionAppliedData.detectedPatterns && visionAppliedData.detectedPatterns.length > 0 && (
              <div className="p-2.5 rounded-lg bg-black/40 border border-purple-500/20 text-[11px] font-mono text-purple-200 space-y-1">
                <span className="font-bold text-purple-300">Identified Chart Patterns: </span>
                <span>{visionAppliedData.detectedPatterns.join(" • ")}</span>
              </div>
            )}

            {visionAppliedData.potentialIssues && visionAppliedData.potentialIssues.length > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] font-mono text-amber-300 flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                <div>
                  <span className="font-bold">Detected Execution Warnings: </span>
                  <span>{visionAppliedData.potentialIssues.join(" • ")}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* SECTION 1: Account, Asset, Timing & Direction */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <span
                className={`w-5 h-5 rounded font-bold text-[11px] font-mono flex items-center justify-center ${
                  entryMode === "no_trade"
                    ? "bg-amber-500/20 text-amber-400"
                    : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                1
              </span>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                {entryMode === "no_trade"
                  ? "Journal Date, Monitored Session & Watched Instrument"
                  : "Desk, Instrument & Execution Timing"}
              </h2>
            </div>

            {/* Copy Trading / Multi-Account Replication Toggle */}
            {entryMode === "trade" && !editTradeData && accounts.length > 1 && (
              <button
                type="button"
                id="toggle-copy-trade-mode-btn"
                onClick={() => {
                  const nextState = !isCopyTradeMode;
                  setIsCopyTradeMode(nextState);
                  if (nextState && selectedCopyAccountIds.length === 0) {
                    setSelectedCopyAccountIds(accounts.map((a) => a.id));
                  }
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs ${
                  isCopyTradeMode
                    ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 text-white border-purple-400 shadow-purple-900/30"
                    : theme === "dark"
                    ? "bg-[#181818] hover:bg-slate-800 text-purple-400 border-purple-500/40"
                    : "bg-purple-50 hover:bg-purple-100 text-purple-700 border-purple-300"
                }`}
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isCopyTradeMode ? "⚡ Copy Trade Mode Active" : "⚡ Copy Trade Across Accounts"}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isCopyTradeMode ? "bg-black/40 text-white" : "bg-purple-500/20 text-purple-300"
                  }`}
                >
                  {isCopyTradeMode ? `${selectedCopyAccountIds.length}/${accounts.length} Desks` : `${accounts.length} Desks`}
                </span>
              </button>
            )}
          </div>

          {/* Copy Trading Multi-Account Selector & Sizing Rules Box */}
          {isCopyTradeMode && !editTradeData && accounts.length > 1 && (
            <div className="mb-4 p-4 rounded-xl border border-purple-500/40 bg-gradient-to-br from-purple-950/30 via-[#141414] to-indigo-950/20 space-y-3 animate-in fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-purple-500/20">
                <div>
                  <div className="flex items-center gap-2">
                    <Copy className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-bold font-mono text-purple-300 uppercase tracking-wide">
                      Multi-Account Trade Copier Replication
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold">
                      Apex • Topstep • Replikanto
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Log this trade once — it will automatically be duplicated to all selected accounts in your journal!
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCopyAccountIds(accounts.map((a) => a.id))}
                    className="px-2 py-1 rounded bg-purple-600/25 hover:bg-purple-600/40 text-purple-200 border border-purple-500/40 text-[10px] font-mono font-bold transition-colors cursor-pointer"
                  >
                    Select All ({accounts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCopyAccountIds([accountId || accounts[0]?.id || ""])}
                    className="px-2 py-1 rounded bg-[#1f1f1f] hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-700 text-[10px] font-mono transition-colors cursor-pointer"
                  >
                    Primary Only
                  </button>
                </div>
              </div>

              {/* Accounts Selection Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {accounts.map((acc) => {
                  const isSelected = selectedCopyAccountIds.includes(acc.id);
                  const isPrimary = acc.id === accountId;

                  return (
                    <div
                      key={acc.id}
                      onClick={() => {
                        if (isSelected) {
                          if (selectedCopyAccountIds.length > 1) {
                            setSelectedCopyAccountIds(selectedCopyAccountIds.filter((id) => id !== acc.id));
                          }
                        } else {
                          setSelectedCopyAccountIds([...selectedCopyAccountIds, acc.id]);
                        }
                      }}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all flex items-start gap-2.5 select-none ${
                        isSelected
                          ? "bg-purple-950/40 border-purple-500 text-white shadow-xs"
                          : "bg-[#181818] border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="mt-0.5">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-purple-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold truncate text-slate-200">{acc.name}</span>
                          {isPrimary && (
                            <span className="text-[9px] font-mono px-1 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase font-bold shrink-0">
                              Leader
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 flex items-center justify-between mt-0.5">
                          <span>{acc.propFirm}</span>
                          <span className="text-emerald-400 font-bold">${acc.currentBalance.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Sizing & P&L Replication Strategy */}
              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono border-t border-purple-500/20">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="text-slate-400 font-bold">Copy Sizing Rule:</span>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="copySizingMode"
                      checked={copySizingMode === "identical"}
                      onChange={() => setCopySizingMode("identical")}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-slate-200">Identical (1:1 Contracts &amp; P&L)</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="copySizingMode"
                      checked={copySizingMode === "proportional"}
                      onChange={() => setCopySizingMode("proportional")}
                      className="text-purple-600 focus:ring-purple-500"
                    />
                    <span className="text-slate-200">Scale by Account Balance</span>
                  </label>
                </div>

                <div className="text-[11px] text-purple-300 font-bold flex items-center gap-1 shrink-0">
                  <Zap className="w-3.5 h-3.5 text-purple-400" />
                  <span>Replicating to {selectedCopyAccountIds.length} Accounts Simultaneously</span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* Prop Account */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {isCopyTradeMode ? "Leader / Master Account Desk" : "Target Account Desk"}
              </label>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-hidden text-xs"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} (${acc.currentBalance.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            {/* Symbol / Asset */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Symbol / Ticker</label>
              <input
                type="text"
                required
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="e.g. NQ, ES, EURUSD, XAUUSD"
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-3 py-2 text-slate-100 font-mono uppercase font-bold focus:border-emerald-500 focus:outline-hidden text-xs"
              />
              <div className="flex flex-wrap gap-1 mt-1.5">
                {COMMON_SYMBOLS.slice(0, 5).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setSymbol(sym)}
                    className="px-1.5 py-0.5 rounded text-[10px] bg-[#181818] hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 cursor-pointer font-mono"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>

            {/* Direction LONG / SHORT (or Directional Bias in No-Trade Mode) */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                {entryMode === "no_trade" ? "HTF Directional Bias Watched" : "Direction"}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDirection("LONG")}
                  className={`py-2 rounded-md text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-all cursor-pointer font-mono ${
                    direction === "LONG"
                      ? "bg-emerald-600 text-white border-emerald-500"
                      : "bg-[#181818] text-slate-400 border-slate-800 hover:text-white"
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{entryMode === "no_trade" ? "BULLISH" : "LONG"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("SHORT")}
                  className={`py-2 rounded-md text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border transition-all cursor-pointer font-mono ${
                    direction === "SHORT"
                      ? "bg-rose-600 text-white border-rose-500"
                      : "bg-[#181818] text-slate-400 border-slate-800 hover:text-white"
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>{entryMode === "no_trade" ? "BEARISH" : "SHORT"}</span>
                </button>
              </div>
            </div>

            {/* Trading Session */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Trading Session</label>
              <select
                value={session}
                onChange={(e) => setSession(e.target.value as SessionType)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-hidden text-xs"
              >
                <option value="London">London (02:00 - 05:00 NY)</option>
                <option value="NY AM">NY AM (09:30 - 12:00 NY)</option>
                <option value="NY PM">NY PM (13:30 - 16:00 NY)</option>
                <option value="Asia">Asia Session (19:00 - 01:00 NY)</option>
                <option value="Pre-Market">Pre-Market (07:00 - 09:30 NY)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] text-slate-500 font-mono uppercase">
                  {entryMode === "no_trade" ? "Journal Date" : "Execution Date"}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDate(new Date().toISOString().split("T")[0])}
                    className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDate(new Date(Date.now() - 86400000).toISOString().split("T")[0])
                    }
                    className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    Yesterday
                  </button>
                </div>
              </div>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-1 font-mono uppercase">
                {entryMode === "no_trade" ? "Session Start Time" : "Entry Time"}
              </label>
              <input
                type="time"
                value={entryTime}
                onChange={(e) => setEntryTime(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-1 font-mono uppercase">
                {entryMode === "no_trade" ? "Session End Time" : "Exit Time"}
              </label>
              <input
                type="time"
                value={exitTime}
                onChange={(e) => setExitTime(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[10px] text-slate-500 mb-1 font-mono uppercase">
                {entryMode === "no_trade" ? "Chart Timeframe Watched" : "Execution Timeframe"}
              </label>
              <select
                value={timeframe}
                onChange={(e) => setTimeframe(e.target.value as TimeFrame)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden font-mono text-xs"
              >
                <option value="1m">1m</option>
                <option value="5m">5m</option>
                <option value="15m">15m</option>
                <option value="1h">1h</option>
                <option value="4h">4h</option>
                <option value="Daily">Daily</option>
              </select>
            </div>
          </div>
        </div>

        {/* SECTION 2 (NO-TRADE DAY MODE): Why I Did Not Take a Trade Today */}
        {entryMode === "no_trade" ? (
          <div
            className={`p-4 sm:p-5 rounded-lg border transition-colors ${
              theme === "dark"
                ? "bg-[#111111] border-amber-500/30 text-slate-100"
                : "bg-white border-amber-300 text-slate-900 shadow-xs"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-amber-500/20 text-amber-400 font-bold text-[11px] font-mono flex items-center justify-center">
                  2
                </span>
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400 font-mono">
                  Why I Didn&apos;t Take a Trade Today — Stand-Down Reason &amp; Daily Journal
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                $0.00 Risked &bull; Capital Preserved
              </span>
            </div>

            {/* Primary Stand-Down Reason Selector */}
            <div className="mb-4">
              <label className="block font-semibold text-slate-200 mb-2 text-xs">
                1. Select Primary Reason Why You Took No Trade Today:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                {NO_TRADE_REASONS.map((reason) => {
                  const isSelected = noTradeReason === reason && !customNoTradeReason.trim();
                  return (
                    <button
                      key={reason}
                      type="button"
                      onClick={() => {
                        setNoTradeReason(reason);
                        setCustomNoTradeReason("");
                      }}
                      className={`p-2.5 rounded-md border text-xs text-left font-mono transition-all flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? "bg-amber-950/40 border-amber-500/60 text-amber-300 font-bold"
                          : "bg-[#161616] border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      <span className="truncate">{reason}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-2" />}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="text-[11px] font-mono text-slate-400 shrink-0">
                  Or custom reason:
                </label>
                <input
                  type="text"
                  placeholder="Type a custom reason why you stayed out of the market today..."
                  value={customNoTradeReason}
                  onChange={(e) => setCustomNoTradeReason(e.target.value)}
                  className="flex-1 bg-[#181818] border border-slate-800 rounded-md px-3 py-1.5 text-slate-100 text-xs focus:border-amber-500 focus:outline-hidden font-mono"
                />
              </div>
            </div>

            {/* Detailed Explanation of Why No Trade Was Taken */}
            <div className="space-y-3 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-amber-300">
                    2. Detailed Explanation: Why I Did Not Take Any Trade on This Day *
                  </label>
                  <span className="text-[10px] font-mono text-slate-400">
                    Daily Journal Narrative
                  </span>
                </div>
                <textarea
                  rows={4}
                  required
                  id="no-trade-explanation-textarea"
                  placeholder="Explain in detail what happened during the session today and why you chose not to enter any trade. For example: 'Price swept London high at 09:45 AM on NQ, but failed to displace with volume or leave a clean 5m Fair Value Gap. Market stayed inside a tight 20-point chop range ahead of Fed speaker, so I followed my rules and sat on my hands.'"
                  value={mentalStateNotes}
                  onChange={(e) => setMentalStateNotes(e.target.value)}
                  className="w-full bg-[#181818] border border-slate-700 rounded-md px-3 py-2 text-slate-100 text-xs focus:border-amber-500 focus:outline-hidden leading-relaxed"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-emerald-400 mb-1">
                    Market Structure &amp; What Went Well By Staying Flat:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Recognized low-probability chop early, closed Tradovate DOM at 10:45 AM, and protected my funded drawdown."
                    value={whatWentWell}
                    onChange={(e) => setWhatWentWell(e.target.value)}
                    className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden resize-none text-xs"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-cyan-400 mb-1">
                    Key Takeaway &amp; Gameplan for Tomorrow&apos;s Session:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Wait for clean breakout of today's inside-day consolidation range tomorrow at NY Open."
                    value={lessonsLearned}
                    onChange={(e) => setLessonsLearned(e.target.value)}
                    className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden resize-none text-xs"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
        /* SECTION 2 (EXECUTED TRADE MODE): Financials, Pricing & Risk Calculation */
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[11px] font-mono flex items-center justify-center">
                2
              </span>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                Financials, Risk Math & Realized P&L
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[11px] text-slate-400 cursor-pointer flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={useCustomPnl}
                  onChange={(e) => setUseCustomPnl(e.target.checked)}
                  className="rounded text-emerald-500"
                />
                <span className="font-mono text-xs">Manual P&L Override</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Contracts / Lots</label>
              <input
                type="number"
                step="any"
                required
                value={contractsOrLots}
                onChange={(e) => setContractsOrLots(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 font-mono font-bold focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Entry Price</label>
              <input
                type="number"
                step="any"
                required
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 font-mono focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Exit Price</label>
              <input
                type="number"
                step="any"
                required
                value={exitPrice}
                onChange={(e) => setExitPrice(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 font-mono focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Stop Loss (SL)</label>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-rose-300 font-mono focus:border-rose-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Take Profit (TP)</label>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-emerald-300 font-mono focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Fees / Comm ($)</label>
              <input
                type="number"
                step="0.01"
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-300 font-mono focus:border-emerald-500 focus:outline-hidden text-xs"
              />
            </div>
          </div>

          {/* Direct Net P&L Manual / Exact Amount Card - Always Visible from first trade entry */}
          <div className="mt-3.5 p-3.5 rounded-lg border border-slate-800 bg-[#141414]/90 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-slate-200">Direct Realized Net P&amp;L ($)</span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                    useCustomPnl
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : "bg-slate-800 text-slate-400 border border-slate-700"
                  }`}
                >
                  {useCustomPnl ? "Manual Exact P&L Active" : "Auto-Calculating from Entry/Exit"}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomPnl(false);
                    setCustomPnl("");
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                    !useCustomPnl
                      ? "bg-emerald-600 text-white font-bold shadow-xs"
                      : "bg-[#1f1f1f] text-slate-400 hover:text-slate-200 border border-slate-700"
                  }`}
                >
                  Auto from Prices
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomPnl(true);
                    if (!customPnl) setCustomPnl(String(calculatedPnl || ""));
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer ${
                    useCustomPnl
                      ? "bg-emerald-600 text-white font-bold shadow-xs"
                      : "bg-[#1f1f1f] text-slate-400 hover:text-slate-200 border border-slate-700"
                  }`}
                >
                  Manual P&amp;L ($)
                </button>
                {useCustomPnl && (
                  <button
                    type="button"
                    title="Sync with formula calculated from entry & exit"
                    onClick={() => {
                      const pointDiff = direction === "LONG" ? exitP - entryP : entryP - exitP;
                      const p = pointDiff * size * multiplier - comm;
                      setCustomPnl(String(Math.round(p * 100) / 100));
                    }}
                    className="p-1 rounded bg-[#222] hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <input
                  type="number"
                  step="any"
                  id="direct-net-pnl-input"
                  placeholder={
                    useCustomPnl
                      ? "e.g. 1450.00 or -500.00"
                      : `Auto: ${calculatedPnl >= 0 ? "+" : ""}$${calculatedPnl.toFixed(2)} (click to enter exact P&L)`
                  }
                  value={customPnl}
                  onFocus={() => {
                    if (!useCustomPnl) {
                      setUseCustomPnl(true);
                      if (!customPnl && calculatedPnl !== 0) {
                        setCustomPnl(String(calculatedPnl));
                      }
                    }
                  }}
                  onChange={(e) => {
                    setCustomPnl(e.target.value);
                    setUseCustomPnl(true);
                  }}
                  className={`w-full bg-[#181818] border rounded-md px-3 py-2 font-mono font-bold text-sm focus:outline-hidden transition-all ${
                    useCustomPnl
                      ? "border-emerald-500 text-emerald-400 bg-emerald-950/10 shadow-xs"
                      : "border-slate-800 text-slate-400 focus:border-emerald-500"
                  }`}
                />
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Directly enter your actual broker executed P&amp;L (from Tradovate, Rithmic, NinjaTrader, MT5). When typed, it directly sets your journal P&amp;L.
              </p>
            </div>
          </div>

          {/* Real-time Calculated Outputs Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3.5 p-3 rounded-lg bg-[#0E0E0E] border border-slate-800">
            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 font-mono">Calculated Realized P&L</div>
              <div
                className={`text-base font-bold font-mono mt-0.5 ${
                  calculatedPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {calculatedPnl >= 0 ? "+" : ""}${calculatedPnl.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 font-mono">R:R Achieved</div>
              <div
                className={`text-base font-bold font-mono mt-0.5 ${
                  calculatedR >= 2 ? "text-emerald-400" : calculatedR > 0 ? "text-amber-400" : "text-rose-400"
                }`}
              >
                {calculatedR >= 0 ? "+" : ""}{calculatedR}R
              </div>
            </div>

            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 font-mono">Risked Amount</div>
              <div className="text-base font-bold font-mono text-slate-200 mt-0.5">
                ${Math.round(calculatedRiskAmount).toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[9px] uppercase font-bold text-slate-500 font-mono">Total Net Gain</div>
              <div className="text-base font-bold font-mono text-cyan-400 mt-0.5">
                ${(calculatedPnl - comm).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* SECTION 3: Strategy & Confluences */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800 mb-4">
            <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[11px] font-mono flex items-center justify-center">
              3
            </span>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
              Playbook Strategy & Confluence Checklist
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-3.5">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">Playbook Strategy Model</label>
              <select
                value={strategyId}
                onChange={(e) => setStrategyId(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-hidden text-xs"
              >
                {strategies.map((strat) => (
                  <option key={strat.id} value={strat.id}>
                    {strat.name} ({strat.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">Market State / Condition</label>
              <select
                value={marketCondition}
                onChange={(e) => setMarketCondition(e.target.value as MarketCondition)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-3 py-2 text-slate-100 focus:border-emerald-500 focus:outline-hidden capitalize text-xs"
              >
                <option value="trending">Trending (Clean Institutional Direction)</option>
                <option value="ranging">Ranging / Consolidation</option>
                <option value="volatile">Volatile (High impact catalyst)</option>
                <option value="reversal">Reversal (Exhaustion & Sweep)</option>
              </select>
            </div>
          </div>

          {/* Confluences Multi-Select Pill Checklist */}
          <div>
            <label className="block font-semibold text-slate-300 mb-2 text-xs">
              Select Institutional Confluences Present:
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {allDisplayedConfluences.map((c) => {
                const isSelected = confluences.includes(c);
                const isCustom = !COMMON_CONFLUENCES.includes(c);
                return (
                  <div
                    key={c}
                    onClick={() => toggleConfluence(c)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleConfluence(c);
                      }
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-medium border transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                      isSelected
                        ? "bg-emerald-950/70 text-emerald-300 border-emerald-500/50 font-semibold"
                        : "bg-[#181818] text-slate-400 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                    <span>{c}</span>
                    {isCustom && (
                      <button
                        type="button"
                        title={`Remove custom confluence "${c}"`}
                        onClick={(e) => removeCustomConfluence(c, e)}
                        className="ml-0.5 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <XCircle className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Custom Confluence Input */}
            <div className="flex gap-2 max-w-md">
              <input
                type="text"
                placeholder="Add custom confluence..."
                value={customConfluenceInput}
                onChange={(e) => setCustomConfluenceInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomConfluence();
                  }
                }}
                className="flex-1 bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 text-xs focus:border-emerald-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={addCustomConfluence}
                disabled={!customConfluenceInput.trim()}
                className="px-3 py-1.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600/30 disabled:opacity-40 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 3.5: Multi-Account Executed P&L & Risk Breakdown (Directly After Confluences) */}
        {entryMode === "trade" && accounts.length > 1 && (
          <div
            id="multi-account-pnl-breakdown"
            className={`p-4 sm:p-5 rounded-xl border transition-all ${
              isCopyTradeMode
                ? "border-purple-500/50 bg-gradient-to-br from-purple-950/20 via-[#121212] to-indigo-950/20 shadow-md shadow-purple-950/30"
                : theme === "dark"
                ? "bg-[#111111] border-slate-800 text-slate-100"
                : "bg-white border-slate-200 text-slate-900 shadow-xs"
            }`}
          >
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-500/30 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-purple-500/20 text-purple-400 font-bold text-xs font-mono flex items-center justify-center border border-purple-500/40">
                  ⚡
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-purple-300 font-mono">
                      Multi-Account Executed P&amp;L &amp; Risk Allocation
                    </h2>
                    {isCopyTradeMode && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold">
                        {selectedCopyAccountIds.length} Desks Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Set the exact executed P&amp;L and risk amount individually for each account desk below (all at once).
                  </p>
                </div>
              </div>

              {!isCopyTradeMode ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsCopyTradeMode(true);
                    if (selectedCopyAccountIds.length === 0) {
                      setSelectedCopyAccountIds(accounts.map((a) => a.id));
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Enable Multi-Account Copy Mode ({accounts.length} Desks)</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSyncAllAllocationsWithMaster}
                    className="px-2.5 py-1 rounded bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/40 text-[11px] font-mono font-bold transition-colors cursor-pointer flex items-center gap-1"
                    title="Fill all accounts with master trade PnL and Risk"
                  >
                    <Zap className="w-3 h-3 text-purple-400" />
                    <span>Fill All from Master (${calculatedPnl >= 0 ? "+" : ""}${calculatedPnl})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDistributeProportionalAllocations}
                    className="px-2.5 py-1 rounded bg-[#1c1c1c] hover:bg-slate-800 text-slate-300 border border-slate-700 text-[11px] font-mono transition-colors cursor-pointer flex items-center gap-1"
                    title="Scale PnL and risk based on account equity"
                  >
                    <Sliders className="w-3 h-3 text-slate-400" />
                    <span>Equity-Scale</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearAllocations}
                    className="px-2 py-1 rounded bg-[#1c1c1c] hover:bg-rose-950/40 text-slate-400 hover:text-rose-300 border border-slate-700 text-[11px] font-mono transition-colors cursor-pointer"
                    title="Reset to default values"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>

            {/* When Copy Trade Mode is active, render interactive accounts grid */}
            {isCopyTradeMode && (
              <div className="space-y-4">
                {/* Account Cards / Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {selectedCopyAccountIds.map((accId) => {
                    const acc = accounts.find((a) => a.id === accId);
                    if (!acc) return null;
                    const alloc = getAllocation(accId);
                    const isLeader = acc.id === (accountId || accounts[0]?.id);
                    const pnlNum = alloc.numericPnl;
                    const riskNum = alloc.numericRisk;
                    const achievedR =
                      riskNum > 0 ? (pnlNum / riskNum).toFixed(2) : pnlNum >= 0 ? "2.00" : "-1.00";
                    const accBal = acc.initialBalance || acc.currentBalance || 50000;
                    const returnPct = ((pnlNum / accBal) * 100).toFixed(2);

                    return (
                      <div
                        key={acc.id}
                        className={`p-3.5 rounded-lg border transition-all ${
                          isLeader
                            ? "bg-amber-950/15 border-amber-500/40"
                            : "bg-[#161616] border-slate-800"
                        }`}
                      >
                        {/* Account Info Header */}
                        <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-slate-800/80">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-bold text-xs truncate text-slate-200">{acc.name}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                              {acc.propFirm}
                            </span>
                            {isLeader && (
                              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 uppercase font-bold shrink-0">
                                Leader
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-emerald-400 font-bold shrink-0">
                            ${acc.currentBalance.toLocaleString()}
                          </div>
                        </div>

                        {/* Inputs: Executed P&L, Risk Amount, Size */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          {/* Executed P&L */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-[11px] font-bold text-slate-300 font-mono">
                                Executed P&amp;L ($)
                              </label>
                              <button
                                type="button"
                                title="Invert sign (+/-)"
                                onClick={() => {
                                  const cur = alloc.numericPnl;
                                  updateAccountAllocation(acc.id, "pnl", String(-cur));
                                }}
                                className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-[#222] hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                              >
                                +/-
                              </button>
                            </div>
                            <input
                              type="number"
                              step="any"
                              value={alloc.pnl}
                              onChange={(e) => updateAccountAllocation(acc.id, "pnl", e.target.value)}
                              className={`w-full rounded-md px-2.5 py-1.5 font-mono font-bold text-xs focus:outline-hidden border transition-colors ${
                                pnlNum >= 0
                                  ? "bg-emerald-950/25 border-emerald-500/50 text-emerald-400 focus:border-emerald-400"
                                  : "bg-rose-950/25 border-rose-500/50 text-rose-400 focus:border-rose-400"
                              }`}
                              placeholder="0.00"
                            />
                          </div>

                          {/* Risk Amount */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-300 font-mono mb-1">
                              Risk Amount ($)
                            </label>
                            <input
                              type="number"
                              step="any"
                              value={alloc.riskAmount}
                              onChange={(e) => updateAccountAllocation(acc.id, "riskAmount", e.target.value)}
                              className="w-full bg-[#111] border border-slate-800 rounded-md px-2.5 py-1.5 font-mono text-slate-200 text-xs focus:border-purple-500 focus:outline-hidden"
                              placeholder="500.00"
                            />
                          </div>

                          {/* Contracts / Lots */}
                          <div>
                            <label className="block text-[11px] font-bold text-slate-300 font-mono mb-1">
                              Contracts / Lots
                            </label>
                            <input
                              type="number"
                              step="any"
                              value={alloc.contracts}
                              onChange={(e) => updateAccountAllocation(acc.id, "contracts", e.target.value)}
                              className="w-full bg-[#111] border border-slate-800 rounded-md px-2.5 py-1.5 font-mono text-slate-200 text-xs focus:border-purple-500 focus:outline-hidden"
                              placeholder="2"
                            />
                          </div>
                        </div>

                        {/* Calculated R-Multiple & Return % badges */}
                        <div className="flex items-center justify-between pt-2.5 mt-2.5 border-t border-slate-800/80 text-[10px] font-mono">
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">R:R Achieved:</span>
                            <span
                              className={`font-bold px-1.5 py-0.2 rounded ${
                                parseFloat(achievedR) >= 2
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : parseFloat(achievedR) > 0
                                  ? "bg-amber-500/20 text-amber-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {parseFloat(achievedR) >= 0 ? "+" : ""}
                              {achievedR}R
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">Desk Return:</span>
                            <span
                              className={`font-bold ${
                                parseFloat(returnPct) >= 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {parseFloat(returnPct) >= 0 ? "+" : ""}
                              {returnPct}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Aggregate Summary Box */}
                <div className="p-3 rounded-lg bg-[#0C0C0C] border border-purple-500/30 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Total Combined P&amp;L:</span>
                    <span
                      className={`text-sm font-bold ${
                        totalCombinedPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {totalCombinedPnl >= 0 ? "+" : ""}${totalCombinedPnl.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Total Risked:</span>
                    <span className="text-sm font-bold text-slate-200">
                      ${totalCombinedRisk.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400 uppercase font-bold text-[10px]">Blended R:R:</span>
                    <span className="text-sm font-bold text-purple-300">
                      {totalCombinedRisk > 0 ? (totalCombinedPnl / totalCombinedRisk).toFixed(2) : "0.00"}R
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-purple-400 font-bold text-[11px]">
                    <Zap className="w-3.5 h-3.5" />
                    <span>{selectedCopyAccountIds.length} Accounts Synchronized</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SECTION 4: Psychology & Emotional State */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800 mb-4">
            <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[11px] font-mono flex items-center justify-center">
              4
            </span>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
              Psychology, Emotions & Mindset Tracking
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-3.5">
            {/* Pre-Confidence Star / Range Rating */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-300">Pre-Trade Setup Confidence:</span>
                <span className="font-bold text-amber-400 font-mono">{preConfidence} / 5 Stars</span>
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setPreConfidence(star)}
                    className="p-1.5 rounded bg-[#181818] hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= preConfidence ? "fill-amber-400 text-amber-400" : "text-slate-600"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Mindset Notes */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Mindset & Execution Commentary
              </label>
              <textarea
                rows={2}
                placeholder="How was your mental state entering this trade? Any hesitation or outside distractions?"
                value={mentalStateNotes}
                onChange={(e) => setMentalStateNotes(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 text-xs focus:border-emerald-500 focus:outline-hidden resize-none"
              />
            </div>
          </div>

          {/* Emotional Tags Selector */}
          <div>
            <label className="block font-semibold text-slate-300 mb-2 text-xs">
              Emotional State Flags (Track fear, greed, FOMO alongside trades):
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EMOTIONAL_TAGS.map((emo) => {
                const isSelected = emotionalState.includes(emo);
                const isNegative = ["FOMO", "Revenge Trade", "Hesitation", "Fear of Loss", "Greed", "Impatience", "Boredom", "Distracted"].includes(emo);

                return (
                  <button
                    key={emo}
                    type="button"
                    onClick={() => toggleEmotion(emo)}
                    className={`px-2.5 py-1 rounded text-xs font-mono transition-all cursor-pointer ${
                      isSelected
                        ? isNegative
                          ? "bg-rose-950/70 text-rose-300 border border-rose-500/50 font-bold"
                          : "bg-emerald-950/70 text-emerald-300 border border-emerald-500/50 font-bold"
                        : "bg-[#181818] text-slate-400 border border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {emo}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SECTION 5: Execution Review & Screenshots */}
        <div
          className={`p-4 sm:p-5 rounded-lg border transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800 mb-4">
            <span className="w-5 h-5 rounded bg-emerald-500/20 text-emerald-400 font-bold text-[11px] font-mono flex items-center justify-center">
              5
            </span>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
              Execution Review & Chart Screenshots
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs mb-3.5">
            {/* Rule Compliance */}
            <div>
              <label className="block font-semibold text-slate-300 mb-1.5">
                Did you strictly follow your trade plan?
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPlanFollowed(true)}
                  className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer font-mono ${
                    planFollowed
                      ? "bg-emerald-600 text-white border-emerald-500"
                      : "bg-[#181818] text-slate-400 border-slate-800 hover:text-white"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>YES</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPlanFollowed(false)}
                  className={`py-1.5 rounded-md text-xs font-bold flex items-center justify-center gap-1.5 border transition-all cursor-pointer font-mono ${
                    !planFollowed
                      ? "bg-rose-600 text-white border-rose-500"
                      : "bg-[#181818] text-slate-400 border-slate-800 hover:text-white"
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>NO</span>
                </button>
              </div>
            </div>

            {/* Entry Quality */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-300">Entry Quality:</span>
                <span className="font-bold text-amber-400 font-mono">{entryQuality}/5</span>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setEntryQuality(star)}
                    className="p-1 rounded bg-[#181818] hover:bg-slate-800 border border-slate-800 cursor-pointer"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        star <= entryQuality ? "fill-amber-400 text-amber-400" : "text-slate-600"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Exit Quality */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-300">Exit Quality:</span>
                <span className="font-bold text-amber-400 font-mono">{exitQuality}/5</span>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setExitQuality(star)}
                    className="p-1 rounded bg-[#181818] hover:bg-slate-800 border border-slate-800 cursor-pointer"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        star <= exitQuality ? "fill-amber-400 text-amber-400" : "text-slate-600"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Retrospective Textareas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs mb-3.5">
            <div>
              <label className="block font-semibold text-emerald-400 mb-1">What went well:</label>
              <textarea
                rows={2}
                placeholder="e.g. Waited for 10am open liquidity grab before placing limit order."
                value={whatWentWell}
                onChange={(e) => setWhatWentWell(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden resize-none text-xs"
              />
            </div>
            <div>
              <label className="block font-semibold text-amber-400 mb-1">What to improve:</label>
              <textarea
                rows={2}
                placeholder="e.g. Could have left 1 contract runner to target overnight high."
                value={whatToImprove}
                onChange={(e) => setWhatToImprove(e.target.value)}
                className="w-full bg-[#181818] border border-slate-800 rounded-md px-2.5 py-1.5 text-slate-100 focus:border-emerald-500 focus:outline-hidden resize-none text-xs"
              />
            </div>
          </div>

          {/* Screenshots Grid & Add Button */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="font-semibold text-slate-300 text-xs">
                Attached Chart Screenshots ({screenshots.length}):
              </label>
              <button
                type="button"
                onClick={() => setIsScreenshotModalOpen(true)}
                className="px-2.5 py-1 rounded bg-[#181818] hover:bg-slate-800 text-emerald-400 border border-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Attach Screenshot</span>
              </button>
            </div>

            {screenshots.length === 0 ? (
              <div
                onClick={() => setIsScreenshotModalOpen(true)}
                className="p-5 rounded-lg border border-dashed border-slate-800 hover:border-slate-700 bg-[#0E0E0E] text-center cursor-pointer transition-colors"
              >
                <ImageIcon className="w-5 h-5 text-slate-600 mx-auto mb-1" />
                <span className="text-xs text-slate-500 font-mono">
                  No screenshots attached. Click to add entry, in-trade, or exit charts.
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {screenshots.map((sc) => (
                  <div
                    key={sc.id}
                    className="relative group rounded-md overflow-hidden border border-slate-800 bg-[#0E0E0E]"
                  >
                    <img
                      src={sc.url}
                      alt={sc.caption || "Chart"}
                      referrerPolicy="no-referrer"
                      className="w-full h-28 object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveScreenshot(sc.id)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-md bg-rose-950/80 text-rose-300 hover:bg-rose-900 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="p-1.5 bg-[#111111] text-[10px] text-slate-300 truncate">
                      <span className="font-mono text-emerald-400 uppercase font-semibold mr-1">
                        [{sc.type}]
                      </span>
                      <span>{sc.caption || "Chart Screenshot"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit Actions Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {editTradeData && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="px-4 py-2 rounded-md text-xs font-semibold bg-[#181818] hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer border border-slate-800"
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            id="save-trade-submit-btn"
            disabled={isSubmitting}
            className={`px-6 py-2.5 rounded-md font-bold text-xs text-white transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 shadow-md ${
              entryMode === "no_trade"
                ? "bg-amber-600 hover:bg-amber-500 shadow-amber-900/20"
                : isCopyTradeMode && selectedCopyAccountIds.length > 1 && !editTradeData
                ? "bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-900/30"
                : "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-900/20"
            }`}
          >
            {entryMode === "no_trade" ? (
              <BookOpen className="w-4 h-4" />
            ) : isCopyTradeMode && selectedCopyAccountIds.length > 1 && !editTradeData ? (
              <Copy className="w-4 h-4" />
            ) : (
              <CheckCircle2 className="w-4 h-4" />
            )}
            <span>
              {isSubmitting
                ? "Recording Journal Entry..."
                : editTradeData
                ? entryMode === "no_trade"
                  ? "Update No-Trade Day Journal"
                  : "Update Trade Journal"
                : entryMode === "no_trade"
                ? "Save Daily No-Trade Journal Entry"
                : isCopyTradeMode && selectedCopyAccountIds.length > 1
                ? `Replicate & Log to ${selectedCopyAccountIds.length} Accounts ⚡`
                : "Log Trade & Save to Desk"}
            </span>
          </button>
        </div>
      </form>

      {/* Screenshot Attachment Modal */}
      <ImageUploadModal
        isOpen={isScreenshotModalOpen}
        onClose={() => setIsScreenshotModalOpen(false)}
        onAddScreenshot={handleAddScreenshot}
        theme={theme}
      />

      {/* Claude Vision Screenshot AI Import Modal */}
      <VisionImportModal
        isOpen={isVisionModalOpen}
        onClose={() => setIsVisionModalOpen(false)}
        accounts={accounts}
        strategies={strategies}
        selectedAccountId={accountId}
        onApplyToForm={handleApplyVisionData}
        onDirectSaveTrade={onSaveTrade}
        theme={theme}
      />
    </div>
  );
};
