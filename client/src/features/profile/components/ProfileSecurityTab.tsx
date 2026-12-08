import React from "react";
import {
  Lock,
  Globe,
  ShieldCheck,
  Shield,
  Key,
  Copy,
  Trash2,
  Plus,
  AlertTriangle,
  Download,
  RefreshCw,
  Check,
  X,
  Eye,
  EyeOff,
  Search,
} from "lucide-react";
import * as api from "@/shared/api";

interface ProfileSecurityTabProps {
  passwordState: {
    current: string;
    new: string;
    confirm: string;
  };
  setPasswordState: React.Dispatch<
    React.SetStateAction<{
      current: string;
      new: string;
      confirm: string;
    }>
  >;
  handlePasswordSave: (e: React.FormEvent) => void;
  passwordSuccess: boolean;
  passwordError: string | null;

  apiTokens: any[];
  newTokenName: string;
  setNewTokenName: (value: string) => void;
  tokenToast: string | null;
  setTokenToast: (value: string | null) => void;
  handleGenerateToken: (e: React.FormEvent) => void;
  handleCopyToastKey: (key: string) => void;
  handleDeleteToken: (id: string) => void;

  sessions: {
    id: string;
    session_id?: string;
    browser: string;
    ip: string;
    location: string;
    active: boolean;
  }[];
  handleTerminateSession: (id: string) => void;
  is2faEnabled?: boolean;
  handleToggleMfa?: (enabled: boolean) => Promise<boolean>;
  onExportData?: () => void;
  onDeleteAccount?: () => void;
  fetchWithInterceptor?: any;
}

export default function ProfileSecurityTab({
  passwordState,
  setPasswordState,
  handlePasswordSave,
  passwordSuccess,
  passwordError,
  apiTokens,
  newTokenName,
  setNewTokenName,
  tokenToast,
  setTokenToast,
  handleGenerateToken,
  handleCopyToastKey,
  handleDeleteToken,
  sessions,
  handleTerminateSession,
  is2faEnabled = false,
  handleToggleMfa,
  onExportData,
  onDeleteAccount,
  fetchWithInterceptor,
}: ProfileSecurityTabProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [auditLogs, setAuditLogs] = React.useState<any[]>([]);
  const [totalLogsCount, setTotalLogsCount] = React.useState(0);
  const [showCurrentPw, setShowCurrentPw] = React.useState(false);
  const [showNewPw, setShowNewPw] = React.useState(false);
  const [showConfirmPw, setShowConfirmPw] = React.useState(false);
  const [isTogglingMfa, setIsTogglingMfa] = React.useState(false);

  React.useEffect(() => {
    if (!fetchWithInterceptor) return;

    api
      .getAuditLogs(fetchWithInterceptor, searchQuery, currentPage, 5)
      .then((data) => {
        if (data.success) {
          setAuditLogs(
            data.logs.map((l: any) => ({
              id: l.id.toString(),
              event: l.event,
              ip: l.ip,
              date: (l.created_at || "").substring(0, 16),
              status: l.status,
            }))
          );
          setTotalLogsCount(data.total);
        }
      })
      .catch(console.error);
  }, [
    searchQuery,
    currentPage,
    fetchWithInterceptor,
    passwordSuccess,
    apiTokens.length,
    sessions.length,
    is2faEnabled,
  ]);

  const passwordStrength = React.useMemo(() => {
    const pw = passwordState.new;
    if (!pw) return { label: "Empty", percentage: 0, color: "bg-neutral-800" };

    let score = 0;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw)) score += 1;
    if (/[0-9]/.test(pw)) score += 1;
    if (/[^A-Za-z0-9]/.test(pw)) score += 1;

    if (score === 4)
      return { label: "Very Strong", percentage: 100, color: "bg-[#3B82F6]" };
    if (score === 3)
      return { label: "Strong", percentage: 75, color: "bg-[#60A5FA]" };
    if (score === 2)
      return { label: "Moderate", percentage: 50, color: "bg-amber-500" };
    return { label: "Weak", percentage: 25, color: "bg-rose-500" };
  }, [passwordState.new]);

  const pwRequirements = React.useMemo(() => {
    const pw = passwordState.new || "";
    return {
      length: pw.length >= 8,
      uppercase: /[A-Z]/.test(pw),
      number: /[0-9]/.test(pw),
      special: /[^A-Za-z0-9]/.test(pw),
    };
  }, [passwordState.new]);

  const handleGeneratePassword = () => {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
    let generated = "";
    for (let i = 0; i < 14; i++) {
      generated += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPasswordState({
      current: passwordState.current,
      new: generated,
      confirm: generated,
    });
  };

  const itemsPerPage = 5;
  const totalPages = Math.ceil(totalLogsCount / itemsPerPage);
  const passwordsMismatch =
    Boolean(passwordState.confirm) &&
    passwordState.new !== passwordState.confirm;
  const passwordsMatch =
    Boolean(passwordState.new) &&
    Boolean(passwordState.confirm) &&
    passwordState.new === passwordState.confirm;

  const onMfaToggleClick = async () => {
    if (!handleToggleMfa || isTogglingMfa) return;
    setIsTogglingMfa(true);
    try {
      await handleToggleMfa(!is2faEnabled);
    } finally {
      setIsTogglingMfa(false);
    }
  };

  return (
    <div className="space-y-5 text-left">
      {/* Balanced Two-Column Masonry Stack (eliminates uneven dead row gaps) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Credentials, 2FA & Active Sessions */}
        <div className="xl:col-span-5 flex flex-col gap-5 min-w-0">
          {/* Update Password + 2FA */}
          <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <Lock className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                    Password & Authentication
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Rotate credentials and manage two-factor security
                  </p>
                </div>
              </div>
            </div>

            {passwordSuccess && (
              <div className="mb-4 px-3.5 py-2.5 bg-[#161616] border border-[#3B82F6]/40 text-[#93C5FD] text-xs font-semibold rounded-xl flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#3B82F6]" />
                <span>Password updated successfully.</span>
              </div>
            )}

            {passwordError && (
              <div className="mb-4 px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs font-semibold rounded-xl">
                {passwordError}
              </div>
            )}

            <form
              noValidate
              onSubmit={handlePasswordSave}
              className="space-y-3.5"
            >
              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 block">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    value={passwordState.current}
                    onChange={(e) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        current: e.target.value,
                      }))
                    }
                    placeholder="Enter current password"
                    className="w-full h-10 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3.5 pr-10 text-xs text-white focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPw((v) => !v)}
                    aria-label={
                      showCurrentPw
                        ? "Hide current password"
                        : "Show current password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                  >
                    {showCurrentPw ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    New Password
                  </label>
                  <button
                    type="button"
                    onClick={handleGeneratePassword}
                    className="text-[11px] font-semibold text-[#60A5FA] hover:text-white inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Generate Strong</span>
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showNewPw ? "text" : "password"}
                    value={passwordState.new}
                    onChange={(e) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        new: e.target.value,
                      }))
                    }
                    placeholder="Minimum 8 characters"
                    className="w-full h-10 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl pl-3.5 pr-10 text-xs text-white focus:outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPw((v) => !v)}
                    aria-label={
                      showNewPw ? "Hide new password" : "Show new password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                  >
                    {showNewPw ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {passwordState.new && (
                  <div className="space-y-2 mt-2 bg-[#161616] p-3 rounded-xl border border-[#242424]">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-neutral-400">
                        Strength:{" "}
                        <span className="font-semibold text-white">
                          {passwordStrength.label}
                        </span>
                      </span>
                      <span className="text-neutral-500 font-mono">
                        {passwordStrength.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#0D0D0D] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${passwordStrength.color} transition-all duration-300`}
                        style={{ width: `${passwordStrength.percentage}%` }}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[10px] text-neutral-400">
                      <span
                        className={pwRequirements.length ? "text-[#93C5FD]" : ""}
                      >
                        • Min 8 chars
                      </span>
                      <span
                        className={
                          pwRequirements.uppercase ? "text-[#93C5FD]" : ""
                        }
                      >
                        • Uppercase
                      </span>
                      <span
                        className={pwRequirements.number ? "text-[#93C5FD]" : ""}
                      >
                        • Number
                      </span>
                      <span
                        className={
                          pwRequirements.special ? "text-[#93C5FD]" : ""
                        }
                      >
                        • Special symbol
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                    Confirm New Password
                  </label>
                  {passwordsMismatch && (
                    <span className="text-[10px] font-medium text-rose-400">
                      Passwords do not match
                    </span>
                  )}
                  {passwordsMatch && (
                    <span className="text-[10px] font-medium text-[#60A5FA]">
                      Matches
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showConfirmPw ? "text" : "password"}
                    value={passwordState.confirm}
                    onChange={(e) =>
                      setPasswordState((prev) => ({
                        ...prev,
                        confirm: e.target.value,
                      }))
                    }
                    placeholder="Re-enter new password"
                    className={`w-full h-10 bg-[#0D0D0D] border rounded-xl pl-3.5 pr-10 text-xs text-white focus:outline-none font-mono ${
                      passwordsMismatch
                        ? "border-rose-500/60 focus:border-rose-500"
                        : "border-[#262626] focus:border-[#3B82F6]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={
                      showConfirmPw
                        ? "Hide confirmed password"
                        : "Show confirmed password"
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-neutral-200 cursor-pointer"
                  >
                    {showConfirmPw ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-10 bg-[#3B82F6] hover:bg-[#2563EB] border border-[#3B82F6] text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Update Password
              </button>
            </form>

            {/* Two-Factor Authentication Control */}
            {handleToggleMfa && (
              <div className="mt-4 pt-4 border-t border-[#222222] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                    <Shield className="w-3.5 h-3.5 text-[#3B82F6]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      Two-Factor Authentication
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate">
                      {is2faEnabled
                        ? "Extra verification active on sign-in"
                        : "Protect account with 2FA verification"}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={is2faEnabled}
                  disabled={isTogglingMfa}
                  onClick={onMfaToggleClick}
                  className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer shrink-0 border ${
                    is2faEnabled
                      ? "bg-[#3B82F6] border-[#3B82F6]"
                      : "bg-[#1A1A1A] border-[#2F2F2F]"
                  } disabled:opacity-60`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                      is2faEnabled ? "translate-x-5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            )}
          </div>

          {/* Active Sessions */}
          <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <Globe className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                    Active Sessions
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Devices signed into your workspace
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-neutral-300 bg-[#1E1E1E] border border-[#2F2F2F] px-2.5 py-1 rounded-lg shrink-0">
                {sessions.length} active
              </span>
            </div>

            <div className="space-y-2.5">
              {sessions.length === 0 ? (
                <div className="bg-[#0D0D0D] border border-[#242424] rounded-xl p-4 text-center text-xs text-neutral-500">
                  No active device sessions reported.
                </div>
              ) : (
                sessions.map((sess) => {
                  const sid = sess.session_id || sess.id;
                  return (
                    <div
                      key={sid}
                      className="bg-[#161616] border border-[#242424] rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                          <Globe className="w-4 h-4 text-[#3B82F6]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white flex items-center gap-2 flex-wrap">
                            <span className="truncate">{sess.browser}</span>
                            {sess.active && (
                              <span className="text-[10px] bg-[#192130] text-[#60A5FA] border border-[#3B82F6]/30 px-2 py-0.5 rounded-md font-mono">
                                Current
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-400 font-mono mt-0.5 truncate">
                            {sess.ip} · {sess.location}
                          </div>
                        </div>
                      </div>

                      {!sess.active && (
                        <button
                          type="button"
                          onClick={() => handleTerminateSession(sid)}
                          className="h-8 px-3 rounded-lg bg-[#1E1E1E] hover:bg-rose-600/15 border border-[#2F2F2F] hover:border-rose-500/40 text-neutral-300 hover:text-rose-400 text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
                        >
                          Terminate
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Studio API Keys & Security Audit Log */}
        <div className="xl:col-span-7 flex flex-col gap-5 min-w-0">
          {/* Developer API Keys */}
          <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <Key className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                    Studio API Keys
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Create and revoke personal tokens for automation workflows
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-mono text-neutral-300 bg-[#1E1E1E] border border-[#2F2F2F] px-2.5 py-1 rounded-lg shrink-0">
                {apiTokens.length} active
              </span>
            </div>

            {/* Newly created key notice */}
            {tokenToast && (
              <div className="p-3 bg-[#161616] border border-[#3B82F6]/40 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-[#93C5FD]">
                  <span>Copy your new API key now (shown once):</span>
                  <button
                    type="button"
                    onClick={() => setTokenToast(null)}
                    className="text-neutral-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-[#0D0D0D] border border-[#262626] rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-white truncate">
                    {tokenToast}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyToastKey(tokenToast)}
                    className="h-8 px-3 rounded-lg bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>Copy</span>
                  </button>
                </div>
              </div>
            )}

            {/* Create Token Form */}
            <form onSubmit={handleGenerateToken} className="flex gap-2">
              <input
                type="text"
                value={newTokenName}
                onChange={(e) => setNewTokenName(e.target.value)}
                placeholder="Key label (e.g. CLI Pipeline)"
                className="flex-1 h-10 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-xl px-3.5 text-xs text-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newTokenName.trim()}
                className="h-10 px-4 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-50 border border-[#3B82F6] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Key</span>
              </button>
            </form>

            {/* Existing Tokens List */}
            <div className="space-y-2 max-h-52 overflow-y-auto">
              {apiTokens.length === 0 ? (
                <div className="bg-[#0D0D0D] border border-[#242424] rounded-xl px-4 py-4 flex items-center justify-between text-xs text-neutral-500">
                  <span>No developer API keys issued yet.</span>
                  <span className="text-[10px] font-mono text-neutral-600">
                    Enter a label above to issue
                  </span>
                </div>
              ) : (
                apiTokens.map((token) => (
                  <div
                    key={token.id}
                    className="bg-[#161616] border border-[#242424] rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {token.name || token.label || "API Token"}
                      </div>
                      <div className="text-[11px] font-mono text-neutral-400 mt-0.5 truncate">
                        {token.key_prefix || token.prefix || "sk_live_••••"}{" "}
                        {token.created_at
                          ? `· ${String(token.created_at).slice(0, 10)}`
                          : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteToken(token.id)}
                      title="Revoke key"
                      className="h-8 px-2.5 rounded-lg bg-[#1E1E1E] hover:bg-rose-600/15 border border-[#2F2F2F] hover:border-rose-500/40 text-neutral-300 hover:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Revoke</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Security Audit Log */}
          <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#222222]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
                    Security Audit Log
                  </h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Recent account authentication & security events
                  </p>
                </div>
              </div>

              <div className="relative w-full sm:w-52 shrink-0">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search event or IP..."
                  className="w-full h-8 bg-[#0D0D0D] border border-[#262626] focus:border-[#3B82F6] rounded-lg pl-8 pr-3 text-xs text-white focus:outline-none placeholder:text-neutral-500"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#222222] text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                    <th className="py-2.5 px-2">Event</th>
                    <th className="py-2.5 px-2">IP</th>
                    <th className="py-2.5 px-2">Time</th>
                    <th className="py-2.5 px-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D1D1D] text-xs text-neutral-300">
                  {auditLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-8 text-center text-neutral-500 text-xs"
                      >
                        No matching audit records found.
                      </td>
                    </tr>
                  ) : (
                    auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-[#161616]">
                        <td className="py-2.5 px-2 font-medium text-white truncate max-w-[190px]">
                          {log.event}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-neutral-400">
                          {log.ip}
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-neutral-400 whitespace-nowrap">
                          {log.date}
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                              log.status === "Success"
                                ? "bg-[#192130] text-[#60A5FA] border-[#3B82F6]/30"
                                : "bg-rose-500/10 text-rose-400 border-rose-500/25"
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-3 border-t border-[#222222]">
                <span className="text-[11px] text-neutral-400 font-mono">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    className="h-8 px-3 bg-[#1E1E1E] hover:bg-[#2A2A2A] disabled:opacity-40 border border-[#2F2F2F] rounded-lg text-[11px] text-white font-semibold cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                    }
                    className="h-8 px-3 bg-[#1E1E1E] hover:bg-[#2A2A2A] disabled:opacity-40 border border-[#2F2F2F] rounded-lg text-[11px] text-white font-semibold cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Export Data & Account Deletion */}
      <div className="bg-[#121212] border border-[#262626] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-[#222222]">
          <div className="w-9 h-9 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-white leading-tight">
              Account Data & Removal
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              Export your profile snapshot or permanently erase your account
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between gap-4 p-4 bg-[#161616] rounded-xl border border-[#242424]">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-white">
                Export Account Data
              </h4>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Download a JSON copy of your profile and studio defaults.
              </p>
            </div>
            <button
              type="button"
              onClick={onExportData}
              className="shrink-0 h-9 px-3.5 bg-[#1E1E1E] hover:bg-[#2A2A2A] border border-[#2F2F2F] hover:border-neutral-600 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Export JSON</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 p-4 bg-[#161616] rounded-xl border border-rose-500/20">
            <div className="min-w-0">
              <h4 className="text-xs font-semibold text-rose-400">
                Delete Account Permanently
              </h4>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Erases projects, rendered assets, and account credentials.
              </p>
            </div>
            <button
              type="button"
              onClick={onDeleteAccount}
              className="shrink-0 h-9 px-3.5 bg-rose-600/15 hover:bg-rose-600 border border-rose-500/30 text-rose-400 hover:text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Delete Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
