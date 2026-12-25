export type AdminRole = "super_admin" | "admin" | "support";

export type AdminUserStatus = "active" | "suspended";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  status: AdminUserStatus;
  mfaEnabled: boolean;
  avatar?: string;
  lastLoginAt: string;
  lastLoginIp: string;
  createdBy: string;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  adminId: string;
  adminEmail: string;
  adminRole: AdminRole;
  action: string;
  targetType: "user" | "admin" | "subscription" | "announcement" | "trade" | "security";
  targetId: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export type UserPlan = "free" | "pro" | "institutional";
export type UserStatus = "active" | "suspended" | "banned";

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  plan: UserPlan;
  status: UserStatus;
  country: string;
  tradingStyle: string;
  experienceYears: number;
  fundedCapitalTotal: number;
  accountsCount: number;
  tradesCount: number;
  streakDays: number;
  createdAt: string;
  lastActiveAt: string;
  lastLoginIp: string;
  suspensionReason?: string;
}

export type TicketPriority = "low" | "medium" | "high" | "urgent";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export interface TicketMessage {
  id: string;
  sender: "user" | "admin";
  senderName: string;
  message: string;
  timestamp: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  subject: string;
  category: "Billing" | "Sync / Broker" | "Trade Logging" | "Bug" | "Feature Request";
  priority: TicketPriority;
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export type AnnouncementType = "info" | "warning" | "maintenance" | "success";

export interface SystemAnnouncement {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  targetPlan: "all" | "free" | "pro" | "institutional";
  active: boolean;
  createdBy: string;
  createdAt: string;
  expiresAt?: string;
}

export interface CouponCode {
  id: string;
  code: string;
  discountPercent: number;
  plan: "all" | "pro" | "institutional";
  maxUses: number;
  timesUsed: number;
  active: boolean;
  expiresAt: string;
}

export interface WebhookLog {
  id: string;
  event: string;
  gateway: "Stripe" | "Razorpay" | "PayPal";
  status: "success" | "failed" | "pending";
  amount: number;
  currency: string;
  customerEmail: string;
  timestamp: string;
  payloadSummary: string;
}

export interface ActiveSession {
  id: string;
  userId: string;
  userEmail: string;
  role: "user" | AdminRole;
  device: string;
  browser: string;
  ipAddress: string;
  location: string;
  startedAt: string;
  lastActiveAt: string;
}

export interface GDPRRequest {
  id: string;
  userId: string;
  userEmail: string;
  type: "export_data" | "delete_account";
  status: "pending" | "processing" | "completed";
  requestedAt: string;
  completedAt?: string;
  notes?: string;
}
