import React, { useMemo, useState } from "react";
import { PropInvestment } from "../types";
import {
  Wallet,
  Plus,
  Search,
  CheckCircle2,
  AlertOctagon,
  Award,
  DollarSign,
  TrendingUp,
  Edit3,
  Trash2,
  X,
  Upload,
  FileCheck2,
  Eye,
  Link2,
  Calendar,
} from "lucide-react";

interface PropInvestmentsViewProps {
  investments: PropInvestment[];
  onSaveInvestment: (data: Partial<PropInvestment>) => Promise<void>;
  onDeleteInvestment: (id: string) => Promise<void>;
  theme: "dark" | "light";
}

export function isSafeCertificateUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed.length <= 2000;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 350000;
  }
  return false;
}

async function compressImageToDataUrl(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read certificate image file."));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Invalid image file format."));
    image.src = dataUrl;
  });

  const maxDim = 1200;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not initialize image processor.");
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL("image/jpeg", 0.82);
  if (compressed.length > 300000) {
    compressed = canvas.toDataURL("image/jpeg", 0.62);
  }
  if (compressed.length > 345000) {
    throw new Error("Certificate image is still too large after compression. Please use a smaller image or an HTTPS link.");
  }
  return compressed;
}

const formatMoney = (value: number): string => {
  const rounded = Math.round(value * 100) / 100;
  return `$${rounded.toLocaleString(undefined, {
    minimumFractionDigits: rounded % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

export const PropInvestmentsView: React.FC<PropInvestmentsViewProps> = ({
  investments,
  onSaveInvestment,
  onDeleteInvestment,
  theme,
}) => {
  const isDark = theme === "dark";

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "passed" | "breached" | "payouts" | "active">("all");

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PropInvestment | null>(null);
  const [name, setName] = useState("");
  const [accountPrice, setAccountPrice] = useState("");
  const [accountSize, setAccountSize] = useState("");
  const [payoutTotal, setPayoutTotal] = useState("0");
  const [passed, setPassed] = useState(false);
  const [breached, setBreached] = useState(false);
  const [certificateUrl, setCertificateUrl] = useState("");
  const [certificateName, setCertificateName] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Preview & Delete Modals
  const [previewCert, setPreviewCert] = useState<PropInvestment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PropInvestment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Portfolio Aggregates
  const stats = useMemo(() => {
    const totalInvested = investments.reduce((sum, i) => sum + (Number(i.accountPrice) || 0), 0);
    const totalPayout = investments.reduce((sum, i) => sum + (Number(i.payoutTotal) || 0), 0);
    const totalAccountSize = investments.reduce((sum, i) => sum + (Number(i.accountSize) || 0), 0);
    const passedCount = investments.filter((i) => i.passed).length;
    const breachedCount = investments.filter((i) => i.breached).length;
    const certificatesCount = investments.filter((i) => Boolean(i.certificateUrl)).length;
    const netProfit = totalPayout - totalInvested;
    const roiPercent = totalInvested > 0 ? Math.round((netProfit / totalInvested) * 1000) / 10 : 0;

    return {
      totalInvested,
      totalPayout,
      totalAccountSize,
      passedCount,
      breachedCount,
      certificatesCount,
      netProfit,
      roiPercent,
    };
  }, [investments]);

  // Filtered List
  const filteredInvestments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return investments.filter((item) => {
      if (q && !item.name.toLowerCase().includes(q) && !(item.notes || "").toLowerCase().includes(q)) {
        return false;
      }
      if (filterTab === "passed") return item.passed;
      if (filterTab === "breached") return item.breached;
      if (filterTab === "payouts") return item.payoutTotal > 0;
      if (filterTab === "active") return !item.breached;
      return true;
    });
  }, [investments, searchQuery, filterTab]);

  const filteredTotals = useMemo(() => {
    return {
      price: filteredInvestments.reduce((sum, i) => sum + (Number(i.accountPrice) || 0), 0),
      size: filteredInvestments.reduce((sum, i) => sum + (Number(i.accountSize) || 0), 0),
      payout: filteredInvestments.reduce((sum, i) => sum + (Number(i.payoutTotal) || 0), 0),
    };
  }, [filteredInvestments]);

  const openAddModal = () => {
    setEditingItem(null);
    setName("");
    setAccountPrice("");
    setAccountSize("100000");
    setPayoutTotal("0");
    setPassed(false);
    setBreached(false);
    setCertificateUrl("");
    setCertificateName("");
    setPurchaseDate(new Date().toISOString().split("T")[0]);
    setNotes("");
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (item: PropInvestment) => {
    setEditingItem(item);
    setName(item.name);
    setAccountPrice(String(item.accountPrice));
    setAccountSize(String(item.accountSize));
    setPayoutTotal(String(item.payoutTotal));
    setPassed(item.passed);
    setBreached(item.breached);
    setCertificateUrl(item.certificateUrl || "");
    setCertificateName(item.certificateName || "");
    setPurchaseDate(item.purchaseDate || "");
    setNotes(item.notes || "");
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleCertificateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      setCertificateUrl(compressed);
      setCertificateName(file.name);
    } catch (err: any) {
      setFormError(err?.message || "Failed to process certificate image.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const priceNum = Number(accountPrice);
    const sizeNum = Number(accountSize);
    const payoutNum = Number(payoutTotal || 0);

    if (!cleanName) {
      setFormError("Please enter the prop firm / account name.");
      return;
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setFormError("Please enter a valid account price.");
      return;
    }
    if (Number.isNaN(sizeNum) || sizeNum <= 0) {
      setFormError("Please enter a valid account size greater than 0.");
      return;
    }
    if (Number.isNaN(payoutNum) || payoutNum < 0) {
      setFormError("Payout total cannot be negative.");
      return;
    }
    if (certificateUrl.trim() && !isSafeCertificateUrl(certificateUrl)) {
      setFormError("Certificate must be a valid HTTPS/HTTP image URL or PNG/JPEG/WebP upload.");
      return;
    }

    setIsSaving(true);
    try {
      await onSaveInvestment({
        ...(editingItem ? { id: editingItem.id, createdAt: editingItem.createdAt } : {}),
        name: cleanName,
        accountPrice: priceNum,
        accountSize: sizeNum,
        payoutTotal: payoutNum,
        passed,
        breached,
        certificateUrl: certificateUrl.trim() || undefined,
        certificateName: certificateName.trim() || (certificateUrl.trim() ? "Payout Certificate" : undefined),
        purchaseDate: purchaseDate || undefined,
        notes: notes.trim() || undefined,
      });
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Failed to save prop investment.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (item: PropInvestment, field: "passed" | "breached") => {
    await onSaveInvestment({
      ...item,
      [field]: !item[field],
    });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDeleteInvestment(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Header */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          isDark
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-md flex items-center justify-center border ${
                isDark
                  ? "bg-amber-500/10 text-amber-400 border-amber-500/25"
                  : "bg-amber-100 text-amber-700 border-amber-300"
              }`}
            >
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h1 className={`text-base sm:text-lg font-bold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
                Prop Firm Investments &amp; Payout Ledger
              </h1>
              <p className={`text-xs font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Track challenge fees, funded account sizes, pass/breach outcomes, payouts, and certificates
              </p>
            </div>
          </div>

          <button
            id="btn-add-prop-investment"
            type="button"
            onClick={openAddModal}
            className="px-3.5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold font-mono flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Prop Investment</span>
          </button>
        </div>
      </div>

      {/* KPI Strip — Highlighting Total Payout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Payout (Primary Highlight) */}
        <div
          id="kpi-total-payout"
          className={`p-4 rounded-lg border transition-colors ${
            isDark
              ? "bg-emerald-950/20 border-emerald-500/40 text-slate-100"
              : "bg-emerald-50 border-emerald-300 text-slate-900 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
              Total Payout
            </span>
            <Award className={`w-4 h-4 ${isDark ? "text-emerald-400" : "text-emerald-600"}`} />
          </div>
          <div className={`text-2xl sm:text-3xl font-black font-mono tabular-nums mt-1 ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
            {formatMoney(stats.totalPayout)}
          </div>
          <div className={`text-[11px] font-mono mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            {stats.certificatesCount} {stats.certificatesCount === 1 ? "certificate" : "certificates"} uploaded
          </div>
        </div>

        {/* Total Invested (Price of Accounts) */}
        <div
          className={`p-4 rounded-lg border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Total Invested
            </span>
            <DollarSign className={`w-4 h-4 ${isDark ? "text-amber-400" : "text-amber-600"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums mt-1 ${isDark ? "text-white" : "text-slate-900"}`}>
            {formatMoney(stats.totalInvested)}
          </div>
          <div className={`text-[11px] font-mono mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            Across {investments.length} {investments.length === 1 ? "account" : "accounts"}
          </div>
        </div>

        {/* Net Profit & ROI */}
        <div
          className={`p-4 rounded-lg border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Net Cashflow / ROI
            </span>
            <TrendingUp
              className={`w-4 h-4 ${
                stats.netProfit >= 0
                  ? isDark ? "text-emerald-400" : "text-emerald-600"
                  : isDark ? "text-rose-400" : "text-rose-600"
              }`}
            />
          </div>
          <div
            className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
              stats.netProfit >= 0
                ? isDark ? "text-emerald-400" : "text-emerald-600"
                : isDark ? "text-rose-400" : "text-rose-600"
            }`}
          >
            {stats.netProfit >= 0 ? "+" : "-"}
            {formatMoney(Math.abs(stats.netProfit))}
          </div>
          <div className={`text-[11px] font-mono mt-1 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            ROI: {stats.roiPercent >= 0 ? "+" : ""}{stats.roiPercent}%
          </div>
        </div>

        {/* Account Size & Pass / Breach Ratio */}
        <div
          className={`p-4 rounded-lg border transition-colors ${
            isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-widest font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Capital &amp; Outcomes
            </span>
            <CheckCircle2 className={`w-4 h-4 ${isDark ? "text-cyan-400" : "text-blue-600"}`} />
          </div>
          <div className={`text-2xl font-bold font-mono tabular-nums mt-1 ${isDark ? "text-cyan-400" : "text-blue-700"}`}>
            {formatMoney(stats.totalAccountSize)}
          </div>
          <div className="text-[11px] font-mono mt-1 flex items-center gap-2">
            <span className={isDark ? "text-emerald-400" : "text-emerald-700"}>
              {stats.passedCount} Passed
            </span>
            <span className="text-slate-500">•</span>
            <span className={isDark ? "text-rose-400" : "text-rose-700"}>
              {stats.breachedCount} Breached
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div
        className={`p-3 rounded-lg border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
          isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
        }`}
      >
        <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
          {(
            [
              { id: "all", label: `All (${investments.length})` },
              { id: "passed", label: `Passed (${stats.passedCount})` },
              { id: "breached", label: `Breached (${stats.breachedCount})` },
              { id: "payouts", label: `With Payouts (${investments.filter((i) => i.payoutTotal > 0).length})` },
              { id: "active", label: `Not Breached (${investments.filter((i) => !i.breached).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-2.5 py-1.5 rounded-md transition-colors cursor-pointer border ${
                filterTab === tab.id
                  ? isDark
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40 font-bold"
                    : "bg-emerald-100 text-emerald-900 border-emerald-300 font-bold"
                  : isDark
                  ? "bg-[#161616] text-slate-400 border-slate-800 hover:text-slate-200"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search firm or account..."
            className={`w-full pl-8 pr-3 py-1.5 rounded-md border text-xs font-mono focus:outline-hidden focus:border-emerald-500 ${
              isDark
                ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600"
                : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
            }`}
          />
        </div>
      </div>

      {/* Investments Ledger */}
      {filteredInvestments.length === 0 ? (
        <div
          className={`p-10 rounded-lg border text-center space-y-3 font-mono ${
            isDark ? "bg-[#111111] border-slate-800 text-slate-400" : "bg-white border-slate-200 text-slate-600 shadow-xs"
          }`}
        >
          <div
            className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${
              isDark ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-amber-100 text-amber-700 border-amber-300"
            }`}
          >
            <Wallet className="w-6 h-6" />
          </div>
          <div className={`font-bold text-sm ${isDark ? "text-slate-200" : "text-slate-800"}`}>
            {investments.length === 0
              ? "No Prop Firm Investments Recorded Yet"
              : "No Investments Match Current Filter"}
          </div>
          <p className="text-xs max-w-md mx-auto text-slate-500">
            Add your prop firm accounts with challenge price, account size, payouts, pass/breach status, and payout certificates.
          </p>
          {investments.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add First Prop Investment</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div
            className={`hidden lg:block rounded-lg border overflow-hidden ${
              isDark ? "bg-[#111111] border-slate-800" : "bg-white border-slate-200 shadow-xs"
            }`}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className={`border-b font-mono text-[10px] uppercase tracking-wider ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-600"
                    }`}
                  >
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-3 text-right">Account Size</th>
                    <th className="py-3 px-3 text-right">Account Price</th>
                    <th className="py-3 px-3 text-right">Payout Total</th>
                    <th className="py-3 px-3 text-center">Passed</th>
                    <th className="py-3 px-3 text-center">Breached</th>
                    <th className="py-3 px-3 text-center">Certificate of Payout</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {filteredInvestments.map((item) => (
                    <tr
                      key={item.id}
                      className={`transition-colors ${
                        isDark ? "hover:bg-[#161616]" : "hover:bg-slate-50 border-b border-slate-100"
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className={`font-bold text-xs ${isDark ? "text-white" : "text-slate-900"}`}>
                          {item.name}
                        </div>
                        {(item.purchaseDate || item.notes) && (
                          <div className="text-[11px] text-slate-500 font-mono truncate max-w-[240px] mt-0.5">
                            {item.purchaseDate && <span>{item.purchaseDate}</span>}
                            {item.purchaseDate && item.notes && <span> • </span>}
                            {item.notes && <span>{item.notes}</span>}
                          </div>
                        )}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-semibold tabular-nums ${isDark ? "text-slate-200" : "text-slate-800"}`}>
                        {formatMoney(item.accountSize)}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono tabular-nums ${isDark ? "text-amber-400" : "text-amber-700 font-semibold"}`}>
                        {formatMoney(item.accountPrice)}
                      </td>
                      <td className={`py-3 px-3 text-right font-mono font-bold tabular-nums ${
                        item.payoutTotal > 0
                          ? isDark ? "text-emerald-400" : "text-emerald-700"
                          : "text-slate-500"
                      }`}>
                        {formatMoney(item.payoutTotal)}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleQuickToggle(item, "passed")}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                            item.passed
                              ? isDark
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/50"
                                : "bg-emerald-100 text-emerald-800 border-emerald-400"
                              : isDark
                              ? "bg-[#181818] text-slate-500 border-slate-800 hover:border-slate-700"
                              : "bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200"
                          }`}
                          title="Toggle Passed status"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{item.passed ? "Yes" : "No"}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleQuickToggle(item, "breached")}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                            item.breached
                              ? isDark
                                ? "bg-rose-500/20 text-rose-300 border-rose-500/50"
                                : "bg-rose-100 text-rose-800 border-rose-400"
                              : isDark
                              ? "bg-[#181818] text-slate-500 border-slate-800 hover:border-slate-700"
                              : "bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200"
                          }`}
                          title="Toggle Breached status"
                        >
                          <AlertOctagon className="w-3 h-3" />
                          <span>{item.breached ? "Yes" : "No"}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {item.certificateUrl ? (
                          <button
                            type="button"
                            onClick={() => setPreviewCert(item)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                              isDark
                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25"
                                : "bg-blue-50 text-blue-700 border-blue-300 hover:bg-blue-100"
                            }`}
                          >
                            <Eye className="w-3 h-3" />
                            <span>View Certificate</span>
                          </button>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-500">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className={`p-1.5 rounded border border-transparent cursor-pointer transition-colors ${
                              isDark
                                ? "text-slate-400 hover:text-white hover:bg-[#1E1E1E] hover:border-slate-800"
                                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                            }`}
                            title="Edit Investment"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className={`p-1.5 rounded border border-transparent cursor-pointer transition-colors ${
                              isDark
                                ? "text-slate-400 hover:text-rose-400 hover:bg-rose-950/40"
                                : "text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                            }`}
                            title="Delete Investment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr
                    className={`border-t font-mono font-bold text-xs ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                    }`}
                  >
                    <td className="py-3 px-4">Totals ({filteredInvestments.length})</td>
                    <td className="py-3 px-3 text-right tabular-nums">{formatMoney(filteredTotals.size)}</td>
                    <td className={`py-3 px-3 text-right tabular-nums ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                      {formatMoney(filteredTotals.price)}
                    </td>
                    <td className={`py-3 px-3 text-right tabular-nums ${isDark ? "text-emerald-400" : "text-emerald-700"}`}>
                      {formatMoney(filteredTotals.payout)}
                    </td>
                    <td colSpan={4} className="py-3 px-4 text-right text-[11px] font-normal text-slate-500">
                      Net: {filteredTotals.payout - filteredTotals.price >= 0 ? "+" : "-"}
                      {formatMoney(Math.abs(filteredTotals.payout - filteredTotals.price))}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:hidden gap-3.5">
            {filteredInvestments.map((item) => (
              <div
                key={item.id}
                className={`p-4 rounded-lg border space-y-3 ${
                  isDark ? "bg-[#111111] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900 shadow-xs"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm">{item.name}</div>
                    {item.purchaseDate && (
                      <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3" />
                        <span>{item.purchaseDate}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800/60 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 font-mono text-xs">
                  <div className={`p-2 rounded border ${isDark ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                    <div className="text-[9px] uppercase text-slate-500">Size</div>
                    <div className="font-bold tabular-nums mt-0.5">{formatMoney(item.accountSize)}</div>
                  </div>
                  <div className={`p-2 rounded border ${isDark ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                    <div className="text-[9px] uppercase text-slate-500">Price</div>
                    <div className={`font-bold tabular-nums mt-0.5 ${isDark ? "text-amber-400" : "text-amber-700"}`}>
                      {formatMoney(item.accountPrice)}
                    </div>
                  </div>
                  <div className={`p-2 rounded border ${isDark ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                    <div className="text-[9px] uppercase text-slate-500">Payout</div>
                    <div className={`font-bold tabular-nums mt-0.5 ${item.payoutTotal > 0 ? (isDark ? "text-emerald-400" : "text-emerald-700") : "text-slate-500"}`}>
                      {formatMoney(item.payoutTotal)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(item, "passed")}
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        item.passed
                          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50"
                          : "bg-slate-800/40 text-slate-500 border-slate-700"
                      }`}
                    >
                      Passed: {item.passed ? "Yes" : "No"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickToggle(item, "breached")}
                      className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                        item.breached
                          ? "bg-rose-500/20 text-rose-400 border-rose-500/50"
                          : "bg-slate-800/40 text-slate-500 border-slate-700"
                      }`}
                    >
                      Breached: {item.breached ? "Yes" : "No"}
                    </button>
                  </div>

                  {item.certificateUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewCert(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Certificate</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Investment Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className={`w-full max-w-lg rounded-lg border p-5 shadow-2xl max-h-[90vh] overflow-y-auto ${
              isDark ? "bg-[#111111] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between pb-3 border-b mb-4 ${isDark ? "border-slate-800" : "border-slate-200"}`}>
              <div className="flex items-center gap-2 font-mono font-bold text-sm">
                <Wallet className="w-4 h-4 text-amber-400" />
                <span>{editingItem ? "Edit Prop Investment" : "Add Prop Firm Investment"}</span>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-2.5 rounded border border-rose-500/40 bg-rose-500/10 text-rose-400 text-xs font-mono">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-mono text-[11px] text-slate-400 mb-1">
                  Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. FTMO 100K Phase 1 / Funded"
                  className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                    isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-slate-400 mb-1">
                    Price of the Account ($) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={accountPrice}
                    onChange={(e) => setAccountPrice(e.target.value)}
                    placeholder="540"
                    className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-slate-400 mb-1">
                    Account Size ($) <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    value={accountSize}
                    onChange={(e) => setAccountSize(e.target.value)}
                    placeholder="100000"
                    className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-slate-400 mb-1">
                    Payout Total ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={payoutTotal}
                    onChange={(e) => setPayoutTotal(e.target.value)}
                    placeholder="0"
                    className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>
              </div>

              {/* Account Size Presets */}
              <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px]">
                <span className="text-slate-500">Quick Size:</span>
                {[10000, 25000, 50000, 100000, 150000, 200000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAccountSize(String(preset))}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      Number(accountSize) === preset
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold"
                        : isDark
                        ? "bg-[#181818] text-slate-400 border-slate-800 hover:text-white"
                        : "bg-slate-100 text-slate-700 border-slate-300"
                    }`}
                  >
                    ${preset / 1000}K
                  </button>
                ))}
              </div>

              {/* Passed / Breached Independent Checkboxes */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label
                  className={`flex items-center justify-between p-3 rounded-md border cursor-pointer transition-colors ${
                    passed
                      ? isDark
                        ? "bg-emerald-950/30 border-emerald-500/50 text-emerald-300"
                        : "bg-emerald-50 border-emerald-400 text-emerald-900"
                      : isDark
                      ? "bg-[#0D0D0D] border-slate-800 text-slate-300"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="font-mono font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Passed
                  </span>
                  <input
                    type="checkbox"
                    checked={passed}
                    onChange={(e) => setPassed(e.target.checked)}
                    className="rounded border-slate-500 text-emerald-600 focus:ring-emerald-500"
                  />
                </label>

                <label
                  className={`flex items-center justify-between p-3 rounded-md border cursor-pointer transition-colors ${
                    breached
                      ? isDark
                        ? "bg-rose-950/30 border-rose-500/50 text-rose-300"
                        : "bg-rose-50 border-rose-400 text-rose-900"
                      : isDark
                      ? "bg-[#0D0D0D] border-slate-800 text-slate-300"
                      : "bg-slate-50 border-slate-200 text-slate-700"
                  }`}
                >
                  <span className="font-mono font-bold flex items-center gap-1.5">
                    <AlertOctagon className="w-4 h-4 text-rose-400" />
                    Breached
                  </span>
                  <input
                    type="checkbox"
                    checked={breached}
                    onChange={(e) => setBreached(e.target.checked)}
                    className="rounded border-slate-500 text-rose-600 focus:ring-rose-500"
                  />
                </label>
              </div>

              {/* Certificate of Payout */}
              <div className={`p-3 rounded-md border space-y-2.5 ${isDark ? "bg-[#0D0D0D] border-slate-800" : "bg-slate-50 border-slate-200"}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold flex items-center gap-1.5 text-cyan-400">
                    <FileCheck2 className="w-3.5 h-3.5" />
                    Certificate of Payout
                  </span>
                  {certificateUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCertificateUrl("");
                        setCertificateName("");
                      }}
                      className="text-[11px] font-mono text-rose-400 hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <label
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-dashed cursor-pointer font-mono text-[11px] transition-colors ${
                      isDark
                        ? "border-slate-700 hover:border-emerald-500 text-slate-300 bg-[#141414]"
                        : "border-slate-300 hover:border-emerald-500 text-slate-700 bg-white"
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Upload Certificate Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleCertificateFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="relative">
                  <Link2 className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={certificateUrl.startsWith("data:") ? "" : certificateUrl}
                    onChange={(e) => {
                      setCertificateUrl(e.target.value);
                      setCertificateName("Payout Certificate");
                    }}
                    placeholder={
                      certificateUrl.startsWith("data:")
                        ? `Uploaded: ${certificateName || "Certificate image"}`
                        : "Or paste certificate HTTPS image URL..."
                    }
                    className={`w-full pl-8 pr-3 py-1.5 rounded-md border font-mono text-[11px] focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#141414] border-slate-800 text-slate-200" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                {certificateUrl && isSafeCertificateUrl(certificateUrl) && (
                  <div className="pt-1">
                    <img
                      src={certificateUrl}
                      alt={certificateName || "Payout Certificate Preview"}
                      className="max-h-36 rounded border border-slate-700 object-contain"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] text-slate-400 mb-1">
                    Purchase Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={purchaseDate}
                    onChange={(e) => setPurchaseDate(e.target.value)}
                    className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-slate-400 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Discount code, payout #1 & #2"
                    className={`w-full px-3 py-2 rounded-md border font-mono focus:outline-hidden focus:border-emerald-500 ${
                      isDark ? "bg-[#0D0D0D] border-slate-800 text-white" : "bg-slate-50 border-slate-300 text-slate-900"
                    }`}
                  />
                </div>
              </div>

              <div className={`flex items-center justify-end gap-2 pt-3 border-t ${isDark ? "border-slate-800" : "border-slate-200"}`}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-3 py-1.5 rounded-md font-mono cursor-pointer border ${
                    isDark ? "bg-[#181818] text-slate-300 border-slate-800" : "bg-slate-100 text-slate-700 border-slate-300"
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : editingItem ? "Save Changes" : "Save Investment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Lightbox Modal */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs"
          onClick={() => setPreviewCert(null)}
        >
          <div
            className={`w-full max-w-2xl rounded-lg border p-4 shadow-2xl space-y-3 ${
              isDark ? "bg-[#111111] border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/60">
              <div>
                <div className="font-bold text-sm font-mono">{previewCert.name}</div>
                <div className="text-xs font-mono text-emerald-400">
                  Payout Total: {formatMoney(previewCert.payoutTotal)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {previewCert.certificateUrl && isSafeCertificateUrl(previewCert.certificateUrl) ? (
              <div className="flex justify-center bg-black/40 rounded-md p-2 max-h-[70vh] overflow-auto">
                <img
                  src={previewCert.certificateUrl}
                  alt={previewCert.certificateName || previewCert.name}
                  className="max-w-full max-h-[65vh] object-contain rounded"
                />
              </div>
            ) : (
              <div className="p-6 text-center text-xs font-mono text-rose-400">
                Certificate preview unavailable or invalid URL format.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs font-mono"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className={`w-full max-w-sm rounded-lg border p-5 shadow-2xl ${
              isDark ? "border-slate-800 bg-[#111111] text-slate-100" : "border-slate-300 bg-white text-slate-900"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-rose-400">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Trash2 className="w-4 h-4" />
                <span>Delete Prop Investment</span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1 rounded text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="py-3.5 text-xs space-y-2">
              <div className="font-bold text-sm">{deleteTarget.name}</div>
              <p className={isDark ? "text-slate-400" : "text-slate-600"}>
                Remove this prop firm investment record (Price: {formatMoney(deleteTarget.accountPrice)}, Payout: {formatMoney(deleteTarget.payoutTotal)})?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="px-4 py-1.5 rounded text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
