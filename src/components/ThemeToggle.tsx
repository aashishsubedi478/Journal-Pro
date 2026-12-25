import React from "react";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  theme: "dark" | "light";
  onToggle: () => void;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ theme, onToggle }) => {
  return (
    <button
      id="theme-toggle-btn"
      onClick={onToggle}
      aria-label="Toggle Theme"
      className={`px-2 py-1.5 rounded-md border transition-all flex items-center gap-1 text-xs font-mono font-medium cursor-pointer shrink-0 ${
        theme === "dark"
          ? "bg-[#181818] border-slate-800 text-amber-300 hover:bg-[#202020] hover:text-amber-200"
          : "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
      }`}
      title={theme === "dark" ? "Switch to Light Theme" : "Switch to Dark Theme"}
    >
      {theme === "dark" ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden 2xl:inline text-[11px]">Dark</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-slate-700" />
          <span className="hidden 2xl:inline text-[11px]">Light</span>
        </>
      )}
    </button>
  );
};

