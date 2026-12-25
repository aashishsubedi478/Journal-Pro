import React, { useState } from "react";
import { Trade, PropAccount } from "../types";
import { analyzeSingleTrade } from "../lib/api";
import {
  X,
  TrendingUp,
  TrendingDown,
  Clock,
  Calendar,
  CheckCircle2,
  XCircle,
  Sparkles,
  Bot,
  Trash2,
  Edit3,
  Star,
  Shield,
  Layers,
  ZoomIn,
  ArrowRight,
  DollarSign,
  Maximize2,
  Copy,
  BookOpen,
} from "lucide-react";

interface TradeDetailModalProps {
  trade: Trade | null;
  accounts: PropAccount[];
  isOpen: boolean;
  onClose: () => void;
  onEdit: (trade: Trade) => void;
  onDelete: (tradeId: string) => void;
  theme: "dark" | "light";
}

export const TradeDetailModal: React.FC<TradeDetailModalProps> = ({
  trade,
  accounts,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  theme,
}) => {
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<{
    tradeScore: number;
    critique: string;
    strengths: string[];
    weaknesses: string[];
    propFirmRiskCheck: string;
    keyTakeaway?: string;
  } | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  if (!isOpen || !trade) return null;

  const account = accounts.find((a) => a.id === trade.accountId);
  const isNoTrade = Boolean(trade.isNoTradeDay || trade.entryType === "no_trade");
  const isWin = !isNoTrade && trade.pnl > 0;
  const isBE = !isNoTrade && trade.pnl === 0;

  const handleRunAiAudit = async () => {
    setLoadingAi(true);
    try {
      const res = await analyzeSingleTrade(trade.id, trade);
      setAiAnalysis(res);
    } catch (err) {
      console.error("AI audit failed:", err);
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-xs overflow-y-auto">
        <div
          id="trade-detail-modal-box"
          className={`w-full max-w-3xl rounded-lg border p-5 sm:p-6 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150 ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          {/* Header */}
          <div className="flex items-start justify-between pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-md flex items-center justify-center font-black text-lg ${
                  isNoTrade
                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                    : isWin
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                    : isBE
                    ? "bg-slate-500/10 text-slate-400 border border-slate-500/30"
                    : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                }`}
              >
                {isNoTrade ? (
                  <BookOpen className="w-5 h-5" />
                ) : trade.direction === "LONG" ? (
                  <TrendingUp className="w-5 h-5" />
                ) : (
                  <TrendingDown className="w-5 h-5" />
                )}
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white font-mono">{trade.symbol}</h2>
                  {isNoTrade ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono tracking-wider bg-amber-500/15 text-amber-300 border border-amber-500/30">
                      NO-TRADE DAY • SIT-OUT LOG
                    </span>
                  ) : (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold uppercase font-mono tracking-wider ${
                        trade.direction === "LONG"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {trade.direction}
                    </span>
                  )}
                  <span className="text-xs text-slate-500 font-mono">
                    {trade.timeframe} • {trade.session}
                  </span>
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 font-mono">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {trade.date}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {trade.entryTime} - {trade.exitTime}
                  </span>
                  <span>•</span>
                  <span className="text-emerald-400 font-medium">
                    {account?.name || "Prop Account"}
                  </span>
                  {trade.isCopyTrade && (
                    <>
                      <span>•</span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-mono font-bold flex items-center gap-1">
                        <Copy className="w-3 h-3 text-purple-400" />
                        <span>Replicated Copy Trade {trade.copiedAccountsCount ? `(${trade.copiedAccountsCount} Desks)` : ""}</span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onEdit(trade)}
                className="p-1.5 rounded bg-[#181818] hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
                title="Edit Trade"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete trade on ${trade.symbol} ($${trade.pnl})?`)) {
                    onDelete(trade.id);
                    onClose();
                  }
                }}
                className="p-1.5 rounded bg-rose-950/20 hover:bg-rose-900/40 text-rose-400 border border-rose-900/40 transition-colors cursor-pointer"
                title="Delete Trade"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onClose}
                className="p-1.5 rounded hover:bg-[#181818] text-slate-400 hover:text-white transition-colors cursor-pointer border border-transparent hover:border-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body Content */}
          <div className="py-4 space-y-4 max-h-[72vh] overflow-y-auto pr-1">
            {isNoTrade && (
              <div className="p-3.5 rounded-md bg-amber-950/20 border border-amber-500/30 space-y-1.5 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Why I Didn&apos;t Take a Trade Today (Stand-Down Reason)
                  </span>
                  <span className="text-[10px] text-amber-300 font-bold">
                    $0.00 Risked • Capital Protected
                  </span>
                </div>
                <div className="text-sm font-bold text-slate-100">
                  {trade.noTradeReason || "Disciplined Sit-Out / No A+ Setup"}
                </div>
                {trade.mentalStateNotes && (
                  <p className="text-slate-300 leading-relaxed pt-1 border-t border-amber-500/20">
                    {trade.mentalStateNotes}
                  </p>
                )}
              </div>
            )}

            {/* Top Financials Summary Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-md bg-[#0D0D0D] border border-slate-800">
                <div className="text-[10px] uppercase font-semibold text-slate-500 font-mono">Realized Net P&L</div>
                <div
                  className={`text-base sm:text-lg font-bold font-mono mt-0.5 ${
                    isWin ? "text-emerald-400" : isBE ? "text-slate-300" : "text-rose-400"
                  }`}
                >
                  {trade.pnl >= 0 ? "+" : ""}${trade.pnl.toLocaleString()}
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Comm: ${trade.commission || 0}
                </div>
              </div>

              <div className="p-2.5 rounded-md bg-[#0D0D0D] border border-slate-800">
                <div className="text-[10px] uppercase font-semibold text-slate-500 font-mono">R:R Multiple</div>
                <div
                  className={`text-base sm:text-lg font-bold font-mono mt-0.5 ${
                    trade.rMultiple >= 2
                      ? "text-emerald-400"
                      : trade.rMultiple > 0
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {trade.rMultiple >= 0 ? "+" : ""}
                  {trade.rMultiple}R
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Risked: ${trade.riskedAmount}
                </div>
              </div>

              <div className="p-2.5 rounded-md bg-[#0D0D0D] border border-slate-800">
                <div className="text-[10px] uppercase font-semibold text-slate-500 font-mono">Entry / Exit</div>
                <div className="text-xs font-mono font-semibold text-slate-200 mt-1">
                  In: {trade.entryPrice}
                </div>
                <div className="text-xs font-mono font-semibold text-slate-500">
                  Out: {trade.exitPrice}
                </div>
              </div>

              <div className="p-2.5 rounded-md bg-[#0D0D0D] border border-slate-800">
                <div className="text-[10px] uppercase font-semibold text-slate-500 font-mono">SL / TP Levels</div>
                <div className="text-xs font-mono text-rose-400 mt-1">
                  SL: {trade.stopLoss || "None"}
                </div>
                <div className="text-xs font-mono text-emerald-400">
                  TP: {trade.takeProfit || "Open"}
                </div>
              </div>
            </div>

            {/* Strategy, Confluences & Execution */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Strategy & Confluence Card */}
              <div className="p-3.5 rounded-md bg-[#0D0D0D] border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    Playbook Strategy
                  </span>
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
                    {trade.strategyName}
                  </span>
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Identified Confluences:</div>
                  <div className="flex flex-wrap gap-1">
                    {trade.confluences && trade.confluences.length > 0 ? (
                      trade.confluences.map((c, i) => (
                        <span
                          key={i}
                          className="px-1.5 py-0.5 rounded bg-[#161616] text-slate-300 text-[11px] font-mono border border-slate-800"
                        >
                          ✓ {c}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-600 font-mono">None specified</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 text-xs border-t border-slate-800 font-mono">
                  <span className="text-slate-500">Market Condition:</span>
                  <span className="font-semibold text-slate-200 capitalize">
                    {trade.marketCondition || "Trending"}
                  </span>
                </div>
              </div>

              {/* Psychology & Execution Card */}
              <div className="p-3.5 rounded-md bg-[#0D0D0D] border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    Discipline & Mindset
                  </span>
                  <div className="flex items-center gap-1 text-xs font-semibold font-mono">
                    {trade.planFollowed ? (
                      <span className="flex items-center gap-1 text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 text-[10px]">
                        <CheckCircle2 className="w-3 h-3" /> Plan Followed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-rose-400 bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20 text-[10px]">
                        <XCircle className="w-3 h-3" /> Plan Breached
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-500 font-mono uppercase mb-1">Emotional State Tags:</div>
                  <div className="flex flex-wrap gap-1">
                    {trade.emotionalState && trade.emotionalState.length > 0 ? (
                      trade.emotionalState.map((e, i) => (
                        <span
                          key={i}
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
                            ["FOMO", "Revenge Trade", "Greed", "Impatience"].includes(e)
                              ? "bg-rose-500/10 text-rose-300 border border-rose-500/30"
                              : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                          }`}
                        >
                          {e}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-600 font-mono">Neutral</span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800 text-xs font-mono">
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase">Entry Quality:</span>
                    <div className="flex items-center gap-0.5 text-amber-400 mt-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3 h-3 ${
                            star <= trade.entryQuality ? "fill-amber-400 text-amber-400" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] uppercase">Exit Quality:</span>
                    <div className="flex items-center gap-0.5 text-amber-400 mt-0.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`w-3 h-3 ${
                            star <= trade.exitQuality ? "fill-amber-400 text-amber-400" : "text-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes & Execution Retrospective */}
            {(trade.mentalStateNotes || trade.whatWentWell || trade.whatToImprove || trade.lessonsLearned) && (
              <div className="p-3.5 rounded-md bg-[#0D0D0D] border border-slate-800 space-y-2 text-xs font-mono">
                {trade.mentalStateNotes && (
                  <div>
                    <div className="font-semibold text-slate-400 text-[11px] uppercase">Trader Mindset & Execution Notes:</div>
                    <p className="text-slate-300 mt-0.5 italic">"{trade.mentalStateNotes}"</p>
                  </div>
                )}
                {trade.whatWentWell && (
                  <div className="pt-1 border-t border-slate-800/60">
                    <div className="font-semibold text-emerald-400 text-[11px] uppercase">What went well:</div>
                    <p className="text-slate-300 mt-0.5">{trade.whatWentWell}</p>
                  </div>
                )}
                {trade.whatToImprove && (
                  <div className="pt-1 border-t border-slate-800/60">
                    <div className="font-semibold text-amber-400 text-[11px] uppercase">What to improve:</div>
                    <p className="text-slate-300 mt-0.5">{trade.whatToImprove}</p>
                  </div>
                )}
                {trade.lessonsLearned && (
                  <div className="pt-1 border-t border-slate-800/60">
                    <div className="font-semibold text-cyan-400 text-[11px] uppercase">Key Lesson Learned:</div>
                    <p className="text-slate-300 mt-0.5">{trade.lessonsLearned}</p>
                  </div>
                )}
              </div>
            )}

            {/* Screenshots Gallery */}
            {trade.screenshots && trade.screenshots.length > 0 && (
              <div className="space-y-2">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                  Trade Chart Screenshots ({trade.screenshots.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {trade.screenshots.map((sc, idx) => (
                    <div
                      key={idx}
                      className="group relative rounded-md overflow-hidden border border-slate-800 bg-[#0A0A0A] cursor-pointer"
                      onClick={() => setZoomedImage(sc.url)}
                    >
                      <img
                        src={sc.url}
                        alt={sc.caption || "Chart"}
                        referrerPolicy="no-referrer"
                        className="w-full h-40 object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white font-mono text-xs">
                        <ZoomIn className="w-4 h-4" /> Click to Zoom
                      </div>
                      <div className="p-2 bg-[#111111] border-t border-slate-800 text-[11px] text-slate-300 flex justify-between items-center font-mono">
                        <span className="truncate">{sc.caption || `${sc.type.toUpperCase()} Chart`}</span>
                        <span className="font-mono text-emerald-400 uppercase text-[10px] shrink-0">
                          {sc.type}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Forensic Review Section */}
            <div className="p-3.5 rounded-md border border-slate-800 bg-[#0D0D0D] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-400 font-mono">AI Prop Trade Auditor</div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      Powered by Gemini 2.5 Flash for institutional compliance
                    </div>
                  </div>
                </div>

                <button
                  id="run-ai-trade-audit-btn"
                  onClick={handleRunAiAudit}
                  disabled={loadingAi}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-mono font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {loadingAi ? "Analyzing..." : aiAnalysis ? "Re-Audit" : "Run AI Audit"}
                </button>
              </div>

              {aiAnalysis && (
                <div className="space-y-2 pt-2 border-t border-slate-800 text-xs font-mono animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold text-xs">Execution Score:</span>
                    <span className="font-mono font-bold text-sm text-emerald-400">
                      {aiAnalysis.tradeScore}/100
                    </span>
                  </div>

                  <p className="text-slate-300 leading-relaxed text-xs">{aiAnalysis.critique}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {aiAnalysis.strengths && aiAnalysis.strengths.length > 0 && (
                      <div className="p-2.5 rounded bg-[#161616] border border-slate-800">
                        <div className="font-semibold text-emerald-400 mb-1 text-[11px]">Strengths:</div>
                        <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5">
                          {aiAnalysis.strengths.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {aiAnalysis.weaknesses && aiAnalysis.weaknesses.length > 0 && (
                      <div className="p-2.5 rounded bg-[#161616] border border-slate-800">
                        <div className="font-semibold text-rose-400 mb-1 text-[11px]">Vulnerabilities:</div>
                        <ul className="list-disc list-inside text-[11px] text-slate-300 space-y-0.5">
                          {aiAnalysis.weaknesses.map((w, i) => (
                            <li key={i}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {aiAnalysis.keyTakeaway && (
                    <div className="p-2 rounded bg-[#161616] border border-slate-800 text-slate-200 text-[11px]">
                      <span className="font-semibold text-amber-400">Key Golden Rule: </span>
                      {aiAnalysis.keyTakeaway}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Image Zoom Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/90 cursor-pointer"
          onClick={() => setZoomedImage(null)}
        >
          <div className="relative max-w-5xl max-h-[90vh] overflow-hidden rounded-lg border border-slate-800">
            <img
              src={zoomedImage}
              alt="Zoomed Chart"
              referrerPolicy="no-referrer"
              className="max-w-full max-h-[88vh] object-contain"
            />
            <button
              onClick={() => setZoomedImage(null)}
              className="absolute top-3 right-3 p-1.5 rounded-md bg-[#181818] border border-slate-800 text-white hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
