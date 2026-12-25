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
} from "../types/admin";
import { db } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
} from "firebase/firestore";

// Super Admin Initial Seed Credentials
export const INITIAL_SUPER_ADMIN: AdminUser = {
  id: "admin-super-01",
  email: "aashishsubedi478@gmail.com",
  name: "Aashish Subedi",
  role: "super_admin",
  status: "active",
  mfaEnabled: true,
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  lastLoginAt: new Date().toISOString(),
  lastLoginIp: "192.168.1.1 (Verified Device)",
  createdBy: "system_root",
  createdAt: "2026-01-01T00:00:00.000Z",
};

// Local storage keys for admin workspace state (never store admin auth session in localStorage)
const STORAGE_KEY_ADMIN_USERS = "journalpro_admin_users";
const STORAGE_KEY_AUDIT_LOGS = "journalpro_admin_audit_logs";
const STORAGE_KEY_TICKETS = "journalpro_admin_tickets";
const STORAGE_KEY_ANNOUNCEMENTS = "journalpro_admin_announcements";
const STORAGE_KEY_COUPONS = "journalpro_admin_coupons";
const STORAGE_KEY_IMPERSONATION = "journalpro_impersonated_user";

// In-memory authenticated admin session & HMAC token
let inMemoryAdminSession: AdminUser | null = null;
let inMemoryAdminToken: string | null = null;

// Initial Admin Team Seed
const INITIAL_ADMIN_TEAM: AdminUser[] = [
  INITIAL_SUPER_ADMIN,
  {
    id: "admin-manager-02",
    email: "elena.rostova@propfirmtech.com",
    name: "Elena Rostova",
    role: "admin",
    status: "active",
    mfaEnabled: true,
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
    lastLoginAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    lastLoginIp: "84.17.44.102",
    createdBy: "aashishsubedi478@gmail.com",
    createdAt: "2026-02-10T12:00:00.000Z",
  },
  {
    id: "admin-support-03",
    email: "marcus.tier1@journalpro.support",
    name: "Marcus Vance",
    role: "support",
    status: "active",
    mfaEnabled: true,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    lastLoginAt: new Date(Date.now() - 3600000 * 18).toISOString(),
    lastLoginIp: "142.250.190.46",
    createdBy: "aashishsubedi478@gmail.com",
    createdAt: "2026-03-01T09:30:00.000Z",
  },
];

// Initial Managed App Users Seed (Realistic prop traders)
const INITIAL_MANAGED_USERS: ManagedUser[] = [
  {
    id: "user-jesse-pinkman",
    name: "Jesse Pinkman",
    email: "aashishsubedi478@gmail.com",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    plan: "institutional",
    status: "active",
    country: "United States",
    tradingStyle: "Intraday Index & FX Scalper",
    experienceYears: 3,
    fundedCapitalTotal: 78793.73,
    accountsCount: 5,
    tradesCount: 42,
    streakDays: 14,
    createdAt: "2026-01-10T10:00:00.000Z",
    lastActiveAt: new Date().toISOString(),
    lastLoginIp: "72.229.28.185 (New York, US)",
  },
  {
    id: "user-sarah-chen",
    name: "Sarah Chen",
    email: "sarah.chen.trades@gmail.com",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80",
    plan: "pro",
    status: "active",
    country: "Singapore",
    tradingStyle: "SMC Silver Bullet / Forex",
    experienceYears: 4,
    fundedCapitalTotal: 150000,
    accountsCount: 3,
    tradesCount: 88,
    streakDays: 22,
    createdAt: "2026-02-01T08:15:00.000Z",
    lastActiveAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    lastLoginIp: "119.234.12.8 (Singapore)",
  },
  {
    id: "user-david-miller",
    name: "David Miller",
    email: "dmiller.quant@outlook.com",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    plan: "pro",
    status: "active",
    country: "United Kingdom",
    tradingStyle: "NQ Futures Mean Reversion",
    experienceYears: 5,
    fundedCapitalTotal: 200000,
    accountsCount: 4,
    tradesCount: 134,
    streakDays: 9,
    createdAt: "2026-02-14T14:20:00.000Z",
    lastActiveAt: new Date(Date.now() - 3600000 * 7).toISOString(),
    lastLoginIp: "86.14.92.110 (London, UK)",
  },
  {
    id: "user-lucas-silva",
    name: "Lucas Silva",
    email: "lucas.scalp@yahoo.com",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80",
    plan: "free",
    status: "active",
    country: "Brazil",
    tradingStyle: "Crypto Breakout",
    experienceYears: 1,
    fundedCapitalTotal: 10000,
    accountsCount: 1,
    tradesCount: 18,
    streakDays: 3,
    createdAt: "2026-03-05T19:00:00.000Z",
    lastActiveAt: new Date(Date.now() - 3600000 * 26).toISOString(),
    lastLoginIp: "177.18.204.55 (São Paulo, BR)",
  },
  {
    id: "user-viktor-kozlov",
    name: "Viktor Kozlov",
    email: "v.kozlov.exploits@tempmail.ninja",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80",
    plan: "free",
    status: "banned",
    country: "Bulgaria",
    tradingStyle: "High Frequency Scripting",
    experienceYears: 2,
    fundedCapitalTotal: 0,
    accountsCount: 2,
    tradesCount: 412,
    streakDays: 0,
    createdAt: "2026-02-28T03:12:00.000Z",
    lastActiveAt: new Date(Date.now() - 3600000 * 96).toISOString(),
    lastLoginIp: "94.156.77.21 (Sofia, BG)",
    suspensionReason: "Abnormal automated trade spamming and broker API scraping violation.",
  },
];

// Initial Audit Logs Seed
const INITIAL_AUDIT_LOGS: AdminAuditLog[] = [
  {
    id: "audit-01",
    adminId: "admin-super-01",
    adminEmail: "aashishsubedi478@gmail.com",
    adminRole: "super_admin",
    action: "admin_mfa_login",
    targetType: "security",
    targetId: "session-root",
    details: "Authenticated via Google MFA code from IP 192.168.1.1",
    ipAddress: "192.168.1.1",
    timestamp: new Date(Date.now() - 3600000 * 1).toISOString(),
  },
  {
    id: "audit-02",
    adminId: "admin-super-01",
    adminEmail: "aashishsubedi478@gmail.com",
    adminRole: "super_admin",
    action: "user_plan_upgrade",
    targetType: "user",
    targetId: "sarah.chen.trades@gmail.com",
    details: "Manually upgraded account subscription plan to Pro Trader desk tier",
    ipAddress: "192.168.1.1",
    timestamp: new Date(Date.now() - 3600000 * 8).toISOString(),
  },
  {
    id: "audit-03",
    adminId: "admin-manager-02",
    adminEmail: "elena.rostova@propfirmtech.com",
    adminRole: "admin",
    action: "user_ban",
    targetType: "user",
    targetId: "v.kozlov.exploits@tempmail.ninja",
    details: "Banned user for API abuse: high frequency trade spamming",
    ipAddress: "84.17.44.102",
    timestamp: new Date(Date.now() - 3600000 * 24).toISOString(),
  },
];

// Initial Support Tickets Seed
const INITIAL_TICKETS: SupportTicket[] = [
  {
    id: "tkt-101",
    userId: "user-sarah-chen",
    userEmail: "sarah.chen.trades@gmail.com",
    userName: "Sarah Chen",
    subject: "Trade CSV import failed for 50+ backtested trades from TradingView",
    category: "Trade Logging",
    priority: "high",
    status: "open",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    messages: [
      {
        id: "m-1",
        sender: "user",
        senderName: "Sarah Chen",
        message: "Hi team, I tried exporting my replay trades from TV and importing to Backtesting Lab, but row 22 threw an invalid symbol error.",
        timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
      },
    ],
  },
  {
    id: "tkt-102",
    userId: "user-david-miller",
    userEmail: "dmiller.quant@outlook.com",
    userName: "David Miller",
    subject: "Requesting invoice receipt for Institutional Master annual billing",
    category: "Billing",
    priority: "medium",
    status: "in_progress",
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 3).toISOString(),
    messages: [
      {
        id: "m-2",
        sender: "user",
        senderName: "David Miller",
        message: "Can you please issue a VAT-compliant PDF receipt for our trading entity in London?",
        timestamp: new Date(Date.now() - 3600000 * 12).toISOString(),
      },
      {
        id: "m-3",
        sender: "admin",
        senderName: "Marcus Vance (Support)",
        message: "Hello David, our finance team has generated the corporate VAT invoice. Sending to your email shortly.",
        timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
      },
    ],
  },
];

// Initial Announcements Seed
const INITIAL_ANNOUNCEMENTS: SystemAnnouncement[] = [
  {
    id: "ann-01",
    title: "Scheduled Maintenance: Sunday Database Performance Upgrade",
    message: "Journal Pro will undergo routine infrastructure index optimization this Sunday from 02:00 to 03:00 UTC. Live journal sync will be unaffected.",
    type: "maintenance",
    targetPlan: "all",
    active: true,
    createdBy: "aashishsubedi478@gmail.com",
    createdAt: new Date(Date.now() - 3600000 * 14).toISOString(),
  },
  {
    id: "ann-02",
    title: "New Feature: Backtesting Lab CSV Performance Export is Live!",
    message: "Traders can now download comprehensive backtest analytics directly to Excel or Python for deeper statistical expectancy review.",
    type: "success",
    targetPlan: "all",
    active: true,
    createdBy: "aashishsubedi478@gmail.com",
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
  },
];

// Initial Coupons Seed
const INITIAL_COUPONS: CouponCode[] = [
  {
    id: "cpn-01",
    code: "PROP100",
    discountPercent: 100,
    plan: "pro",
    maxUses: 50,
    timesUsed: 14,
    active: true,
    expiresAt: "2026-12-31T23:59:59.000Z",
  },
  {
    id: "cpn-02",
    code: "FOUNDER50",
    discountPercent: 50,
    plan: "institutional",
    maxUses: 200,
    timesUsed: 62,
    active: true,
    expiresAt: "2026-12-31T23:59:59.000Z",
  },
];

// Initial Payment Gateway Webhook Logs Seed
const INITIAL_WEBHOOK_LOGS: WebhookLog[] = [
  {
    id: "wh-01",
    event: "invoice.payment_succeeded",
    gateway: "Stripe",
    status: "success",
    amount: 79.0,
    currency: "USD",
    customerEmail: "dmiller.quant@outlook.com",
    timestamp: new Date(Date.now() - 3600000 * 6).toISOString(),
    payloadSummary: "Sub: sub_1OvK22 | Plan: Institutional Master | Status: paid",
  },
  {
    id: "wh-02",
    event: "customer.subscription.created",
    gateway: "Stripe",
    status: "success",
    amount: 29.0,
    currency: "USD",
    customerEmail: "sarah.chen.trades@gmail.com",
    timestamp: new Date(Date.now() - 3600000 * 18).toISOString(),
    payloadSummary: "Sub: sub_1OvK09 | Plan: Pro Trader | Status: active",
  },
  {
    id: "wh-03",
    event: "charge.refunded",
    gateway: "Razorpay",
    status: "success",
    amount: 29.0,
    currency: "USD",
    customerEmail: "lucas.scalp@yahoo.com",
    timestamp: new Date(Date.now() - 3600000 * 54).toISOString(),
    payloadSummary: "Refund ID: rfr_99812 | Reason: duplicate_charge",
  },
];

// ----------------------------------------------------------------------
// ADMIN AUTH & MFA METHODS
// ----------------------------------------------------------------------

/**
 * Step 1: Verify Admin Email & Password via Server Endpoint
 * Returns a 2FA pending challenge (`email` or `google` mode) if credentials match.
 */
export async function authenticateAdminCredentials(
  email: string,
  pass: string
): Promise<{
  success: boolean;
  error?: string;
  requireMFA?: boolean;
  mfaMode?: "email" | "google";
  message?: string;
  adminUser?: AdminUser;
}> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const res = await fetch("/api/admin/authenticate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, password: pass }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        error: data?.error || "Invalid administrator credentials.",
      };
    }

    const admins = await getAdminUsersList();
    const matchedAdmin =
      admins.find((a) => a.email.toLowerCase() === cleanEmail) || {
        ...INITIAL_SUPER_ADMIN,
        email: cleanEmail,
      };

    if (matchedAdmin.status === "suspended") {
      return {
        success: false,
        error: "This administrator account has been suspended by a Super Admin. Contact security.",
      };
    }

    return {
      success: true,
      requireMFA: true,
      mfaMode: data.mfaMode === "email" ? "email" : "google",
      message: data.message,
      adminUser: matchedAdmin,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to reach admin authentication server.",
    };
  }
}

/**
 * Resend 2FA code to email (server-authoritative)
 */
export async function resend2FACode(email: string): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch("/api/admin/send-2fa-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || "Failed to resend verification code." };
    }
    return {
      success: true,
      message: data.message || `Verification code dispatched to ${email}.`,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to reach email dispatch server.",
    };
  }
}

async function finalizeAdminSession(
  cleanEmail: string,
  adminToken: string,
  methodLabel: string
): Promise<AdminUser> {
  const admins = await getAdminUsersList();
  const admin =
    admins.find((a) => a.email.toLowerCase() === cleanEmail) || {
      ...INITIAL_SUPER_ADMIN,
      email: cleanEmail,
    };

  admin.lastLoginAt = new Date().toISOString();
  admin.lastLoginIp = "Verified Session";
  inMemoryAdminSession = admin;
  inMemoryAdminToken = adminToken;

  await saveAdminUser(admin);

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    adminRole: admin.role,
    action: "admin_mfa_login_success",
    targetType: "security",
    targetId: admin.id,
    details: `Authenticated via ${methodLabel} as ${admin.role.toUpperCase()}`,
    ipAddress: admin.lastLoginIp,
  });

  return admin;
}

/**
 * Step 2A: Verify Email 6-Digit 2FA Code on Server
 */
export async function verifyAdminMFA(
  email: string,
  code: string
): Promise<{ success: boolean; error?: string; admin?: AdminUser }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = code.trim();

  try {
    const serverRes = await fetch("/api/admin/verify-2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, code: cleanCode }),
    });
    const data = await serverRes.json();
    if (!serverRes.ok || !data.success || !data.adminToken) {
      return {
        success: false,
        error: data?.error || "Invalid or expired verification code.",
      };
    }

    const admin = await finalizeAdminSession(cleanEmail, data.adminToken, "Email 2FA");
    return { success: true, admin };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to verify 2FA code with server.",
    };
  }
}

/**
 * Step 2B: Verify Google Account Ownership (Firebase ID Token) on Server
 */
export async function verifyAdminGoogleMFA(
  email: string,
  idToken: string
): Promise<{ success: boolean; error?: string; admin?: AdminUser }> {
  const cleanEmail = email.trim().toLowerCase();

  try {
    const serverRes = await fetch("/api/admin/verify-google-2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, idToken }),
    });
    const data = await serverRes.json();
    if (!serverRes.ok || !data.success || !data.adminToken) {
      return {
        success: false,
        error: data?.error || "Google account verification failed.",
      };
    }

    const admin = await finalizeAdminSession(cleanEmail, data.adminToken, "Google Account 2FA");
    return { success: true, admin };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "Failed to verify Google 2FA session with server.",
    };
  }
}

/**
 * Get currently logged-in Admin from memory
 */
export function getCurrentAdminSession(): AdminUser | null {
  return inMemoryAdminSession;
}

export function getCurrentAdminToken(): string | null {
  return inMemoryAdminToken;
}

/**
 * Admin Logout
 */
export async function adminLogout(): Promise<void> {
  const current = inMemoryAdminSession;
  inMemoryAdminSession = null;
  inMemoryAdminToken = null;
  localStorage.removeItem("journalpro_admin_session");
  if (current) {
    await logAdminAction({
      adminId: current.id,
      adminEmail: current.email,
      adminRole: current.role,
      action: "admin_logout",
      targetType: "security",
      targetId: current.id,
      details: "Administrator terminated active console session",
      ipAddress: current.lastLoginIp,
    });
  }
}

// ----------------------------------------------------------------------
// ADMIN RBAC TEAM MANAGEMENT (SUPER ADMIN ONLY)
// ----------------------------------------------------------------------

export async function getAdminUsersList(): Promise<AdminUser[]> {
  try {
    // Attempt to load from Firestore
    const collRef = collection(db, "admin_users");
    const snap = await getDocs(collRef);
    if (!snap.empty) {
      const items: AdminUser[] = [];
      snap.forEach((d) => items.push({ id: d.id, ...(d.data() as any) }));
      return items;
    }
  } catch (e) {
    console.warn("Using local cache for admin_users:", e);
  }

  // Fallback to localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ADMIN_USERS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}

  // Initialize with seed
  localStorage.setItem(STORAGE_KEY_ADMIN_USERS, JSON.stringify(INITIAL_ADMIN_TEAM));
  return INITIAL_ADMIN_TEAM;
}

export async function saveAdminUser(admin: AdminUser): Promise<void> {
  const list = await getAdminUsersList();
  const idx = list.findIndex((a) => a.id === admin.id || a.email.toLowerCase() === admin.email.toLowerCase());
  if (idx >= 0) {
    list[idx] = admin;
  } else {
    list.push(admin);
  }
  localStorage.setItem(STORAGE_KEY_ADMIN_USERS, JSON.stringify(list));

  // Sync to Firestore
  try {
    const docRef = doc(db, "admin_users", admin.id);
    await setDoc(docRef, admin, { merge: true });
  } catch (e) {
    console.warn("Could not sync admin_user to Firestore:", e);
  }
}

export async function createAdminUser(
  creator: AdminUser,
  newAdminData: { email: string; name: string; role: AdminRole; mfaEnabled: boolean }
): Promise<{ success: boolean; error?: string; admin?: AdminUser }> {
  if (creator.role !== "super_admin") {
    return { success: false, error: "Permission Denied: Only Super Admins can invite or create new admin accounts." };
  }

  const list = await getAdminUsersList();
  const exists = list.some((a) => a.email.toLowerCase() === newAdminData.email.trim().toLowerCase());
  if (exists) {
    return { success: false, error: "An administrator with this email address already exists." };
  }

  const newAdmin: AdminUser = {
    id: `admin-${Date.now().toString(36)}`,
    email: newAdminData.email.trim().toLowerCase(),
    name: newAdminData.name.trim(),
    role: newAdminData.role,
    status: "active",
    mfaEnabled: newAdminData.mfaEnabled,
    lastLoginAt: "Never logged in",
    lastLoginIp: "None",
    createdBy: creator.email,
    createdAt: new Date().toISOString(),
  };

  await saveAdminUser(newAdmin);

  await logAdminAction({
    adminId: creator.id,
    adminEmail: creator.email,
    adminRole: creator.role,
    action: "create_admin_account",
    targetType: "admin",
    targetId: newAdmin.email,
    details: `Created new admin ${newAdmin.name} (${newAdmin.email}) with role: ${newAdmin.role.toUpperCase()}`,
    ipAddress: creator.lastLoginIp,
  });

  return { success: true, admin: newAdmin };
}

export async function updateAdminStatus(
  actor: AdminUser,
  targetAdminId: string,
  newStatus: "active" | "suspended"
): Promise<{ success: boolean; error?: string }> {
  if (actor.role !== "super_admin") {
    return { success: false, error: "Only Super Admins can suspend or reactivate administrator credentials." };
  }

  const list = await getAdminUsersList();
  const target = list.find((a) => a.id === targetAdminId);
  if (!target) return { success: false, error: "Admin account not found." };

  if (target.email.toLowerCase() === INITIAL_SUPER_ADMIN.email.toLowerCase()) {
    return { success: false, error: "The primary Super Admin root account cannot be suspended." };
  }

  target.status = newStatus;
  await saveAdminUser(target);

  await logAdminAction({
    adminId: actor.id,
    adminEmail: actor.email,
    adminRole: actor.role,
    action: newStatus === "suspended" ? "suspend_admin" : "reactivate_admin",
    targetType: "admin",
    targetId: target.email,
    details: `${newStatus === "suspended" ? "Suspended" : "Reactivated"} admin account ${target.email}`,
    ipAddress: actor.lastLoginIp,
  });

  return { success: true };
}

// ----------------------------------------------------------------------
// USER MANAGEMENT METHODS
// ----------------------------------------------------------------------

export async function getManagedUsersList(): Promise<ManagedUser[]> {
  try {
    const raw = localStorage.getItem("journalpro_managed_users");
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {}

  localStorage.setItem("journalpro_managed_users", JSON.stringify(INITIAL_MANAGED_USERS));
  return INITIAL_MANAGED_USERS;
}

export async function saveManagedUsersList(users: ManagedUser[]): Promise<void> {
  localStorage.setItem("journalpro_managed_users", JSON.stringify(users));
}

export async function updateUserStatus(
  actor: AdminUser,
  userId: string,
  newStatus: "active" | "suspended" | "banned",
  reason?: string
): Promise<{ success: boolean; error?: string }> {
  if (actor.role === "support") {
    return { success: false, error: "Support role has read-only access and cannot suspend or ban users." };
  }

  const users = await getManagedUsersList();
  const target = users.find((u) => u.id === userId);
  if (!target) return { success: false, error: "User not found." };

  target.status = newStatus;
  if (reason) target.suspensionReason = reason;

  await saveManagedUsersList(users);

  await logAdminAction({
    adminId: actor.id,
    adminEmail: actor.email,
    adminRole: actor.role,
    action: `user_status_${newStatus}`,
    targetType: "user",
    targetId: target.email,
    details: `Changed account status to ${newStatus.toUpperCase()}. Reason: ${reason || "None specified"}`,
    ipAddress: actor.lastLoginIp,
  });

  return { success: true };
}

export async function updateUserPlan(
  actor: AdminUser,
  userId: string,
  newPlan: "free" | "pro" | "institutional"
): Promise<{ success: boolean; error?: string }> {
  if (actor.role === "support") {
    return { success: false, error: "Support role cannot modify user subscription plans." };
  }

  const users = await getManagedUsersList();
  const target = users.find((u) => u.id === userId);
  if (!target) return { success: false, error: "User not found." };

  const oldPlan = target.plan;
  target.plan = newPlan;
  await saveManagedUsersList(users);

  await logAdminAction({
    adminId: actor.id,
    adminEmail: actor.email,
    adminRole: actor.role,
    action: "user_plan_change",
    targetType: "user",
    targetId: target.email,
    details: `Changed subscription tier from ${oldPlan.toUpperCase()} to ${newPlan.toUpperCase()}`,
    ipAddress: actor.lastLoginIp,
  });

  return { success: true };
}

export async function deleteManagedUser(
  actor: AdminUser,
  userId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  if (actor.role !== "super_admin") {
    return { success: false, error: "Permission Denied: Only Super Admins can permanently delete user records." };
  }

  const users = await getManagedUsersList();
  const target = users.find((u) => u.id === userId);
  if (!target) return { success: false, error: "User not found." };

  const remaining = users.filter((u) => u.id !== userId);
  await saveManagedUsersList(remaining);

  await logAdminAction({
    adminId: actor.id,
    adminEmail: actor.email,
    adminRole: actor.role,
    action: "user_delete_permanent",
    targetType: "user",
    targetId: target.email,
    details: `Permanently deleted user account ${target.email}. Justification: ${reason}`,
    ipAddress: actor.lastLoginIp,
  });

  return { success: true };
}

// ----------------------------------------------------------------------
// IMPERSONATION ("LOGIN AS USER")
// ----------------------------------------------------------------------

export function setImpersonatedUser(user: ManagedUser | null, actor: AdminUser): void {
  if (user) {
    localStorage.setItem(STORAGE_KEY_IMPERSONATION, JSON.stringify(user));
    logAdminAction({
      adminId: actor.id,
      adminEmail: actor.email,
      adminRole: actor.role,
      action: "user_impersonate_start",
      targetType: "user",
      targetId: user.email,
      details: `Admin ${actor.name} began impersonation session to inspect ${user.email}'s journal and desks`,
      ipAddress: actor.lastLoginIp,
    });
  } else {
    const currentImpersonated = getImpersonatedUser();
    localStorage.removeItem(STORAGE_KEY_IMPERSONATION);
    if (currentImpersonated) {
      logAdminAction({
        adminId: actor.id,
        adminEmail: actor.email,
        adminRole: actor.role,
        action: "user_impersonate_end",
        targetType: "user",
        targetId: currentImpersonated.email,
        details: `Exited impersonation session for ${currentImpersonated.email}`,
        ipAddress: actor.lastLoginIp,
      });
    }
  }
}

export function getImpersonatedUser(): ManagedUser | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_IMPERSONATION);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

// ----------------------------------------------------------------------
// AUDIT LOGGING METHODS
// ----------------------------------------------------------------------

export async function logAdminAction(params: {
  adminId: string;
  adminEmail: string;
  adminRole: AdminRole;
  action: string;
  targetType: "user" | "admin" | "subscription" | "announcement" | "trade" | "security";
  targetId: string;
  details: string;
  ipAddress?: string;
}): Promise<void> {
  const newLog: AdminAuditLog = {
    id: `audit-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
    adminId: params.adminId,
    adminEmail: params.adminEmail,
    adminRole: params.adminRole,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    ipAddress: params.ipAddress || "192.168.1.1",
    timestamp: new Date().toISOString(),
  };

  try {
    // Save to Firestore
    const docRef = doc(db, "admin_audit_logs", newLog.id);
    await setDoc(docRef, newLog);
  } catch (e) {
    console.warn("Could not save audit log to Firestore:", e);
  }

  // Save to localStorage
  try {
    const raw = localStorage.getItem(STORAGE_KEY_AUDIT_LOGS);
    const list: AdminAuditLog[] = raw ? JSON.parse(raw) : INITIAL_AUDIT_LOGS;
    list.unshift(newLog);
    localStorage.setItem(STORAGE_KEY_AUDIT_LOGS, JSON.stringify(list.slice(0, 200)));
  } catch (e) {}
}

export async function getAdminAuditLogs(): Promise<AdminAuditLog[]> {
  try {
    const collRef = collection(db, "admin_audit_logs");
    const q = query(collRef, orderBy("timestamp", "desc"), limit(100));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const items: AdminAuditLog[] = [];
      snap.forEach((d) => items.push({ id: d.id, ...(d.data() as any) }));
      return items;
    }
  } catch (e) {
    console.warn("Using local cache for audit logs:", e);
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_AUDIT_LOGS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}

  localStorage.setItem(STORAGE_KEY_AUDIT_LOGS, JSON.stringify(INITIAL_AUDIT_LOGS));
  return INITIAL_AUDIT_LOGS;
}

// ----------------------------------------------------------------------
// SUPPORT TICKETS METHODS
// ----------------------------------------------------------------------

export async function getSupportTickets(): Promise<SupportTicket[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TICKETS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(INITIAL_TICKETS));
  return INITIAL_TICKETS;
}

export async function saveSupportTickets(tickets: SupportTicket[]): Promise<void> {
  localStorage.setItem(STORAGE_KEY_TICKETS, JSON.stringify(tickets));
}

export async function replyToSupportTicket(
  ticketId: string,
  replyText: string,
  admin: AdminUser,
  newStatus?: "open" | "in_progress" | "resolved" | "closed"
): Promise<SupportTicket | null> {
  const tickets = await getSupportTickets();
  const ticket = tickets.find((t) => t.id === ticketId);
  if (!ticket) return null;

  ticket.messages.push({
    id: `m-${Date.now()}`,
    sender: "admin",
    senderName: `${admin.name} (${admin.role.toUpperCase()})`,
    message: replyText,
    timestamp: new Date().toISOString(),
  });

  if (newStatus) {
    ticket.status = newStatus;
  }
  ticket.updatedAt = new Date().toISOString();

  await saveSupportTickets(tickets);

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    adminRole: admin.role,
    action: "ticket_reply",
    targetType: "user",
    targetId: ticket.userEmail,
    details: `Replied to ticket #${ticket.id} (${ticket.subject}) - Status: ${ticket.status.toUpperCase()}`,
    ipAddress: admin.lastLoginIp,
  });

  return ticket;
}

// ----------------------------------------------------------------------
// SYSTEM ANNOUNCEMENTS
// ----------------------------------------------------------------------

export async function getSystemAnnouncements(): Promise<SystemAnnouncement[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ANNOUNCEMENTS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  localStorage.setItem(STORAGE_KEY_ANNOUNCEMENTS, JSON.stringify(INITIAL_ANNOUNCEMENTS));
  return INITIAL_ANNOUNCEMENTS;
}

export async function saveSystemAnnouncements(announcements: SystemAnnouncement[]): Promise<void> {
  localStorage.setItem(STORAGE_KEY_ANNOUNCEMENTS, JSON.stringify(announcements));
}

export async function createSystemAnnouncement(
  admin: AdminUser,
  data: {
    title: string;
    message: string;
    type: "info" | "warning" | "maintenance" | "success";
    targetPlan: "all" | "free" | "pro" | "institutional";
  }
): Promise<SystemAnnouncement> {
  const announcements = await getSystemAnnouncements();
  const newAnn: SystemAnnouncement = {
    id: `ann-${Date.now().toString(36)}`,
    title: data.title,
    message: data.message,
    type: data.type,
    targetPlan: data.targetPlan,
    active: true,
    createdBy: admin.email,
    createdAt: new Date().toISOString(),
  };

  announcements.unshift(newAnn);
  await saveSystemAnnouncements(announcements);

  await logAdminAction({
    adminId: admin.id,
    adminEmail: admin.email,
    adminRole: admin.role,
    action: "create_announcement",
    targetType: "announcement",
    targetId: newAnn.id,
    details: `Broadcasted announcement: "${newAnn.title}" to target plan: ${newAnn.targetPlan.toUpperCase()}`,
    ipAddress: admin.lastLoginIp,
  });

  return newAnn;
}

// ----------------------------------------------------------------------
// BILLING COUPONS & WEBHOOKS
// ----------------------------------------------------------------------

export async function getCouponCodes(): Promise<CouponCode[]> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_COUPONS);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  localStorage.setItem(STORAGE_KEY_COUPONS, JSON.stringify(INITIAL_COUPONS));
  return INITIAL_COUPONS;
}

export async function saveCouponCodes(coupons: CouponCode[]): Promise<void> {
  localStorage.setItem(STORAGE_KEY_COUPONS, JSON.stringify(coupons));
}

export async function getWebhookLogs(): Promise<WebhookLog[]> {
  return INITIAL_WEBHOOK_LOGS;
}

// ----------------------------------------------------------------------
// SESSIONS & SECURITY COMPLIANCE
// ----------------------------------------------------------------------

export function getActiveSessionsList(): ActiveSession[] {
  return [
    {
      id: "sess-01",
      userId: "user-jesse-pinkman",
      userEmail: "aashishsubedi478@gmail.com",
      role: "super_admin",
      device: "MacBook Pro (M3 Max)",
      browser: "Chrome 122.0.0 (macOS)",
      ipAddress: "192.168.1.1",
      location: "New York, United States",
      startedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      lastActiveAt: new Date().toISOString(),
    },
    {
      id: "sess-02",
      userId: "user-sarah-chen",
      userEmail: "sarah.chen.trades@gmail.com",
      role: "user",
      device: "Windows PC",
      browser: "Firefox 124.0 (Windows 11)",
      ipAddress: "119.234.12.8",
      location: "Singapore",
      startedAt: new Date(Date.now() - 3600000 * 5).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600000 * 1).toISOString(),
    },
    {
      id: "sess-03",
      userId: "user-david-miller",
      userEmail: "dmiller.quant@outlook.com",
      role: "user",
      device: "iPad Pro",
      browser: "Safari 17.2 (iPadOS)",
      ipAddress: "86.14.92.110",
      location: "London, United Kingdom",
      startedAt: new Date(Date.now() - 3600000 * 8).toISOString(),
      lastActiveAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    },
  ];
}

export function getGDPRRequestsList(): GDPRRequest[] {
  return [
    {
      id: "gdpr-01",
      userId: "user-lucas-silva",
      userEmail: "lucas.scalp@yahoo.com",
      type: "export_data",
      status: "completed",
      requestedAt: new Date(Date.now() - 3600000 * 20).toISOString(),
      completedAt: new Date(Date.now() - 3600000 * 18).toISOString(),
      notes: "Full trade history and analytics bundle generated as encrypted ZIP archive.",
    },
    {
      id: "gdpr-02",
      userId: "user-viktor-kozlov",
      userEmail: "v.kozlov.exploits@tempmail.ninja",
      type: "delete_account",
      status: "pending",
      requestedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
      notes: "Account is currently under investigation for API abuse before final purge.",
    },
  ];
}
