import React, { useState, useRef, useEffect } from "react";
import {
  ActivePage,
  PropAccount,
  TraderProfile,
  AccountStatus,
  AuthUser,
} from "../types";
import { AccountSwitcher } from "./AccountSwitcher";
import { ThemeToggle } from "./ThemeToggle";
import {
  LayoutDashboard,
  PenTool,
  BookOpen,
  BarChart3,
  Calendar,
  Layers,
  BookMarked,
  Bot,
  User,
  PlusCircle,
  Menu,
  X,
  Sparkles,
  Shield,
  FlaskConical,
  CandlestickChart,
  Wallet,
  MoreHorizontal,
  ChevronDown,
} from "lucide-react";

interface NavbarProps {
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  accounts: PropAccount[];
  selectedAccountId: string;
  onSelectAccount: (id: string) => void;
  onOpenNewAccountModal: () => void;
  onDeleteAccount?: (id: string) => void;
  onResetAccount?: (id: string, clearTrades?: boolean) => void;
  onUpdateStatus?: (id: string, status: AccountStatus) => void;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  profile: TraderProfile | null;
  onOpenQuickLog: () => void;
  onOpenVisionImport?: () => void;
  currentUser?: AuthUser | null;
  onLogout?: () => void;
  onOpenAdmin?: () => void;
}

interface NavItemConfig {
  id: ActivePage;
  label: string;
  description?: string;
  icon: React.ReactNode;
  badge?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  setActivePage,
  accounts,
  selectedAccountId,
  onSelectAccount,
  onOpenNewAccountModal,
  onDeleteAccount,
  onResetAccount,
  onUpdateStatus,
  theme,
  onToggleTheme,
  profile,
  onOpenQuickLog,
  onOpenVisionImport,
  currentUser,
  onOpenAdmin,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreMenuOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Primary navigation tabs shown directly in the top bar
  const primaryNavItems: NavItemConfig[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: <LayoutDashboard className="w-3.5 h-3.5" />,
    },
    {
      id: "history",
      label: "Journal",
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
    {
      id: "backtesting",
      label: "Backtesting",
      icon: <FlaskConical className="w-3.5 h-3.5 text-purple-400" />,
      badge: "Lab",
    },
    {
      id: "investments",
      label: "Investments",
      icon: <Wallet className="w-3.5 h-3.5 text-amber-400" />,
    },
  ];

  // Secondary workspace tabs organized inside the 3-dots menu
  const secondaryNavItems: NavItemConfig[] = [
    {
      id: "terminal",
      label: "Terminal",
      description: "Live charts, replay & execution",
      icon: <CandlestickChart className="w-4 h-4 text-sky-400" />,
      badge: "Pro",
    },
    {
      id: "analytics",
      label: "Analytics",
      description: "Performance metrics & confluences",
      icon: <BarChart3 className="w-4 h-4 text-emerald-400" />,
    },
    {
      id: "calendar",
      label: "Calendar",
      description: "Daily P&L & journal calendar",
      icon: <Calendar className="w-4 h-4 text-blue-400" />,
    },
    {
      id: "accounts",
      label: "Accounts",
      description: "Prop desks & drawdown rules",
      icon: <Layers className="w-4 h-4 text-amber-400" />,
    },
    {
      id: "strategies",
      label: "Playbook",
      description: "Setups & rule checklists",
      icon: <BookMarked className="w-4 h-4 text-indigo-400" />,
    },
    {
      id: "ai-coach",
      label: "AI Coach",
      description: "Behavioral & execution insights",
      icon: <Bot className="w-4 h-4 text-emerald-400" />,
      badge: "AI",
    },
  ];

  const activeSecondaryItem = secondaryNavItems.find((item) => item.id === activePage);

  const mobileExtraItems: NavItemConfig[] = [
    { id: "log-trade", label: "Log Trade", icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: "profile", label: "Profile", icon: <User className="w-3.5 h-3.5" /> },
  ];

  return (
    <header
      id="main-navbar"
      className={`sticky top-0 z-40 w-full border-b backdrop-blur-md transition-colors ${
        theme === "dark"
          ? "bg-[#0A0A0A]/95 border-slate-800 text-slate-100"
          : "bg-white/95 border-slate-200 text-slate-900 shadow-xs"
      }`}
    >
      <div className="w-full max-w-[1700px] mx-auto px-2 sm:px-4 lg:px-6">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2">
          {/* Left: Brand Logo & Account Switcher */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              onClick={() => setActivePage("dashboard")}
              className="flex items-center gap-2 text-left group focus:outline-hidden cursor-pointer shrink-0"
            >
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-emerald-500 rounded-md flex items-center justify-center text-black font-black text-xs sm:text-sm tracking-tighter shadow-md shadow-emerald-950/40 group-hover:scale-105 transition-transform shrink-0">
                J
              </div>
              <div className="hidden xl:block">
                <div className="flex items-center gap-1">
                  <span
                    className={`font-bold text-sm sm:text-base tracking-tight whitespace-nowrap ${
                      theme === "dark" ? "text-white" : "text-slate-900"
                    }`}
                  >
                    JOURNAL<span className="text-emerald-400">.PRO</span>
                  </span>
                </div>
              </div>
            </button>

            <div className="min-w-0 shrink-0">
              <AccountSwitcher
                accounts={accounts}
                selectedAccountId={selectedAccountId}
                onSelectAccount={onSelectAccount}
                onOpenNewAccountModal={onOpenNewAccountModal}
                onDeleteAccount={onDeleteAccount}
                onResetAccount={onResetAccount}
                onUpdateStatus={onUpdateStatus}
                theme={theme}
              />
            </div>
          </div>

          {/* Center: Clean Primary Navigation + 3-Dots Secondary Menu */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 flex-1 justify-center px-2"
          >
            {primaryNavItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  id={`nav-tab-${item.id}`}
                  onClick={() => {
                    setActivePage(item.id);
                    setMoreMenuOpen(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all relative whitespace-nowrap cursor-pointer shrink-0 ${
                    isActive
                      ? theme === "dark"
                        ? "bg-emerald-500/12 text-emerald-400 font-semibold border-b-2 border-emerald-500"
                        : "bg-emerald-50 text-emerald-800 font-semibold border-b-2 border-emerald-600"
                      : theme === "dark"
                      ? "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Divider */}
            <span
              className={`h-4 w-px mx-1 ${
                theme === "dark" ? "bg-slate-800" : "bg-slate-200"
              }`}
            />

            {/* 3-Dots Secondary Navigation Dropdown */}
            <div className="relative" ref={moreMenuRef}>
              <button
                id="nav-more-menu-btn"
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                aria-expanded={moreMenuOpen}
                aria-haspopup="menu"
                title="More workspaces (Terminal, Analytics, Calendar, Accounts, Playbook, AI Coach)"
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                  activeSecondaryItem || moreMenuOpen
                    ? theme === "dark"
                      ? "bg-emerald-500/12 text-emerald-400 border border-emerald-500/30"
                      : "bg-emerald-50 text-emerald-800 border border-emerald-300"
                    : theme === "dark"
                    ? "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
                }`}
              >
                <MoreHorizontal className="w-4 h-4" />
                {activeSecondaryItem ? (
                  <span className="font-semibold">{activeSecondaryItem.label}</span>
                ) : (
                  <span className="hidden xl:inline">More</span>
                )}
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${
                    moreMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {moreMenuOpen && (
                <div
                  id="nav-more-dropdown"
                  role="menu"
                  className={`absolute left-1/2 -translate-x-1/2 mt-2 w-72 rounded-xl border p-1.5 shadow-2xl z-50 ${
                    theme === "dark"
                      ? "bg-[#111318] border-slate-800 text-slate-100 shadow-black/70"
                      : "bg-white border-slate-200 text-slate-900 shadow-slate-900/10"
                  }`}
                >
                  <div
                    className={`px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider ${
                      theme === "dark" ? "text-slate-500" : "text-slate-400"
                    }`}
                  >
                    Workspaces & Tools
                  </div>
                  <div className="space-y-0.5">
                    {secondaryNavItems.map((item) => {
                      const isActive = activePage === item.id;
                      return (
                        <button
                          key={item.id}
                          id={`nav-more-item-${item.id}`}
                          role="menuitem"
                          onClick={() => {
                            setActivePage(item.id);
                            setMoreMenuOpen(false);
                          }}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all cursor-pointer ${
                            isActive
                              ? theme === "dark"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                                : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                              : theme === "dark"
                              ? "hover:bg-slate-800/70 text-slate-200 border border-transparent"
                              : "hover:bg-slate-100 text-slate-800 border border-transparent"
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                              theme === "dark" ? "bg-slate-900" : "bg-slate-100"
                            }`}
                          >
                            {item.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold truncate">
                                {item.label}
                              </span>
                              {item.badge && (
                                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <div
                                className={`text-[10px] truncate ${
                                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                                }`}
                              >
                                {item.description}
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
            {onOpenVisionImport && (
              <button
                id="navbar-vision-import-btn"
                onClick={onOpenVisionImport}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-md text-xs font-bold bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="Auto-Extract Trade from Chart Screenshot using Vision"
              >
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span className="hidden sm:inline">Vision Import</span>
              </button>
            )}

            <button
              id="navbar-quick-log-btn"
              onClick={onOpenQuickLog}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log Trade</span>
            </button>

            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            {onOpenAdmin &&
              currentUser?.email?.toLowerCase() === "aashishsubedi478@gmail.com" &&
              !currentUser?.isDemo && (
                <button
                  id="navbar-admin-console-btn"
                  onClick={onOpenAdmin}
                  className={`p-1.5 sm:px-2.5 sm:py-1.5 rounded-md border text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 shadow-2xs ${
                    theme === "dark"
                      ? "bg-amber-950/40 hover:bg-amber-900/60 border-amber-500/40 text-amber-400 hover:border-amber-400"
                      : "bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900"
                  }`}
                  title="Open Journal Pro Admin Control Console (Super Admin & RBAC)"
                >
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden xl:inline text-[11px]">Admin Console</span>
                </button>
              )}

            {(currentUser || profile) && (
              <div className="flex items-center shrink-0">
                <button
                  id="navbar-profile-pill-btn"
                  onClick={() => setActivePage("profile")}
                  className={`flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-md border transition-all shrink-0 cursor-pointer ${
                    activePage === "profile"
                      ? theme === "dark"
                        ? "border-emerald-500 bg-emerald-950/30 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "border-emerald-600 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500/40"
                      : theme === "dark"
                      ? "border-slate-800 hover:border-slate-700 bg-[#141414] text-slate-300"
                      : "border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-800"
                  }`}
                  title={`${currentUser?.name || profile?.name || "Trader"} (${
                    currentUser?.email || profile?.email || ""
                  })`}
                >
                  <img
                    src={currentUser?.avatar || profile?.avatar}
                    alt={currentUser?.name || profile?.name || "Trader"}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded object-cover shrink-0"
                  />
                  <div className="hidden md:flex flex-col text-left min-w-0">
                    <span className="text-[11px] font-bold leading-tight truncate max-w-[120px]">
                      {currentUser?.name || profile?.name || "Trader"}
                    </span>
                    <span className="text-[9px] font-mono text-emerald-500 leading-tight truncate max-w-[140px]">
                      {currentUser?.email ||
                        profile?.email ||
                        (currentUser?.provider === "google"
                          ? "Google"
                          : currentUser?.provider === "apple"
                          ? "Apple"
                          : currentUser?.provider === "facebook"
                          ? "Facebook"
                          : "Email")}
                    </span>
                  </div>
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              id="mobile-nav-toggle"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`lg:hidden p-1.5 sm:p-2 rounded-md border shrink-0 cursor-pointer ${
                theme === "dark"
                  ? "bg-[#111111] border-slate-800 text-slate-300 hover:bg-[#1a1a1a]"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              ) : (
                <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation-drawer"
          className={`lg:hidden border-t px-4 py-3 space-y-3 ${
            theme === "dark"
              ? "bg-slate-950 border-slate-800"
              : "bg-white border-slate-200 shadow-md"
          }`}
        >
          {currentUser && (
            <div
              className={`flex items-center gap-2.5 p-2.5 rounded-lg border ${
                theme === "dark"
                  ? "bg-[#111111] border-slate-800 text-slate-200"
                  : "bg-slate-50 border-slate-200 text-slate-900"
              }`}
            >
              <img
                src={currentUser.avatar || profile?.avatar}
                alt={currentUser.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">{currentUser.name}</div>
                <div className="text-[11px] font-mono text-emerald-500 truncate">
                  {currentUser.email}
                </div>
              </div>
            </div>
          )}

          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5 px-1">
              Primary
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {primaryNavItems.map((item) => {
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    id={`mobile-nav-item-${item.id}`}
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-lg text-xs font-medium text-left transition-all ${
                      isActive
                        ? theme === "dark"
                          ? "bg-emerald-950/60 border border-emerald-500/40 text-emerald-300"
                          : "bg-emerald-50 border border-emerald-300 text-emerald-900"
                        : theme === "dark"
                        ? "hover:bg-slate-900 text-slate-300 border border-transparent"
                        : "hover:bg-slate-100 text-slate-700 border border-transparent"
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span className="ml-auto text-[9px] font-bold px-1 py-0.2 rounded bg-purple-500/20 text-purple-300">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5 px-1">
              More Workspaces & Tools
            </div>
            <div className="grid grid-cols-2 gap-1.5 pb-1">
              {[...secondaryNavItems, ...mobileExtraItems].map((item) => {
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    id={`mobile-nav-item-${item.id}`}
                    onClick={() => {
                      setActivePage(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-lg text-xs font-medium text-left transition-all ${
                      isActive
                        ? theme === "dark"
                          ? "bg-emerald-950/60 border border-emerald-500/40 text-emerald-300"
                          : "bg-emerald-50 border border-emerald-300 text-emerald-900"
                        : theme === "dark"
                        ? "hover:bg-slate-900 text-slate-300 border border-transparent"
                        : "hover:bg-slate-100 text-slate-700 border border-transparent"
                    }`}
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span className="ml-auto text-[9px] font-bold px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-400">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {onOpenAdmin &&
            currentUser?.email?.toLowerCase() === "aashishsubedi478@gmail.com" &&
            !currentUser?.isDemo && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-mono font-bold transition-all text-left cursor-pointer border border-amber-500/30 ${
                  theme === "dark"
                    ? "bg-amber-950/20 text-amber-400 hover:bg-amber-950/40"
                    : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                }`}
              >
                <Shield className="w-4 h-4 text-amber-400" />
                <span>Admin Console (RBAC)</span>
              </button>
            )}
        </div>
      )}
    </header>
  );
};

