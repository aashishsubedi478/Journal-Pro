import React from "react";
import { AlertTriangle, LogOut, Shield } from "lucide-react";
import { ManagedUser } from "../types/admin";

interface ImpersonationBannerProps {
  impersonatedUser: ManagedUser;
  onExit: () => void;
}

export const ImpersonationBanner: React.FC<ImpersonationBannerProps> = ({
  impersonatedUser,
  onExit,
}) => {
  return (
    <div
      id="impersonation-warning-banner"
      className="sticky top-0 z-50 w-full bg-gradient-to-r from-amber-600 via-purple-600 to-amber-600 text-slate-950 px-4 py-2 text-xs font-mono font-bold flex flex-wrap items-center justify-between gap-2 shadow-lg animate-fade-in"
    >
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-slate-950 animate-pulse" />
        <span>
          ADMIN IMPERSONATION MODE: Viewing Journal Pro as{" "}
          <strong className="underline">{impersonatedUser.name}</strong> ({impersonatedUser.email}) &bull; Plan: {impersonatedUser.plan.toUpperCase()}
        </span>
      </div>

      <button
        onClick={onExit}
        className="px-3 py-1 rounded bg-black text-amber-400 hover:text-white hover:bg-slate-900 transition-colors text-[11px] font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Exit Impersonation &amp; Return to Admin</span>
      </button>
    </div>
  );
};
