import React, { useState } from "react";
import {
  Shield,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Eye,
  EyeOff,
} from "lucide-react";
import { AdminUser } from "../../types/admin";
import {
  authenticateAdminCredentials,
  verifyAdminMFA,
  verifyAdminGoogleMFA,
  resend2FACode,
} from "../../lib/adminService";
import { auth, googleProvider, signInWithPopup } from "../../lib/firebase";

interface AdminAuthGateProps {
  onSuccess: (admin: AdminUser) => void;
  onCancel: () => void;
  theme: "dark" | "light";
}

export const AdminAuthGate: React.FC<AdminAuthGateProps> = ({
  onSuccess,
  onCancel,
  theme,
}) => {
  const isDark = theme === "dark";

  // Step 1: credentials, Step 2: MFA verification
  const [step, setStep] = useState<"credentials" | "mfa">("credentials");
  const [mfaMode, setMfaMode] = useState<"email" | "google">("google");

  // Always blank initially — never pre-fill default email or password
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // MFA state
  const [mfaCode, setMfaCode] = useState("");

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  // Step 1: Submit Admin Email & Password / PIN
  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await authenticateAdminCredentials(email, password);
      if (res.success && res.requireMFA) {
        setMfaMode(res.mfaMode || "google");
        setStep("mfa");
      } else {
        setError(res.error || "Authentication failed. Check administrator credentials.");
      }
    } catch (err: any) {
      setError(err?.message || "An unexpected error occurred during admin verification.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2A: Submit 6-Digit Email MFA Code
  const handleMFASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await verifyAdminMFA(email, mfaCode);
      if (res.success && res.admin) {
        onSuccess(res.admin);
      } else {
        setError(res.error || "Invalid verification code.");
      }
    } catch (err: any) {
      setError(err?.message || "Verification code validation failed.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2B: Verify Google Account Ownership (uses active Firebase Google user or triggers popup)
  const handleGoogle2FAVerify = async (forcePopup = false) => {
    setError(null);
    setLoading(true);

    try {
      let fbUser = auth.currentUser;
      const targetEmail = email.trim().toLowerCase();

      if (
        forcePopup ||
        !fbUser ||
        !fbUser.emailVerified ||
        fbUser.email?.toLowerCase() !== targetEmail
      ) {
        googleProvider.setCustomParameters({
          prompt: "select_account",
          login_hint: targetEmail,
        });
        const popupRes = await signInWithPopup(auth, googleProvider);
        fbUser = popupRes.user;
      }

      if (!fbUser) {
        setError("Google authentication is required to complete 2FA verification.");
        return;
      }

      const idToken = await fbUser.getIdToken(true);
      const res = await verifyAdminGoogleMFA(targetEmail, idToken);
      if (res.success && res.admin) {
        onSuccess(res.admin);
      } else {
        setError(res.error || "Google 2FA verification failed.");
      }
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setError("Google verification popup was closed. Please confirm your admin Google account.");
      } else if (code === "auth/popup-blocked") {
        setError("Popup was blocked by your browser. Please allow popups for Google 2FA verification.");
      } else {
        setError(err?.message || "Google 2FA verification failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setResendStatus(null);
    try {
      const res = await resend2FACode(email);
      if (res.success) {
        setResendStatus(res.message || `New verification code sent to ${email}`);
        setTimeout(() => setResendStatus(null), 5000);
      } else {
        setError(res.error || "Failed to resend verification code.");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to resend code to email.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      className={`min-h-screen w-full flex items-center justify-center p-4 transition-colors ${
        isDark ? "bg-[#0A0A0A] text-slate-100" : "bg-slate-100 text-slate-900"
      }`}
    >
      <div className="w-full max-w-md">
        {/* Top Branding & Security Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/20 via-purple-600/20 to-emerald-500/20 border border-amber-500/40 shadow-lg shadow-amber-500/10 mb-3">
            <Shield className="w-7 h-7 text-amber-400" />
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight font-mono">
            JOURNAL<span className="text-emerald-400">.PRO</span> CONTROL
          </h1>
          <p className={`text-xs mt-1 font-mono ${isDark ? "text-slate-400" : "text-slate-600"}`}>
            Restricted Central Administration Portal &bull; Multi-Role RBAC Gate
          </p>
        </div>

        {/* Security Card */}
        <div
          className={`rounded-2xl border p-6 sm:p-8 shadow-xl transition-all relative overflow-hidden ${
            isDark
              ? "bg-[#121212] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900"
          }`}
        >
          {/* Subtle Top Accent */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-purple-500 to-emerald-500" />

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2 animate-fade-in font-mono">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === "credentials" ? (
            /* STEP 1: Admin Credentials Form */
            <form onSubmit={handleCredentialsSubmit} autoComplete="off" className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <span className="text-xs font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                  Step 1: Admin Authentication
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold">
                  ADMIN GATE
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Authorized Admin Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-email-input"
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    className={`w-full pl-9 pr-3 py-2.5 rounded-lg border text-sm font-mono focus:outline-hidden focus:border-amber-500 transition-colors ${
                      isDark
                        ? "bg-[#181818] border-slate-700 text-white placeholder-slate-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                    placeholder="Enter authorized admin email"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Enter Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-password-input"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    className={`w-full pl-9 pr-10 py-2.5 rounded-lg border text-sm font-mono focus:outline-hidden focus:border-amber-500 transition-colors ${
                      isDark
                        ? "bg-[#181818] border-slate-700 text-white placeholder-slate-500"
                        : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-400"
                    }`}
                    placeholder="Enter Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-500 text-slate-950 font-bold text-xs uppercase tracking-wider font-mono transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying Credentials...</span>
                  </>
                ) : (
                  <>
                    <span>Proceed to 2FA Verification</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>
          ) : mfaMode === "email" ? (
            /* STEP 2A: Email 6-Digit MFA Verification Form */
            <form onSubmit={handleMFASubmit} className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <span className="text-xs font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Step 2: Email 2FA Verification
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  2FA REQUIRED
                </span>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-purple-950/30 border border-emerald-500/40 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2 text-emerald-400 font-mono font-bold text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-4 h-4" />
                    Security Code Sent:
                  </span>
                  <span className="text-white font-mono bg-black/50 px-2 py-0.5 rounded border border-emerald-500/30 truncate max-w-[170px]">
                    {email}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Enter the single-use 6-digit verification code sent to your inbox.
                </p>
                <div className="text-[11px] text-slate-400 font-mono flex items-center justify-between pt-1.5 border-t border-slate-800">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    JOURNAL.PRO Security
                  </span>
                  <span>Expires in 10m</span>
                </div>
              </div>

              {resendStatus && (
                <div className="p-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 font-mono">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{resendStatus}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Enter 6-Digit Security Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  autoFocus
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value.replace(/[^0-9]/g, ""))}
                  placeholder="000000"
                  className={`w-full py-3 px-4 rounded-lg border text-center text-2xl font-black font-mono tracking-widest focus:outline-hidden focus:border-emerald-500 transition-colors ${
                    isDark
                      ? "bg-[#181818] border-slate-700 text-emerald-400 placeholder-slate-600"
                      : "bg-slate-50 border-slate-300 text-emerald-700 placeholder-slate-400"
                  }`}
                />
              </div>

              <div className="flex items-center justify-between text-xs font-mono">
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {resending ? "Sending..." : "Resend new code"}
                </button>
                <button
                  type="button"
                  onClick={() => setStep("credentials")}
                  className="text-amber-400 hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to login</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={loading || mfaCode.length < 6}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider font-mono transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authenticate &amp; Access Admin Console</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            /* STEP 2B: Google Account 2FA Verification */
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                <span className="text-xs font-mono font-bold uppercase text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Step 2: Google Account 2FA
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold">
                  2FA REQUIRED
                </span>
              </div>

              <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/40 via-slate-900/60 to-purple-950/30 border border-emerald-500/40 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2 text-emerald-400 font-mono font-bold text-[11px]">
                  <span>Password Verified</span>
                  <span className="text-white font-mono bg-black/50 px-2 py-0.5 rounded border border-emerald-500/30 truncate max-w-[190px]">
                    {email}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Confirm ownership of your verified Google account ({email}) to unlock the Admin Console.
                </p>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleGoogle2FAVerify(false)}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider font-mono transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Verifying Google Session...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify Google Account &amp; Enter Console</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-between text-xs font-mono pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleGoogle2FAVerify(true)}
                  className="text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Re-authenticate with Google
                </button>
                <button
                  type="button"
                  onClick={() => setStep("credentials")}
                  className="text-amber-400 hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to login</span>
                </button>
              </div>
            </div>
          )}

          {/* Bottom Cancel / Back to Journal Button */}
          <div className="mt-6 pt-4 border-t border-slate-800/80 text-center">
            <button
              type="button"
              onClick={onCancel}
              className={`text-xs font-mono transition-colors cursor-pointer flex items-center justify-center gap-1.5 mx-auto ${
                isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Exit Admin Portal &amp; Return to Journal Pro</span>
            </button>
          </div>
        </div>

        {/* Security Notice Footer */}
        <div className="text-center mt-4 text-[11px] font-mono text-slate-500">
          <span>Security Protocol v4.8 &bull; Server-Side Verification &bull; Audit Trail Logged</span>
        </div>
      </div>
    </div>
  );
};
