import React, { useMemo, useRef } from "react";
import {
  DEFAULT_USER_AVATAR_DATA_URI,
} from "@/shared/utils/avatar";
import {
  User,
  ShieldCheck,
  LogOut,
  FolderKanban,
  Monitor,
  Camera,
  Loader2,
  Globe,
  Clock3,
  Cpu,
} from "lucide-react";

import {
  ProfileAccountTab,
  ProfileAIModelsTab,
  ProfileSecurityTab,
} from "../components";

import { useProfileState, ProfileTabId } from "../hooks/useProfileState";
import {
  ConfirmModal,
  GoodbyeUserModal,
  ComeBackUserModal,
} from "@/shared/ui/modal";

export interface ProfilePageProps {
  user?: any;
  projects?: any[];
  onLogout?: () => void;
  onNavigateHome?: () => void;
  onRefreshUser?: () => void | Promise<void>;
  themeMode?: any;
  toggleThemeMode?: () => void;
  navigateTo?: (path: string) => void;
  addNotification?: (
    msg: string,
    type: "success" | "error" | "info" | "warning"
  ) => void;
  fetchWithInterceptor?: any;
  initialTab?: string;
  selectedModel?: string;
  setSelectedModel?: (model: string) => void;
}

const ROLE_LABELS: Record<string, string> = {
  creator: "Creator",
  writer: "Scriptwriter",
  illustrator: "Panel Artist",
  producer: "Video Producer",
  admin: "Channel Admin",
  pro: "Studio Pro",
};

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  ko: "Korean",
  ja: "Japanese",
  zh: "Chinese",
  fr: "French",
  es: "Spanish",
};

export default function ProfilePage(props: ProfilePageProps) {
  const {
    user,
    onLogout,
    navigateTo,
    fetchWithInterceptor,
  } = props;

  const state = useProfileState(props);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [showSignOutConfirm, setShowSignOutConfirm] = React.useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] =
    React.useState(false);
  const [showComeBackModal, setShowComeBackModal] = React.useState(false);
  const [showGoodbyeModal, setShowGoodbyeModal] = React.useState(false);

  const handleSignOutClick = () => setShowSignOutConfirm(true);
  const handleAcceptSignOutConfirm = () => {
    setShowSignOutConfirm(false);
    setShowComeBackModal(true);
  };
  const handleFinalSignOut = () => {
    setShowComeBackModal(false);
    onLogout?.();
  };

  const handleDeleteAccountRequest = () => setShowDeleteAccountConfirm(true);
  const handleAcceptDeleteAccountConfirm = () => {
    setShowDeleteAccountConfirm(false);
    setShowGoodbyeModal(true);
  };
  const handleFinalDeleteAccount = async () => {
    setShowGoodbyeModal(false);
    await state.handleDeleteAccountConfirm(true);
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      state.handleUploadAvatar(file);
    }
    e.target.value = "";
  };

  const tabsList = useMemo(
    () => [
      {
        id: "account" as ProfileTabId,
        label: "Account & Studio Defaults",
        icon: User,
      },
      {
        id: "ai-models" as ProfileTabId,
        label: "AI Models",
        icon: Cpu,
      },
      {
        id: "security" as ProfileTabId,
        label: "Security & API Keys",
        icon: ShieldCheck,
      },
    ],
    []
  );

  const displayRole =
    ROLE_LABELS[(state.profileUser.role || "creator").toLowerCase()] ||
    state.profileUser.role ||
    "Creator";
  const displayLang =
    LANGUAGE_LABELS[(state.profileUser.language || "en").toLowerCase()] ||
    state.profileUser.language?.toUpperCase() ||
    "EN";

  return (
    <div className="w-full flex-1 text-[#E5E5E5] flex flex-col font-sans animate-fade-in text-left">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleAvatarFileChange}
      />

      <div className="flex-1 rounded-2xl border border-[#262626] bg-[#0D0D0D] p-5 sm:p-7 space-y-6 text-left">
        {/* Hero Identity Card */}
        <div className="w-full rounded-2xl border border-[#262626] bg-[#121212] p-5 sm:p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            {/* Avatar & User Meta */}
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div className="relative group shrink-0">
                <div className="relative h-16 w-16 sm:h-20 sm:w-20 overflow-hidden rounded-2xl border border-[#2F2F2F] bg-[#181818]">
                  <img
                    src={state.profileUser.avatarUrl}
                    alt={state.profileUser.fullName || "Creator avatar"}
                    referrerPolicy="no-referrer"
                    className="h-full w-full rounded-2xl object-cover bg-[#181818]"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      target.onerror = null;
                      target.src = DEFAULT_USER_AVATAR_DATA_URI;
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={state.avatarUploading}
                    title="Change profile photo"
                    className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
                  >
                    {state.avatarUploading ? (
                      <Loader2 className="w-5 h-5 text-white animate-spin" />
                    ) : (
                      <Camera className="w-5 h-5 text-white" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
                    {state.profileUser.fullName || "Creator"}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-semibold bg-[#1E1E1E] border border-[#2F2F2F] text-white inline-flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6]" />
                    {displayRole}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-neutral-400 flex-wrap">
                  <span className="text-neutral-300 font-mono truncate">
                    {state.profileUser.email}
                  </span>
                  <span className="text-neutral-700">•</span>
                  <span className="inline-flex items-center gap-1.5 text-neutral-400">
                    <Globe className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>{displayLang}</span>
                  </span>
                  <span className="text-neutral-700">•</span>
                  <span className="inline-flex items-center gap-1.5 text-neutral-400">
                    <Clock3 className="w-3.5 h-3.5 text-[#3B82F6]" />
                    <span>{state.profileUser.timezone || "UTC"}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Real Workspace Tiles & Sign Out */}
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo?.("/projects")}
                className="bg-[#161616] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-neutral-600 rounded-xl px-3.5 py-2 flex items-center gap-3 transition-colors cursor-pointer text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <FolderKanban className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                    Projects
                  </div>
                  <div className="text-sm font-bold text-white tabular-nums">
                    {state.projectsList.length}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => state.setActiveTab("security")}
                className="bg-[#161616] hover:bg-[#1E1E1E] border border-[#2F2F2F] hover:border-neutral-600 rounded-xl px-3.5 py-2 flex items-center gap-3 transition-colors cursor-pointer text-left"
              >
                <div className="w-8 h-8 rounded-lg bg-[#1E1E1E] border border-[#2F2F2F] flex items-center justify-center shrink-0">
                  <Monitor className="w-4 h-4 text-[#3B82F6]" />
                </div>
                <div>
                  <div className="text-[10px] font-medium uppercase tracking-wider text-neutral-400">
                    Sessions
                  </div>
                  <div className="text-sm font-bold text-white tabular-nums">
                    {state.sessions.length} active
                  </div>
                </div>
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={handleSignOutClick}
                  className="h-[46px] inline-flex items-center gap-2 px-4 rounded-xl border border-[#2F2F2F] bg-[#1E1E1E] hover:bg-[#2A2A2A] hover:border-neutral-600 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#3B82F6]" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-[#121212] p-1 rounded-xl border border-[#262626] inline-flex items-center gap-1.5">
            {tabsList.map((tab) => {
              const Icon = tab.icon;
              const isActive = state.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => state.setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                    isActive
                      ? "bg-[#3B82F6] hover:bg-[#2563EB] border-[#3B82F6] text-white"
                      : "bg-[#1E1E1E] hover:bg-[#2A2A2A] border-[#2F2F2F] hover:border-neutral-600 text-white"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      isActive ? "text-white" : "text-[#3B82F6]"
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Tab Canvas */}
        <div className="w-full flex-1">
          {state.activeTab === "account" && (
            <ProfileAccountTab
              profileUser={state.profileUser}
              setProfileUser={state.setProfileUser}
              isDirty={state.isProfileDirty}
              savingProfile={state.savingProfile}
              handleProfileSave={state.handleProfileSave}
              handleResetProfile={state.handleResetProfile}
              saveSuccess={state.saveSuccess}
              avatarUploading={state.avatarUploading}
              onUploadAvatarClick={() => avatarInputRef.current?.click()}
              studioDefaults={state.studioDefaults}
              setStudioDefaults={state.setStudioDefaults}
              isDefaultsDirty={state.isDefaultsDirty}
              savingDefaults={state.savingDefaults}
              defaultsSuccess={state.defaultsSuccess}
              handleSaveStudioDefaults={state.handleSaveStudioDefaults}
              projectsList={state.projectsList}
              analytics={state.analytics}
              navigateTo={navigateTo}
            />
          )}

          {state.activeTab === "ai-models" && (
            <ProfileAIModelsTab addNotification={props.addNotification} />
          )}

          {state.activeTab === "security" && (
            <ProfileSecurityTab
              passwordState={state.passwordState}
              setPasswordState={state.setPasswordState}
              handlePasswordSave={state.handlePasswordSave}
              passwordSuccess={state.passwordSuccess}
              passwordError={state.passwordError}
              apiTokens={state.apiTokens}
              newTokenName={state.newTokenName}
              setNewTokenName={state.setNewTokenName}
              tokenToast={state.tokenToast}
              setTokenToast={state.setTokenToast}
              handleGenerateToken={state.handleGenerateToken}
              handleCopyToastKey={state.handleCopyToastKey}
              handleDeleteToken={state.handleDeleteToken}
              sessions={state.sessions}
              handleTerminateSession={state.handleTerminateSession}
              is2faEnabled={state.is2faEnabled}
              handleToggleMfa={state.handleToggleMfa}
              onExportData={state.handleExportData}
              onDeleteAccount={handleDeleteAccountRequest}
              fetchWithInterceptor={fetchWithInterceptor}
            />
          )}
        </div>
      </div>

      {/* Sign Out Modals */}
      {showSignOutConfirm && (
        <ConfirmModal
          title="Sign Out Confirmation"
          message="Are you sure you want to sign out of your Sonikoma account?"
          accentColor="blue"
          onConfirm={handleAcceptSignOutConfirm}
          onCancel={() => setShowSignOutConfirm(false)}
        />
      )}

      <ComeBackUserModal
        isOpen={showComeBackModal}
        username={user?.full_name || state?.profileUser?.fullName || undefined}
        title="Leaving Sonikoma?"
        message="You are signing out. Your studio projects, custom assets, and workspace configuration are safely stored."
        confirmText="Confirm Sign Out"
        cancelText="Stay Signed In"
        onConfirm={handleFinalSignOut}
        onCancel={() => setShowComeBackModal(false)}
      />

      {/* Delete Account Modals */}
      {showDeleteAccountConfirm && (
        <ConfirmModal
          title="Delete Account Confirmation"
          message="Are you sure you want to delete your account? This action will erase your data and cannot be undone."
          accentColor="red"
          onConfirm={handleAcceptDeleteAccountConfirm}
          onCancel={() => setShowDeleteAccountConfirm(false)}
        />
      )}

      <GoodbyeUserModal
        isOpen={showGoodbyeModal}
        username={user?.full_name || state?.profileUser?.fullName || undefined}
        title="Account Deleted"
        message="Your account deletion process is complete. All projects, generated videos, and assets have been erased."
        confirmText="Return Home"
        cancelText="Close"
        onConfirm={handleFinalDeleteAccount}
        onCancel={() => setShowGoodbyeModal(false)}
      />
    </div>
  );
}
