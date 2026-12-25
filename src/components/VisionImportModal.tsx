import React, { useState, useEffect, useRef } from "react";
import {
  PropAccount,
  Strategy,
  Trade,
  VisionExtractedTrade,
  TradeDirection,
} from "../types";
import { extractTradeFromScreenshot } from "../lib/api";
import {
  UploadCloud,
  Sparkles,
  Zap,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Check,
  RefreshCw,
  X,
  Layers,
  Clock,
  Target,
  Eye,
  Sliders,
  DollarSign,
  Scale,
  Hash,
  Shield,
  HelpCircle,
} from "lucide-react";

interface VisionImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: PropAccount[];
  strategies: Strategy[];
  selectedAccountId: string;
  onApplyToForm?: (extractedData: VisionExtractedTrade) => void;
  onDirectSaveTrade?: (tradeData: Partial<Trade>) => Promise<void>;
  theme: "dark" | "light";
}

export const SAMPLE_CHART_PRESETS = [
  {
    id: "sample-nq-fvg",
    title: "NQ 5m Fair Value Gap Retest (Long Position)",
    asset: "NQ (Nasdaq 100 Futures)",
    session: "NY AM (09:45 EST)",
    direction: "LONG" as TradeDirection,
    url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=1000&auto=format&fit=crop&q=80",
    description: "Sell-side liquidity sweep into 5m discount FVG with bullish displacement to target.",
  },
  {
    id: "sample-eur-mss",
    title: "EURUSD 15m Order Block & MSS (Short Position)",
    asset: "EURUSD Forex",
    session: "London (08:15 EST)",
    direction: "SHORT" as TradeDirection,
    url: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?w=1000&auto=format&fit=crop&q=80",
    description: "Rejection at London session supply zone with Market Structure Shift down to target.",
  },
  {
    id: "sample-es-breakout",
    title: "ES 5m Opening Range Expansion (Long Position)",
    asset: "ES (S&P 500 E-mini)",
    session: "NY AM (09:30 EST)",
    direction: "LONG" as TradeDirection,
    url: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=1000&auto=format&fit=crop&q=80",
    description: "Opening range breakout holding above VWAP with rising volume delta.",
  },
  {
    id: "sample-btc-reversal",
    title: "BTCUSDT 15m Range Low Sweep (Long Position)",
    asset: "BTCUSDT Crypto",
    session: "NY PM (14:00 EST)",
    direction: "LONG" as TradeDirection,
    url: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=1000&auto=format&fit=crop&q=80",
    description: "Asian range low sweep with 15m bullish candle expansion.",
  },
];

export const VisionImportModal: React.FC<VisionImportModalProps> = ({
  isOpen,
  onClose,
  accounts,
  strategies,
  selectedAccountId,
  onApplyToForm,
  onDirectSaveTrade,
  theme,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [userPrompt, setUserPrompt] = useState<string>("");
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [extractedResult, setExtractedResult] = useState<VisionExtractedTrade | null>(null);

  // User-Managed Custom Trade Parameters (trader fills these, AI doesn't guess)
  const [targetAccountId, setTargetAccountId] = useState<string>(
    selectedAccountId !== "all" ? selectedAccountId : accounts[0]?.id || ""
  );
  const [userContracts, setUserContracts] = useState<string>("1");
  const [userPnl, setUserPnl] = useState<string>("");
  const [userStrategyId, setUserStrategyId] = useState<string>(strategies[0]?.id || "");
  const [selectedConfluences, setSelectedConfluences] = useState<string[]>([]);
  const [isSavingDirectly, setIsSavingDirectly] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Update target strategy default when strategies load
  useEffect(() => {
    if (strategies.length > 0 && !userStrategyId) {
      setUserStrategyId(strategies[0].id);
    }
  }, [strategies, userStrategyId]);

  // Paste listener for quick screenshot capture (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
              if (typeof event.target?.result === "string") {
                setImagePreview(event.target.result);
                setFileName("Pasted_Chart_Screenshot.png");
                setExtractedResult(null);
                setScanError(null);
              }
            };
            reader.readAsDataURL(file);
          }
          break;
        }
      }
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setScanError("Please select a valid image file (PNG, JPG, WEBP).");
      return;
    }

    setFileName(file.name);
    setScanError(null);
    setExtractedResult(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (preset: typeof SAMPLE_CHART_PRESETS[0]) => {
    setImagePreview(preset.url);
    setFileName(preset.title);
    setScanError(null);
    setExtractedResult(null);
  };

  const handleExecuteScan = async () => {
    if (!imagePreview) {
      setScanError("Please select or paste a screenshot first.");
      return;
    }

    setIsScanning(true);
    setScanError(null);

    try {
      const result = await extractTradeFromScreenshot({
        image: imagePreview,
        fileName,
        userPrompt: userPrompt.trim() || undefined,
      });

      setExtractedResult(result);

      // Auto-estimate initial P&L if user hasn't typed one
      if (result.entryPrice && result.exitPrice) {
        const points =
          result.direction === "LONG"
            ? result.exitPrice - result.entryPrice
            : result.entryPrice - result.exitPrice;
        const multiplier = result.symbol.toUpperCase().includes("NQ")
          ? 20
          : result.symbol.toUpperCase().includes("ES")
          ? 50
          : result.symbol.toUpperCase().includes("XAU")
          ? 100
          : 10;
        const estPnl = points * multiplier * (parseFloat(userContracts) || 1);
        setUserPnl(estPnl.toFixed(2));
      }
    } catch (err: any) {
      console.error("Screenshot extraction error:", err);
      setScanError(err.message || "Failed to scan screenshot. Please check network or image format.");
    } finally {
      setIsScanning(false);
    }
  };

  const toggleConfluence = (item: string) => {
    setSelectedConfluences((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleApplyToLogTrade = () => {
    if (!extractedResult) return;

    const dataToApply: VisionExtractedTrade = {
      ...extractedResult,
      contractsOrLots: parseFloat(userContracts) || 1,
      pnl: parseFloat(userPnl) || 0,
      confluences: selectedConfluences,
      suggestedStrategy: strategies.find((s) => s.id === userStrategyId)?.name || "",
    };

    if (onApplyToForm) {
      onApplyToForm(dataToApply);
    }
    onClose();
  };

  const handleDirectSave = async () => {
    if (!extractedResult || !onDirectSaveTrade) return;
    setIsSavingDirectly(true);

    try {
      const chosenStrategy = strategies.find((s) => s.id === userStrategyId);
      const contracts = parseFloat(userContracts) || 1;
      const finalPnl = parseFloat(userPnl) || 0;
      const riskPerContract = Math.abs(extractedResult.entryPrice - extractedResult.stopLoss);
      const multiplier = extractedResult.symbol.toUpperCase().includes("NQ")
        ? 20
        : extractedResult.symbol.toUpperCase().includes("ES")
        ? 50
        : 10;

      const tradePayload: Partial<Trade> = {
        accountId: targetAccountId || accounts[0]?.id || "acc-1",
        symbol: extractedResult.symbol,
        direction: extractedResult.direction,
        assetClass: extractedResult.assetClass,
        session: extractedResult.session,
        date: extractedResult.date,
        entryTime: extractedResult.entryTime,
        exitTime: extractedResult.exitTime,
        timeframe: extractedResult.timeframe,
        contractsOrLots: contracts,
        entryPrice: extractedResult.entryPrice,
        exitPrice: extractedResult.exitPrice,
        stopLoss: extractedResult.stopLoss,
        takeProfit: extractedResult.takeProfit || extractedResult.exitPrice,
        pnl: finalPnl,
        pnlPercentage: 2.5,
        rMultiple: extractedResult.rMultiple,
        commission: 4.5 * contracts,
        riskedAmount: riskPerContract * multiplier * contracts,
        strategyId: chosenStrategy?.id || strategies[0]?.id || "strat-1",
        strategyName: chosenStrategy?.name || "Discretionary Price Action",
        confluences: selectedConfluences,
        marketCondition: "trending",
        preConfidence: 4,
        emotionalState: ["Discipline", "Calm"],
        mentalStateNotes: extractedResult.chartObservations || "High-probability setup execution.",
        entryQuality: 5,
        exitQuality: 4,
        planFollowed: true,
        whatWentWell: `Precision execution on ${extractedResult.symbol} (${extractedResult.rMultiple}R).`,
        whatToImprove: "Maintain discipline on runner trailing stops.",
        lessonsLearned: extractedResult.rawSummary,
        screenshots: imagePreview
          ? [
              {
                id: `sc-vision-${Date.now()}`,
                type: "entry",
                url: imagePreview,
                caption: `${extractedResult.symbol} ${extractedResult.direction} (${extractedResult.rMultiple}R)`,
              },
            ]
          : [],
        tags: ["AI-Vision-Scan", extractedResult.symbol, extractedResult.direction],
      };

      await onDirectSaveTrade(tradePayload);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1600);
    } catch (err: any) {
      console.error("Direct save error:", err);
      setScanError("Failed to save trade to journal.");
    } finally {
      setIsSavingDirectly(false);
    }
  };

  const selectedStrategy = strategies.find((s) => s.id === userStrategyId);
  const availableConfluences = selectedStrategy?.rulesChecklist || [
    "Liquidity Sweep",
    "Fair Value Gap (FVG)",
    "Order Block (OB)",
    "Break of Structure (BOS)",
    "VWAP Alignment",
    "Key S/R Level",
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
      <div
        id="claude-vision-import-modal"
        className={`w-full max-w-4xl rounded-2xl border shadow-2xl transition-all my-auto max-h-[92vh] flex flex-col ${
          theme === "dark"
            ? "bg-[#0E0E0E] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/30 flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold font-mono tracking-tight">
                  AI Chart OCR & Execution Extractor
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30 flex items-center gap-1">
                  <Zap className="w-3 h-3 text-purple-400" /> Gemini 3.7 Flash Vision
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                Accurately extract Entry, Exit, Stop Loss, Timestamps, and R:R from your chart drawing tool.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-black/30 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer border border-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {!extractedResult ? (
            /* Screen 1: Upload & Scanner Screen */
            <div className="space-y-5">
              {/* Drag and Drop Zone */}
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative rounded-xl border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all ${
                  dragActive
                    ? "border-purple-500 bg-purple-500/10 scale-[1.01]"
                    : imagePreview
                    ? "border-emerald-500/50 bg-emerald-500/5"
                    : theme === "dark"
                    ? "border-slate-800 hover:border-slate-700 bg-[#121212]"
                    : "border-slate-300 hover:border-slate-400 bg-slate-50"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {imagePreview ? (
                  <div className="space-y-3">
                    <div className="relative max-h-56 mx-auto rounded-lg overflow-hidden border border-slate-700 shadow-md inline-block">
                      <img
                        src={imagePreview}
                        alt="Chart preview"
                        className="max-h-56 object-contain mx-auto"
                        referrerPolicy="no-referrer"
                      />
                      {isScanning && (
                        <div className="absolute inset-0 bg-purple-950/60 backdrop-blur-xs flex flex-col items-center justify-center space-y-2">
                          <div className="w-8 h-8 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                          <span className="text-xs font-mono font-bold text-white bg-black/80 px-3 py-1 rounded-md border border-purple-500/40">
                            Extracting Execution Prices & Times...
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-xs font-mono text-emerald-400 flex items-center justify-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ready to scan: {fileName || "Selected Image"}</span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400">
                      Click to choose another image or press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-purple-300 font-bold text-[10px]">Ctrl+V</kbd> to paste
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center mx-auto shadow-xs">
                      <UploadCloud className="w-6 h-6 animate-bounce" />
                    </div>
                    <div>
                      <div className="text-sm font-bold font-mono text-white">
                        Drag & drop chart screenshot here, or{" "}
                        <span className="text-purple-400 underline underline-offset-4">browse files</span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono mt-1">
                        Works with TradingView Long/Short Position tools, MT4/MT5, NinjaTrader, Tradeovate & ThinkorSwim
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-slate-800 text-[11px] font-mono text-slate-400">
                      <span>Pro-Tip: Press</span>
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-purple-300 font-bold text-[10px]">
                        Ctrl+V / Cmd+V
                      </kbd>
                      <span>to paste directly from clipboard</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Sample Presets for Quick Testing */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                  <span className="font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-purple-400" />
                    <span>Or Test With Sample Chart Setups:</span>
                  </span>
                  <span className="text-[11px] text-slate-500">1-Click Test</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SAMPLE_CHART_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`p-3 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer group hover:scale-[1.01] ${
                        fileName === preset.title
                          ? "border-purple-500/80 bg-purple-500/10 shadow-xs"
                          : theme === "dark"
                          ? "bg-[#121212] hover:bg-[#181818] border-slate-800 text-slate-200"
                          : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden border border-slate-700 shrink-0 relative">
                        <img
                          src={preset.url}
                          alt={preset.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                        <div
                          className={`absolute top-0.5 right-0.5 text-[8px] font-bold px-1 rounded font-mono ${
                            preset.direction === "LONG"
                              ? "bg-emerald-500 text-black"
                              : "bg-rose-500 text-white"
                          }`}
                        >
                          {preset.direction}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs font-mono text-white truncate group-hover:text-purple-300 transition-colors">
                          {preset.title}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                          {preset.session} • {preset.asset}
                        </div>
                        <p className="text-[10px] text-slate-500 font-mono mt-1 line-clamp-1">
                          {preset.description}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Custom Instructions */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold font-mono text-slate-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-purple-400" />
                  <span>Optional Vision Focus Note:</span>
                </label>
                <input
                  type="text"
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                  placeholder="e.g. 'Look at the 5m TradingView position tool on NQ' or 'Verify stop loss price on the right axis'..."
                  className={`w-full p-2.5 rounded-lg border text-xs font-mono transition-all focus:outline-hidden focus:ring-1 focus:ring-purple-500 ${
                    theme === "dark"
                      ? "bg-[#141414] border-slate-800 text-slate-100 placeholder-slate-500"
                      : "bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400"
                  }`}
                />
              </div>

              {/* Error Box */}
              {scanError && (
                <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{scanError}</span>
                </div>
              )}

              {/* Scan Action Button */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <span className="text-xs font-mono text-slate-500">
                  Target Prop Account:{" "}
                  <span className="text-slate-300 font-bold">
                    {accounts.find((a) => a.id === targetAccountId)?.name || "Primary Account"}
                  </span>
                </span>

                <button
                  type="button"
                  onClick={handleExecuteScan}
                  disabled={isScanning || !imagePreview}
                  className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs font-mono flex items-center gap-2 cursor-pointer transition-all shadow-lg shadow-purple-950/40 disabled:opacity-50 disabled:cursor-not-allowed hover:scale-[1.02] active:scale-[0.98]"
                >
                  {isScanning ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Reading Chart Position & Prices...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Extract Trade with AI Vision</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Screen 2: High-Precision Extracted Execution Results + User Custom Controls */
            <div className="space-y-6 animate-in fade-in duration-200">
              {/* Header Bar with Direction & Confidence */}
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  extractedResult.direction === "LONG"
                    ? "bg-gradient-to-r from-emerald-950/40 via-[#121212] to-slate-900 border-emerald-500/30"
                    : "bg-gradient-to-r from-rose-950/40 via-[#121212] to-slate-900 border-rose-500/30"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                      extractedResult.direction === "LONG"
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                        : "bg-rose-500/20 text-rose-400 border-rose-500/40"
                    }`}
                  >
                    {extractedResult.direction === "LONG" ? (
                      <TrendingUp className="w-6 h-6" />
                    ) : (
                      <TrendingDown className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold font-mono text-white">
                        {extractedResult.symbol}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full font-mono ${
                          extractedResult.direction === "LONG"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        }`}
                      >
                        {extractedResult.direction} POSITION
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        ({extractedResult.timeframe} • {extractedResult.session})
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                      <span>Calculated R:R:</span>
                      <span className="text-white font-bold font-mono bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/30">
                        {extractedResult.rMultiple}R
                      </span>
                      <span className="text-slate-500">•</span>
                      <span className="text-emerald-400 font-mono">
                        {extractedResult.confidenceScore}% Vision Accuracy
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setExtractedResult(null)}
                    className="px-3 py-1.5 rounded-lg bg-black/40 hover:bg-slate-800 text-slate-300 text-xs font-mono flex items-center gap-1.5 border border-slate-700 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Re-Scan Screenshot</span>
                  </button>
                </div>
              </div>

              {/* 1. Core Extracted Execution Prices & Timestamps */}
              <div className="space-y-2">
                <div className="text-xs font-bold font-mono text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-purple-400" />
                  <span>Extracted Execution Prices & Timestamps</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {/* Entry Price */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-slate-800">
                    <div className="text-[11px] font-mono text-slate-400">Entry Price</div>
                    <div className="text-base font-bold font-mono text-white mt-1">
                      {extractedResult.entryPrice}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-purple-400" />
                      <span>Entry: {extractedResult.entryTime}</span>
                    </div>
                  </div>

                  {/* Exit Price */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-slate-800">
                    <div className="text-[11px] font-mono text-slate-400">Exit / Target Price</div>
                    <div className="text-base font-bold font-mono text-emerald-400 mt-1">
                      {extractedResult.exitPrice}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-emerald-400" />
                      <span>Exit: {extractedResult.exitTime}</span>
                    </div>
                  </div>

                  {/* Stop Loss */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-slate-800">
                    <div className="text-[11px] font-mono text-slate-400">Stop Loss</div>
                    <div className="text-base font-bold font-mono text-rose-400 mt-1">
                      {extractedResult.stopLoss}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                      Risk: {Math.abs(extractedResult.entryPrice - extractedResult.stopLoss).toFixed(2)} pts
                    </div>
                  </div>

                  {/* Calculated R:R */}
                  <div className="p-3.5 rounded-xl bg-[#141414] border border-purple-500/30 bg-purple-500/5">
                    <div className="text-[11px] font-mono text-purple-300 font-bold flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5" />
                      <span>Risk to Reward</span>
                    </div>
                    <div className="text-lg font-bold font-mono text-purple-300 mt-1">
                      {extractedResult.rMultiple}R
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                      {extractedResult.direction === "LONG" ? "(Exit - Entry) / (Entry - SL)" : "(Entry - Exit) / (SL - Entry)"}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. User Input Section: Lot Size, Dollar P&L, Strategy & Confluences */}
              <div className="p-4 rounded-xl bg-[#121212] border border-slate-800 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="text-xs font-bold font-mono text-purple-300 uppercase tracking-wider flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-purple-400" />
                    <span>Your Trade Parameters (Position Size, P&L & Playbook)</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    User-Specified (No AI Guessing)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {/* Lot Size / Contracts */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold font-mono text-slate-300 flex items-center justify-between">
                      <span className="flex items-center gap-1">
                        <Hash className="w-3.5 h-3.5 text-purple-400" />
                        <span>Contracts / Lot Size:</span>
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        value={userContracts}
                        onChange={(e) => {
                          const val = e.target.value;
                          setUserContracts(val);
                          // Auto re-estimate P&L on contract change if user hasn't locked custom P&L
                          if (extractedResult.entryPrice && extractedResult.exitPrice) {
                            const points =
                              extractedResult.direction === "LONG"
                                ? extractedResult.exitPrice - extractedResult.entryPrice
                                : extractedResult.entryPrice - extractedResult.exitPrice;
                            const multiplier = extractedResult.symbol.toUpperCase().includes("NQ")
                              ? 20
                              : extractedResult.symbol.toUpperCase().includes("ES")
                              ? 50
                              : 10;
                            const estPnl = points * multiplier * (parseFloat(val) || 1);
                            setUserPnl(estPnl.toFixed(2));
                          }
                        }}
                        className="w-full p-2 rounded-lg bg-[#181818] border border-slate-700 text-xs font-mono font-bold text-white focus:outline-hidden focus:ring-1 focus:ring-purple-500"
                        placeholder="e.g. 2"
                      />
                      <div className="flex items-center gap-1">
                        {["1", "2", "5"].map((sz) => (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => {
                              setUserContracts(sz);
                              if (extractedResult.entryPrice && extractedResult.exitPrice) {
                                const points =
                                  extractedResult.direction === "LONG"
                                    ? extractedResult.exitPrice - extractedResult.entryPrice
                                    : extractedResult.entryPrice - extractedResult.exitPrice;
                                const multiplier = extractedResult.symbol.toUpperCase().includes("NQ")
                                  ? 20
                                  : extractedResult.symbol.toUpperCase().includes("ES")
                                  ? 50
                                  : 10;
                                const estPnl = points * multiplier * parseFloat(sz);
                                setUserPnl(estPnl.toFixed(2));
                              }
                            }}
                            className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                              userContracts === sz
                                ? "bg-purple-600 text-white"
                                : "bg-slate-800 hover:bg-slate-700 text-slate-300"
                            }`}
                          >
                            {sz}x
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Total Dollar P&L */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold font-mono text-slate-300 flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Total Realized P&L ($):</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-2 text-xs font-mono text-slate-400">$</span>
                      <input
                        type="number"
                        step="0.01"
                        value={userPnl}
                        onChange={(e) => setUserPnl(e.target.value)}
                        placeholder="e.g. 1090.00"
                        className="w-full p-2 pl-6 rounded-lg bg-[#181818] border border-slate-700 text-xs font-mono font-bold text-emerald-400 focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Playbook Strategy Selection */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold font-mono text-slate-300 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-purple-400" />
                      <span>Select Playbook Strategy:</span>
                    </label>
                    <select
                      value={userStrategyId}
                      onChange={(e) => setUserStrategyId(e.target.value)}
                      className="w-full p-2 rounded-lg bg-[#181818] border border-slate-700 text-xs font-mono text-white focus:outline-hidden focus:ring-1 focus:ring-purple-500 cursor-pointer"
                    >
                      {strategies.map((strat) => (
                        <option key={strat.id} value={strat.id}>
                          {strat.name} ({strat.category})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Strategy Confluence Checklist */}
                <div className="space-y-2 pt-2 border-t border-slate-800/80">
                  <div className="text-xs font-bold font-mono text-slate-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Check Confluences Used on This Setup:</span>
                    </span>
                    <span className="text-[10px] text-slate-500">
                      {selectedConfluences.length} checked
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {availableConfluences.map((conf, idx) => {
                      const isChecked = selectedConfluences.includes(conf);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleConfluence(conf)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer border ${
                            isChecked
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-xs"
                              : "bg-[#181818] hover:bg-[#222222] text-slate-400 border-slate-800"
                          }`}
                        >
                          <div
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                              isChecked
                                ? "bg-emerald-500 border-emerald-400 text-black"
                                : "border-slate-600"
                            }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5" />}
                          </div>
                          <span>{conf}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Forensic Chart Observations (Dynamic from Image) */}
              {extractedResult.chartObservations && (
                <div className="p-3.5 rounded-xl bg-[#141414] border border-slate-800 text-xs font-mono text-slate-300 space-y-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Visual Price Action Analysis:</span>
                  </div>
                  <p className="leading-relaxed text-slate-300 text-xs">
                    {extractedResult.chartObservations}
                  </p>
                </div>
              )}

              {/* Success Notification */}
              {saveSuccess && (
                <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-mono flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Trade successfully logged to your Journal & Database!</span>
                </div>
              )}

              {/* Bottom Action Controls */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                  <span>Assign to Account:</span>
                  <select
                    aria-label="Target prop account for trade logging"
                    value={targetAccountId}
                    onChange={(e) => setTargetAccountId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg bg-[#161616] border border-slate-700 text-xs font-mono text-white cursor-pointer"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.propFirm})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2.5">
                  {onApplyToForm && (
                    <button
                      type="button"
                      onClick={handleApplyToLogTrade}
                      className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#222222] border border-slate-700 text-white font-bold text-xs font-mono flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02]"
                    >
                      <span>Review & Edit in Log Form</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {onDirectSaveTrade && (
                    <button
                      type="button"
                      onClick={handleDirectSave}
                      disabled={isSavingDirectly}
                      className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-xs font-mono flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg shadow-emerald-950/40 disabled:opacity-50 hover:scale-[1.02] active:scale-[0.98]"
                    >
                      {isSavingDirectly ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving to Journal...</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-4 h-4" />
                          <span>1-Click Log Trade Now</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
