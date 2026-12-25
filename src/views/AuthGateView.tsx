import React, { useState } from "react";
import { AuthUser, TraderProfile } from "../types";
import {
  ShieldCheck,
  Zap,
  Lock,
  Layers,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Award,
  User,
  CheckCircle2,
  AlertCircle,
  Database,
  KeyRound,
  Brain,
  Eye,
  EyeOff,
  UserPlus,
  LogIn,
  Mail,
} from "lucide-react";
import {
  auth,
  googleProvider,
  facebookProvider,
  appleProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
} from "../lib/firebase";
import { signInWithPopup } from "firebase/auth";

interface AuthGateViewProps {
  onLogin: (user: AuthUser) => void;
  demoProfile: TraderProfile;
  theme: "dark" | "light";
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  onLogin,
  theme,
}) => {
  const [emailInput, setEmailInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  // 1. Real Firebase Google Login (always prompts user to select their own Google/Gmail account)
  const handleGoogleClick = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      googleProvider.setCustomParameters({ prompt: "select_account" });
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user) {
        const userEmail = res.user.email || "";
        const userName =
          res.user.displayName ||
          (userEmail ? userEmail.split("@")[0] : "Google Trader");
        onLogin({
          id: res.user.uid,
          name: userName,
          email: userEmail,
          avatar:
            res.user.photoURL ||
            "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
          provider: "google",
          isDemo: false,
        });
        return;
      }
    } catch (err: any) {
      const code = err?.code || "";
      console.warn("Firebase Google popup error:", code, err?.message || err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setAuthError("Google sign-in popup was closed. Please try again and select your Gmail account.");
      } else if (code === "auth/popup-blocked") {
        setAuthError("Popup was blocked by your browser. Please allow popups for this site or sign in with Email & Password below.");
      } else if (code === "auth/unauthorized-domain") {
        setAuthError("This preview domain is not yet authorized for Google popup sign-in. Please sign in with Email & Password below.");
      } else {
        setAuthError(err?.message || "Google sign-in could not be completed. Please try again or use Email & Password below.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Real Firebase Facebook Login
  const handleFacebookClick = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, facebookProvider);
      if (res.user) {
        const userEmail = res.user.email || "";
        onLogin({
          id: res.user.uid,
          name: res.user.displayName || (userEmail ? userEmail.split("@")[0] : "Trader"),
          email: userEmail,
          avatar:
            res.user.photoURL ||
            "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
          provider: "facebook",
          isDemo: false,
        });
        return;
      }
    } catch (err: any) {
      const code = err?.code || "";
      console.warn("Firebase Facebook popup error:", code, err?.message || err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setAuthError("Facebook sign-in popup was closed before completing.");
      } else if (code === "auth/popup-blocked") {
        setAuthError("Popup was blocked by your browser. Please allow popups or use Google / Email sign-in.");
      } else {
        setAuthError("Facebook sign-in is unavailable in this workspace. Please use Google or Email & Password below.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Real Firebase Apple Login
  const handleAppleClick = async () => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await signInWithPopup(auth, appleProvider);
      if (res.user) {
        const userEmail = res.user.email || "";
        onLogin({
          id: res.user.uid,
          name: res.user.displayName || (userEmail ? userEmail.split("@")[0] : "Trader"),
          email: userEmail,
          avatar:
            res.user.photoURL ||
            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
          provider: "apple",
          isDemo: false,
        });
        return;
      }
    } catch (err: any) {
      const code = err?.code || "";
      console.warn("Firebase Apple popup error:", code, err?.message || err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setAuthError("Apple sign-in popup was closed before completing.");
      } else if (code === "auth/popup-blocked") {
        setAuthError("Popup was blocked by your browser. Please allow popups or use Google / Email sign-in.");
      } else {
        setAuthError("Apple sign-in is unavailable in this workspace. Please use Google or Email & Password below.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Email Authentication (Firebase Auth primary with backend fallback if disabled)
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const cleanEmail = emailInput.trim().toLowerCase();
    const cleanPassword = passwordInput.trim();
    const cleanName = nameInput.trim();

    // Strict email check (rejects 123@ or incomplete format)
    if (!cleanEmail || !STRICT_EMAIL_REGEX.test(cleanEmail)) {
      setAuthError("Please enter a valid email address (e.g. name@domain.com). Incomplete or random text like 123@ is rejected.");
      return;
    }

    if (cleanEmail.includes("demo") || cleanEmail === "alex.vance@fundedtrader.pro") {
      setAuthError("Demo accounts are disabled. Please sign in with your personal email address.");
      return;
    }

    if (!cleanPassword || cleanPassword.length < 6) {
      setAuthError("Password must be at least 6 characters in length.");
      return;
    }

    if (authMode === "signup" && !cleanName) {
      setAuthError("Please enter your Trader Full Name to create your workspace.");
      return;
    }

    setIsLoading(true);

    try {
      if (authMode === "signup") {
        try {
          const cred = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
          await updateProfile(cred.user, { displayName: cleanName });
          onLogin({
            id: cred.user.uid,
            name: cleanName,
            email: cred.user.email || cleanEmail,
            avatar:
              cred.user.photoURL ||
              "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80",
            provider: "email",
            isDemo: false,
          });
          return;
        } catch (fbErr: any) {
          const code = fbErr?.code || "";
          if (code === "auth/email-already-in-use") {
            setAuthError("An account with this email already exists. Switch to Sign In or click 'Continue with Google' above.");
            return;
          }
          if (code === "auth/weak-password") {
            setAuthError("Password is too weak. Please use at least 6 characters.");
            return;
          }
          if (code === "auth/operation-not-allowed") {
            setAuthError(
              "Email/Password registration is disabled on this workspace. Please click 'Continue with Google' above to sign in safely and sync your cloud journals."
            );
            return;
          }
          setAuthError(fbErr?.message || "Account registration failed. Please try again.");
          return;
        }
      } else {
        try {
          const cred = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
          const resolvedEmail = cred.user.email || cleanEmail;
          const resolvedName =
            cred.user.displayName || resolvedEmail.split("@")[0] || "Trader";
          onLogin({
            id: cred.user.uid,
            name: resolvedName,
            email: resolvedEmail,
            avatar:
              cred.user.photoURL ||
              "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&auto=format&fit=crop&q=80",
            provider: "email",
            isDemo: false,
          });
          return;
        } catch (fbErr: any) {
          const code = fbErr?.code || "";
          if (
            code === "auth/invalid-credential" ||
            code === "auth/wrong-password" ||
            code === "auth/user-not-found"
          ) {
            setAuthError(
              cleanEmail.endsWith("@gmail.com")
                ? "No password login found for this Gmail. Click 'Continue with Google' above to open your synced cloud journals."
                : "Invalid email or password. If you are new, click 'Create Account' or use 'Continue with Google' above."
            );
            return;
          }
          if (code === "auth/operation-not-allowed") {
            setAuthError(
              "Email/Password login is not enabled on this workspace. Please click 'Continue with Google' above to sign in with your Gmail and load your cloud journals."
            );
            return;
          }
          setAuthError(fbErr?.message || "Invalid email or password. Please verify your credentials.");
          return;
        }
      }
    } catch (err: any) {
      console.warn("Authentication error:", err);
      setAuthError(err?.message || "Authentication service error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      id="auth-gate-container"
      className={`min-h-screen flex flex-col justify-center items-center px-4 py-8 sm:py-12 transition-colors ${
        theme === "dark" ? "bg-[#080808] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Card: Value Prop & Security Overview */}
        <div
          className={`lg:col-span-6 p-6 sm:p-8 rounded-2xl border flex flex-col justify-between relative overflow-hidden ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 shadow-2xl"
              : "bg-white border-slate-200 shadow-xl"
          }`}
        >
          {/* Subtle background glow */}
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="space-y-6 relative z-10">
            {/* Header Brand */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-black font-black text-sm tracking-tighter shadow-md">
                  J
                </div>
                <span className="font-extrabold text-lg sm:text-xl tracking-tight">
                  JOURNAL<span className="text-emerald-500">.PRO</span>
                </span>
                <span className="ml-auto text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  Institutional v2.5
                </span>
              </div>
              <h1
                className={`text-xl sm:text-2xl font-bold tracking-tight mt-3 ${
                  theme === "dark" ? "text-white" : "text-slate-900"
                }`}
              >
                Elite Prop Firm Trading Journal & Risk Desk
              </h1>
              <p
                className={`text-xs sm:text-sm mt-1.5 leading-relaxed ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}
              >
                Mandatory account authentication protects your private prop accounts, evaluation drawdowns, trade screenshot logs, and psychology audits in your private Firestore database.
              </p>
            </div>

            {/* Institutional Pillars */}
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-black/20 border border-slate-800/80 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono text-white">Live Prop Breach Guardrails</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Real-time tracking of daily loss limit and trailing drawdown cushions across FTMO, Topstep & Apex.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/20 border border-slate-800/80 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shrink-0 text-purple-400">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono text-white">Gemini 3.7 AI Vision OCR</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Paste or drag chart screenshots to automatically extract entry, stop loss, R-multiple, and ICT setups.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/20 border border-slate-800/80 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0 text-cyan-400">
                  <Brain className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold font-mono text-white">Forensic AI Trading Coach</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Psychological audits tracking FOMO, revenge trading, and over-leveraging risk before you breach.
                  </p>
                </div>
              </div>
            </div>

            {/* Mandatory Login Security Badge */}
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2.5">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="text-[11px] font-mono text-emerald-300">
                <span className="font-bold">Private & Encrypted: </span>
                Each account gets a private, dedicated Firestore cloud partition.
              </div>
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-slate-800 text-[11px] text-slate-500 font-mono flex justify-between">
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-500" />
              Cloud Firestore Storage
            </span>
            <span>Zero Unauthenticated Access</span>
          </div>
        </div>

        {/* Right Card: Login Flow (Google / Facebook / Apple / Email) */}
        <div
          className={`lg:col-span-6 p-6 sm:p-8 rounded-2xl border flex flex-col justify-between ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 shadow-2xl"
              : "bg-white border-slate-200 shadow-xl"
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2
                  className={`text-lg sm:text-xl font-bold tracking-tight ${
                    theme === "dark" ? "text-white" : "text-slate-900"
                  }`}
                >
                  Sign In / Connect Account
                </h2>
                <p className={`text-xs mt-0.5 ${theme === "dark" ? "text-slate-400" : "text-slate-600"}`}>
                  Choose your provider to open your institutional workspace
                </p>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-mono text-emerald-400">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>Encrypted</span>
              </div>
            </div>

            {authError && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {/* Social Authentication Buttons */}
            <div className="space-y-2.5">
              {/* 1. Google Button */}
              <button
                id="btn-login-google"
                type="button"
                onClick={handleGoogleClick}
                disabled={isLoading}
                className={`w-full py-2.5 px-4 rounded-xl border font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] ${
                  theme === "dark"
                    ? "bg-[#181818] hover:bg-[#222222] text-slate-100 border-slate-700 shadow-xs"
                    : "bg-white hover:bg-slate-50 text-slate-800 border-slate-300 shadow-xs"
                }`}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>

              {/* 2. Facebook Button */}
              <button
                id="btn-login-facebook"
                type="button"
                onClick={handleFacebookClick}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 bg-[#1877F2] hover:bg-[#166FE5] text-white border border-[#1877F2] transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] shadow-xs"
              >
                <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Continue with Facebook</span>
              </button>

              {/* 3. Apple Button */}
              <button
                id="btn-login-apple"
                type="button"
                onClick={handleAppleClick}
                disabled={isLoading}
                className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 bg-black hover:bg-neutral-900 text-white border border-slate-700 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] shadow-xs"
              >
                <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.65-.79 1.1-1.9 1-2.99-.95.04-2.14.64-2.82 1.43-.59.68-1.11 1.77-.97 2.85 1.06.08 2.14-.5 2.79-1.29z" />
                </svg>
                <span>Continue with Apple</span>
              </button>
            </div>

            {/* Divider */}
            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <div className={`w-full border-t ${theme === "dark" ? "border-slate-800" : "border-slate-200"}`} />
              </div>
              <div className="relative flex justify-center text-[10px] font-mono uppercase">
                <span
                  className={`px-2 ${
                    theme === "dark" ? "bg-[#111111] text-slate-500" : "bg-white text-slate-400"
                  }`}
                >
                  Or authenticate with email &amp; password
                </span>
              </div>
            </div>

            {/* Mode Switcher Tabs: Sign In vs Create Account */}
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/40 border border-slate-800/80 mb-3 text-xs font-mono">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signin");
                  setAuthError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
                  authMode === "signin"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("signup");
                  setAuthError(null);
                }}
                className={`py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all cursor-pointer ${
                  authMode === "signup"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Create Account</span>
              </button>
            </div>

            {/* Email / Password Form */}
            <form onSubmit={handleEmailSubmit} autoComplete="off" className="space-y-3 text-xs">
              {authMode === "signup" && (
                <div>
                  <label className="block font-medium text-slate-400 mb-1 font-mono text-[11px]">
                    Trader Full Name <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="input-auth-name"
                      type="text"
                      required
                      autoComplete="off"
                      placeholder="Enter your full name"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 rounded-lg border focus:border-emerald-500 focus:outline-hidden text-xs ${
                        theme === "dark"
                          ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600"
                          : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                      }`}
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-400 mb-1 font-mono text-[11px]">
                  Trader Email Address <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-auth-email"
                    type="email"
                    required
                    autoComplete="off"
                    placeholder="you@gmail.com"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    className={`w-full pl-9 pr-3 py-2 rounded-lg border focus:border-emerald-500 focus:outline-hidden text-xs font-mono ${
                      theme === "dark"
                        ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                </div>
                <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                  Sign in with your own email address or use Google above.
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-medium text-slate-400 font-mono text-[11px]">
                    Security Password <span className="text-rose-400">*</span>
                  </label>
                  <span className="text-[10px] text-slate-500 font-mono">Min 6 characters</span>
                </div>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="input-auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder="Enter your password"
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      if (authError) setAuthError(null);
                    }}
                    className={`w-full pl-9 pr-10 py-2 rounded-lg border focus:border-emerald-500 focus:outline-hidden text-xs font-mono ${
                      theme === "dark"
                        ? "bg-[#0D0D0D] border-slate-800 text-slate-100 placeholder-slate-600"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                id="btn-login-email-submit"
                type="submit"
                disabled={isLoading || !emailInput || !passwordInput}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs font-mono transition-all cursor-pointer shadow-md shadow-emerald-950/40 flex items-center justify-center gap-2 mt-3"
              >
                {isLoading ? (
                  <span>Authenticating Credentials...</span>
                ) : authMode === "signup" ? (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Create Trader Account &amp; Initialize Desk</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Sign In to Prop Desk</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center text-xs font-mono">
                {authMode === "signin" ? (
                  <button
                    type="button"
                    onClick={() => setAuthMode("signup")}
                    className="text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    Don't have an account? Click to Register
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthMode("signin")}
                    className="text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                  >
                    Already registered? Click to Sign In
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="pt-4 mt-5 border-t border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 font-mono">
              Authentication initializes your private Firestore prop journal and starter demo trades.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
