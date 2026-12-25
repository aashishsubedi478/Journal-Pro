import React, { useState, useEffect } from "react";
import { TraderProfile, Trade, PropAccount, AuthUser, isBacktestAccount } from "../types";
import { calculateBadges } from "../lib/badges";
import { DEFAULT_DEMO_PROFILE } from "../lib/api";
import {
  User,
  Award,
  Flame,
  Shield,
  Target,
  Edit3,
  Check,
  Sparkles,
  Camera,
  Layers,
  Lock,
  Unlock,
  BookOpen,
  LogOut,
  LogIn,
  RefreshCw,
  Mail,
  Zap,
} from "lucide-react";

interface ProfileViewProps {
  profile: TraderProfile;
  trades: Trade[];
  accounts: PropAccount[];
  onUpdateProfile: (data: Partial<TraderProfile>) => void;
  theme: "dark" | "light";
  currentUser?: AuthUser | null;
  onLogout?: () => void;
  onOpenAdmin?: () => void;
  onSyncLegacyData?: () => void;
  isSyncingLegacy?: boolean;
  migrationNotice?: string | null;
}

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&auto=format&fit=crop&q=80",
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  trades = [],
  accounts = [],
  onUpdateProfile,
  theme,
  currentUser,
  onLogout,
  onOpenAdmin,
  onSyncLegacyData,
  isSyncingLegacy = false,
  migrationNotice,
}) => {
  const effectiveName =
    profile?.name && profile.name !== "Alex Vance"
      ? profile.name
      : currentUser?.name || "Trader";
  const effectiveEmail =
    profile?.email && profile.email !== "alex.vance@fundedtrader.pro"
      ? profile.email
      : currentUser?.email || "";
  const effectiveAvatar = profile?.avatar || currentUser?.avatar || DEFAULT_DEMO_PROFILE.avatar;

  // Safe Fallback initialization tied to the authenticated user's own account
  const safeProfile: TraderProfile = {
    ...DEFAULT_DEMO_PROFILE,
    ...profile,
    name: effectiveName,
    email: effectiveEmail,
    avatar: effectiveAvatar,
    provider: currentUser?.provider || profile?.provider || "google",
    rulesOfEngagement:
      profile?.rulesOfEngagement && profile.rulesOfEngagement.length > 0
        ? profile.rulesOfEngagement
        : DEFAULT_DEMO_PROFILE.rulesOfEngagement,
  };

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(safeProfile.name);
  const [bio, setBio] = useState(safeProfile.bio);
  const [tradingStyle, setTradingStyle] = useState(safeProfile.tradingStyle);
  const [experienceYears, setExperienceYears] = useState(String(safeProfile.experienceYears));
  const [avatar, setAvatar] = useState(safeProfile.avatar);
  const [rulesOfEngagement, setRulesOfEngagement] = useState(
    (safeProfile.rulesOfEngagement || []).join("\n")
  );
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  useEffect(() => {
    setName(effectiveName);
    setAvatar(effectiveAvatar);
    if (profile?.bio) setBio(profile.bio);
    if (profile?.tradingStyle) setTradingStyle(profile.tradingStyle);
    if (profile?.experienceYears != null) setExperienceYears(String(profile.experienceYears));
  }, [effectiveName, effectiveAvatar, profile?.bio, profile?.tradingStyle, profile?.experienceYears]);

  // Compute real-time dynamic badges
  const calculatedBadges = calculateBadges(trades, accounts, safeProfile);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const rulesList = rulesOfEngagement
      .split("\n")
      .map((r) => r.trim())
      .filter((r) => r.length > 0);

    onUpdateProfile({
      name,
      bio,
      tradingStyle,
      experienceYears: Number(experienceYears) || 3,
      avatar,
      rulesOfEngagement: rulesList.length > 0 ? rulesList : DEFAULT_DEMO_PROFILE.rulesOfEngagement,
    });
    setIsEditing(false);
  };

  const unlockedCount = calculatedBadges.filter((b) => b.unlocked).length;
  const propAccounts = (accounts || []).filter((a) => !isBacktestAccount(a) && a.status !== "breached");
  const totalFunded = propAccounts.reduce((acc, a) => acc + (a.currentBalance || 0), 0);

  const isDemo = currentUser?.isDemo || safeProfile.provider === "demo" || !currentUser;
  const provider = currentUser?.provider || safeProfile.provider || "demo";

  return (
    <div className="space-y-5 pb-16 animate-in fade-in duration-200">
      {/* Profile Header Banner */}
      <div
        className={`p-5 sm:p-6 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative group shrink-0">
              <img
                src={avatar || safeProfile.avatar}
                alt={name || safeProfile.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover border border-emerald-500/40 shadow-md"
              />
              <button
                onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                className="absolute inset-0 bg-black/70 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-mono font-semibold cursor-pointer"
              >
                <Camera className="w-4 h-4 mb-0.5" />
                Change
              </button>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  className={`text-lg sm:text-xl font-bold tracking-tight ${
                    theme === "dark" ? "text-white" : "text-slate-900"
                  }`}
                >
                  {safeProfile.name}
                </h1>
                <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono">
                  {safeProfile.tradingStyle}
                </span>

                {/* Account Type Provider Badge */}
                {provider === "google" && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/30 font-mono flex items-center gap-1">
                    <Check className="w-3 h-3" /> Google Verified
                  </span>
                )}
                {provider === "facebook" && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#1877F2]/10 text-[#1877F2] border border-[#1877F2]/30 font-mono flex items-center gap-1">
                    <Check className="w-3 h-3" /> Facebook Auth
                  </span>
                )}
                {provider === "apple" && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-500/10 text-slate-700 dark:text-slate-300 border border-slate-500/30 font-mono flex items-center gap-1">
                    <Check className="w-3 h-3" /> Apple ID
                  </span>
                )}
                {provider === "email" && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono flex items-center gap-1">
                    <Check className="w-3 h-3" /> Email Verified
                  </span>
                )}
                {!isDemo && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 font-mono flex items-center gap-1">
                    <Shield className="w-3 h-3" /> Firestore Synced
                  </span>
                )}
              </div>

              <p
                className={`text-xs mt-1 max-w-md ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}
              >
                {safeProfile.bio}
              </p>

              <div
                className={`flex flex-wrap items-center gap-2.5 mt-2 text-xs font-mono ${
                  theme === "dark" ? "text-slate-400" : "text-slate-600"
                }`}
              >
                <span>{safeProfile.experienceYears}Y Exp</span>
                <span>•</span>
                <span>{accounts.length} Desks</span>
                <span>•</span>
                <span
                  className={`font-mono font-bold ${
                    theme === "dark" ? "text-emerald-400" : "text-emerald-700"
                  }`}
                >
                  ${totalFunded.toLocaleString()} Desk Capital
                </span>
                {safeProfile.email && (
                  <>
                    <span>•</span>
                    <span className="truncate">{safeProfile.email}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Top Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsEditing(!isEditing)}
              className={`px-3 py-1.5 rounded-md border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-200 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{isEditing ? "Close Editor" : "Edit Profile"}</span>
            </button>

            {onSyncLegacyData && currentUser?.email?.toLowerCase() === "aashishsubedi478@gmail.com" && !currentUser.isDemo && (
              <button
                id="btn-profile-sync-legacy"
                onClick={onSyncLegacyData}
                disabled={isSyncingLegacy}
                className={`px-3 py-1.5 rounded-md border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                  theme === "dark"
                    ? "bg-emerald-950/30 hover:bg-emerald-950/60 text-emerald-400 border-emerald-500/40"
                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
                }`}
                title="Scan cloud database for any previous journals or accounts linked to your Gmail"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingLegacy ? "animate-spin" : ""}`} />
                <span>{isSyncingLegacy ? "Scanning Cloud..." : "Recover Old Journals"}</span>
              </button>
            )}

            {onOpenAdmin && currentUser?.email?.toLowerCase() === "aashishsubedi478@gmail.com" && !currentUser.isDemo && (
              <button
                id="btn-profile-admin-console"
                onClick={onOpenAdmin}
                className={`px-3 py-1.5 rounded-md border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "bg-amber-950/30 hover:bg-amber-950/60 text-amber-400 border-amber-500/40"
                    : "bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-300"
                }`}
                title="Launch Journal Pro Central Admin Console"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span>Admin Console</span>
              </button>
            )}

            {onLogout && (
              <button
                onClick={onLogout}
                className={`px-3 py-1.5 rounded-md border text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "bg-rose-950/20 hover:bg-rose-900/40 text-rose-300 border-rose-800/40"
                    : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                }`}
                title="Return to Login Gateway"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>

        {/* Avatar Quick Picker */}
        {showAvatarPicker && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center gap-3">
            <span
              className={`text-xs font-mono ${
                theme === "dark" ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Choose Avatar:
            </span>
            <div className="flex gap-2">
              {PRESET_AVATARS.map((avUrl, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setAvatar(avUrl);
                    onUpdateProfile({ avatar: avUrl });
                    setShowAvatarPicker(false);
                  }}
                  className="w-10 h-10 rounded-md overflow-hidden border border-slate-700 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <img
                    src={avUrl}
                    alt="Preset"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {migrationNotice && (
          <div
            className={`mt-4 p-3 rounded-md border text-xs font-mono flex items-center gap-2 ${
              theme === "dark"
                ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-300"
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <Check className="w-4 h-4 shrink-0 text-emerald-500" />
            <span>{migrationNotice}</span>
          </div>
        )}
      </div>

      {/* Edit Profile Form */}
      {isEditing && (
        <form
          onSubmit={handleSave}
          className={`p-5 sm:p-6 rounded-lg border space-y-4 text-xs transition-colors ${
            theme === "dark"
              ? "bg-[#111111] border-slate-800 text-slate-100"
              : "bg-white border-slate-200 text-slate-900 shadow-sm"
          }`}
        >
          <div
            className={`font-bold text-sm font-mono ${
              theme === "dark" ? "text-emerald-400" : "text-emerald-700"
            }`}
          >
            Edit Trader Details
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label
                className={`block font-medium mb-1 font-mono text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-700"
                }`}
              >
                Trader Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full rounded-md px-3 py-2 border focus:border-emerald-500 focus:outline-hidden ${
                  theme === "dark"
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100"
                    : "bg-slate-50 border-slate-300 text-slate-900"
                }`}
              />
            </div>
            <div>
              <label
                className={`block font-medium mb-1 font-mono text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-700"
                }`}
              >
                Trading Archetype / Style
              </label>
              <input
                type="text"
                value={tradingStyle}
                onChange={(e) => setTradingStyle(e.target.value)}
                placeholder="e.g. ICT / SMC Scalper"
                className={`w-full rounded-md px-3 py-2 border focus:border-emerald-500 focus:outline-hidden ${
                  theme === "dark"
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100"
                    : "bg-slate-50 border-slate-300 text-slate-900"
                }`}
              />
            </div>
            <div>
              <label
                className={`block font-medium mb-1 font-mono text-[11px] ${
                  theme === "dark" ? "text-slate-400" : "text-slate-700"
                }`}
              >
                Years Trading
              </label>
              <input
                type="number"
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className={`w-full rounded-md px-3 py-2 border focus:border-emerald-500 focus:outline-hidden font-mono ${
                  theme === "dark"
                    ? "bg-[#0D0D0D] border-slate-800 text-slate-100"
                    : "bg-slate-50 border-slate-300 text-slate-900"
                }`}
              />
            </div>
          </div>

          <div>
            <label
              className={`block font-medium mb-1 font-mono text-[11px] ${
                theme === "dark" ? "text-slate-400" : "text-slate-700"
              }`}
            >
              Trader Bio / Objective
            </label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className={`w-full rounded-md px-3 py-2 border focus:border-emerald-500 focus:outline-hidden ${
                theme === "dark"
                  ? "bg-[#0D0D0D] border-slate-800 text-slate-100"
                  : "bg-slate-50 border-slate-300 text-slate-900"
              }`}
            />
          </div>

          <div>
            <label
              className={`block font-medium mb-1 font-mono text-[11px] ${
                theme === "dark" ? "text-slate-400" : "text-slate-700"
              }`}
            >
              Personal Rules of Engagement (1 per line)
            </label>
            <textarea
              rows={4}
              value={rulesOfEngagement}
              onChange={(e) => setRulesOfEngagement(e.target.value)}
              className={`w-full rounded-md px-3 py-2 border focus:border-emerald-500 focus:outline-hidden resize-none font-mono ${
                theme === "dark"
                  ? "bg-[#0D0D0D] border-slate-800 text-slate-100"
                  : "bg-slate-50 border-slate-300 text-slate-900"
              }`}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className={`px-3 py-1.5 rounded-md font-mono cursor-pointer border ${
                theme === "dark"
                  ? "bg-[#181818] hover:bg-slate-800 text-slate-300 border-slate-800"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300"
              }`}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold font-mono transition-colors cursor-pointer"
            >
              Save Profile
            </button>
          </div>
        </form>
      )}

      {/* Rules of Engagement Card */}
      <div
        className={`p-4 sm:p-5 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div
          className={`flex items-center gap-2 font-bold text-xs sm:text-sm mb-3 font-mono ${
            theme === "dark" ? "text-slate-200" : "text-slate-900"
          }`}
        >
          <Shield
            className={`w-4 h-4 ${theme === "dark" ? "text-emerald-400" : "text-emerald-600"}`}
          />
          <span>Non-Negotiable Rules of Engagement</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {(safeProfile.rulesOfEngagement || []).map((rule, idx) => (
            <div
              key={idx}
              className={`p-2.5 rounded-md border flex items-start gap-2 ${
                theme === "dark"
                  ? "bg-[#0D0D0D] border-slate-800 text-slate-300"
                  : "bg-slate-50 border-slate-200 text-slate-800"
              }`}
            >
              <Check
                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                  theme === "dark" ? "text-emerald-400" : "text-emerald-600"
                }`}
              />
              <span className="text-xs">{rule}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Achievement Badges Showcase */}
      <div
        className={`p-5 sm:p-6 rounded-lg border transition-colors ${
          theme === "dark"
            ? "bg-[#111111] border-slate-800 text-slate-100"
            : "bg-white border-slate-200 text-slate-900 shadow-sm"
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <h2
                className={`text-sm sm:text-base font-bold tracking-tight ${
                  theme === "dark" ? "text-white" : "text-slate-900"
                }`}
              >
                Prop Trader Discipline Badges ({unlockedCount}/{calculatedBadges.length} Unlocked)
              </h2>
            </div>
            <p
              className={`text-xs font-mono ${
                theme === "dark" ? "text-slate-400" : "text-slate-600"
              }`}
            >
              Milestones earned automatically through risk adherence and consistency
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {calculatedBadges.map((badge) => (
            <div
              key={badge.id}
              className={`p-3.5 rounded-lg border transition-all space-y-2.5 flex flex-col justify-between ${
                badge.unlocked
                  ? theme === "dark"
                    ? "bg-emerald-950/10 border-emerald-500/30"
                    : "bg-emerald-50 border-emerald-300"
                  : theme === "dark"
                  ? "bg-[#0D0D0D] border-slate-800/80 opacity-60"
                  : "bg-slate-50 border-slate-200 opacity-60"
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-2xl">{badge.icon}</span>
                  {badge.unlocked ? (
                    <span
                      className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                        theme === "dark"
                          ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                          : "bg-emerald-100 text-emerald-800 border-emerald-300"
                      }`}
                    >
                      <Unlock className="w-2.5 h-2.5" /> Unlocked
                    </span>
                  ) : (
                    <span
                      className={`text-[9px] font-bold font-mono px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                        theme === "dark"
                          ? "bg-[#181818] text-slate-500 border-slate-800"
                          : "bg-slate-200 text-slate-600 border-slate-300"
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" /> Locked
                    </span>
                  )}
                </div>

                <div
                  className={`font-bold text-xs mt-2 ${
                    theme === "dark" ? "text-slate-200" : "text-slate-900"
                  }`}
                >
                  {badge.title}
                </div>
                <p
                  className={`text-[11px] mt-0.5 ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {badge.description}
                </p>
              </div>

              <div>
                <div
                  className={`w-full h-1.5 rounded-full overflow-hidden mb-1 border ${
                    theme === "dark" ? "bg-[#181818] border-slate-800" : "bg-slate-200 border-slate-300"
                  }`}
                >
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${badge.progress}%` }}
                  />
                </div>
                <div
                  className={`text-[10px] text-right font-mono font-bold ${
                    theme === "dark" ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  {badge.progress}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
