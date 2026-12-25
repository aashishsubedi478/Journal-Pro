import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  OAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
  Auth,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Firestore,
  writeBatch,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { PropAccount, PropInvestment, Strategy, Trade, TraderProfile, AuthUser } from "../types";
import { DEFAULT_DEMO_PROFILE } from "./api";

// Initialize Firebase App
const app: FirebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth
export const auth: Auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
export const facebookProvider = new FacebookAuthProvider();
export const appleProvider = new OAuthProvider("apple.com");

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  fbSignOut,
  onAuthStateChanged,
};

// Initialize Firestore with custom Database ID
export const db: Firestore = getFirestore(
  app,
  firebaseConfig.firestoreDatabaseId || "(default)"
);

// ----------------------------------------------------
// FIRESTORE ERROR HANDLING & CONNECTION TESTING
// ----------------------------------------------------
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  return errInfo;
}

// Test Connection on module load
export async function testConnection() {
  try {
    const testDoc = doc(db, "test", "connection");
    await getDocFromServer(testDoc);
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("Firestore client is offline. Please check your Firebase configuration.");
    }
  }
}
testConnection();

// ----------------------------------------------------
// UTILITIES
// ----------------------------------------------------
/**
 * Recursively removes undefined fields from an object to satisfy Firestore restrictions
 */
export function cleanFirestoreData<T extends Record<string, any>>(obj: T): T {
  const cleaned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value === undefined) {
      continue;
    }
    if (value !== null && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
      cleaned[key] = cleanFirestoreData(value);
    } else {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

// ----------------------------------------------------
// DEFAULT SEED DATA FOR NEW TRADERS
// ----------------------------------------------------
export const DEFAULT_STARTER_ACCOUNTS: Omit<PropAccount, "id">[] = [
  {
    name: "Apex 50K Evaluation #1",
    propFirm: "Apex Trader Funding",
    accountType: "evaluation",
    accountNumber: "APEX-50K-8819",
    initialBalance: 50000,
    currentBalance: 51850,
    dailyLossLimitPercent: 2.0,
    maxDrawdownPercent: 5.0,
    riskPerTradePercent: 0.75,
    profitTarget: 3000,
    status: "active",
    currency: "USD",
    createdAt: new Date().toISOString(),
  },
  {
    name: "FTMO 100K Funded Master",
    propFirm: "FTMO",
    accountType: "funded",
    accountNumber: "FTMO-100K-9042",
    initialBalance: 100000,
    currentBalance: 104250,
    dailyLossLimitPercent: 5.0,
    maxDrawdownPercent: 10.0,
    riskPerTradePercent: 1.0,
    status: "active",
    currency: "USD",
    createdAt: new Date().toISOString(),
  },
  {
    name: "Topstep 50K Express Funded",
    propFirm: "Topstep",
    accountType: "funded",
    accountNumber: "TS-50K-3301",
    initialBalance: 50000,
    currentBalance: 52400,
    dailyLossLimitPercent: 2.0,
    maxDrawdownPercent: 4.0,
    riskPerTradePercent: 0.5,
    status: "active",
    currency: "USD",
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_STARTER_STRATEGIES: Omit<Strategy, "id">[] = [
  {
    name: "ICT Silver Bullet (10:00 AM NY)",
    description: "Time-based liquidity purge + FVG market structure displacement into opposite liquidity pool.",
    category: "ICT / Price Action",
    winRateTarget: 70,
    defaultRiskReward: 2.5,
    rulesChecklist: [
      "Wait for 10:00 - 11:00 AM NY Killzone window",
      "Confirm Asian/London High or Low swept",
      "Displacement leaving clean 5m/1m Fair Value Gap",
      "Enter at FVG 50% equilibrium with stop at swing extreme",
      "Target opposing BSL / SSL or 2R minimum",
    ],
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    name: "Judas Swing Reversal (London Open)",
    description: "False expansion against daily bias at 02:00-03:00 AM NY followed by sharp institutional reversal.",
    category: "ICT / London Open",
    winRateTarget: 65,
    defaultRiskReward: 3.0,
    rulesChecklist: [
      "Identify Higher Timeframe (4H/Daily) directional bias",
      "Wait for London false move against higher timeframe trend",
      "Displacement break of market structure (BOS)",
      "Target external liquidity or New York session continuation",
    ],
    active: true,
    createdAt: new Date().toISOString(),
  },
  {
    name: "Opening Range Breakout (ORB)",
    description: "Initial 15m session boundary breakout with volume confirmation and fast momentum target.",
    category: "Momentum / Breakout",
    winRateTarget: 58,
    defaultRiskReward: 2.0,
    rulesChecklist: [
      "Mark 09:30 - 09:45 AM NY high and low strictly",
      "Wait for candle close outside range with elevated volume",
      "Enter on first 1m pullback to ORB boundary",
      "Stop loss set inside the opening range",
    ],
    active: true,
    createdAt: new Date().toISOString(),
  },
];

// ----------------------------------------------------
// FIRESTORE SYNC & CRUD METHODS
// ----------------------------------------------------

// ----------------------------------------------------
// LEGACY OWNER DATA DISCOVERY & MIGRATION
// ----------------------------------------------------
export interface LegacyMigrationResult {
  migratedAccounts: number;
  migratedStrategies: number;
  migratedTrades: number;
  migratedInvestments: number;
  cleanedStarterDocs: number;
  mergedProfile: boolean;
  foundLegacyUserIds: string[];
}

const STARTER_ACCOUNT_NUMBERS = new Set(["APEX-50K-8819", "FTMO-100K-9042", "TS-50K-3301"]);
const STARTER_STRATEGY_NAMES = new Set([
  "ICT Silver Bullet (10:00 AM NY)",
  "Judas Swing Reversal (London Open)",
  "Opening Range Breakout (ORB)",
]);
const OWNER_EMAIL = "aashishsubedi478@gmail.com";
const KNOWN_OWNER_LEGACY_IDS = [
  "trader_aashishsubedi478_gmail_com",
  "user_aashishsubedi478_gmail_com",
  "google_aashishsubedi478_gmail_com",
  "apple_aashishsubedi478_gmail_com",
  "facebook_aashishsubedi478_gmail_com",
  "user-jesse-pinkman",
  "aashishsubedi478_gmail_com",
  "aashishsubedi478@gmail.com",
];

function isValidFirestoreDocId(id: string): boolean {
  return /^[a-zA-Z0-9_\-]+$/.test(id) && id.length > 0 && id.length <= 128;
}

function isStarterAccountDoc(data: Record<string, any>): boolean {
  return STARTER_ACCOUNT_NUMBERS.has(String(data.accountNumber || ""));
}

function isDemoStarterTradeDoc(data: Record<string, any>, docId: string): boolean {
  const tags = Array.isArray(data.tags) ? data.tags : [];
  return (
    tags.includes("Demo-Trade") ||
    tags.includes("Demo") ||
    String(data.mentalStateNotes || "").includes("#DemoTrade") ||
    docId.startsWith("demo-")
  );
}

function sanitizeAccountForUid(
  data: Record<string, any>,
  accountId: string,
  targetUid: string
): Record<string, any> {
  const validAccountTypes = ["evaluation", "funded", "personal", "backtesting"];
  const validStatuses = ["active", "passed", "breached", "paused"];
  const rawType = String(data.accountType || "evaluation").toLowerCase();
  const rawStatus = String(data.status || "active").toLowerCase();
  const initBal =
    data.initialBalance != null && Number.isFinite(Number(data.initialBalance))
      ? Math.max(0, Math.min(100000000, Number(data.initialBalance)))
      : 50000;
  const curBal =
    data.currentBalance != null && Number.isFinite(Number(data.currentBalance))
      ? Math.max(-10000000, Math.min(100000000, Number(data.currentBalance)))
      : initBal;

  const obj: Record<string, any> = {
    id: accountId,
    userId: targetUid,
    name: String(data.name || "Prop Desk").trim().slice(0, 120) || "Prop Desk",
    propFirm: String(data.propFirm || "Prop Firm").trim().slice(0, 120) || "Prop Firm",
    accountType: validAccountTypes.includes(rawType) ? rawType : "evaluation",
    accountNumber: String(data.accountNumber || `ACC-${accountId.slice(0, 6)}`).slice(0, 64),
    initialBalance: initBal,
    currentBalance: curBal,
    dailyLossLimitPercent: Math.max(0, Math.min(100, Number(data.dailyLossLimitPercent) || 2.0)),
    maxDrawdownPercent: Math.max(0, Math.min(100, Number(data.maxDrawdownPercent) || 5.0)),
    riskPerTradePercent: Math.max(0, Math.min(100, Number(data.riskPerTradePercent) || 1.0)),
    status: validStatuses.includes(rawStatus) ? rawStatus : "active",
    currency: String(data.currency || "USD").slice(0, 12),
    createdAt: String(data.createdAt || new Date().toISOString()).slice(0, 64),
    updatedAt: new Date().toISOString(),
  };
  if (data.profitTarget != null && Number.isFinite(Number(data.profitTarget))) {
    obj.profitTarget = Math.max(0, Math.min(100000000, Number(data.profitTarget)));
  }
  if (typeof data.isBacktest === "boolean") {
    obj.isBacktest = data.isBacktest;
  }
  return cleanFirestoreData(obj);
}

function sanitizeStrategyForUid(
  data: Record<string, any>,
  strategyId: string,
  targetUid: string
): Record<string, any> {
  const rules = Array.isArray(data.rulesChecklist)
    ? data.rulesChecklist.filter((r) => typeof r === "string").map((r) => r.slice(0, 300)).slice(0, 50)
    : [];
  return cleanFirestoreData({
    id: strategyId,
    userId: targetUid,
    name: String(data.name || "Playbook Setup").trim().slice(0, 120) || "Playbook Setup",
    description: String(data.description || "").slice(0, 2000),
    category: String(data.category || "Price Action").slice(0, 80),
    winRateTarget: Math.max(0, Math.min(100, Number(data.winRateTarget) || 60)),
    defaultRiskReward: Math.max(0, Math.min(1000, Number(data.defaultRiskReward) || 2.0)),
    rulesChecklist: rules,
    active: data.active !== false,
    createdAt: String(data.createdAt || new Date().toISOString()).slice(0, 64),
    updatedAt: new Date().toISOString(),
  });
}

function sanitizeTradeForUid(
  data: Record<string, any>,
  tradeId: string,
  targetUid: string,
  accountIdMap: Record<string, string>,
  strategyIdMap: Record<string, string>
): Record<string, any> {
  const rawDir = String(data.direction || "LONG").toUpperCase();
  const direction = rawDir.includes("SHORT") || rawDir.includes("SELL") ? "SHORT" : "LONG";

  const rawAsset = String(data.assetClass || "futures").toLowerCase();
  const assetClass =
    rawAsset === "index"
      ? "indices"
      : rawAsset === "fx"
      ? "forex"
      : ["futures", "forex", "crypto", "stocks", "indices"].includes(rawAsset)
      ? rawAsset
      : "futures";

  const rawSession = String(data.session || "NY AM");
  const session = ["London", "NY AM", "NY PM", "Asia", "Pre-Market"].includes(rawSession)
    ? rawSession
    : rawSession.toLowerCase().includes("london")
    ? "London"
    : rawSession.toLowerCase().includes("asia") || rawSession.toLowerCase().includes("tokyo")
    ? "Asia"
    : rawSession.toLowerCase().includes("pm")
    ? "NY PM"
    : rawSession.toLowerCase().includes("pre")
    ? "Pre-Market"
    : "NY AM";

  const sanitizeStrList = (val: unknown, maxItems: number, maxLen: number): string[] =>
    Array.isArray(val)
      ? val
          .filter((x): x is string => typeof x === "string" && x.length > 0)
          .map((x) => x.slice(0, maxLen))
          .slice(0, maxItems)
      : [];

  const screenshots = Array.isArray(data.screenshots)
    ? data.screenshots
        .filter((s) => s && typeof s === "object" && typeof s.url === "string" && s.url.length > 0 && s.url.length <= 500000)
        .slice(0, 20)
        .map((s, idx) => ({
          id: String(s.id || `sc-${idx}`).slice(0, 64),
          type: ["entry", "in_trade", "exit", "other"].includes(s.type) ? s.type : "entry",
          url: String(s.url),
          ...(typeof s.caption === "string" ? { caption: s.caption.slice(0, 300) } : {}),
        }))
    : [];

  const origAccountId = String(data.accountId || "").slice(0, 128);
  const mappedAccountId = accountIdMap[origAccountId] || origAccountId;
  const origStratId = String(data.strategyId || "").slice(0, 128);
  const mappedStratId = strategyIdMap[origStratId] || origStratId;

  const clampRating = (v: unknown) => Math.min(5, Math.max(1, Math.round(Number(v) || 4)));

  const obj: Record<string, any> = {
    id: tradeId,
    userId: targetUid,
    accountId: mappedAccountId,
    symbol: String(data.symbol || "NQ").trim().slice(0, 32) || "NQ",
    direction,
    assetClass,
    session,
    date: String(data.date || new Date().toISOString().split("T")[0]).slice(0, 32),
    entryTime: String(data.entryTime || "09:30").slice(0, 32),
    exitTime: String(data.exitTime || "10:15").slice(0, 32),
    timeframe: String(data.timeframe || "5m").slice(0, 16),
    contractsOrLots: Number.isFinite(Number(data.contractsOrLots)) ? Number(data.contractsOrLots) : 1,
    entryPrice: Number.isFinite(Number(data.entryPrice)) ? Number(data.entryPrice) : 0,
    exitPrice: Number.isFinite(Number(data.exitPrice)) ? Number(data.exitPrice) : 0,
    stopLoss: Number.isFinite(Number(data.stopLoss)) ? Number(data.stopLoss) : 0,
    takeProfit: Number.isFinite(Number(data.takeProfit)) ? Number(data.takeProfit) : 0,
    pnl: Number.isFinite(Number(data.pnl)) ? Number(data.pnl) : 0,
    pnlPercentage: Number.isFinite(Number(data.pnlPercentage)) ? Number(data.pnlPercentage) : 0,
    rMultiple: Number.isFinite(Number(data.rMultiple)) ? Number(data.rMultiple) : 0,
    commission: Number.isFinite(Number(data.commission)) ? Number(data.commission) : 0,
    riskedAmount: Number.isFinite(Number(data.riskedAmount)) ? Number(data.riskedAmount) : 0,
    strategyId: mappedStratId,
    strategyName: String(data.strategyName || "").slice(0, 160),
    confluences: sanitizeStrList(data.confluences, 50, 150),
    marketCondition: String(data.marketCondition || "trending").slice(0, 40),
    preConfidence: clampRating(data.preConfidence),
    emotionalState: sanitizeStrList(data.emotionalState, 30, 80),
    mentalStateNotes: String(data.mentalStateNotes || "").slice(0, 3000),
    entryQuality: clampRating(data.entryQuality),
    exitQuality: clampRating(data.exitQuality),
    planFollowed: data.planFollowed !== false,
    whatWentWell: String(data.whatWentWell || "").slice(0, 3000),
    whatToImprove: String(data.whatToImprove || "").slice(0, 3000),
    lessonsLearned: String(data.lessonsLearned || "").slice(0, 3000),
    screenshots,
    tags: sanitizeStrList(data.tags, 30, 64),
    createdAt: String(data.createdAt || new Date().toISOString()).slice(0, 64),
    updatedAt: new Date().toISOString(),
  };

  if (typeof data.isBacktest === "boolean") obj.isBacktest = data.isBacktest;
  if (typeof data.isCopyTrade === "boolean") obj.isCopyTrade = data.isCopyTrade;
  if (typeof data.copyTradeGroupId === "string") obj.copyTradeGroupId = data.copyTradeGroupId.slice(0, 128);
  if (data.copiedAccountsCount != null && Number.isFinite(Number(data.copiedAccountsCount))) {
    obj.copiedAccountsCount = Number(data.copiedAccountsCount);
  }
  if (typeof data.isNoTradeDay === "boolean") obj.isNoTradeDay = data.isNoTradeDay;
  if (data.entryType === "trade" || data.entryType === "no_trade") obj.entryType = data.entryType;
  if (typeof data.noTradeReason === "string") obj.noTradeReason = data.noTradeReason.slice(0, 500);

  return cleanFirestoreData(obj);
}

/**
 * Discovers and migrates historical Firestore journals, accounts, strategies, investments,
 * and profile details saved under legacy non-Firebase IDs or previous UIDs belonging to the verified owner.
 * Preserves existing records non-destructively and only cleans auto-seeded starter demo docs if real data was restored.
 */
export async function migrateLegacyOwnerFirestoreData(
  currentUid: string,
  email: string,
  name: string,
  avatar: string,
  forceRescan = false
): Promise<LegacyMigrationResult> {
  const emptyResult: LegacyMigrationResult = {
    migratedAccounts: 0,
    migratedStrategies: 0,
    migratedTrades: 0,
    migratedInvestments: 0,
    cleanedStarterDocs: 0,
    mergedProfile: false,
    foundLegacyUserIds: [],
  };

  const cleanEmail = (email || "").trim().toLowerCase();
  if (
    cleanEmail !== OWNER_EMAIL ||
    !auth.currentUser ||
    auth.currentUser.uid !== currentUid ||
    !auth.currentUser.emailVerified ||
    auth.currentUser.email?.toLowerCase() !== OWNER_EMAIL
  ) {
    return emptyResult;
  }

  const localFlagKey = `proptrade_legacy_migrated_v3_${currentUid}`;
  if (!forceRescan && localStorage.getItem(localFlagKey) === "done") {
    return emptyResult;
  }

  try {
    // 1. Inspect /users docs to find all userIds matching owner's Gmail vs other real users
    const usersSnap = await getDocs(query(collection(db, "users"), limit(200)));
    const matchedOwnerIds = new Set<string>(KNOWN_OWNER_LEGACY_IDS);
    const otherRealUserIds = new Set<string>();
    let richestLegacyProfile: Record<string, any> | null = null;
    let currentUserDocExists = false;
    let currentUserDocData: Record<string, any> | null = null;

    usersSnap.forEach((docSnap) => {
      const data = docSnap.data() || {};
      if (docSnap.id === currentUid) {
        currentUserDocExists = true;
        currentUserDocData = data;
        return;
      }

      const docEmail = String(data.email || "").trim().toLowerCase();
      const docName = String(data.name || "").trim();
      const idLower = docSnap.id.toLowerCase();

      const belongsToOwner =
        docEmail === OWNER_EMAIL ||
        idLower.includes("aashishsubedi478") ||
        docSnap.id === "user-jesse-pinkman" ||
        docName === "Jesse Pinkman" ||
        KNOWN_OWNER_LEGACY_IDS.includes(docSnap.id);

      if (belongsToOwner) {
        matchedOwnerIds.add(docSnap.id);
        if (
          !richestLegacyProfile ||
          String(data.bio || "").length > String(richestLegacyProfile.bio || "").length
        ) {
          richestLegacyProfile = data;
        }
      } else if (docEmail && docEmail !== "alex.vance@fundedtrader.pro") {
        otherRealUserIds.add(docSnap.id);
      }
    });

    const isLegacyOwnerUserId = (docUserId: string): boolean => {
      if (!docUserId || docUserId === currentUid) return false;
      if (otherRealUserIds.has(docUserId)) return false;
      if (matchedOwnerIds.has(docUserId)) return true;
      const lower = docUserId.toLowerCase();
      return (
        lower.includes("aashish") ||
        lower.startsWith("user_") ||
        lower.startsWith("trader_") ||
        lower.startsWith("google_") ||
        lower.startsWith("apple_") ||
        lower.startsWith("fb_") ||
        lower.startsWith("facebook_")
      );
    };

    // 2. Scan accounts, strategies, trades, and prop_investments for legacy owner records
    const [accSnap, stratSnap, tradeSnap, invSnap] = await Promise.all([
      getDocs(query(collection(db, "accounts"), limit(500))),
      getDocs(query(collection(db, "strategies"), limit(500))),
      getDocs(query(collection(db, "trades"), limit(1000))),
      getDocs(query(collection(db, "prop_investments"), limit(500))),
    ]);

    const currentAccounts: { id: string; data: Record<string, any> }[] = [];
    const legacyAccounts: { id: string; data: Record<string, any> }[] = [];
    accSnap.forEach((d) => {
      const data = d.data() || {};
      const uid = String(data.userId || "");
      if (uid === currentUid) {
        currentAccounts.push({ id: d.id, data });
      } else if (
        !otherRealUserIds.has(uid) &&
        (isLegacyOwnerUserId(uid) || !uid || !isStarterAccountDoc(data))
      ) {
        legacyAccounts.push({ id: d.id, data });
        if (uid) matchedOwnerIds.add(uid);
      }
    });

    const currentStrategies: { id: string; data: Record<string, any> }[] = [];
    const legacyStrategies: { id: string; data: Record<string, any> }[] = [];
    stratSnap.forEach((d) => {
      const data = d.data() || {};
      const uid = String(data.userId || "");
      if (uid === currentUid) {
        currentStrategies.push({ id: d.id, data });
      } else if (
        !otherRealUserIds.has(uid) &&
        (isLegacyOwnerUserId(uid) || !STARTER_STRATEGY_NAMES.has(String(data.name || "").trim()))
      ) {
        legacyStrategies.push({ id: d.id, data });
        if (uid) matchedOwnerIds.add(uid);
      }
    });

    const currentTrades: { id: string; data: Record<string, any> }[] = [];
    const legacyTrades: { id: string; data: Record<string, any> }[] = [];
    tradeSnap.forEach((d) => {
      const data = d.data() || {};
      const uid = String(data.userId || "");
      if (uid === currentUid) {
        currentTrades.push({ id: d.id, data });
      } else if (
        !otherRealUserIds.has(uid) &&
        (isLegacyOwnerUserId(uid) || !isDemoStarterTradeDoc(data, d.id))
      ) {
        legacyTrades.push({ id: d.id, data });
        if (uid) matchedOwnerIds.add(uid);
      }
    });

    const legacyInvestments: { id: string; data: Record<string, any> }[] = [];
    invSnap.forEach((d) => {
      const data = d.data() || {};
      const uid = String(data.userId || "");
      if (uid !== currentUid && !otherRealUserIds.has(uid)) {
        legacyInvestments.push({ id: d.id, data });
        if (uid) matchedOwnerIds.add(uid);
      }
    });

    // Determine whether legacy data actually contains real accounts/trades (beyond untouched starter seeds)
    const hasRealLegacyAccounts = legacyAccounts.some((a) => !isStarterAccountDoc(a.data));
    const hasRealLegacyTrades = legacyTrades.some((t) => !isDemoStarterTradeDoc(t.data, t.id));
    const hasAnyLegacyPayload =
      legacyAccounts.length > 0 ||
      legacyTrades.length > 0 ||
      legacyStrategies.length > 0 ||
      legacyInvestments.length > 0;

    // Helper to execute migration writes in parallel chunks
    const runChunked = async <T,>(items: T[], fn: (item: T) => Promise<void>, chunkSize = 15) => {
      for (let i = 0; i < items.length; i += chunkSize) {
        await Promise.all(items.slice(i, i + chunkSize).map(fn));
      }
    };

    // 3. Migrate Accounts (preserve doc ID whenever valid so trade.accountId references remain linked)
    const accountIdMap: Record<string, string> = {};
    let migratedAccounts = 0;
    const accsToMigrate = legacyAccounts.filter(
      (item) => !(!hasRealLegacyAccounts && currentAccounts.length > 0 && isStarterAccountDoc(item.data))
    );
    await runChunked(accsToMigrate, async (item) => {
      const targetId = isValidFirestoreDocId(item.id) ? item.id : doc(collection(db, "accounts")).id;
      accountIdMap[item.id] = targetId;
      try {
        await setDoc(doc(db, "accounts", targetId), sanitizeAccountForUid(item.data, targetId, currentUid));
        migratedAccounts++;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `accounts/${targetId}`);
      }
    });

    // 4. Migrate Strategies
    const existingStratNames = new Set(currentStrategies.map((s) => String(s.data.name || "").trim()));
    const strategyIdMap: Record<string, string> = {};
    let migratedStrategies = 0;
    const stratsToMigrate: { id: string; data: Record<string, any> }[] = [];
    for (const item of legacyStrategies) {
      const stratName = String(item.data.name || "").trim();
      if (STARTER_STRATEGY_NAMES.has(stratName) && existingStratNames.has(stratName)) {
        const matchingCur = currentStrategies.find((s) => String(s.data.name || "").trim() === stratName);
        if (matchingCur) strategyIdMap[item.id] = matchingCur.id;
        continue;
      }
      stratsToMigrate.push(item);
    }
    await runChunked(stratsToMigrate, async (item) => {
      const targetId = isValidFirestoreDocId(item.id) ? item.id : doc(collection(db, "strategies")).id;
      strategyIdMap[item.id] = targetId;
      try {
        await setDoc(doc(db, "strategies", targetId), sanitizeStrategyForUid(item.data, targetId, currentUid));
        migratedStrategies++;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `strategies/${targetId}`);
      }
    });

    // 5. Migrate Trades
    let migratedTrades = 0;
    const tradesToMigrate = legacyTrades.filter(
      (item) => !(!hasRealLegacyTrades && currentTrades.length > 0 && isDemoStarterTradeDoc(item.data, item.id))
    );
    await runChunked(tradesToMigrate, async (item) => {
      const targetId = isValidFirestoreDocId(item.id) ? item.id : doc(collection(db, "trades")).id;
      try {
        await setDoc(
          doc(db, "trades", targetId),
          sanitizeTradeForUid(item.data, targetId, currentUid, accountIdMap, strategyIdMap)
        );
        migratedTrades++;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `trades/${targetId}`);
      }
    });

    // 6. Migrate Prop Investments from Firestore + any localStorage fallback investments
    let migratedInvestments = 0;
    for (const item of legacyInvestments) {
      const targetId = isValidFirestoreDocId(item.id) ? item.id : doc(collection(db, "prop_investments")).id;
      try {
        await setDoc(
          doc(db, "prop_investments", targetId),
          cleanFirestoreData({
            id: targetId,
            userId: currentUid,
            name: String(item.data.name || "Prop Firm Account").trim().slice(0, 120) || "Prop Firm Account",
            accountPrice: Math.max(0, Math.min(10000000, Number(item.data.accountPrice) || 0)),
            accountSize: Math.max(0, Math.min(100000000, Number(item.data.accountSize) || 0)),
            payoutTotal: Math.max(0, Math.min(100000000, Number(item.data.payoutTotal) || 0)),
            passed: Boolean(item.data.passed),
            breached: Boolean(item.data.breached),
            ...(typeof item.data.certificateUrl === "string"
              ? { certificateUrl: item.data.certificateUrl.slice(0, 350000) }
              : {}),
            ...(typeof item.data.certificateName === "string"
              ? { certificateName: item.data.certificateName.slice(0, 140) }
              : {}),
            ...(typeof item.data.purchaseDate === "string"
              ? { purchaseDate: item.data.purchaseDate.slice(0, 32) }
              : {}),
            ...(typeof item.data.notes === "string" ? { notes: item.data.notes.slice(0, 500) } : {}),
            createdAt: String(item.data.createdAt || new Date().toISOString()).slice(0, 64),
            updatedAt: new Date().toISOString(),
          })
        );
        migratedInvestments++;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `prop_investments/${targetId}`);
      }
    }

    // Also recover any legacy investments saved in browser localStorage under trader_/user_ keys
    for (const legId of Array.from(matchedOwnerIds)) {
      try {
        const raw = localStorage.getItem(`proptrade_investments_${legId}`);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) continue;
        for (const inv of parsed) {
          if (!inv || typeof inv !== "object") continue;
          const targetId = isValidFirestoreDocId(String(inv.id || ""))
            ? String(inv.id)
            : doc(collection(db, "prop_investments")).id;
          await setDoc(
            doc(db, "prop_investments", targetId),
            cleanFirestoreData({
              id: targetId,
              userId: currentUid,
              name: String(inv.name || "Prop Firm Account").trim().slice(0, 120) || "Prop Firm Account",
              accountPrice: Math.max(0, Math.min(10000000, Number(inv.accountPrice) || 0)),
              accountSize: Math.max(0, Math.min(100000000, Number(inv.accountSize) || 0)),
              payoutTotal: Math.max(0, Math.min(100000000, Number(inv.payoutTotal) || 0)),
              passed: Boolean(inv.passed),
              breached: Boolean(inv.breached),
              ...(typeof inv.certificateUrl === "string"
                ? { certificateUrl: inv.certificateUrl.slice(0, 350000) }
                : {}),
              ...(typeof inv.certificateName === "string"
                ? { certificateName: inv.certificateName.slice(0, 140) }
                : {}),
              ...(typeof inv.purchaseDate === "string" ? { purchaseDate: inv.purchaseDate.slice(0, 32) } : {}),
              ...(typeof inv.notes === "string" ? { notes: inv.notes.slice(0, 500) } : {}),
              createdAt: String(inv.createdAt || new Date().toISOString()).slice(0, 64),
              updatedAt: new Date().toISOString(),
            })
          );
          migratedInvestments++;
        }
        localStorage.removeItem(`proptrade_investments_${legId}`);
      } catch {}
    }

    // 7. If real legacy accounts or trades were restored, clean untouched auto-seeded demo docs from currentUid
    let cleanedStarterDocs = 0;
    if (migratedAccounts > 0 || migratedTrades > 0) {
      const migratedTradeAccountIds = new Set(
        legacyTrades.map((t) => accountIdMap[String(t.data.accountId || "")] || String(t.data.accountId || ""))
      );
      const nonDemoCurrentTrades = currentTrades.filter((t) => !isDemoStarterTradeDoc(t.data, t.id));
      const usedCurrentAccIds = new Set([
        ...nonDemoCurrentTrades.map((t) => String(t.data.accountId || "")),
        ...Array.from(migratedTradeAccountIds),
      ]);

      for (const curTrade of currentTrades) {
        if (isDemoStarterTradeDoc(curTrade.data, curTrade.id)) {
          try {
            await deleteDoc(doc(db, "trades", curTrade.id));
            cleanedStarterDocs++;
          } catch {}
        }
      }

      if (migratedAccounts > 0) {
        for (const curAcc of currentAccounts) {
          if (isStarterAccountDoc(curAcc.data) && !usedCurrentAccIds.has(curAcc.id)) {
            try {
              await deleteDoc(doc(db, "accounts", curAcc.id));
              cleanedStarterDocs++;
            } catch {}
          }
        }
      }
    }

    // 8. Merge legacy user profile details onto users/{currentUid} & mark seeded if data restored
    let mergedProfile = false;
    if (richestLegacyProfile || hasAnyLegacyPayload || !currentUserDocExists) {
      const safeGoogleName = (name || cleanEmail.split("@")[0] || "Trader").trim().slice(0, 120);
      const legName = String(richestLegacyProfile?.name || "").trim();
      const useLegacyName =
        legName &&
        legName !== "Alex Vance" &&
        legName !== "Jesse Pinkman" &&
        (!currentUserDocData?.name || currentUserDocData.name === "Alex Vance" || currentUserDocData.name === "Jesse Pinkman");

      const profilePayload: Record<string, any> = {
        name: (useLegacyName ? legName : currentUserDocData?.name || safeGoogleName).slice(0, 120),
        handle: String(
          richestLegacyProfile?.handle && richestLegacyProfile.handle !== "@vance_prop_trader"
            ? richestLegacyProfile.handle
            : currentUserDocData?.handle || `@${safeGoogleName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`
        ).slice(0, 120),
        avatar: String(
          avatar || richestLegacyProfile?.avatar || currentUserDocData?.avatar || DEFAULT_DEMO_PROFILE.avatar
        ).slice(0, 350000),
        bio: String(
          richestLegacyProfile?.bio ||
            currentUserDocData?.bio ||
            "Institutional prop firm trader focused on strict risk math & ICT execution."
        ).slice(0, 1000),
        tradingStyle: String(
          richestLegacyProfile?.tradingStyle || currentUserDocData?.tradingStyle || "Intraday Index & FX Scalper"
        ).slice(0, 120),
        experienceYears: Math.max(
          0,
          Math.min(80, Number(richestLegacyProfile?.experienceYears ?? currentUserDocData?.experienceYears ?? 3))
        ),
        primaryAssets: Array.isArray(richestLegacyProfile?.primaryAssets)
          ? richestLegacyProfile.primaryAssets.filter((x: any) => typeof x === "string").slice(0, 30)
          : Array.isArray(currentUserDocData?.primaryAssets)
          ? currentUserDocData.primaryAssets
          : ["NQ (Nasdaq)", "ES (S&P 500)", "XAUUSD (Gold)", "EURUSD"],
        fundedCapitalTotal: Math.max(
          0,
          Math.min(
            1000000000,
            Number(richestLegacyProfile?.fundedCapitalTotal ?? currentUserDocData?.fundedCapitalTotal ?? 200000)
          )
        ),
        streakDays: Math.max(
          0,
          Math.min(36500, Number(richestLegacyProfile?.streakDays ?? currentUserDocData?.streakDays ?? 1))
        ),
        riskPhilosophy: String(
          richestLegacyProfile?.riskPhilosophy ||
            currentUserDocData?.riskPhilosophy ||
            "Capital preservation first. Max 1% risk per trade."
        ).slice(0, 1000),
        email: cleanEmail,
        provider: "google",
        rulesOfEngagement:
          Array.isArray(richestLegacyProfile?.rulesOfEngagement) && richestLegacyProfile.rulesOfEngagement.length > 0
            ? richestLegacyProfile.rulesOfEngagement.filter((x: any) => typeof x === "string").slice(0, 30)
            : Array.isArray(currentUserDocData?.rulesOfEngagement) && currentUserDocData.rulesOfEngagement.length > 0
            ? currentUserDocData.rulesOfEngagement
            : DEFAULT_DEMO_PROFILE.rulesOfEngagement,
        ...(hasAnyLegacyPayload || currentAccounts.length > 0 || currentTrades.length > 0
          ? { hasSeededInitialData: true }
          : {}),
        ...(currentUserDocData?.createdAt
          ? { createdAt: String(currentUserDocData.createdAt).slice(0, 64) }
          : richestLegacyProfile?.createdAt
          ? { createdAt: String(richestLegacyProfile.createdAt).slice(0, 64) }
          : { createdAt: new Date().toISOString() }),
        updatedAt: new Date().toISOString(),
      };

      if (profilePayload.hasSeededInitialData || richestLegacyProfile) {
        await setDoc(doc(db, "users", currentUid), cleanFirestoreData(profilePayload), { merge: true });
        mergedProfile = true;
      }
    }

    localStorage.setItem(localFlagKey, "done");

    return {
      migratedAccounts,
      migratedStrategies,
      migratedTrades,
      migratedInvestments,
      cleanedStarterDocs,
      mergedProfile,
      foundLegacyUserIds: Array.from(matchedOwnerIds),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `migrate/${currentUid}`);
    return emptyResult;
  }
}

/**
 * Seed starter desks and playbook strategies ONCE when user first signs up.
 * If user has already been initialized (hasSeededInitialData: true), never re-seed deleted accounts!
 */
export async function seedNewUserFirestoreData(
  userId: string,
  email: string,
  name: string,
  avatar: string,
  provider: "google" | "facebook" | "apple" | "email" | "demo" = "google"
) {
  try {
    const userDocRef = doc(db, "users", userId);
    const userDocSnap = await getDoc(userDocRef);

    const safeName = (name || (email ? email.split("@")[0] : "") || "Trader").trim();
    const safeEmail = (email || "").trim().toLowerCase();

    // If the user already has a document and has been seeded, ensure their name/email reflect their own account
    if (userDocSnap.exists() && userDocSnap.data()?.hasSeededInitialData) {
      const existingData = userDocSnap.data();
      const needsIdentitySync =
        (safeEmail && existingData?.email !== safeEmail) ||
        (safeName && (!existingData?.name || existingData?.name === "Alex Vance"));
      if (needsIdentitySync) {
        await updateDoc(
          userDocRef,
          cleanFirestoreData({
            ...(safeName ? { name: safeName } : {}),
            ...(safeEmail ? { email: safeEmail } : {}),
            ...(avatar ? { avatar } : {}),
            provider,
            updatedAt: new Date().toISOString(),
          })
        );
      }
      return;
    }

    if (!userDocSnap.exists()) {
      await setDoc(userDocRef, {
        name: safeName,
        handle: `@${safeName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        avatar: avatar || DEFAULT_DEMO_PROFILE.avatar,
        bio: "Institutional prop firm trader focused on strict risk math & ICT execution.",
        tradingStyle: "Intraday Index & FX Scalper",
        experienceYears: 3,
        primaryAssets: ["NQ (Nasdaq)", "ES (S&P 500)", "XAUUSD (Gold)", "EURUSD"],
        fundedCapitalTotal: 200000,
        streakDays: 1,
        riskPhilosophy: "Capital preservation first. Max 1% risk per trade.",
        email: safeEmail,
        provider,
        rulesOfEngagement: DEFAULT_DEMO_PROFILE.rulesOfEngagement,
        hasSeededInitialData: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } else {
      await updateDoc(userDocRef, {
        ...(safeName ? { name: safeName } : {}),
        ...(safeEmail ? { email: safeEmail } : {}),
        ...(avatar ? { avatar } : {}),
        provider,
        hasSeededInitialData: true,
        updatedAt: new Date().toISOString(),
      });
    }

    // Check accounts only on first initialization
    const accQuery = query(collection(db, "accounts"), where("userId", "==", userId), limit(50));
    const accSnap = await getDocs(accQuery);
    const createdAccountIds: string[] = [];
    if (accSnap.empty) {
      for (const acc of DEFAULT_STARTER_ACCOUNTS) {
        const newAccRef = doc(collection(db, "accounts"));
        createdAccountIds.push(newAccRef.id);
        await setDoc(
          newAccRef,
          cleanFirestoreData({
            ...acc,
            id: newAccRef.id,
            userId,
          })
        );
      }
    } else {
      accSnap.forEach((d) => createdAccountIds.push(d.id));
    }

    // Check strategies only on first initialization
    const stratQuery = query(collection(db, "strategies"), where("userId", "==", userId));
    const stratSnap = await getDocs(stratQuery);
    const createdStrategyIds: string[] = [];
    if (stratSnap.empty) {
      for (const strat of DEFAULT_STARTER_STRATEGIES) {
        const newStratRef = doc(collection(db, "strategies"));
        createdStrategyIds.push(newStratRef.id);
        await setDoc(
          newStratRef,
          cleanFirestoreData({
            ...strat,
            id: newStratRef.id,
            userId,
          })
        );
      }
    }

    // Check trades: seed starter demo trades for new user
    const tradeQuery = query(collection(db, "trades"), where("userId", "==", userId));
    const tradeSnap = await getDocs(tradeQuery);
    if (tradeSnap.empty && createdAccountIds.length > 0) {
      const primaryAccId = createdAccountIds[0];
      const secondaryAccId = createdAccountIds[1] || primaryAccId;

      const starterDemoTrades: Omit<Trade, "id">[] = [
        {
          accountId: primaryAccId,
          symbol: "NQ",
          direction: "LONG",
          assetClass: "futures",
          session: "NY AM",
          date: new Date(Date.now() - 86400000 * 2).toISOString().split("T")[0],
          entryTime: "10:04",
          exitTime: "10:38",
          timeframe: "5m",
          contractsOrLots: 2,
          entryPrice: 19840.5,
          exitPrice: 19915.25,
          stopLoss: 19815.0,
          takeProfit: 19920.0,
          pnl: 1495.0,
          pnlPercentage: 2.99,
          rMultiple: 2.93,
          commission: 8.5,
          riskedAmount: 510.0,
          strategyId: createdStrategyIds[0] || "strat-1",
          strategyName: "ICT Silver Bullet (10:00 AM NY)",
          confluences: ["Liquidity Sweep", "Fair Value Gap", "Market Structure Shift", "VWAP Alignment"],
          marketCondition: "trending",
          preConfidence: 5,
          emotionalState: ["Discipline", "Patience"],
          mentalStateNotes: "Clean execution. Waited for 10:00 AM open liquidity grab before entering on 5m FVG retest.",
          entryQuality: 5,
          exitQuality: 4,
          planFollowed: true,
          whatWentWell: "Followed the 10am Silver Bullet model flawlessly without hesitation.",
          whatToImprove: "Could have left 1 runner contract to reach overnight high.",
          lessonsLearned: "Patience during the first 30 mins of NY open always pays off.",
          screenshots: [
            {
              id: "sc-1",
              type: "entry",
              url: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800&auto=format&fit=crop&q=80",
              caption: "5m FVG bounce with clean rejection wick",
            },
          ],
          tags: ["Demo-Trade", "A+ Setup", "Silver Bullet"],
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
        {
          accountId: primaryAccId,
          symbol: "EURUSD",
          direction: "SHORT",
          assetClass: "forex",
          session: "London",
          date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
          entryTime: "03:15",
          exitTime: "04:45",
          timeframe: "15m",
          contractsOrLots: 5.0,
          entryPrice: 1.0892,
          exitPrice: 1.0854,
          stopLoss: 1.0908,
          takeProfit: 1.085,
          pnl: 1900.0,
          pnlPercentage: 1.9,
          rMultiple: 2.37,
          commission: 12.0,
          riskedAmount: 800.0,
          strategyId: createdStrategyIds[1] || "strat-2",
          strategyName: "Judas Swing Reversal (London Open)",
          confluences: ["Asian High Sweep", "Bearish Order Block", "DXY Strength"],
          marketCondition: "reversal",
          preConfidence: 4,
          emotionalState: ["Discipline", "Calm"],
          mentalStateNotes: "Executed perfectly at 3:15 AM London after 18-pip run on Asian highs.",
          entryQuality: 5,
          exitQuality: 5,
          planFollowed: true,
          whatWentWell: "Recognized fake breakout instantly. Placed limit order right at OB origin.",
          whatToImprove: "Nothing, textbook London session setup.",
          lessonsLearned: "Keep monitoring DXY confluence on major forex pairs.",
          screenshots: [],
          tags: ["Demo-Trade", "Forex", "Judas Swing"],
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          accountId: primaryAccId,
          symbol: "NQ",
          direction: "SHORT",
          assetClass: "futures",
          session: "NY PM",
          date: new Date(Date.now() - 86400000).toISOString().split("T")[0],
          entryTime: "14:15",
          exitTime: "14:32",
          timeframe: "1m",
          contractsOrLots: 2,
          entryPrice: 19780.0,
          exitPrice: 19805.0,
          stopLoss: 19805.0,
          takeProfit: 19710.0,
          pnl: -500.0,
          pnlPercentage: -1.0,
          rMultiple: -1.0,
          commission: 8.5,
          riskedAmount: 500.0,
          strategyId: createdStrategyIds[2] || "strat-3",
          strategyName: "Opening Range Breakout (ORB)",
          confluences: ["VWAP Breakdown"],
          marketCondition: "ranging",
          preConfidence: 2,
          emotionalState: ["FOMO", "Impatience"],
          mentalStateNotes: "Felt bored during slow afternoon session and forced a trade that didn't have high volume.",
          entryQuality: 2,
          exitQuality: 3,
          planFollowed: false,
          whatWentWell: "Respected stop loss immediately without moving it.",
          whatToImprove: "DO NOT trade NY PM unless there is fresh Fed/catalyst news.",
          lessonsLearned: "Overtrading during afternoon consolidation destroys morning gains.",
          screenshots: [],
          tags: ["Demo-Trade", "Rule-Breach", "FOMO"],
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          accountId: secondaryAccId,
          symbol: "ES",
          direction: "LONG",
          assetClass: "futures",
          session: "NY AM",
          date: new Date().toISOString().split("T")[0],
          entryTime: "09:42",
          exitTime: "10:15",
          timeframe: "5m",
          contractsOrLots: 3,
          entryPrice: 5540.25,
          exitPrice: 5555.0,
          stopLoss: 5533.75,
          takeProfit: 5556.0,
          pnl: 2212.5,
          pnlPercentage: 2.21,
          rMultiple: 2.27,
          commission: 12.75,
          riskedAmount: 975.0,
          strategyId: createdStrategyIds[0] || "strat-1",
          strategyName: "ICT Silver Bullet (10:00 AM NY)",
          confluences: ["S&P Relative Strength", "Opening Range Sweep", "5m FVG"],
          marketCondition: "trending",
          preConfidence: 5,
          emotionalState: ["Discipline", "Focus"],
          mentalStateNotes: "ES showed massive relative strength versus NQ at 9:40 AM.",
          entryQuality: 5,
          exitQuality: 4,
          planFollowed: true,
          whatWentWell: "Identified index divergence quickly and executed cleanly.",
          whatToImprove: "Scale out instead of all out at once.",
          lessonsLearned: "Correlated index divergence gives the highest conviction entries.",
          screenshots: [],
          tags: ["Demo-Trade", "Topstep", "ES-Futures"],
          createdAt: new Date().toISOString(),
        },
      ];

      for (const t of starterDemoTrades) {
        const newTradeRef = doc(collection(db, "trades"));
        await setDoc(
          newTradeRef,
          cleanFirestoreData({
            ...t,
            id: newTradeRef.id,
            userId,
          })
        );
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
  }
}

/**
 * Delete all demo/starter trades from Firestore for the given user,
 * and reset account balances back to their initial balance.
 */
export async function deleteAllDemoTradesFromFirestore(userId: string): Promise<void> {
  try {
    const q = query(collection(db, "trades"), where("userId", "==", userId));
    const snap = await getDocs(q);
    const batch = writeBatch(db);

    snap.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });

    // Reset account balances to initial balance
    const accQuery = query(collection(db, "accounts"), where("userId", "==", userId));
    const accSnap = await getDocs(accQuery);
    accSnap.forEach((accDoc) => {
      const data = accDoc.data();
      const initial = Number(data.initialBalance) || 50000;
      batch.update(accDoc.ref, {
        currentBalance: initial,
        updatedAt: new Date().toISOString(),
      });
    });

    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `trades/user_${userId}`);
  }
}

// ----------------------------------------------------
// ACCOUNTS CRUD
// ----------------------------------------------------
export async function getAccountsFromFirestore(userId: string): Promise<PropAccount[]> {
  try {
    const q = query(collection(db, "accounts"), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const accounts: PropAccount[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const initBal =
        data.initialBalance != null && !Number.isNaN(Number(data.initialBalance))
          ? Number(data.initialBalance)
          : 50000;
      const curBal =
        data.currentBalance != null && !Number.isNaN(Number(data.currentBalance))
          ? Number(data.currentBalance)
          : initBal;
      accounts.push({
        id: docSnap.id,
        name: data.name || "Prop Desk",
        propFirm: data.propFirm || "Prop Firm",
        accountType: data.accountType || "evaluation",
        accountNumber: data.accountNumber || `ACC-${docSnap.id.slice(0, 6)}`,
        initialBalance: initBal,
        currentBalance: curBal,
        dailyLossLimitPercent:
          data.dailyLossLimitPercent != null ? Number(data.dailyLossLimitPercent) : 2.0,
        maxDrawdownPercent:
          data.maxDrawdownPercent != null ? Number(data.maxDrawdownPercent) : 5.0,
        riskPerTradePercent:
          data.riskPerTradePercent != null ? Number(data.riskPerTradePercent) : 1.0,
        profitTarget: data.profitTarget != null ? Number(data.profitTarget) : undefined,
        status: data.status || "active",
        currency: data.currency || "USD",
        createdAt: data.createdAt || new Date().toISOString(),
      });
    });
    return accounts;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "accounts");
    return [];
  }
}

export async function saveAccountToFirestore(accountData: Partial<PropAccount>, userId: string): Promise<PropAccount> {
  const accountId = accountData.id || doc(collection(db, "accounts")).id;
  const docRef = doc(db, "accounts", accountId);

  const initBal =
    accountData.initialBalance != null && !Number.isNaN(Number(accountData.initialBalance))
      ? Number(accountData.initialBalance)
      : 50000;
  const curBal =
    accountData.currentBalance != null && !Number.isNaN(Number(accountData.currentBalance))
      ? Number(accountData.currentBalance)
      : initBal;

  const newAccount: PropAccount = {
    id: accountId,
    name: accountData.name || "Prop Desk",
    propFirm: accountData.propFirm || "Prop Firm",
    accountType: accountData.accountType || "evaluation",
    accountNumber: accountData.accountNumber || `ACC-${Math.floor(1000 + Math.random() * 9000)}`,
    initialBalance: initBal,
    currentBalance: curBal,
    dailyLossLimitPercent:
      accountData.dailyLossLimitPercent != null ? Number(accountData.dailyLossLimitPercent) : 2.0,
    maxDrawdownPercent:
      accountData.maxDrawdownPercent != null ? Number(accountData.maxDrawdownPercent) : 5.0,
    riskPerTradePercent:
      accountData.riskPerTradePercent != null ? Number(accountData.riskPerTradePercent) : 1.0,
    ...(accountData.profitTarget != null ? { profitTarget: Number(accountData.profitTarget) } : {}),
    status: accountData.status || "active",
    currency: accountData.currency || "USD",
    createdAt: accountData.createdAt || new Date().toISOString(),
  };

  try {
    await setDoc(
      docRef,
      cleanFirestoreData({
        ...newAccount,
        userId,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `accounts/${accountId}`);
  }

  return newAccount;
}

export async function deleteAccountFromFirestore(accountId: string, userId?: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "accounts", accountId));

    // Also delete any trades associated with this account from Firestore
    if (userId) {
      const tradesQ = query(
        collection(db, "trades"),
        where("userId", "==", userId),
        where("accountId", "==", accountId)
      );
      const tradesSnap = await getDocs(tradesQ);
      const batch = writeBatch(db);
      tradesSnap.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `accounts/${accountId}`);
  }
}

// ----------------------------------------------------
// STRATEGIES CRUD
// ----------------------------------------------------
export async function getStrategiesFromFirestore(userId: string): Promise<Strategy[]> {
  try {
    const q = query(collection(db, "strategies"), where("userId", "==", userId));
    const querySnapshot = await getDocs(q);
    const strategies: Strategy[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      strategies.push({
        id: docSnap.id,
        name: data.name || "Playbook Setup",
        description: data.description || "",
        category: data.category || "Price Action",
        winRateTarget: Number(data.winRateTarget) || 60,
        defaultRiskReward: Number(data.defaultRiskReward) || 2.0,
        rulesChecklist: Array.isArray(data.rulesChecklist) ? data.rulesChecklist : [],
        active: data.active !== false,
        createdAt: data.createdAt || new Date().toISOString(),
      });
    });
    return strategies;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "strategies");
    return [];
  }
}

export async function saveStrategyToFirestore(strategyData: Partial<Strategy>, userId: string): Promise<Strategy> {
  const strategyId = strategyData.id || doc(collection(db, "strategies")).id;
  const docRef = doc(db, "strategies", strategyId);

  const newStrategy: Strategy = {
    id: strategyId,
    name: strategyData.name || "New Strategy",
    description: strategyData.description || "",
    category: strategyData.category || "Price Action",
    winRateTarget: Number(strategyData.winRateTarget) || 60,
    defaultRiskReward: Number(strategyData.defaultRiskReward) || 2.0,
    rulesChecklist: Array.isArray(strategyData.rulesChecklist) ? strategyData.rulesChecklist : [],
    active: strategyData.active !== false,
    createdAt: strategyData.createdAt || new Date().toISOString(),
  };

  await setDoc(
    docRef,
    cleanFirestoreData({
      ...newStrategy,
      userId,
      updatedAt: new Date().toISOString(),
    })
  );

  return newStrategy;
}

export async function deleteStrategyFromFirestore(strategyId: string): Promise<void> {
  await deleteDoc(doc(db, "strategies", strategyId));
}

// ----------------------------------------------------
// TRADES CRUD
// ----------------------------------------------------
export async function getTradesFromFirestore(userId: string, accountId?: string): Promise<Trade[]> {
  try {
    let q = query(collection(db, "trades"), where("userId", "==", userId));
    if (accountId && accountId !== "all") {
      q = query(collection(db, "trades"), where("userId", "==", userId), where("accountId", "==", accountId));
    }
    const querySnapshot = await getDocs(q);
    const trades: Trade[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      trades.push({
        id: docSnap.id,
        accountId: data.accountId || "",
        symbol: data.symbol || "NQ",
        direction: data.direction || "LONG",
        assetClass: data.assetClass || "futures",
        session: data.session || "NY AM",
        date: data.date || new Date().toISOString().split("T")[0],
        entryTime: data.entryTime || "09:30",
        exitTime: data.exitTime || "10:15",
        timeframe: data.timeframe || "5m",
        contractsOrLots: Number(data.contractsOrLots) || 1,
        entryPrice: Number(data.entryPrice) || 0,
        exitPrice: Number(data.exitPrice) || 0,
        stopLoss: Number(data.stopLoss) || 0,
        takeProfit: Number(data.takeProfit) || 0,
        pnl: Number(data.pnl) || 0,
        pnlPercentage: Number(data.pnlPercentage) || 0,
        rMultiple: Number(data.rMultiple) || 0,
        commission: Number(data.commission) || 0,
        riskedAmount: Number(data.riskedAmount) || 0,
        strategyId: data.strategyId || "",
        strategyName: data.strategyName || "",
        confluences: Array.isArray(data.confluences) ? data.confluences : [],
        marketCondition: data.marketCondition || "trending",
        preConfidence: Number(data.preConfidence) || 4,
        emotionalState: Array.isArray(data.emotionalState) ? data.emotionalState : ["Discipline"],
        mentalStateNotes: data.mentalStateNotes || "",
        entryQuality: Number(data.entryQuality) || 4,
        exitQuality: Number(data.exitQuality) || 4,
        planFollowed: data.planFollowed !== false,
        whatWentWell: data.whatWentWell || "",
        whatToImprove: data.whatToImprove || "",
        lessonsLearned: data.lessonsLearned || "",
        screenshots: Array.isArray(data.screenshots) ? data.screenshots : [],
        tags: Array.isArray(data.tags) ? data.tags : [],
        ...(data.isBacktest ? { isBacktest: true } : {}),
        ...(data.isCopyTrade ? { isCopyTrade: true } : {}),
        ...(data.copyTradeGroupId ? { copyTradeGroupId: data.copyTradeGroupId } : {}),
        ...(data.copiedAccountsCount ? { copiedAccountsCount: Number(data.copiedAccountsCount) } : {}),
        ...(data.isNoTradeDay ? { isNoTradeDay: true } : {}),
        ...(data.entryType ? { entryType: data.entryType } : {}),
        ...(data.noTradeReason ? { noTradeReason: data.noTradeReason } : {}),
        createdAt: data.createdAt || new Date().toISOString(),
      });
    });

    // Sort by date desc
    return trades.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "trades");
    return [];
  }
}

export async function saveTradeToFirestore(tradeData: Partial<Trade>, userId: string): Promise<Trade> {
  const tradeId = tradeData.id || doc(collection(db, "trades")).id;
  const docRef = doc(db, "trades", tradeId);
  const isNoTrade = Boolean(tradeData.isNoTradeDay || tradeData.entryType === "no_trade");

  const newTrade: Trade = {
    id: tradeId,
    accountId: tradeData.accountId || "",
    symbol: tradeData.symbol || (isNoTrade ? "MARKET" : "NQ"),
    direction: tradeData.direction || "LONG",
    assetClass: tradeData.assetClass || "futures",
    session: tradeData.session || "NY AM",
    date: tradeData.date || new Date().toISOString().split("T")[0],
    entryTime: tradeData.entryTime || "09:30",
    exitTime: tradeData.exitTime || "10:15",
    timeframe: tradeData.timeframe || "5m",
    contractsOrLots: isNoTrade ? 0 : Number(tradeData.contractsOrLots) || 1,
    entryPrice: isNoTrade ? 0 : Number(tradeData.entryPrice) || 0,
    exitPrice: isNoTrade ? 0 : Number(tradeData.exitPrice) || 0,
    stopLoss: isNoTrade ? 0 : Number(tradeData.stopLoss) || 0,
    takeProfit: isNoTrade ? 0 : Number(tradeData.takeProfit) || 0,
    pnl: isNoTrade ? 0 : Number(tradeData.pnl) || 0,
    pnlPercentage: isNoTrade ? 0 : Number(tradeData.pnlPercentage) || 0,
    rMultiple: isNoTrade ? 0 : Number(tradeData.rMultiple) || 0,
    commission: isNoTrade ? 0 : Number(tradeData.commission) || 0,
    riskedAmount: isNoTrade ? 0 : Number(tradeData.riskedAmount) || 0,
    strategyId: tradeData.strategyId || "",
    strategyName: tradeData.strategyName || (isNoTrade ? "No-Trade Day Journal" : ""),
    confluences: Array.isArray(tradeData.confluences) ? tradeData.confluences : [],
    marketCondition: tradeData.marketCondition || "trending",
    preConfidence: Number(tradeData.preConfidence) || 4,
    emotionalState: Array.isArray(tradeData.emotionalState) ? tradeData.emotionalState : ["Discipline"],
    mentalStateNotes: tradeData.mentalStateNotes || "",
    entryQuality: Number(tradeData.entryQuality) || 4,
    exitQuality: Number(tradeData.exitQuality) || 4,
    planFollowed: tradeData.planFollowed !== false,
    whatWentWell: tradeData.whatWentWell || "",
    whatToImprove: tradeData.whatToImprove || "",
    lessonsLearned: tradeData.lessonsLearned || "",
    screenshots: Array.isArray(tradeData.screenshots) ? tradeData.screenshots : [],
    tags: Array.isArray(tradeData.tags) ? tradeData.tags : [],
    ...(tradeData.isBacktest ? { isBacktest: true } : {}),
    ...(tradeData.isCopyTrade ? { isCopyTrade: true } : {}),
    ...(tradeData.copyTradeGroupId ? { copyTradeGroupId: tradeData.copyTradeGroupId } : {}),
    ...(tradeData.copiedAccountsCount ? { copiedAccountsCount: tradeData.copiedAccountsCount } : {}),
    ...(isNoTrade ? { isNoTradeDay: true, entryType: "no_trade" as const } : { entryType: "trade" as const }),
    ...(tradeData.noTradeReason ? { noTradeReason: tradeData.noTradeReason } : {}),
    createdAt: tradeData.createdAt || new Date().toISOString(),
  };

  await setDoc(
    docRef,
    cleanFirestoreData({
      ...newTrade,
      userId,
      updatedAt: new Date().toISOString(),
    })
  );

  // Also update account balance in Firestore (only if it is an executed trade with non-zero PnL)
  if (newTrade.accountId && !isNoTrade && newTrade.pnl !== 0) {
    try {
      const accRef = doc(db, "accounts", newTrade.accountId);
      const accSnap = await getDoc(accRef);
      if (accSnap.exists()) {
        const currentBal = Number(accSnap.data().currentBalance) || Number(accSnap.data().initialBalance) || 50000;
        await updateDoc(
          accRef,
          cleanFirestoreData({
            currentBalance: currentBal + newTrade.pnl,
            updatedAt: new Date().toISOString(),
          })
        );
      }
    } catch (e) {
      console.warn("Could not update account balance in Firestore:", e);
    }
  }

  return newTrade;
}

export async function deleteTradeFromFirestore(tradeId: string): Promise<void> {
  await deleteDoc(doc(db, "trades", tradeId));
}

export async function saveMultipleTradesToFirestore(
  tradesData: Partial<Trade>[],
  userId: string
): Promise<Trade[]> {
  const savedTrades: Trade[] = [];
  const batch = writeBatch(db);
  let totalPnLDelta = 0;
  let targetAccountId = "";

  for (const t of tradesData) {
    const tradeId = t.id || doc(collection(db, "trades")).id;
    const docRef = doc(db, "trades", tradeId);
    if (!targetAccountId && t.accountId) targetAccountId = t.accountId;

    const fullTrade: Trade = {
      id: tradeId,
      accountId: t.accountId || "",
      symbol: t.symbol || "NQ",
      direction: t.direction || "LONG",
      assetClass: t.assetClass || "futures",
      session: t.session || "NY AM",
      date: t.date || new Date().toISOString().split("T")[0],
      entryTime: t.entryTime || "10:00",
      exitTime: t.exitTime || "10:45",
      timeframe: t.timeframe || "5m",
      contractsOrLots: Number(t.contractsOrLots) || 1,
      entryPrice: Number(t.entryPrice) || 0,
      exitPrice: Number(t.exitPrice) || 0,
      stopLoss: Number(t.stopLoss) || 0,
      takeProfit: Number(t.takeProfit) || 0,
      pnl: Number(t.pnl) || 0,
      pnlPercentage: Number(t.pnlPercentage) || 0,
      rMultiple: Number(t.rMultiple) || 0,
      commission: Number(t.commission) || 0,
      riskedAmount: Number(t.riskedAmount) || 0,
      strategyId: t.strategyId || "",
      strategyName: t.strategyName || "ICT Silver Bullet",
      confluences: Array.isArray(t.confluences) ? t.confluences : [],
      marketCondition: t.marketCondition || "trending",
      preConfidence: Number(t.preConfidence) || 4,
      emotionalState: Array.isArray(t.emotionalState) ? t.emotionalState : ["Discipline"],
      mentalStateNotes: t.mentalStateNotes || "",
      entryQuality: Number(t.entryQuality) || 4,
      exitQuality: Number(t.exitQuality) || 4,
      planFollowed: t.planFollowed !== false,
      whatWentWell: t.whatWentWell || "",
      whatToImprove: t.whatToImprove || "",
      lessonsLearned: t.lessonsLearned || "",
      screenshots: Array.isArray(t.screenshots) ? t.screenshots : [],
      tags: Array.isArray(t.tags) ? t.tags : ["Journal"],
      isBacktest: t.isBacktest === true,
      ...(t.isCopyTrade ? { isCopyTrade: true } : {}),
      ...(t.copyTradeGroupId ? { copyTradeGroupId: t.copyTradeGroupId } : {}),
      ...(t.copiedAccountsCount ? { copiedAccountsCount: t.copiedAccountsCount } : {}),
      createdAt: t.createdAt || new Date().toISOString(),
    };

    savedTrades.push(fullTrade);

    batch.set(
      docRef,
      cleanFirestoreData({
        ...fullTrade,
        userId,
        updatedAt: new Date().toISOString(),
      })
    );
  }

  await batch.commit();

  // Update balances for all affected accounts
  const accountPnLMap: Record<string, number> = {};
  for (const t of savedTrades) {
    if (t.accountId) {
      accountPnLMap[t.accountId] = (accountPnLMap[t.accountId] || 0) + (t.pnl - (t.commission || 0));
    }
  }

  for (const [accId, pnlDelta] of Object.entries(accountPnLMap)) {
    if (pnlDelta === 0) continue;
    try {
      const accRef = doc(db, "accounts", accId);
      const accSnap = await getDoc(accRef);
      if (accSnap.exists()) {
        const currentBal =
          Number(accSnap.data().currentBalance) ||
          Number(accSnap.data().initialBalance) ||
          50000;
        await updateDoc(
          accRef,
          cleanFirestoreData({
            currentBalance: currentBal + pnlDelta,
            updatedAt: new Date().toISOString(),
          })
        );
      }
    } catch (e) {
      console.warn("Could not batch update account balance in Firestore for", accId, e);
    }
  }

  return savedTrades;
}

// ----------------------------------------------------
// PROP FIRM INVESTMENTS & PAYOUTS CRUD
// ----------------------------------------------------
export async function getPropInvestmentsFromFirestore(userId: string): Promise<PropInvestment[]> {
  try {
    const q = query(
      collection(db, "prop_investments"),
      where("userId", "==", userId),
      limit(200)
    );
    const querySnapshot = await getDocs(q);
    const investments: PropInvestment[] = [];
    querySnapshot.forEach((docSnap) => {
      const data = docSnap.data();
      investments.push({
        id: docSnap.id,
        userId: data.userId || userId,
        name: data.name || "Prop Account",
        accountPrice: Number(data.accountPrice) || 0,
        accountSize: Number(data.accountSize) || 0,
        payoutTotal: Number(data.payoutTotal) || 0,
        passed: Boolean(data.passed),
        breached: Boolean(data.breached),
        certificateUrl: typeof data.certificateUrl === "string" ? data.certificateUrl : undefined,
        certificateName: typeof data.certificateName === "string" ? data.certificateName : undefined,
        purchaseDate: typeof data.purchaseDate === "string" ? data.purchaseDate : undefined,
        notes: typeof data.notes === "string" ? data.notes : undefined,
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt,
      });
    });
    return investments.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, "prop_investments");
    return [];
  }
}

export async function savePropInvestmentToFirestore(
  investmentData: Partial<PropInvestment>,
  userId: string
): Promise<PropInvestment> {
  const investmentId = investmentData.id || doc(collection(db, "prop_investments")).id;
  const docRef = doc(db, "prop_investments", investmentId);
  const nowIso = new Date().toISOString();

  const savedItem: PropInvestment = {
    id: investmentId,
    userId,
    name: String(investmentData.name || "Prop Firm Account").trim().slice(0, 120),
    accountPrice: Math.max(0, Number(investmentData.accountPrice) || 0),
    accountSize: Math.max(0, Number(investmentData.accountSize) || 0),
    payoutTotal: Math.max(0, Number(investmentData.payoutTotal) || 0),
    passed: Boolean(investmentData.passed),
    breached: Boolean(investmentData.breached),
    ...(investmentData.certificateUrl
      ? { certificateUrl: String(investmentData.certificateUrl).slice(0, 350000) }
      : {}),
    ...(investmentData.certificateName
      ? { certificateName: String(investmentData.certificateName).slice(0, 140) }
      : {}),
    ...(investmentData.purchaseDate
      ? { purchaseDate: String(investmentData.purchaseDate).slice(0, 32) }
      : {}),
    ...(investmentData.notes
      ? { notes: String(investmentData.notes).slice(0, 500) }
      : {}),
    createdAt: investmentData.createdAt || nowIso,
    updatedAt: nowIso,
  };

  try {
    await setDoc(docRef, cleanFirestoreData(savedItem));
  } catch (err) {
    const info = handleFirestoreError(err, OperationType.WRITE, `prop_investments/${investmentId}`);
    throw new Error(JSON.stringify(info));
  }

  return savedItem;
}

export async function deletePropInvestmentFromFirestore(investmentId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "prop_investments", investmentId));
  } catch (err) {
    const info = handleFirestoreError(err, OperationType.DELETE, `prop_investments/${investmentId}`);
    throw new Error(JSON.stringify(info));
  }
}

// ----------------------------------------------------
// PROFILE CRUD
// ----------------------------------------------------
export async function getProfileFromFirestore(
  userId: string,
  fallbackUser?: Partial<AuthUser> | null
): Promise<TraderProfile> {
  const fallbackName = fallbackUser?.name || "Trader";
  const fallbackEmail = fallbackUser?.email || "";
  const fallbackAvatar = fallbackUser?.avatar || DEFAULT_DEMO_PROFILE.avatar;
  const fallbackProvider = fallbackUser?.provider || "google";

  try {
    const docRef = doc(db, "users", userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      const resolvedName =
        data.name && data.name !== "Alex Vance" ? data.name : fallbackName;
      const resolvedEmail =
        data.email && data.email !== "alex.vance@fundedtrader.pro"
          ? data.email
          : fallbackEmail;

      return {
        ...DEFAULT_DEMO_PROFILE,
        name: resolvedName,
        handle:
          data.handle && data.handle !== "@vance_prop_trader"
            ? data.handle
            : `@${resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        avatar: data.avatar || fallbackAvatar,
        bio: data.bio || DEFAULT_DEMO_PROFILE.bio,
        tradingStyle: data.tradingStyle || DEFAULT_DEMO_PROFILE.tradingStyle,
        experienceYears: Number(data.experienceYears) || DEFAULT_DEMO_PROFILE.experienceYears,
        primaryAssets: data.primaryAssets || DEFAULT_DEMO_PROFILE.primaryAssets,
        fundedCapitalTotal: Number(data.fundedCapitalTotal) || DEFAULT_DEMO_PROFILE.fundedCapitalTotal,
        streakDays: Number(data.streakDays) || DEFAULT_DEMO_PROFILE.streakDays,
        riskPhilosophy: data.riskPhilosophy || DEFAULT_DEMO_PROFILE.riskPhilosophy,
        email: resolvedEmail,
        provider: data.provider || fallbackProvider,
        rulesOfEngagement:
          Array.isArray(data.rulesOfEngagement) && data.rulesOfEngagement.length > 0
            ? data.rulesOfEngagement
            : DEFAULT_DEMO_PROFILE.rulesOfEngagement,
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${userId}`);
  }

  return {
    ...DEFAULT_DEMO_PROFILE,
    name: fallbackName,
    handle: `@${fallbackName.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
    avatar: fallbackAvatar,
    email: fallbackEmail,
    provider: fallbackProvider,
  };
}

export async function saveProfileToFirestore(
  profileData: Partial<TraderProfile>,
  userId: string,
  fallbackUser?: Partial<AuthUser> | null
): Promise<TraderProfile> {
  const docRef = doc(db, "users", userId);
  try {
    await setDoc(
      docRef,
      cleanFirestoreData({
        ...profileData,
        updatedAt: new Date().toISOString(),
      }),
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
  }

  return getProfileFromFirestore(userId, fallbackUser);
}
