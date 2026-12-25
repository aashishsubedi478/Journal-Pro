import React, { useState } from "react";
import { TradeScreenshot } from "../types";
import { X, Image as ImageIcon, Link as LinkIcon, Plus, Check } from "lucide-react";

interface ImageUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddScreenshot: (screenshot: TradeScreenshot) => void;
  theme: "dark" | "light";
}

const SAMPLE_CHARTS = [
  {
    url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80",
    label: "NQ 5m Fair Value Gap Retest",
    type: "entry" as const,
  },
  {
    url: "https://images.unsplash.com/photo-1642543492481-44e81e3914a7?w=800&auto=format&fit=crop&q=80",
    label: "ES 15m Opening Range Breakout Exit",
    type: "exit" as const,
  },
  {
    url: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?w=800&auto=format&fit=crop&q=80",
    label: "London Judas Swing High Liquidity Sweep",
    type: "in_trade" as const,
  },
  {
    url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80",
    label: "Gold 1h Daily Demand Zone Flip",
    type: "entry" as const,
  },
];

export const ImageUploadModal: React.FC<ImageUploadModalProps> = ({
  isOpen,
  onClose,
  onAddScreenshot,
  theme,
}) => {
  const [type, setType] = useState<"entry" | "in_trade" | "exit" | "other">("entry");
  const [url, setUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [activeTab, setActiveTab] = useState<"url" | "samples" | "file">("samples");

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    onAddScreenshot({
      id: `sc-${Date.now()}`,
      type,
      url,
      caption: caption.trim() || undefined,
    });
    setUrl("");
    setCaption("");
    onClose();
  };

  const handleSelectSample = (sampleUrl: string, sampleLabel: string, sampleType: "entry" | "in_trade" | "exit" | "other") => {
    onAddScreenshot({
      id: `sc-${Date.now()}`,
      type: sampleType,
      url: sampleUrl,
      caption: sampleLabel,
    });
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setUrl(reader.result);
          if (!caption) setCaption(file.name.replace(/\.[^/.]+$/, ""));
          setActiveTab("url");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        id="image-upload-modal-box"
        className={`w-full max-w-lg rounded-lg border p-5 shadow-2xl ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 font-bold text-sm font-mono text-white">
            <div className="w-7 h-7 rounded bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <ImageIcon className="w-4 h-4" />
            </div>
            <span>Attach Trade Chart Screenshot</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#181818] text-slate-400 hover:text-white transition-colors cursor-pointer border border-transparent hover:border-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex gap-1.5 my-3 p-1 rounded-md bg-[#0D0D0D] border border-slate-800 text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab("samples")}
            className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "samples"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Chart Presets
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("url")}
            className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "url"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Paste Image URL
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("file")}
            className={`flex-1 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
              activeTab === "file"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Upload File
          </button>
        </div>

        {activeTab === "samples" && (
          <div className="space-y-2 py-1 font-mono">
            <p className="text-[11px] text-slate-500">
              Select a sample trading chart or technical analysis screenshot:
            </p>
            <div className="grid grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
              {SAMPLE_CHARTS.map((sc, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelectSample(sc.url, sc.label, sc.type)}
                  className="group relative rounded-md overflow-hidden border border-slate-800 hover:border-emerald-500 text-left transition-all cursor-pointer bg-[#0A0A0A]"
                >
                  <img
                    src={sc.url}
                    alt={sc.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-24 object-cover group-hover:scale-105 transition-transform"
                  />
                  <div className="p-1.5 bg-[#111111] border-t border-slate-800">
                    <div className="text-[11px] font-semibold text-slate-200 truncate">{sc.label}</div>
                    <div className="text-[10px] text-emerald-400 font-mono uppercase">{sc.type} chart</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "file" && (
          <div className="py-4 text-center font-mono">
            <label className="border border-dashed border-slate-800 hover:border-emerald-500 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-[#0D0D0D]">
              <ImageIcon className="w-7 h-7 text-emerald-400 mb-2" />
              <span className="text-xs font-semibold text-slate-200">
                Click to browse or drop trade chart image
              </span>
              <span className="text-[10px] text-slate-500 mt-1">PNG, JPG, WebP supported</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        )}

        {activeTab === "url" && (
          <form onSubmit={handleSubmit} className="space-y-3 py-1 font-mono">
            <div>
              <label className="block text-[11px] uppercase text-slate-400 mb-1">
                Screenshot Phase
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(["entry", "in_trade", "exit", "other"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`py-1 rounded text-xs font-medium capitalize border transition-all cursor-pointer ${
                      type === t
                        ? "bg-emerald-600 text-white border-emerald-500"
                        : "bg-[#0D0D0D] text-slate-400 border-slate-800 hover:text-white"
                    }`}
                  >
                    {t.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase text-slate-400 mb-1">
                Direct Image Link / TradingView Snapshot URL
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  required
                  placeholder="https://www.tradingview.com/x/... or https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full bg-[#0D0D0D] border border-slate-800 rounded-md px-3 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase text-slate-400 mb-1">
                Annotation / Caption (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. 5m Fair value gap bounce with rejection candle"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full bg-[#0D0D0D] border border-slate-800 rounded-md px-3 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-hidden focus:border-emerald-500"
              />
            </div>

            {url && (
              <div className="rounded-md overflow-hidden border border-slate-800 max-h-36">
                <img
                  src={url}
                  alt="Preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-36 object-cover"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-md text-xs font-medium text-slate-400 hover:bg-[#181818] border border-transparent hover:border-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition-colors cursor-pointer"
              >
                Attach Screenshot
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
