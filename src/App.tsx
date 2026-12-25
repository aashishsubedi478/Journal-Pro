import React, { useState, useEffect, useCallback } from "react";
import { ShieldAlert, Shield } from "lucide-react";
import {
  PropAccount,
  PropInvestment,
  Strategy,
  Trade,
  AnalyticsData,
  TraderProfile,
  ActivePage,
  AuthUser,
  AccountStatus,
  isBacktestAccount,
} from "./types";
import {
  fetchAccounts,
  fetchStrategies,
  fetchTrades,
  fetchAnalytics,
  fetchProfile,
  createTrade,
  createMultipleTrades,
  updateTrade,
  deleteTrade,
  createAccount,
  updateAccount,
  deleteAccount,
  resetAccount,
  updateAccountStatus,
  createStrategy,
  updateStrategy,
  deleteStrategy,
  updateProfile,
  DEFAULT_DEMO_PROFILE,
} from "./lib/api";
import {
  auth,
  onAuthStateChanged,
  fbSignOut,
  getAccountsFromFirestore,
  saveAccountToFirestore,
  deleteAccountFromFirestore,
  getStrategiesFromFirestore,
  saveStrategyToFirestore,
  deleteStrategyFromFirestore,
  getTradesFromFirestore,
  saveTradeToFirestore,
  saveMultipleTradesToFirestore,
  deleteTradeFromFirestore,
  getPropInvestmentsFromFirestore,
  savePropInvestmentToFirestore,
  deletePropInvestmentFromFirestore,
  getProfileFromFirestore,
  saveProfileToFirestore,
  seedNewUserFirestoreData,
  migrateLegacyOwnerFirestoreData,
} from "./lib/firebase";
import { computeAnalytics } from "./lib/analytics";
import { Navbar } from "./components/Navbar";
import { DashboardView } from "./views/DashboardView";
import { LogTradeView } from "./views/LogTradeView";
import { TradeHistoryView } from "./views/TradeHistoryView";
import { BacktestView } from "./views/BacktestView";
import { AnalyticsView } from "./views/AnalyticsView";
import { CalendarView } from "./views/CalendarView";
import { AccountsView } from "./views/AccountsView";
import { PropInvestmentsView } from "./views/PropInvestmentsView";
import { StrategiesView } from "./views/StrategiesView";
import { AICoachView } from "./views/AICoachView";
import { ProfileView } from "./views/ProfileView";
import { AuthGateView } from "./views/AuthGateView";
import { QuantTerminalView } from "./views/QuantTerminalView";
import { TradeDetailModal } from "./components/TradeDetailModal";
import { AccountModal } from "./components/AccountModal";
import { StrategyModal } from "./components/StrategyModal";
import { AICoachModal } from "./components/AICoachModal";
import { VisionImportModal } from "./components/VisionImportModal";
import { WelcomeMotivationModal } from "./components/WelcomeMotivationModal";
import { OnboardingTour } from "./components/OnboardingTour";
import { DemoTradesBanner } from "./components/DemoTradesBanner";
import { deleteAllDemoTradesFromFirestore } from "./lib/firebase";
import { VisionExtractedTrade } from "./types";
import { AdminView } from "./views/admin/AdminView";
import { AdminAuthGate } from "./views/admin/AdminAuthGate";
import { ImpersonationBanner } from "./components/ImpersonationBanner";
import {
  adminLogout,
  getImpersonatedUser,
  setImpersonatedUser as setImpersonatedUserStorage,
  INITIAL_SUPER_ADMIN,
} from "./lib/adminService";
import { AdminUser, ManagedUser } from "./types/admin";

export const App: React.FC = () => {
  // Navigation & Page State
  const [activePage, setActivePage] = useState<ActivePage>("dashboard");
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    return (localStorage.getItem("proptrade_theme") as "dark" | "light") || "dark";
  });

  // Admin & RBAC Console State (in-memory only — never restore from localStorage)
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(() => {
    return window.location.hash === "#admin";
  });
  const [currentAdmin, setCurrentAdmin] = useState<AdminUser | null>(null);
  const [impersonatedUser, setImpersonatedUser] = useState<ManagedUser | null>(() => {
    return getImpersonatedUser();
  });

  // Auth & Session State
  const [authReady, setAuthReady] = useState(false);
  const [migrationNotice, setMigrationNotice] = useState<string | null>(null);
  const [isSyncingLegacy, setIsSyncingLegacy] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    localStorage.removeItem("journalpro_admin_session");
    const saved = localStorage.getItem("proptrade_auth_user");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const idStr = String(parsed?.id || "");
        if (
          parsed?.isDemo ||
          parsed?.provider === "demo" ||
          idStr.startsWith("user_") ||
          idStr.startsWith("trader_")
        ) {
          localStorage.removeItem("proptrade_auth_user");
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    }
    return null;
  });

  // Core Data
  const [accounts, setAccounts] = useState<PropAccount[]>([]);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [investments, setInvestments] = useState<PropInvestment[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Modals state
  const [inspectingTrade, setInspectingTrade] = useState<Trade | null>(null);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [logEntryMode, setLogEntryMode] = useState<"trade" | "no_trade">("trade");
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PropAccount | null>(null);
  const [strategyModalOpen, setStrategyModalOpen] = useState(false);
  const [editingStrategy, setEditingStrategy] = useState<Strategy | null>(null);
  const [aiCoachModalOpen, setAiCoachModalOpen] = useState(false);
  const [visionModalOpen, setVisionModalOpen] = useState(false);

  // Onboarding & Tour State
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isDeletingDemoTrades, setIsDeletingDemoTrades] = useState(false);

  // Check if workspace currently contains starter demo trades
  const demoTradesList = trades.filter(
    (t) =>
      (t.tags && t.tags.includes("Demo")) ||
      (t.mentalStateNotes && t.mentalStateNotes.includes("#DemoTrade")) ||
      t.id.startsWith("demo-")
  );
  const hasDemoTrades = demoTradesList.length > 0;

  // Synchronize Theme class to HTML root
  useEffect(() => {
    localStorage.setItem("proptrade_theme", theme);
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  // Listen for #admin URL hash to open admin console
  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === "#admin") {
        setIsAdminOpen(true);
      }
    };
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, []);

  const handleImpersonateUser = (targetUser: ManagedUser) => {
    setImpersonatedUserStorage(targetUser, currentAdmin || INITIAL_SUPER_ADMIN);
    setImpersonatedUser(targetUser);
    setIsAdminOpen(false);
    window.location.hash = "";
  };

  const handleExitImpersonation = () => {
    setImpersonatedUserStorage(null, currentAdmin || INITIAL_SUPER_ADMIN);
    setImpersonatedUser(null);
    setIsAdminOpen(true);
  };

  // Keep Auth state synchronized with Firebase Auth session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const providerId = fbUser.providerData?.[0]?.providerId || "";
        const provider: AuthUser["provider"] = providerId.includes("google")
          ? "google"
          : providerId.includes("facebook")
          ? "facebook"
          : providerId.includes("apple")
          ? "apple"
          : "email";
        const fbEmail = fbUser.email || "";
        const fbName = fbUser.displayName || (fbEmail ? fbEmail.split("@")[0] : "Trader");
        const nextUser: AuthUser = {
          id: fbUser.uid,
          name: fbName,
          email: fbEmail,
          avatar:
            fbUser.photoURL ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
          provider,
          isDemo: false,
        };
        setCurrentUser((prev) => {
          if (
            prev &&
            prev.id === nextUser.id &&
            prev.email === nextUser.email &&
            prev.name === nextUser.name &&
            prev.avatar === nextUser.avatar
          ) {
            return prev;
          }
          localStorage.setItem("proptrade_auth_user", JSON.stringify(nextUser));
          return nextUser;
        });
      } else {
        setCurrentUser((prev) => {
          if (prev) {
            localStorage.removeItem("proptrade_auth_user");
          }
          return null;
        });
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Initial Data Fetching from Firestore or Local Fallback
  const loadData = useCallback(async () => {
    if (!authReady) {
      return;
    }
    if (!currentUser) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      if (!currentUser.isDemo && auth.currentUser) {
        const mig = await migrateLegacyOwnerFirestoreData(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          currentUser.avatar,
          false
        );
        if (
          mig.migratedAccounts > 0 ||
          mig.migratedTrades > 0 ||
          mig.migratedStrategies > 0 ||
          mig.migratedInvestments > 0
        ) {
          setMigrationNotice(
            `Restored ${mig.migratedAccounts} account(s), ${mig.migratedTrades} journal entry(s), ${mig.migratedStrategies} strategy(s), and ${mig.migratedInvestments} investment(s) from your previous session.`
          );
        }

        await seedNewUserFirestoreData(
          currentUser.id,
          currentUser.email,
          currentUser.name,
          currentUser.avatar,
          currentUser.provider
        );

        const [accs, strats, allUserTrades, prof, invs] = await Promise.all([
          getAccountsFromFirestore(currentUser.id),
          getStrategiesFromFirestore(currentUser.id),
          getTradesFromFirestore(currentUser.id),
          getProfileFromFirestore(currentUser.id, currentUser),
          getPropInvestmentsFromFirestore(currentUser.id),
        ]);

        const effectiveAccountId =
          selectedAccountId !== "all" && accs.some((a) => a.id === selectedAccountId)
            ? selectedAccountId
            : "all";
        if (effectiveAccountId !== selectedAccountId) {
          setSelectedAccountId("all");
        }

        const filteredTrades =
          effectiveAccountId !== "all"
            ? allUserTrades.filter((t) => t.accountId === effectiveAccountId)
            : allUserTrades.filter((t) => {
                const acc = accs.find((a) => a.id === t.accountId);
                return !t.isBacktest && !isBacktestAccount(acc);
              });

        setAccounts(accs);
        setStrategies(strats);
        setTrades(filteredTrades);
        setAnalytics(computeAnalytics(filteredTrades));
        setProfile(prof);
        setInvestments(invs);
      } else {
        const accs = await fetchAccounts();
        const [strats, trds, anl, prof] = await Promise.all([
          fetchStrategies(),
          fetchTrades(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchProfile(),
        ]);

        let localInvs: PropInvestment[] = [];
        try {
          const rawInvs = localStorage.getItem(`proptrade_investments_${currentUser.id}`);
          if (rawInvs) localInvs = JSON.parse(rawInvs);
        } catch {}

        setAccounts(accs);
        setStrategies(strats);
        setTrades(trds);
        setAnalytics(anl);
        setInvestments(localInvs);
        setProfile({
          ...prof,
          name: currentUser.name,
          email: currentUser.email,
          avatar: currentUser.avatar || prof.avatar,
          provider: currentUser.provider,
        });
      }
    } catch (err) {
      console.error("Failed loading trading data:", err);
    } finally {
      setLoading(false);
    }
  }, [authReady, currentUser, selectedAccountId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Auth Handlers
  const handleLogin = (user: AuthUser) => {
    setCurrentUser(user);
    localStorage.setItem("proptrade_auth_user", JSON.stringify(user));
    setProfile({
      ...DEFAULT_DEMO_PROFILE,
      name: user.name,
      handle: `@${user.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
      email: user.email,
      avatar: user.avatar || DEFAULT_DEMO_PROFILE.avatar,
      provider: user.provider,
    });
    setActivePage("dashboard");

    const hasSeen = localStorage.getItem(`proptrade_seen_welcome_${user.id}`);
    if (!hasSeen) {
      setShowWelcomeModal(true);
    }
  };

  const handleLogout = async () => {
    try {
      await adminLogout();
    } catch {}
    try {
      await fbSignOut(auth);
    } catch {}
    setCurrentAdmin(null);
    setIsAdminOpen(false);
    setImpersonatedUser(null);
    setImpersonatedUserStorage(null, INITIAL_SUPER_ADMIN);
    setCurrentUser(null);
    setAccounts([]);
    setStrategies([]);
    setTrades([]);
    setInvestments([]);
    setAnalytics(null);
    setProfile(null);
    localStorage.removeItem("proptrade_auth_user");
    localStorage.removeItem("journalpro_admin_session");
    window.location.hash = "";
    setActivePage("dashboard");
  };

  // Demo Trades Deletion with 1-click clean slate
  const handleDeleteAllDemoTrades = async () => {
    setIsDeletingDemoTrades(true);
    try {
      if (currentUser && !currentUser.isDemo) {
        await deleteAllDemoTradesFromFirestore(currentUser.id);
        const [refreshedAccs, allUserTrades] = await Promise.all([
          getAccountsFromFirestore(currentUser.id),
          getTradesFromFirestore(currentUser.id),
        ]);
        const filteredTrades =
          selectedAccountId !== "all"
            ? allUserTrades.filter((t) => t.accountId === selectedAccountId)
            : allUserTrades.filter((t) => {
                const acc = refreshedAccs.find((a) => a.id === t.accountId);
                return !t.isBacktest && !isBacktestAccount(acc);
              });
        setAccounts(refreshedAccs);
        setTrades(filteredTrades);
        setAnalytics(computeAnalytics(filteredTrades));
      } else {
        const remainingTrades = trades.filter(
          (t) =>
            !t.tags?.includes("Demo") &&
            !t.mentalStateNotes?.includes("#DemoTrade") &&
            !t.id.startsWith("demo-")
        );
        setTrades(remainingTrades);
        setAnalytics(computeAnalytics(remainingTrades));
      }
    } catch (err) {
      console.error("Failed to delete demo trades:", err);
    } finally {
      setIsDeletingDemoTrades(false);
    }
  };

  // Onboarding Tour Navigation & Actions
  const handleStartTour = () => {
    setShowWelcomeModal(false);
    setIsTourOpen(true);
    if (currentUser) {
      localStorage.setItem(`proptrade_seen_welcome_${currentUser.id}`, "true");
    }
  };

  const handleSkipWelcomeModal = (deleteDemoTrades?: boolean) => {
    setShowWelcomeModal(false);
    if (currentUser) {
      localStorage.setItem(`proptrade_seen_welcome_${currentUser.id}`, "true");
    }
    if (deleteDemoTrades) {
      handleDeleteAllDemoTrades();
    }
  };

  const handleCloseTour = (deleteDemoTrades?: boolean) => {
    setIsTourOpen(false);
    if (deleteDemoTrades) {
      handleDeleteAllDemoTrades();
    }
  };

  // Account Switcher handler
  const handleSelectAccount = (id: string) => {
    setSelectedAccountId(id);
    const target = accounts.find((a) => a.id === id);
    if (target?.accountType === "backtesting" && activePage === "dashboard") {
      setActivePage("backtesting");
    }
  };

  // Backtest Single Trade Save (does not force-redirect to journal history; handles both create and edit)
  const handleSaveBacktestTrade = async (data: Partial<Trade>) => {
    if (currentUser && !currentUser.isDemo) {
      const saved = await saveTradeToFirestore(
        {
          ...data,
          isBacktest: true,
        },
        currentUser.id
      );
      const updatedTrades = data.id
        ? trades.map((t) => (t.id === saved.id ? saved : t))
        : [saved, ...trades];
      setTrades(updatedTrades);
      setAnalytics(computeAnalytics(updatedTrades));
      const updatedAccounts = await getAccountsFromFirestore(currentUser.id);
      setAccounts(updatedAccounts);
    } else {
      let updatedTrades: Trade[];
      if (data.id) {
        const updated = await updateTrade(data.id, { ...data, isBacktest: true });
        updatedTrades = trades.map((t) => (t.id === updated.id ? updated : t));
      } else {
        const created = await createTrade({ ...data, isBacktest: true });
        updatedTrades = [created, ...trades];
      }
      setTrades(updatedTrades);
      const [anl, accs] = await Promise.all([
        fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
        fetchAccounts(),
      ]);
      setAnalytics(anl);
      setAccounts(accs);
    }
  };

  // Backtest Bulk Import
  const handleBatchImportTrades = async (tradesData: Partial<Trade>[]) => {
    if (tradesData.length === 0) return;
    if (currentUser && !currentUser.isDemo) {
      const savedList = await saveMultipleTradesToFirestore(tradesData, currentUser.id);
      const updatedTrades = [...savedList, ...trades];
      setTrades(updatedTrades);
      setAnalytics(computeAnalytics(updatedTrades));
      const updatedAccounts = await getAccountsFromFirestore(currentUser.id);
      setAccounts(updatedAccounts);
    } else {
      const createdList = await createMultipleTrades(tradesData);
      const updatedTrades = [...createdList, ...trades];
      setTrades(updatedTrades);
      const [anl, accs] = await Promise.all([
        fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
        fetchAccounts(),
      ]);
      setAnalytics(anl);
      setAccounts(accs);
    }
  };

  // Trade Actions with Persistent Firestore (supports single trades & multi-account copy trades)
  const handleSaveTrade = async (
    data: Partial<Trade>,
    copyAccountTrades?: Partial<Trade>[]
  ) => {
    const isExistingEdit = Boolean(editingTrade && editingTrade.id && !editingTrade.id.startsWith("temp-"));
    const isCopyBatch = Boolean(copyAccountTrades && copyAccountTrades.length > 1 && !isExistingEdit);
    const tradesToSave: Partial<Trade>[] = isCopyBatch
      ? (copyAccountTrades as Partial<Trade>[])
      : [data];

    if (currentUser && !currentUser.isDemo) {
      if (isCopyBatch) {
        // Multi-Account Copy Trade batch in Firestore
        const savedList = await saveMultipleTradesToFirestore(tradesToSave, currentUser.id);
        const updatedTrades = [...savedList, ...trades];
        setTrades(updatedTrades);
        setAnalytics(computeAnalytics(updatedTrades));
        const updatedAccounts = await getAccountsFromFirestore(currentUser.id);
        setAccounts(updatedAccounts);
      } else {
        // Save single trade directly to Firestore
        const saved = await saveTradeToFirestore(
          {
            ...data,
            id: isExistingEdit ? editingTrade?.id : undefined,
          },
          currentUser.id
        );

        let updatedTrades: Trade[];
        if (isExistingEdit) {
          updatedTrades = trades.map((t) => (t.id === saved.id ? saved : t));
        } else {
          updatedTrades = [saved, ...trades];
        }
        setEditingTrade(null);

        setTrades(updatedTrades);
        setAnalytics(computeAnalytics(updatedTrades));

        // Refresh accounts balances from Firestore
        const updatedAccounts = await getAccountsFromFirestore(currentUser.id);
        setAccounts(updatedAccounts);
      }
    } else {
      // Demo mode
      if (isCopyBatch) {
        const createdList = await createMultipleTrades(tradesToSave);
        const updatedTrades = [...createdList, ...trades];
        setTrades(updatedTrades);
        const [anl, accs] = await Promise.all([
          fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchAccounts(),
        ]);
        setAnalytics(anl);
        setAccounts(accs);
      } else if (isExistingEdit && editingTrade) {
        const updated = await updateTrade(editingTrade.id, data);
        setTrades((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        setEditingTrade(null);
        const [anl, accs] = await Promise.all([
          fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchAccounts(),
        ]);
        setAnalytics(anl);
        setAccounts(accs);
      } else {
        const created = await createTrade(data);
        setEditingTrade(null);
        setTrades((prev) => [created, ...prev]);
        const [anl, accs] = await Promise.all([
          fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchAccounts(),
        ]);
        setAnalytics(anl);
        setAccounts(accs);
      }
    }
    setActivePage("history");
  };

  const handleDeleteTrade = async (tradeId: string) => {
    if (currentUser && !currentUser.isDemo) {
      await deleteTradeFromFirestore(tradeId);
      const remainingTrades = trades.filter((t) => t.id !== tradeId);
      setTrades(remainingTrades);
      setAnalytics(computeAnalytics(remainingTrades));
    } else {
      await deleteTrade(tradeId);
      setTrades((prev) => prev.filter((t) => t.id !== tradeId));
      const [anl, accs] = await Promise.all([
        fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
        fetchAccounts(),
      ]);
      setAnalytics(anl);
      setAccounts(accs);
    }
  };

  const handleEditTradeTrigger = (trade: Trade) => {
    setEditingTrade(trade);
    setInspectingTrade(null);
    setActivePage("log-trade");
  };

  const handleVisionApplyToForm = (extracted: VisionExtractedTrade) => {
    const matchedStrat = strategies.find(
      (s) =>
        s.name.toLowerCase().includes(extracted.suggestedStrategy?.toLowerCase() || "") ||
        s.category.toLowerCase().includes(extracted.confluences[0]?.toLowerCase() || "")
    );

    const partialTrade: Partial<Trade> = {
      id: `temp-${Date.now()}`,
      accountId: selectedAccountId !== "all" ? selectedAccountId : accounts[0]?.id || "acc-1",
      symbol: extracted.symbol,
      direction: extracted.direction,
      assetClass: extracted.assetClass,
      session: extracted.session,
      date: extracted.date,
      entryTime: extracted.entryTime,
      exitTime: extracted.exitTime,
      timeframe: extracted.timeframe,
      contractsOrLots: extracted.contractsOrLots,
      entryPrice: extracted.entryPrice,
      exitPrice: extracted.exitPrice,
      stopLoss: extracted.stopLoss,
      takeProfit: extracted.takeProfit,
      pnl: extracted.pnl,
      pnlPercentage: extracted.pnlPercentage || 2.5,
      rMultiple: extracted.rMultiple,
      commission: 6.5,
      riskedAmount: Math.abs(extracted.entryPrice - extracted.stopLoss) * extracted.contractsOrLots * 20,
      strategyId: matchedStrat?.id || strategies[0]?.id || "",
      strategyName: matchedStrat?.name || extracted.suggestedStrategy || "ICT Price Action",
      confluences: extracted.confluences,
      marketCondition: extracted.marketCondition,
      preConfidence: 4,
      emotionalState: ["Discipline", "Calm"],
      mentalStateNotes: extracted.psychologyInsights,
      entryQuality: 5,
      exitQuality: 4,
      planFollowed: true,
      whatWentWell: extracted.detectedPatterns?.join(". ") || "",
      whatToImprove: extracted.potentialIssues?.join(". ") || "",
      lessonsLearned: extracted.rawSummary || "",
      screenshots: extracted.chartScreenshotUrl
        ? [
            {
              id: `sc-vision-${Date.now()}`,
              type: "entry",
              url: extracted.chartScreenshotUrl,
              caption: `Claude Vision Analysis - ${extracted.symbol} ${extracted.direction} (${extracted.rMultiple}R)`,
            },
          ]
        : [],
      tags: ["Claude-Vision", extracted.symbol, extracted.session],
    };

    setEditingTrade(partialTrade as Trade);
    setActivePage("log-trade");
  };

  const handleTerminalLogToJournal = (prefill: Partial<Trade>) => {
    const partialTrade: Partial<Trade> = {
      id: `temp-terminal-${Date.now()}`,
      accountId: selectedAccountId !== "all" ? selectedAccountId : accounts[0]?.id || "acc-1",
      symbol: prefill.symbol || "BTCUSDT",
      direction: prefill.direction || "LONG",
      assetClass: prefill.assetClass || "crypto",
      session: prefill.session || "NY AM",
      date: prefill.date || new Date().toISOString().split("T")[0],
      entryTime: prefill.entryTime || "09:30",
      exitTime: prefill.exitTime || "10:15",
      timeframe: prefill.timeframe || "15m",
      contractsOrLots: prefill.contractsOrLots || 1,
      entryPrice: prefill.entryPrice || 0,
      exitPrice: prefill.exitPrice || 0,
      stopLoss: prefill.stopLoss || 0,
      takeProfit: prefill.takeProfit || 0,
      pnl: prefill.pnl ?? 0,
      pnlPercentage: prefill.pnlPercentage ?? 0,
      rMultiple: prefill.rMultiple ?? 2,
      commission: 0,
      riskedAmount: prefill.riskedAmount || 500,
      strategyId: strategies[0]?.id || "",
      strategyName: strategies[0]?.name || "Quant Terminal Execution",
      confluences: prefill.confluences || ["Key S/R Level"],
      marketCondition: "trending",
      preConfidence: 4,
      emotionalState: ["Discipline", "Focused"],
      mentalStateNotes: prefill.lessonsLearned || "",
      entryQuality: 4,
      exitQuality: 4,
      planFollowed: true,
      whatWentWell: prefill.lessonsLearned || "",
      whatToImprove: "",
      lessonsLearned: prefill.lessonsLearned || "",
      screenshots: [],
      tags: prefill.tags || ["Quant-Terminal"],
    };

    setEditingTrade(partialTrade as Trade);
    setLogEntryMode("trade");
    setActivePage("log-trade");
  };

  // Account Desk Actions
  const handleSaveAccount = async (data: Partial<PropAccount>) => {
    let finalAccountId = "";
    if (currentUser && !currentUser.isDemo) {
      const savedAcc = await saveAccountToFirestore(
        {
          ...data,
          id: editingAccount?.id || undefined,
        },
        currentUser.id
      );
      finalAccountId = savedAcc.id;
      if (editingAccount) {
        setAccounts((prev) => prev.map((a) => (a.id === savedAcc.id ? savedAcc : a)));
        setEditingAccount(null);
      } else {
        setAccounts((prev) => [...prev, savedAcc]);
      }
    } else {
      if (editingAccount) {
        const updated = await updateAccount(editingAccount.id, data);
        finalAccountId = updated.id;
        setAccounts((prev) => {
          const list = prev.map((a) => (a.id === updated.id ? updated : a));
          localStorage.setItem("proptrade_local_accounts", JSON.stringify(list));
          localStorage.setItem("proptrade_local_accounts_seeded", "true");
          return list;
        });
        setEditingAccount(null);
      } else {
        const created = await createAccount(data);
        finalAccountId = created.id;
        setAccounts((prev) => {
          const list = [...prev, created];
          localStorage.setItem("proptrade_local_accounts", JSON.stringify(list));
          localStorage.setItem("proptrade_local_accounts_seeded", "true");
          return list;
        });
      }
    }
    // If the account created/edited is a backtesting account, switch to it and show the Backtesting Lab immediately
    if (data.accountType === "backtesting") {
      if (finalAccountId) {
        setSelectedAccountId(finalAccountId);
        localStorage.setItem("proptrade_preferred_backtest_account", finalAccountId);
      }
      setActivePage("backtesting");
    }
    setAccountModalOpen(false);
  };

  // When navigating to backtesting section, always auto-select the backtesting account
  useEffect(() => {
    if (activePage === "backtesting") {
      const btAccounts = accounts.filter((a) => a.accountType === "backtesting");
      if (btAccounts.length > 0) {
        const savedBtId = localStorage.getItem("proptrade_preferred_backtest_account");
        const found = btAccounts.find((a) => a.id === savedBtId);
        if (found) {
          if (selectedAccountId !== found.id) {
            setSelectedAccountId(found.id);
          }
        } else if (!btAccounts.some((a) => a.id === selectedAccountId)) {
          setSelectedAccountId(btAccounts[0].id);
          localStorage.setItem("proptrade_preferred_backtest_account", btAccounts[0].id);
        }
      }
    }
  }, [activePage, accounts, selectedAccountId]);

  const handleDeleteAccount = async (accountId: string) => {
    try {
      const nextAccountId = selectedAccountId === accountId ? "all" : selectedAccountId;
      if (selectedAccountId === accountId) {
        setSelectedAccountId("all");
      }

      if (currentUser && !currentUser.isDemo) {
        await deleteAccountFromFirestore(accountId, currentUser.id);
        const updatedAccounts = accounts.filter((a) => a.id !== accountId);
        const updatedTrades = trades.filter((t) => t.accountId !== accountId);
        setAccounts(updatedAccounts);
        setTrades(updatedTrades);
        setAnalytics(computeAnalytics(updatedTrades));
      } else {
        await deleteAccount(accountId);
        const updatedAccounts = accounts.filter((a) => a.id !== accountId);
        const updatedTrades = trades.filter((t) => t.accountId !== accountId);
        setAccounts(updatedAccounts);
        localStorage.setItem("proptrade_local_accounts", JSON.stringify(updatedAccounts));
        localStorage.setItem("proptrade_local_accounts_seeded", "true");
        setTrades(updatedTrades);
        const anl = await fetchAnalytics(nextAccountId !== "all" ? nextAccountId : undefined);
        setAnalytics(anl);
      }
    } catch (err) {
      console.error("Failed to delete account desk:", err);
    }
  };

  const handleResetAccount = async (accountId: string, clearTrades?: boolean) => {
    try {
      if (currentUser && !currentUser.isDemo) {
        const acc = accounts.find((a) => a.id === accountId);
        if (acc) {
          await saveAccountToFirestore(
            {
              ...acc,
              currentBalance: acc.initialBalance,
              status: "active",
            },
            currentUser.id
          );
          setAccounts((prev) =>
            prev.map((a) =>
              a.id === accountId ? { ...a, currentBalance: a.initialBalance, status: "active" } : a
            )
          );
          if (clearTrades) {
            const updatedTrades = trades.filter((t) => t.accountId !== accountId);
            setTrades(updatedTrades);
            setAnalytics(computeAnalytics(updatedTrades));
          }
        }
      } else {
        const updatedAcc = await resetAccount(accountId, clearTrades);
        setAccounts((prev) => {
          const list = prev.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
          localStorage.setItem("proptrade_local_accounts", JSON.stringify(list));
          localStorage.setItem("proptrade_local_accounts_seeded", "true");
          return list;
        });
        const [anl, trds] = await Promise.all([
          fetchAnalytics(selectedAccountId !== "all" ? selectedAccountId : undefined),
          fetchTrades(selectedAccountId !== "all" ? selectedAccountId : undefined),
        ]);
        setAnalytics(anl);
        setTrades(trds);
      }
    } catch (err) {
      console.error("Failed to reset account:", err);
    }
  };

  const handleUpdateAccountStatus = async (accountId: string, status: AccountStatus) => {
    try {
      if (currentUser && !currentUser.isDemo) {
        const acc = accounts.find((a) => a.id === accountId);
        if (acc) {
          await saveAccountToFirestore({ ...acc, status }, currentUser.id);
          setAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, status } : a)));
        }
      } else {
        const updatedAcc = await updateAccountStatus(accountId, status);
        setAccounts((prev) => {
          const list = prev.map((a) => (a.id === updatedAcc.id ? updatedAcc : a));
          localStorage.setItem("proptrade_local_accounts", JSON.stringify(list));
          localStorage.setItem("proptrade_local_accounts_seeded", "true");
          return list;
        });
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  // Strategy Playbook Actions
  const handleSaveStrategy = async (data: Partial<Strategy>) => {
    if (currentUser && !currentUser.isDemo) {
      const savedStrat = await saveStrategyToFirestore(
        {
          ...data,
          id: editingStrategy?.id || undefined,
        },
        currentUser.id
      );
      if (editingStrategy) {
        setStrategies((prev) => prev.map((s) => (s.id === savedStrat.id ? savedStrat : s)));
        setEditingStrategy(null);
      } else {
        setStrategies((prev) => [...prev, savedStrat]);
      }
    } else {
      if (editingStrategy) {
        const updated = await updateStrategy(editingStrategy.id, data);
        setStrategies((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setEditingStrategy(null);
      } else {
        const created = await createStrategy(data);
        setStrategies((prev) => [...prev, created]);
      }
    }
    setStrategyModalOpen(false);
  };

  const handleDeleteStrategy = async (strategyId: string) => {
    if (currentUser && !currentUser.isDemo) {
      await deleteStrategyFromFirestore(strategyId);
      setStrategies((prev) => prev.filter((s) => s.id !== strategyId));
    } else {
      await deleteStrategy(strategyId);
      setStrategies((prev) => prev.filter((s) => s.id !== strategyId));
    }
  };

  // Prop Firm Investments CRUD
  const handleSaveInvestment = async (data: Partial<PropInvestment>) => {
    if (!currentUser) return;
    if (!currentUser.isDemo && auth.currentUser) {
      const saved = await savePropInvestmentToFirestore(data, currentUser.id);
      setInvestments((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });
    } else {
      const id = data.id || `inv-${Date.now().toString(36)}`;
      const nowIso = new Date().toISOString();
      const saved: PropInvestment = {
        id,
        userId: currentUser.id,
        name: String(data.name || "Prop Firm Account").trim(),
        accountPrice: Number(data.accountPrice) || 0,
        accountSize: Number(data.accountSize) || 0,
        payoutTotal: Number(data.payoutTotal) || 0,
        passed: Boolean(data.passed),
        breached: Boolean(data.breached),
        certificateUrl: data.certificateUrl,
        certificateName: data.certificateName,
        purchaseDate: data.purchaseDate,
        notes: data.notes,
        createdAt: data.createdAt || nowIso,
        updatedAt: nowIso,
      };
      setInvestments((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        const next = exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
        localStorage.setItem(`proptrade_investments_${currentUser.id}`, JSON.stringify(next));
        return next;
      });
    }
  };

  const handleDeleteInvestment = async (investmentId: string) => {
    if (!currentUser) return;
    if (!currentUser.isDemo && auth.currentUser) {
      await deletePropInvestmentFromFirestore(investmentId);
      setInvestments((prev) => prev.filter((item) => item.id !== investmentId));
    } else {
      setInvestments((prev) => {
        const next = prev.filter((item) => item.id !== investmentId);
        localStorage.setItem(`proptrade_investments_${currentUser.id}`, JSON.stringify(next));
        return next;
      });
    }
  };

  // Profile Actions
  const handleUpdateProfile = async (data: Partial<TraderProfile>) => {
    if (currentUser && !currentUser.isDemo && auth.currentUser) {
      const updated = await saveProfileToFirestore(data, currentUser.id, currentUser);
      setProfile(updated);
    } else {
      const updated = await updateProfile(data);
      setProfile(updated);
    }
  };

  const handleSyncLegacyCloudData = async () => {
    if (!currentUser || !auth.currentUser) return;
    setIsSyncingLegacy(true);
    try {
      const mig = await migrateLegacyOwnerFirestoreData(
        currentUser.id,
        currentUser.email,
        currentUser.name,
        currentUser.avatar,
        true
      );
      const totalMigrated =
        mig.migratedAccounts + mig.migratedTrades + mig.migratedStrategies + mig.migratedInvestments;
      if (totalMigrated > 0) {
        setMigrationNotice(
          `Restored ${mig.migratedAccounts} account(s), ${mig.migratedTrades} journal entry(s), ${mig.migratedStrategies} strategy(s), and ${mig.migratedInvestments} investment(s) into your Gmail workspace.`
        );
      } else {
        setMigrationNotice("Scan complete — all cloud accounts and journals found for your Gmail are already synced.");
      }
      await loadData();
    } catch (err) {
      console.error("Failed scanning legacy cloud data:", err);
      setMigrationNotice("Unable to complete cloud scan. Make sure you are signed in with Google.");
    } finally {
      setIsSyncingLegacy(false);
    }
  };

  if (!authReady) {
    return (
      <div
        className={`min-h-screen flex flex-col items-center justify-center space-y-3 ${
          theme === "dark" ? "bg-[#080808] text-slate-100" : "bg-slate-50 text-slate-900"
        }`}
      >
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-xs font-mono text-slate-400">
          Verifying Session &amp; Cloud Sync...
        </div>
      </div>
    );
  }

  // If user is not authenticated, show Gatekeeper with Google/Apple/Facebook/Email login
  if (!currentUser) {
    return (
      <AuthGateView
        onLogin={handleLogin}
        demoProfile={profile || DEFAULT_DEMO_PROFILE}
        theme={theme}
      />
    );
  }

  // Dedicated Separate Central Admin Console (RBAC & Platform Governance)
  const isOwnerEmail =
    !currentUser.isDemo &&
    currentUser.provider !== "demo" &&
    currentUser.email?.toLowerCase() === "aashishsubedi478@gmail.com";

  if (isAdminOpen && isOwnerEmail) {
    if (!currentAdmin) {
      return (
        <AdminAuthGate
          onSuccess={(admin) => setCurrentAdmin(admin)}
          onCancel={() => {
            setIsAdminOpen(false);
            window.location.hash = "";
          }}
          theme={theme}
        />
      );
    }
    return (
      <AdminView
        currentAdmin={currentAdmin}
        onExitAdmin={() => {
          setIsAdminOpen(false);
          window.location.hash = "";
        }}
        onImpersonateUser={handleImpersonateUser}
        theme={theme}
      />
    );
  }

  const activeProfile: TraderProfile = {
    ...DEFAULT_DEMO_PROFILE,
    ...(profile || {}),
    name:
      profile?.name && profile.name !== "Alex Vance"
        ? profile.name
        : currentUser.name,
    email:
      profile?.email && profile.email !== "alex.vance@fundedtrader.pro"
        ? profile.email
        : currentUser.email,
    avatar: profile?.avatar || currentUser.avatar || DEFAULT_DEMO_PROFILE.avatar,
    provider: currentUser.provider,
  };

  return (
    <div
      className={`${
        activePage === "terminal" ? "h-screen overflow-hidden" : "min-h-screen"
      } font-sans antialiased flex flex-col transition-colors ${
        theme === "dark" ? "bg-[#080808] text-slate-100" : "bg-slate-50 text-slate-900"
      }`}
    >
      {/* Impersonation Mode Banner */}
      {impersonatedUser && (
        <ImpersonationBanner
          impersonatedUser={impersonatedUser}
          onExit={handleExitImpersonation}
        />
      )}

      {/* Institutional Navigation Bar */}
      <Navbar
        activePage={activePage}
        setActivePage={setActivePage}
        accounts={accounts}
        selectedAccountId={selectedAccountId}
        onSelectAccount={handleSelectAccount}
        onOpenNewAccountModal={() => {
          setEditingAccount(null);
          setAccountModalOpen(true);
        }}
        onDeleteAccount={handleDeleteAccount}
        onResetAccount={handleResetAccount}
        onUpdateStatus={handleUpdateAccountStatus}
        theme={theme}
        onToggleTheme={toggleTheme}
        profile={activeProfile}
        onOpenQuickLog={() => {
          setEditingTrade(null);
          setLogEntryMode("trade");
          setActivePage("log-trade");
        }}
        onOpenVisionImport={() => setVisionModalOpen(true)}
        currentUser={currentUser}
        onLogout={handleLogout}
        onOpenAdmin={() => {
          if (isOwnerEmail) setIsAdminOpen(true);
        }}
      />

      {/* Main Content Viewport */}
      <main
        id="main-content-viewport"
        className={
          activePage === "terminal"
            ? "flex-1 min-h-0 w-full overflow-hidden"
            : "flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 lg:px-6 py-4 sm:py-6 space-y-4"
        }
      >
        {/* Cloud Legacy Data Restoration Banner */}
        {migrationNotice && activePage !== "terminal" && (
          <div
            className={`px-4 py-2.5 rounded-lg border text-xs font-mono flex items-center justify-between gap-3 ${
              theme === "dark"
                ? "bg-emerald-950/25 border-emerald-500/35 text-emerald-300"
                : "bg-emerald-50 border-emerald-300 text-emerald-800"
            }`}
          >
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{migrationNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setMigrationNotice(null)}
              className="px-2 py-0.5 rounded border border-emerald-500/30 hover:bg-emerald-500/15 text-[11px] cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Starter Demo Trades Banner */}
        {hasDemoTrades && activePage !== "terminal" && (
          <DemoTradesBanner
            demoTradesCount={demoTradesList.length}
            onDeleteDemoTrades={handleDeleteAllDemoTrades}
            onStartTour={() => setIsTourOpen(true)}
            theme={theme}
          />
        )}

        {loading && activePage !== "terminal" ? (
          <div className="flex flex-col items-center justify-center h-64 space-y-3">
            <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            <div className="text-xs font-mono text-slate-400">
              Synchronizing Prop Trading Desks & Historical Journals...
            </div>
          </div>
        ) : (
          <>
            {activePage === "dashboard" && (
              <DashboardView
                accounts={accounts}
                trades={trades}
                analytics={analytics}
                selectedAccountId={selectedAccountId}
                onSelectAccount={handleSelectAccount}
                setActivePage={setActivePage}
                onOpenTradeDetail={(trade) => setInspectingTrade(trade)}
                onOpenQuickLog={() => {
                  setEditingTrade(null);
                  setLogEntryMode("trade");
                  setActivePage("log-trade");
                }}
                onOpenAiCoach={() => setAiCoachModalOpen(true)}
                profile={activeProfile}
                theme={theme}
              />
            )}

            {activePage === "log-trade" && (
              <LogTradeView
                accounts={accounts}
                strategies={strategies}
                selectedAccountId={selectedAccountId}
                onSaveTrade={handleSaveTrade}
                editTradeData={editingTrade}
                initialEntryMode={logEntryMode}
                onCancelEdit={() => {
                  setEditingTrade(null);
                  setActivePage("history");
                }}
                theme={theme}
              />
            )}

            {activePage === "history" && (
              <TradeHistoryView
                trades={trades}
                accounts={accounts}
                strategies={strategies}
                selectedAccountId={selectedAccountId}
                onOpenTradeDetail={(trade) => setInspectingTrade(trade)}
                onOpenQuickLog={() => {
                  setEditingTrade(null);
                  setLogEntryMode("trade");
                  setActivePage("log-trade");
                }}
                onOpenNoTradeLog={() => {
                  setEditingTrade(null);
                  setLogEntryMode("no_trade");
                  setActivePage("log-trade");
                }}
                theme={theme}
              />
            )}

            {activePage === "backtesting" && (
              <BacktestView
                accounts={accounts}
                trades={trades}
                strategies={strategies}
                selectedAccountId={selectedAccountId}
                onSelectAccount={handleSelectAccount}
                onOpenNewAccountModal={() => {
                  setEditingAccount(null);
                  setAccountModalOpen(true);
                }}
                onSaveTrade={handleSaveBacktestTrade}
                onBatchImportTrades={handleBatchImportTrades}
                onDeleteTrade={handleDeleteTrade}
                theme={theme}
              />
            )}

            {activePage === "terminal" && (
              <QuantTerminalView
                onLogTradeToJournal={handleTerminalLogToJournal}
              />
            )}

            {activePage === "analytics" && (
              <AnalyticsView
                trades={trades}
                analytics={analytics}
                accounts={accounts}
                strategies={strategies}
                selectedAccountId={selectedAccountId}
                theme={theme}
              />
            )}

            {activePage === "calendar" && (
              <CalendarView
                trades={trades}
                accounts={accounts}
                selectedAccountId={selectedAccountId}
                onOpenTradeDetail={(trade) => setInspectingTrade(trade)}
                theme={theme}
              />
            )}

            {activePage === "accounts" && (
              <AccountsView
                accounts={accounts}
                trades={trades}
                selectedAccountId={selectedAccountId}
                onSelectAccount={handleSelectAccount}
                onOpenAccountModal={(acc) => {
                  setEditingAccount(acc || null);
                  setAccountModalOpen(true);
                }}
                onDeleteAccount={handleDeleteAccount}
                onResetAccount={handleResetAccount}
                onUpdateStatus={handleUpdateAccountStatus}
                onOpenInvestments={() => setActivePage("investments")}
                theme={theme}
              />
            )}

            {activePage === "investments" && (
              <PropInvestmentsView
                investments={investments}
                onSaveInvestment={handleSaveInvestment}
                onDeleteInvestment={handleDeleteInvestment}
                theme={theme}
              />
            )}

            {activePage === "strategies" && (
              <StrategiesView
                strategies={strategies}
                trades={trades}
                onOpenStrategyModal={(strat) => {
                  setEditingStrategy(strat || null);
                  setStrategyModalOpen(true);
                }}
                onDeleteStrategy={handleDeleteStrategy}
                theme={theme}
              />
            )}

            {activePage === "ai-coach" && (
              <AICoachView
                trades={trades}
                accounts={accounts}
                strategies={strategies}
                analytics={analytics}
                selectedAccountId={selectedAccountId}
                onSelectAccount={handleSelectAccount}
                profile={activeProfile}
                onUpdateProfile={handleUpdateProfile}
                theme={theme}
              />
            )}

            {activePage === "profile" && (
              <ProfileView
                profile={activeProfile}
                trades={trades}
                accounts={accounts}
                onUpdateProfile={handleUpdateProfile}
                theme={theme}
                currentUser={currentUser}
                onLogout={handleLogout}
                onOpenAdmin={() => setIsAdminOpen(true)}
                onSyncLegacyData={handleSyncLegacyCloudData}
                isSyncingLegacy={isSyncingLegacy}
                migrationNotice={migrationNotice}
              />
            )}
          </>
        )}
      </main>

      {/* Forensic Trade Detail Review Modal */}
      <TradeDetailModal
        trade={inspectingTrade}
        accounts={accounts}
        isOpen={Boolean(inspectingTrade)}
        onClose={() => setInspectingTrade(null)}
        onEdit={handleEditTradeTrigger}
        onDelete={handleDeleteTrade}
        theme={theme}
      />

      {/* Add / Edit Account Desk Modal */}
      <AccountModal
        isOpen={accountModalOpen}
        onClose={() => {
          setAccountModalOpen(false);
          setEditingAccount(null);
        }}
        onSave={handleSaveAccount}
        initialData={editingAccount}
        theme={theme}
      />

      {/* Add / Edit Playbook Strategy Modal */}
      <StrategyModal
        isOpen={strategyModalOpen}
        onClose={() => {
          setStrategyModalOpen(false);
          setEditingStrategy(null);
        }}
        onSave={handleSaveStrategy}
        initialData={editingStrategy}
        theme={theme}
      />

      {/* AI Prop Coach Modal */}
      <AICoachModal
        isOpen={aiCoachModalOpen}
        onClose={() => setAiCoachModalOpen(false)}
        selectedAccountId={selectedAccountId}
        theme={theme}
      />

      {/* Claude Vision AI Screenshot Auto-Import Modal */}
      <VisionImportModal
        isOpen={visionModalOpen}
        onClose={() => setVisionModalOpen(false)}
        accounts={accounts}
        strategies={strategies}
        selectedAccountId={selectedAccountId}
        onApplyToForm={handleVisionApplyToForm}
        onDirectSaveTrade={handleSaveTrade}
        theme={theme}
      />

      {/* First-Login Motivational Warm Welcome Modal */}
      {showWelcomeModal && currentUser && (
        <WelcomeMotivationModal
          user={currentUser}
          profile={activeProfile}
          onStartTour={handleStartTour}
          onSkipTour={handleSkipWelcomeModal}
          theme={theme}
        />
      )}

      {/* Step-by-Step Arrow Pointing Interactive Onboarding Tour */}
      <OnboardingTour
        isOpen={isTourOpen}
        onClose={handleCloseTour}
        setActivePage={setActivePage}
        onOpenVisionImport={() => setVisionModalOpen(true)}
        onOpenQuickLog={() => {
          setEditingTrade(null);
          setActivePage("log-trade");
        }}
        theme={theme}
        hasDemoTrades={hasDemoTrades}
      />
    </div>
  );
};
export default App;
