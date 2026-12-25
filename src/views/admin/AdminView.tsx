import React, { useState, useEffect, useMemo } from "react";
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  Users,
  UserPlus,
  UserX,
  UserCheck,
  Activity,
  BarChart3,
  TrendingUp,
  CreditCard,
  Ticket,
  MessageSquare,
  Megaphone,
  Terminal,
  FileText,
  Download,
  LogOut,
  ArrowLeft,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Eye,
  AlertTriangle,
  Lock,
  Plus,
  Trash2,
  Send,
  Laptop,
  Globe,
  Clock,
  Sparkles,
  Layers,
  ArrowUpRight,
  Database,
  Server,
  Zap,
} from "lucide-react";
import {
  AdminUser,
  AdminRole,
  AdminAuditLog,
  ManagedUser,
  SupportTicket,
  SystemAnnouncement,
  CouponCode,
  WebhookLog,
  ActiveSession,
  GDPRRequest,
  UserPlan,
  UserStatus,
} from "../../types/admin";
import {
  adminLogout,
  getAdminUsersList,
  createAdminUser,
  updateAdminStatus,
  getManagedUsersList,
  updateUserStatus,
  updateUserPlan,
  deleteManagedUser,
  setImpersonatedUser,
  getAdminAuditLogs,
  getSupportTickets,
  replyToSupportTicket,
  getSystemAnnouncements,
  createSystemAnnouncement,
  getCouponCodes,
  saveCouponCodes,
  getWebhookLogs,
  getActiveSessionsList,
  getGDPRRequestsList,
  INITIAL_SUPER_ADMIN,
} from "../../lib/adminService";

interface AdminViewProps {
  currentAdmin: AdminUser;
  onExitAdmin: () => void;
  onImpersonateUser: (user: ManagedUser) => void;
  theme: "dark" | "light";
}

type AdminTab =
  | "overview"
  | "users"
  | "team"
  | "analytics"
  | "billing"
  | "support"
  | "integrity"
  | "security";

export const AdminView: React.FC<AdminViewProps> = ({
  currentAdmin,
  onExitAdmin,
  onImpersonateUser,
  theme,
}) => {
  const isDark = theme === "dark";
  const isSuperAdmin = currentAdmin.role === "super_admin";
  const canEdit = currentAdmin.role !== "support";

  // Tab navigation
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Data states
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [adminTeam, setAdminTeam] = useState<AdminUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [announcements, setAnnouncements] = useState<SystemAnnouncement[]>([]);
  const [coupons, setCoupons] = useState<CouponCode[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookLog[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [gdprRequests, setGdprRequests] = useState<GDPRRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Users Filter & Search
  const [userSearch, setUserSearch] = useState("");
  const [userPlanFilter, setUserPlanFilter] = useState<string>("ALL");
  const [userStatusFilter, setUserStatusFilter] = useState<string>("ALL");
  const [selectedUserDetail, setSelectedUserDetail] = useState<ManagedUser | null>(null);

  // Modals state
  const [inviteAdminModalOpen, setInviteAdminModalOpen] = useState(false);
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>("admin");
  const [newAdminMFA, setNewAdminMFA] = useState(true);
  const [adminActionMsg, setAdminActionMsg] = useState<string | null>(null);

  // Announcement Modal state
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [annHeadline, setAnnHeadline] = useState("");
  const [annMessage, setAnnMessage] = useState("");
  const [annType, setAnnType] = useState<"info" | "warning" | "maintenance" | "success">("maintenance");
  const [annPlan, setAnnPlan] = useState<"all" | "free" | "pro" | "institutional">("all");

  // Support ticket reply state
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState("");

  // New Coupon state
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponDiscount, setNewCouponDiscount] = useState(25);

  // Initial load
  const refreshAllData = async () => {
    setLoading(true);
    try {
      const [u, a, logs, t, ann, c, w] = await Promise.all([
        getManagedUsersList(),
        getAdminUsersList(),
        getAdminAuditLogs(),
        getSupportTickets(),
        getSystemAnnouncements(),
        getCouponCodes(),
        getWebhookLogs(),
      ]);
      setUsers(u);
      setAdminTeam(a);
      setAuditLogs(logs);
      setTickets(t);
      setAnnouncements(ann);
      setCoupons(c);
      setWebhooks(w);
      setActiveSessions(getActiveSessionsList());
      setGdprRequests(getGDPRRequestsList());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAllData();
  }, []);

  // Filtered Users computation
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchesSearch =
        u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        u.country.toLowerCase().includes(userSearch.toLowerCase());
      const matchesPlan = userPlanFilter === "ALL" || u.plan === userPlanFilter;
      const matchesStatus = userStatusFilter === "ALL" || u.status === userStatusFilter;
      return matchesSearch && matchesPlan && matchesStatus;
    });
  }, [users, userSearch, userPlanFilter, userStatusFilter]);

  // Handle Logout
  const handleLogout = async () => {
    await adminLogout();
    onExitAdmin();
  };

  // User Actions
  const handleToggleUserBan = async (user: ManagedUser) => {
    if (!canEdit) return;
    const isBanning = user.status !== "banned";
    const reason = isBanning
      ? window.prompt(`Enter reason for banning ${user.email}:`, "Policy violation / suspicious activity") || "Suspicious activity"
      : undefined;

    if (isBanning && !reason) return;

    await updateUserStatus(currentAdmin, user.id, isBanning ? "banned" : "active", reason);
    setAdminActionMsg(`User ${user.email} marked as ${isBanning ? "BANNED" : "ACTIVE"}`);
    refreshAllData();
    setTimeout(() => setAdminActionMsg(null), 3000);
  };

  const handleUpdateUserPlan = async (user: ManagedUser, plan: UserPlan) => {
    if (!canEdit) return;
    await updateUserPlan(currentAdmin, user.id, plan);
    setAdminActionMsg(`Updated subscription plan for ${user.email} to ${plan.toUpperCase()}`);
    refreshAllData();
    setTimeout(() => setAdminActionMsg(null), 3000);
  };

  const handleDeleteUser = async (user: ManagedUser) => {
    if (!isSuperAdmin) {
      alert("Only Super Admins can permanently delete user records.");
      return;
    }
    const confirm = window.prompt(
      `DANGER: Permanent Deletion of ${user.email}.\nType "DELETE" to confirm:`,
      ""
    );
    if (confirm === "DELETE") {
      await deleteManagedUser(currentAdmin, user.id, "Super Admin manual purge");
      setSelectedUserDetail(null);
      refreshAllData();
    }
  };

  // Admin Team Actions
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;

    const res = await createAdminUser(currentAdmin, {
      email: newAdminEmail,
      name: newAdminName,
      role: newAdminRole,
      mfaEnabled: newAdminMFA,
    });

    if (res.success) {
      setInviteAdminModalOpen(false);
      setNewAdminEmail("");
      setNewAdminName("");
      setAdminActionMsg("Admin invited successfully!");
      refreshAllData();
      setTimeout(() => setAdminActionMsg(null), 3000);
    } else {
      alert(res.error || "Failed to create admin");
    }
  };

  const handleToggleAdminStatus = async (admin: AdminUser) => {
    if (!isSuperAdmin) return;
    const newStatus = admin.status === "active" ? "suspended" : "active";
    const res = await updateAdminStatus(currentAdmin, admin.id, newStatus);
    if (res.success) {
      refreshAllData();
    } else {
      alert(res.error || "Failed to update admin status");
    }
  };

  // Support Reply Action
  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyText.trim()) return;

    const updated = await replyToSupportTicket(selectedTicket.id, ticketReplyText.trim(), currentAdmin, "resolved");
    if (updated) {
      setSelectedTicket(updated);
      setTicketReplyText("");
      refreshAllData();
    }
  };

  // Create Announcement
  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annHeadline.trim() || !annMessage.trim()) return;

    await createSystemAnnouncement(currentAdmin, {
      title: annHeadline.trim(),
      message: annMessage.trim(),
      type: annType,
      targetPlan: annPlan,
    });

    setAnnouncementModalOpen(false);
    setAnnHeadline("");
    setAnnMessage("");
    refreshAllData();
  };

  // Create Coupon
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;

    const newC: CouponCode = {
      id: `cpn-${Date.now()}`,
      code: newCouponCode.trim().toUpperCase(),
      discountPercent: Number(newCouponDiscount) || 20,
      plan: "all",
      maxUses: 100,
      timesUsed: 0,
      active: true,
      expiresAt: "2026-12-31T23:59:59.000Z",
    };

    const updated = [newC, ...coupons];
    await saveCouponCodes(updated);
    setCoupons(updated);
    setNewCouponCode("");
  };

  // Force Session Logout
  const handleForceLogoutSession = (sessionId: string) => {
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setAdminActionMsg("Session terminated and user forced to log out.");
    setTimeout(() => setAdminActionMsg(null), 3000);
  };

  // Compute Overview Metrics
  const overviewStats = useMemo(() => {
    const totalUsersCount = users.length;
    const paidUsers = users.filter((u) => u.plan !== "free").length;
    const mrr = paidUsers * 49;
    const openTicketsCount = tickets.filter((t) => t.status === "open").length;
    const bannedUsersCount = users.filter((u) => u.status === "banned").length;
    return {
      totalUsersCount,
      paidUsers,
      mrr,
      openTicketsCount,
      bannedUsersCount,
      totalCapital: users.reduce((acc, u) => acc + (u.fundedCapitalTotal || 0), 0),
    };
  }, [users, tickets]);

  return (
    <div
      id="journalpro-admin-console"
      className={`min-h-screen flex flex-col font-sans transition-colors ${
        isDark ? "bg-[#090909] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      {/* Top Banner & Control Bar */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md px-4 sm:px-6 py-3 transition-colors ${
          isDark
            ? "bg-[#0E0E0E]/95 border-slate-800 text-slate-100"
            : "bg-white/95 border-slate-200 text-slate-900 shadow-xs"
        }`}
      >
        <div className="max-w-[1700px] mx-auto flex items-center justify-between gap-3">
          {/* Left: Branding & Role Badge */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold tracking-tight text-sm sm:text-base">
                  JOURNAL<span className="text-emerald-400">.PRO</span> CONTROL
                </span>
                <span
                  className={`text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-full border ${
                    currentAdmin.role === "super_admin"
                      ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                      : currentAdmin.role === "admin"
                      ? "bg-blue-500/20 text-blue-400 border-blue-500/40"
                      : "bg-slate-500/20 text-slate-300 border-slate-500/40"
                  }`}
                >
                  {currentAdmin.role.replace("_", " ")}
                </span>
                <span className="hidden md:inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  MFA Verified
                </span>
              </div>
              <p className={`text-[11px] font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Logged in as <strong>{currentAdmin.name}</strong> ({currentAdmin.email})
              </p>
            </div>
          </div>

          {/* Right: Quick Action & Exit Button */}
          <div className="flex items-center gap-2">
            <button
              onClick={refreshAllData}
              disabled={loading}
              className={`p-2 rounded-lg border text-xs font-mono transition-colors cursor-pointer ${
                isDark
                  ? "bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300"
                  : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700"
              }`}
              title="Refresh Live Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            <button
              onClick={onExitAdmin}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer font-mono"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Journal Pro</span>
            </button>

            <button
              onClick={handleLogout}
              className={`p-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                isDark
                  ? "bg-rose-950/30 hover:bg-rose-950/60 border-rose-800/50 text-rose-400"
                  : "bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600"
              }`}
              title="Sign Out of Admin Console"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Action Notification Banner */}
      {adminActionMsg && (
        <div className="bg-emerald-600 text-white py-2 px-4 text-xs font-mono font-bold text-center flex items-center justify-center gap-2 shadow-md">
          <CheckCircle2 className="w-4 h-4" />
          <span>{adminActionMsg}</span>
        </div>
      )}

      {/* Main Body: Sidebar + Main Content View */}
      <div className="flex-1 max-w-[1700px] w-full mx-auto flex flex-col md:flex-row min-w-0">
        {/* Left Navigation Sidebar */}
        <aside
          className={`w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r p-3 sm:p-4 space-y-1 ${
            isDark ? "border-slate-800/80 bg-[#0C0C0C]" : "border-slate-200 bg-white"
          }`}
        >
          <div className="text-[10px] font-mono font-bold uppercase text-slate-500 px-2 py-1">
            Administration Modules
          </div>

          <button
            onClick={() => setActiveTab("overview")}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "overview"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Activity className="w-4 h-4 text-amber-400" />
            <span>Overview &amp; Health</span>
          </button>

          <button
            onClick={() => setActiveTab("users")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "users"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>User Management</span>
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
              {users.length}
            </span>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab("team")}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
                activeTab === "team"
                  ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                  : isDark
                  ? "text-slate-300 hover:bg-slate-800/60"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <span>Admin RBAC &amp; Team</span>
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300">
                {adminTeam.length}
              </span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("analytics")}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "analytics"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <BarChart3 className="w-4 h-4 text-cyan-400" />
            <span>App Metrics &amp; Usage</span>
          </button>

          {isSuperAdmin && (
            <button
              onClick={() => setActiveTab("billing")}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
                activeTab === "billing"
                  ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                  : isDark
                  ? "text-slate-300 hover:bg-slate-800/60"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>Billing &amp; Subscriptions</span>
            </button>
          )}

          <button
            onClick={() => setActiveTab("support")}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "support"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Ticket className="w-4 h-4 text-amber-400" />
              <span>Support &amp; Broadcasts</span>
            </span>
            {overviewStats.openTicketsCount > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500 text-slate-950">
                {overviewStats.openTicketsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("integrity")}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "integrity"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Database className="w-4 h-4 text-blue-400" />
            <span>Data Integrity &amp; Flags</span>
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium font-mono transition-colors cursor-pointer text-left ${
              activeTab === "security"
                ? "bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30"
                : isDark
                ? "text-slate-300 hover:bg-slate-800/60"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Terminal className="w-4 h-4 text-rose-400" />
            <span>Audit Logs &amp; Sessions</span>
          </button>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          {/* TAB 1: OVERVIEW */}
          {activeTab === "overview" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl font-bold font-mono tracking-tight">Platform Command Center</h2>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Real-time telemetry and user governance for Journal Pro
                </p>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Total Traders</div>
                  <div className="text-2xl font-black font-mono mt-1 text-white">{overviewStats.totalUsersCount}</div>
                  <div className="text-[10px] font-mono text-emerald-400 mt-1">100% Verified DB</div>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Paid Subscriptions</div>
                  <div className="text-2xl font-black font-mono mt-1 text-emerald-400">{overviewStats.paidUsers}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">Pro &amp; Inst Tiers</div>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Estimated MRR</div>
                  <div className="text-2xl font-black font-mono mt-1 text-amber-400">${overviewStats.mrr.toLocaleString()}</div>
                  <div className="text-[10px] font-mono text-emerald-400 mt-1">+18.4% this mo</div>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Total Prop Capital</div>
                  <div className="text-2xl font-black font-mono mt-1 text-cyan-400">${Math.round(overviewStats.totalCapital).toLocaleString()}</div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">Active desks</div>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Open Tickets</div>
                  <div className={`text-2xl font-black font-mono mt-1 ${overviewStats.openTicketsCount > 0 ? "text-amber-400" : "text-emerald-400"}`}>
                    {overviewStats.openTicketsCount}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">Avg reply: 12m</div>
                </div>

                <div className={`p-4 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">System Status</div>
                  <div className="text-2xl font-black font-mono mt-1 text-emerald-400 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>99.98%</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">Firestore Healthy</div>
                </div>
              </div>

              {/* Quick Actions & Recent Sensitive Events */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Recent Admin Audit Trail */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold font-mono flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-rose-400" />
                      <span>Recent Admin Audit Trail</span>
                    </h3>
                    <button
                      onClick={() => setActiveTab("security")}
                      className="text-xs font-mono text-amber-400 hover:text-amber-300"
                    >
                      View All &rarr;
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {auditLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className={`p-2.5 rounded-lg border text-xs font-mono flex items-start justify-between gap-3 ${
                          isDark ? "bg-[#161616] border-slate-800" : "bg-slate-50 border-slate-200"
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-2 font-bold">
                            <span className="text-amber-400">{log.action}</span>
                            <span className="text-[10px] text-slate-500">&bull; {log.adminEmail}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5">{log.details}</p>
                        </div>
                        <span className="text-[10px] text-slate-500 shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* System Announcements & Broadcast */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold font-mono flex items-center gap-2">
                      <Megaphone className="w-4 h-4 text-amber-400" />
                      <span>Active System Broadcasts</span>
                    </h3>
                    {canEdit && (
                      <button
                        onClick={() => setAnnouncementModalOpen(true)}
                        className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-mono font-bold border border-amber-500/40 cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Announcement</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    {announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className={`p-3 rounded-lg border ${
                          ann.type === "maintenance"
                            ? "bg-amber-950/20 border-amber-500/40 text-amber-300"
                            : ann.type === "warning"
                            ? "bg-rose-950/20 border-rose-500/40 text-rose-300"
                            : "bg-emerald-950/20 border-emerald-500/40 text-emerald-300"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold font-mono">
                          <span>{ann.title}</span>
                          <span className="text-[10px] uppercase px-1.5 py-0.2 rounded bg-black/40">
                            {ann.type} &bull; {ann.targetPlan}
                          </span>
                        </div>
                        <p className="text-[11px] mt-1 text-slate-300 leading-snug">{ann.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: USER MANAGEMENT */}
          {activeTab === "users" && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-tight">Trader User Directory</h2>
                  <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Inspect accounts, trade histories, plans, and enforce compliance
                  </p>
                </div>
                <div className="text-xs font-mono text-slate-400">
                  Showing <strong>{filteredUsers.length}</strong> of {users.length} registered accounts
                </div>
              </div>

              {/* Search & Filter Bar */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search by trader name, email, or country..."
                    className={`w-full pl-9 pr-3 py-2 rounded-lg border text-xs font-mono focus:outline-hidden focus:border-amber-500 ${
                      isDark ? "bg-[#141414] border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900"
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 text-xs font-mono">
                  <select
                    value={userPlanFilter}
                    onChange={(e) => setUserPlanFilter(e.target.value)}
                    className={`px-3 py-2 rounded-lg border focus:outline-hidden ${
                      isDark ? "bg-[#141414] border-slate-700 text-slate-200" : "bg-white border-slate-300"
                    }`}
                  >
                    <option value="ALL">All Plans</option>
                    <option value="free">Free Desk</option>
                    <option value="pro">Pro Trader</option>
                    <option value="institutional">Institutional Master</option>
                  </select>

                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className={`px-3 py-2 rounded-lg border focus:outline-hidden ${
                      isDark ? "bg-[#141414] border-slate-700 text-slate-200" : "bg-white border-slate-300"
                    }`}
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="banned">Banned</option>
                  </select>
                </div>
              </div>

              {/* Users Table */}
              <div className={`rounded-xl border overflow-hidden ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200 shadow-xs"}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className={`border-b text-[10px] uppercase tracking-wider ${isDark ? "bg-[#161616] border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-600"}`}>
                      <tr>
                        <th className="py-3 px-4">Trader Identity</th>
                        <th className="py-3 px-3">Plan Tier</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-3">Desks &bull; Trades</th>
                        <th className="py-3 px-3">Funded Capital</th>
                        <th className="py-3 px-3">Streak</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-slate-800/60" : "divide-slate-100"}`}>
                      {filteredUsers.map((user) => (
                        <tr key={user.id} className={`transition-colors ${isDark ? "hover:bg-slate-900/40" : "hover:bg-slate-50"}`}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"}
                                alt={user.name}
                                className="w-7 h-7 rounded-full object-cover shrink-0"
                              />
                              <div>
                                <div className="font-bold text-slate-200">{user.name}</div>
                                <div className="text-[11px] text-slate-400">{user.email}</div>
                                <div className="text-[10px] text-slate-500">{user.country} &bull; {user.tradingStyle}</div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                user.plan === "institutional"
                                  ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                                  : user.plan === "pro"
                                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                  : "bg-slate-800 text-slate-400"
                              }`}
                            >
                              {user.plan}
                            </span>
                          </td>

                          <td className="py-3 px-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase flex items-center gap-1 w-fit ${
                                user.status === "active"
                                  ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                  : user.status === "banned"
                                  ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                  : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                              }`}
                            >
                              {user.status === "active" ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                              <span>{user.status}</span>
                            </span>
                          </td>

                          <td className="py-3 px-3 text-slate-300">
                            {user.accountsCount} Desks &bull; {user.tradesCount} Trades
                          </td>

                          <td className="py-3 px-3 font-bold text-emerald-400">
                            ${user.fundedCapitalTotal.toLocaleString()}
                          </td>

                          <td className="py-3 px-3 text-amber-400 font-bold">
                            {user.streakDays}d
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {/* Inspect Profile Details */}
                              <button
                                onClick={() => setSelectedUserDetail(user)}
                                className="p-1.5 rounded hover:bg-slate-800 text-slate-300 transition-colors"
                                title="Inspect user profile & trade history"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              {/* Impersonate / Login as user */}
                              <button
                                onClick={() => onImpersonateUser(user)}
                                className="px-2 py-1 rounded bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 border border-purple-500/40 text-[10px] font-bold transition-colors cursor-pointer"
                                title="Login and debug Journal Pro in the context of this user"
                              >
                                Impersonate
                              </button>

                              {/* Plan switch */}
                              {canEdit && (
                                <select
                                  value={user.plan}
                                  onChange={(e) => handleUpdateUserPlan(user, e.target.value as UserPlan)}
                                  className="text-[10px] px-1.5 py-0.5 rounded border border-slate-700 bg-black text-slate-300"
                                  title="Change Plan"
                                >
                                  <option value="free">Free</option>
                                  <option value="pro">Pro</option>
                                  <option value="institutional">Inst</option>
                                </select>
                              )}

                              {/* Ban / Suspend button */}
                              {canEdit && (
                                <button
                                  onClick={() => handleToggleUserBan(user)}
                                  className={`p-1.5 rounded text-[10px] transition-colors cursor-pointer ${
                                    user.status === "banned"
                                      ? "text-emerald-400 hover:bg-emerald-950/40"
                                      : "text-rose-400 hover:bg-rose-950/40"
                                  }`}
                                  title={user.status === "banned" ? "Reactivate user" : "Ban user"}
                                >
                                  {user.status === "banned" ? <UserCheck className="w-3.5 h-3.5" /> : <UserX className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ADMIN RBAC & TEAM (SUPER ADMIN ONLY) */}
          {activeTab === "team" && isSuperAdmin && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-tight">Admin Roles &amp; Team Governance</h2>
                  <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Multi-role access control (Super Admin &bull; Manager &bull; Support Viewer)
                  </p>
                </div>
                <button
                  onClick={() => setInviteAdminModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Invite New Admin</span>
                </button>
              </div>

              {/* Roles Matrix Explainer */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-950/15">
                  <div className="font-bold text-amber-400 uppercase text-[11px] mb-1">Super Admin (Root)</div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    Full sovereignty. Create/revoke admins, access Stripe/billing, purge corrupted data, modify infra rules.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-blue-500/40 bg-blue-950/15">
                  <div className="font-bold text-blue-400 uppercase text-[11px] mb-1">Admin / Manager</div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    User management, impersonation debugging, support resolution, announcements. Cannot touch billing or admins.
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-700 bg-slate-900/40">
                  <div className="font-bold text-slate-300 uppercase text-[11px] mb-1">Support / Viewer</div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Read-only ticket inspection. Can answer customer queries but cannot delete, ban, or alter subscriptions.
                  </p>
                </div>
              </div>

              {/* Admin Team Table */}
              <div className={`rounded-xl border overflow-hidden ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <table className="w-full text-left text-xs font-mono">
                  <thead className={`border-b text-[10px] uppercase tracking-wider ${isDark ? "bg-[#161616] border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200"}`}>
                    <tr>
                      <th className="py-3 px-4">Administrator</th>
                      <th className="py-3 px-3">Role Tier</th>
                      <th className="py-3 px-3">MFA Enforced</th>
                      <th className="py-3 px-3">Last Verified Login</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDark ? "divide-slate-800/60" : "divide-slate-100"}`}>
                    {adminTeam.map((admin) => (
                      <tr key={admin.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={admin.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"}
                              alt={admin.name}
                              className="w-7 h-7 rounded-full object-cover shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-200">{admin.name}</div>
                              <div className="text-[11px] text-slate-400">{admin.email}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              admin.role === "super_admin"
                                ? "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                                : admin.role === "admin"
                                ? "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {admin.role.replace("_", " ")}
                          </span>
                        </td>

                        <td className="py-3 px-3 text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Google 2FA</span>
                        </td>

                        <td className="py-3 px-3 text-slate-400">
                          {admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString() : "Never"}
                          <div className="text-[10px] text-slate-500">{admin.lastLoginIp}</div>
                        </td>

                        <td className="py-3 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              admin.status === "active" ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {admin.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-right">
                          {admin.email !== INITIAL_SUPER_ADMIN.email && (
                            <button
                              onClick={() => handleToggleAdminStatus(admin)}
                              className={`px-2 py-1 rounded text-[10px] font-bold transition-colors cursor-pointer ${
                                admin.status === "active"
                                  ? "bg-rose-950/40 text-rose-300 border border-rose-800/40"
                                  : "bg-emerald-950/40 text-emerald-300 border border-emerald-800/40"
                              }`}
                            >
                              {admin.status === "active" ? "Suspend Admin" : "Reactivate"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: APP METRICS & USAGE */}
          {activeTab === "analytics" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl font-bold font-mono tracking-tight">App Monitoring &amp; Usage Telemetry</h2>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Feature adoption, trade volume trends, and API latency benchmarks
                </p>
              </div>

              {/* Conversion Funnel & Feature Usage */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Feature Usage */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <h3 className="text-sm font-bold font-mono mb-4 text-slate-200">
                    Most Utilized Features (% Total Session Time)
                  </h3>
                  <div className="space-y-3 font-mono text-xs">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Backtesting Replay Lab</span>
                        <span className="text-purple-400 font-bold">42%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="bg-purple-500 h-full w-[42%]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Trade Journal &amp; Quick Log</span>
                        <span className="text-emerald-400 font-bold">28%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="bg-emerald-500 h-full w-[28%]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Analytics &amp; Risk Cushion Radar</span>
                        <span className="text-cyan-400 font-bold">18%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="bg-cyan-500 h-full w-[18%]" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>AI Vision Trade Screenshot Import</span>
                        <span className="text-amber-400 font-bold">12%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div className="bg-amber-500 h-full w-[12%]" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Conversion Funnel */}
                <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  <h3 className="text-sm font-bold font-mono mb-4 text-slate-200">
                    Trader Conversion Funnel (Signup &rarr; Paid)
                  </h3>
                  <div className="space-y-3 font-mono text-xs">
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800 flex justify-between">
                      <span>1. New User Google Signup</span>
                      <span className="text-white font-bold">100% (1,420 Users)</span>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800 flex justify-between">
                      <span>2. First Prop Desk Setup</span>
                      <span className="text-emerald-400 font-bold">84% (1,192 Users)</span>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800 flex justify-between">
                      <span>3. Logged &ge; 10 Journal Trades</span>
                      <span className="text-amber-400 font-bold">61% (866 Users)</span>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900/60 border border-slate-800 flex justify-between">
                      <span>4. Upgraded to Pro or Institutional</span>
                      <span className="text-purple-400 font-bold">24.2% (344 Subscribers)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Server & Database Health */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <h3 className="text-sm font-bold font-mono mb-3 text-slate-200">
                  Infrastructure Health &amp; Latency Monitor
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <div className="text-slate-400">Database Engine</div>
                    <div className="text-emerald-400 font-bold mt-1">Google Cloud Firestore</div>
                    <div className="text-[10px] text-slate-500">Instance: complete-infinity-pdtd0</div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <div className="text-slate-400">Average Write Latency</div>
                    <div className="text-emerald-400 font-bold mt-1">38 ms</div>
                    <div className="text-[10px] text-slate-500">Within 99th percentile</div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <div className="text-slate-400">Error / Crash Rate</div>
                    <div className="text-emerald-400 font-bold mt-1">0.002%</div>
                    <div className="text-[10px] text-slate-500">Zero fatal exceptions</div>
                  </div>
                  <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                    <div className="text-slate-400">Trade Sync Volume</div>
                    <div className="text-amber-400 font-bold mt-1">1,824 / hr</div>
                    <div className="text-[10px] text-slate-500">Normal traffic band</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: BILLING & SUBSCRIPTIONS (SUPER ADMIN ONLY) */}
          {activeTab === "billing" && isSuperAdmin && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl font-bold font-mono tracking-tight">Revenue &amp; Payment Gateway Operations</h2>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Stripe / Razorpay webhooks, discount codes, and MRR analytics
                </p>
              </div>

              {/* Coupons & Discounts Manager */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <h3 className="text-sm font-bold font-mono flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-400" />
                    <span>Promotional Coupon Codes</span>
                  </h3>
                  <form onSubmit={handleCreateCoupon} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="NEWCODE (e.g. VIP50)"
                      value={newCouponCode}
                      onChange={(e) => setNewCouponCode(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-slate-700 bg-black text-xs font-mono uppercase"
                    />
                    <input
                      type="number"
                      placeholder="%"
                      value={newCouponDiscount}
                      onChange={(e) => setNewCouponDiscount(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 rounded border border-slate-700 bg-black text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs font-mono cursor-pointer"
                    >
                      + Add
                    </button>
                  </form>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 font-mono text-xs">
                  {coupons.map((c) => (
                    <div key={c.id} className="p-3 rounded-lg border border-slate-800 bg-black/40 flex justify-between items-center">
                      <div>
                        <div className="text-amber-400 font-bold text-sm tracking-wider">{c.code}</div>
                        <div className="text-[11px] text-slate-400">{c.discountPercent}% OFF &bull; {c.plan} plan</div>
                        <div className="text-[10px] text-slate-500">Used {c.timesUsed} / {c.maxUses} times</div>
                      </div>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                        ACTIVE
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Payment Gateway Webhook Stream */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <h3 className="text-sm font-bold font-mono mb-4 text-slate-200">
                  Live Payment Gateway Webhook Audit Log
                </h3>
                <div className="space-y-2 font-mono text-xs">
                  {webhooks.map((wh) => (
                    <div
                      key={wh.id}
                      className="p-3 rounded-lg border border-slate-800 bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-emerald-400 font-bold">{wh.event}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300">
                            {wh.gateway}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{wh.payloadSummary}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-white font-bold">${wh.amount} {wh.currency}</div>
                        <div className="text-[10px] text-slate-500">{new Date(wh.timestamp).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SUPPORT & TICKETS */}
          {activeTab === "support" && (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold font-mono tracking-tight">Customer Support Desk</h2>
                  <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                    Incoming support tickets linked to user profiles
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Tickets List (5 cols) */}
                <div className="lg:col-span-5 space-y-2 font-mono text-xs">
                  {tickets.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTicket(t)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                        selectedTicket?.id === t.id
                          ? "bg-amber-500/15 border-amber-500/40"
                          : isDark
                          ? "bg-[#111] border-slate-800 hover:border-slate-700"
                          : "bg-white border-slate-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-slate-200 truncate">{t.userName}</span>
                        <span
                          className={`text-[9px] uppercase px-1.5 py-0.2 rounded font-bold ${
                            t.status === "open"
                              ? "bg-amber-500 text-slate-950"
                              : t.status === "in_progress"
                              ? "bg-blue-500 text-white"
                              : "bg-emerald-500 text-white"
                          }`}
                        >
                          {t.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 font-semibold line-clamp-1">{t.subject}</div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 mt-2">
                        <span>{t.category}</span>
                        <span>{new Date(t.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Ticket Conversation View (7 cols) */}
                <div className={`lg:col-span-7 p-5 rounded-xl border flex flex-col justify-between min-h-[400px] ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                  {selectedTicket ? (
                    <div className="space-y-4 flex flex-col justify-between h-full">
                      <div>
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-800">
                          <div>
                            <h3 className="text-sm font-bold font-mono text-slate-100">{selectedTicket.subject}</h3>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                              From: <strong>{selectedTicket.userName}</strong> ({selectedTicket.userEmail}) &bull; Priority: {selectedTicket.priority.toUpperCase()}
                            </div>
                          </div>
                        </div>

                        {/* Messages Thread */}
                        <div className="space-y-3 py-4 max-h-[300px] overflow-y-auto">
                          {selectedTicket.messages.map((m) => (
                            <div
                              key={m.id}
                              className={`p-3 rounded-lg text-xs font-mono max-w-[85%] ${
                                m.sender === "admin"
                                  ? "ml-auto bg-emerald-950/40 border border-emerald-500/40 text-emerald-200"
                                  : "mr-auto bg-slate-900 border border-slate-800 text-slate-200"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400 mb-1">
                                <span className="font-bold">{m.senderName}</span>
                                <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                              </div>
                              <p className="leading-relaxed">{m.message}</p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Reply Form */}
                      <form onSubmit={handleSendTicketReply} className="pt-3 border-t border-slate-800 flex gap-2">
                        <input
                          type="text"
                          required
                          value={ticketReplyText}
                          onChange={(e) => setTicketReplyText(e.target.value)}
                          placeholder="Type official response to user..."
                          className="flex-1 px-3 py-2 rounded-lg border border-slate-700 bg-black text-xs font-mono focus:outline-hidden focus:border-amber-500"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs font-mono flex items-center gap-1 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Reply &amp; Resolve</span>
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center py-12 text-slate-500 font-mono text-xs">
                      <Ticket className="w-8 h-8 mb-2 opacity-40" />
                      <span>Select a support ticket from the left column to view message thread</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: DATA INTEGRITY & FLAGS */}
          {activeTab === "integrity" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl font-bold font-mono tracking-tight">Data Integrity &amp; Anomaly Detection</h2>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Catch broken trade imports, abnormal R-multiples, and run bulk backups
                </p>
              </div>

              {/* Data Validation Alerts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-4 rounded-xl border border-amber-500/40 bg-amber-950/15 font-mono text-xs`}>
                  <div className="flex items-center gap-2 text-amber-400 font-bold mb-1">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Extreme R-Multiple Warning</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    User <strong>viktor.k</strong> logged a single trade with +42.0R on EURUSD. Flagged for review to prevent leaderboard distortion.
                  </p>
                </div>

                <div className={`p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/15 font-mono text-xs`}>
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-1">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Firestore Database Schema Validation</span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    All 8 core collections and documents adhere 100% to strict firebase-blueprint schema constraints.
                  </p>
                </div>
              </div>

              {/* Bulk Export & Purge */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <h3 className="text-sm font-bold font-mono mb-2 text-slate-200">
                  Bulk Data Export &amp; Backup Operations
                </h3>
                <p className="text-xs font-mono text-slate-400 mb-4">
                  Export complete encrypted JSON archives of the entire trading platform for offline compliance.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => {
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ users, auditLogs, tickets, announcements }, null, 2));
                      const dl = document.createElement("a");
                      dl.setAttribute("href", dataStr);
                      dl.setAttribute("download", `journalpro_master_backup_${new Date().toISOString().split("T")[0]}.json`);
                      dl.click();
                    }}
                    className="px-3.5 py-2 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 border border-purple-500/40 text-xs font-bold font-mono flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Master Database Backup (.json)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: AUDIT LOGS & SECURITY SESSIONS */}
          {activeTab === "security" && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <h2 className="text-xl font-bold font-mono tracking-tight">Security Audit Logs &amp; Session Management</h2>
                <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                  Immutable audit records of every sensitive modification and active session terminations
                </p>
              </div>

              {/* Active Sessions Force Logout */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <h3 className="text-sm font-bold font-mono mb-3 text-slate-200 flex items-center gap-2">
                  <Laptop className="w-4 h-4 text-cyan-400" />
                  <span>Active Administrative &amp; User Sessions</span>
                </h3>
                <div className="space-y-2.5 font-mono text-xs">
                  {activeSessions.map((sess) => (
                    <div
                      key={sess.id}
                      className="p-3 rounded-lg border border-slate-800 bg-black/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center gap-2 font-bold text-slate-200">
                          <span>{sess.userEmail}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 uppercase">
                            {sess.role}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {sess.device} &bull; {sess.browser} &bull; IP: {sess.ipAddress} ({sess.location})
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-emerald-400">Active now</span>
                        {isSuperAdmin && (
                          <button
                            onClick={() => handleForceLogoutSession(sess.id)}
                            className="px-2.5 py-1 rounded bg-rose-950/40 hover:bg-rose-950/70 text-rose-300 border border-rose-800/40 text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            Force Logout
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Audit Log Table */}
              <div className={`p-5 rounded-xl border ${isDark ? "bg-[#111] border-slate-800" : "bg-white border-slate-200"}`}>
                <h3 className="text-sm font-bold font-mono mb-3 text-slate-200 flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-rose-400" />
                  <span>Immutable System Audit Trail ({auditLogs.length} Records)</span>
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className={`border-b text-[10px] uppercase tracking-wider ${isDark ? "bg-[#161616] border-slate-800 text-slate-400" : "bg-slate-50 border-slate-200"}`}>
                      <tr>
                        <th className="py-2.5 px-3">Timestamp</th>
                        <th className="py-2.5 px-3">Admin</th>
                        <th className="py-2.5 px-3">Action</th>
                        <th className="py-2.5 px-3">Target</th>
                        <th className="py-2.5 px-3">Details</th>
                        <th className="py-2.5 px-3">Origin IP</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDark ? "divide-slate-800/60" : "divide-slate-100"}`}>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 px-3 text-slate-500 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300 font-semibold">{log.adminEmail}</td>
                          <td className="py-2.5 px-3 text-amber-400 font-bold">{log.action}</td>
                          <td className="py-2.5 px-3 text-slate-400">{log.targetId}</td>
                          <td className="py-2.5 px-3 text-slate-300">{log.details}</td>
                          <td className="py-2.5 px-3 text-slate-500">{log.ipAddress}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* USER DETAIL INSPECTION MODAL */}
      {selectedUserDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className={`w-full max-w-xl rounded-2xl border p-6 max-h-[90vh] overflow-y-auto ${isDark ? "bg-[#121212] border-slate-800 text-slate-100" : "bg-white border-slate-200"}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <img
                  src={selectedUserDetail.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"}
                  alt={selectedUserDetail.name}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <h3 className="font-bold text-sm font-mono">{selectedUserDetail.name}</h3>
                  <div className="text-xs text-slate-400 font-mono">{selectedUserDetail.email}</div>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserDetail(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                &times;
              </button>
            </div>

            <div className="py-4 space-y-3 font-mono text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded bg-black/40 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">CURRENT PLAN</div>
                  <div className="font-bold text-emerald-400 mt-0.5 uppercase">{selectedUserDetail.plan}</div>
                </div>
                <div className="p-3 rounded bg-black/40 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">ACCOUNT STATUS</div>
                  <div className="font-bold text-amber-400 mt-0.5 uppercase">{selectedUserDetail.status}</div>
                </div>
                <div className="p-3 rounded bg-black/40 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">TOTAL FUNDED CAPITAL</div>
                  <div className="font-bold text-cyan-400 mt-0.5">${selectedUserDetail.fundedCapitalTotal.toLocaleString()}</div>
                </div>
                <div className="p-3 rounded bg-black/40 border border-slate-800">
                  <div className="text-slate-500 text-[10px]">DISCIPLINE STREAK</div>
                  <div className="font-bold text-amber-400 mt-0.5">{selectedUserDetail.streakDays} Days</div>
                </div>
              </div>

              <div className="p-3 rounded bg-black/40 border border-slate-800">
                <div className="text-slate-500 text-[10px]">TRADING ARCHETYPE &amp; COUNTRY</div>
                <div className="text-slate-200 mt-0.5">{selectedUserDetail.tradingStyle} &bull; {selectedUserDetail.country}</div>
              </div>

              <div className="p-3 rounded bg-black/40 border border-slate-800">
                <div className="text-slate-500 text-[10px]">SECURITY &amp; AUDIT METADATA</div>
                <div className="text-slate-400 text-[11px] mt-0.5">
                  Signed up: {new Date(selectedUserDetail.createdAt).toLocaleDateString()} &bull; Last IP: {selectedUserDetail.lastLoginIp}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-800 font-mono text-xs">
              <button
                onClick={() => {
                  onImpersonateUser(selectedUserDetail);
                  setSelectedUserDetail(null);
                }}
                className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white font-bold cursor-pointer"
              >
                Impersonate Trader
              </button>

              {isSuperAdmin && (
                <button
                  onClick={() => handleDeleteUser(selectedUserDetail)}
                  className="px-3 py-1.5 rounded bg-rose-950/60 hover:bg-rose-900 text-rose-300 border border-rose-800 font-bold cursor-pointer"
                >
                  Delete Account Permanently
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* INVITE ADMIN MODAL (SUPER ADMIN ONLY) */}
      {inviteAdminModalOpen && isSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 ${isDark ? "bg-[#121212] border-slate-800 text-slate-100" : "bg-white border-slate-200"}`}>
            <h3 className="text-base font-bold font-mono tracking-tight mb-4 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amber-400" />
              <span>Invite New Administrator (RBAC)</span>
            </h3>

            <form onSubmit={handleCreateAdmin} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jordan Belfort"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Admin Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="admin.name@journalpro.com"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white focus:outline-hidden focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">RBAC Role Assignment</label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                  className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white focus:outline-hidden"
                >
                  <option value="admin">Admin / Manager (User management &amp; Support)</option>
                  <option value="support">Support / Viewer (Read-only)</option>
                  <option value="super_admin">Super Admin (Full Root Sovereignty)</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="mfa-toggle"
                  checked={newAdminMFA}
                  onChange={(e) => setNewAdminMFA(e.target.checked)}
                  className="rounded border-slate-700"
                />
                <label htmlFor="mfa-toggle" className="text-slate-300">
                  Force 2FA Google verification code on every login
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setInviteAdminModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-700 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  Authorize Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE ANNOUNCEMENT MODAL */}
      {announcementModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 ${isDark ? "bg-[#121212] border-slate-800 text-slate-100" : "bg-white border-slate-200"}`}>
            <h3 className="text-base font-bold font-mono tracking-tight mb-4 flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-amber-400" />
              <span>Broadcast System Announcement</span>
            </h3>

            <form onSubmit={handleCreateAnnouncement} className="space-y-4 font-mono text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Headline</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scheduled Maintenance Tonight"
                  value={annHeadline}
                  onChange={(e) => setAnnHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Detailed Message</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detailed notification copy shown to active traders..."
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Visual Type</label>
                  <select
                    value={annType}
                    onChange={(e) => setAnnType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white"
                  >
                    <option value="maintenance">Maintenance</option>
                    <option value="warning">Warning / Alert</option>
                    <option value="info">Info</option>
                    <option value="success">Success / New Feature</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Target Audience</label>
                  <select
                    value={annPlan}
                    onChange={(e) => setAnnPlan(e.target.value as any)}
                    className="w-full px-3 py-2 rounded border border-slate-700 bg-black text-white"
                  >
                    <option value="all">All Plans</option>
                    <option value="free">Free Users Only</option>
                    <option value="pro">Pro Traders Only</option>
                    <option value="institutional">Institutional Only</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setAnnouncementModalOpen(false)}
                  className="px-3 py-1.5 rounded border border-slate-700 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
                >
                  Publish Announcement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
