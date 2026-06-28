import React, { useState } from "react";
import { User, Shield, Volume2, HardDrive, Trash2, Sliders, Music, Zap, Eye, EyeOff, Save, Check } from "lucide-react";
import { UserPreferences, Workspace } from "../types";

interface SettingsViewProps {
  user: UserPreferences | null;
  currentWorkspace: Workspace | null;
  onUpdateUser: (body: Partial<UserPreferences>) => Promise<void>;
  onDeleteAccount: () => void;
  addToast: (text: string, type: "success" | "warn") => void;
}

const AVATARS = ["🎯", "⚡", "🔮", "🚀", "🦊", "🐯", "🐼", "🧠", "💼", "🌟"];

export default function SettingsView({
  user,
  currentWorkspace,
  onUpdateUser,
  onDeleteAccount,
  addToast
}: SettingsViewProps) {
  // General Info
  const [name, setName] = useState(user?.name || "");
  const [avatar, setAvatar] = useState(user?.avatar || "🎯");
  const [occupation, setOccupation] = useState(user?.occupation || "");
  const [country, setCountry] = useState(user?.country || "United States");
  const [timezone, setTimezone] = useState(user?.timezone || "UTC");

  // Cognitive Preferences
  const [deepWorkDuration, setDeepWorkDuration] = useState(user?.deepWorkDuration || 45);
  const [breakInterval, setBreakInterval] = useState(user?.breakInterval || 15);
  const [productiveTime, setProductiveTime] = useState(user?.productiveTime || "morning");
  const [planningStyle, setPlanningStyle] = useState(user?.planningStyle || "balanced");
  const [aiTone, setAiTone] = useState(user?.aiTone || "friendly");
  const [aiAggressiveness, setAiAggressiveness] = useState(user?.aiAggressiveness || "medium");
  const [focusMusic, setFocusMusic] = useState(user?.focusMusic || "Ambient Synth");
  const [weekendWorking, setWeekendWorking] = useState(user?.weekendWorking ?? false);
  const [workingHoursStart, setWorkingHoursStart] = useState(user?.workingHoursStart || "09:00");
  const [workingHoursEnd, setWorkingHoursEnd] = useState(user?.workingHoursEnd || "17:00");

  // Password States
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateUser({
      name,
      avatar,
      occupation,
      country,
      timezone,
      deepWorkDuration,
      breakInterval,
      productiveTime,
      planningStyle,
      aiTone,
      aiAggressiveness,
      focusMusic,
      weekendWorking,
      workingHoursStart,
      workingHoursEnd
    });
    addToast("Profile and work settings saved!", "success");
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      addToast("Please fill in all password fields.", "warn");
      return;
    }

    try {
      const res = await fetch("/api/v1/users/me/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast("Password changed successfully.", "success");
        setCurrentPassword("");
        setNewPassword("");
      } else {
        addToast(data.error || "Incorrect current password.", "warn");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to change credentials.", "warn");
    }
  };

  const handleExportData = async () => {
    try {
      const res = await fetch("/api/v1/tasks");
      const { tasks } = await res.json();
      
      const backup = {
        exportedAt: new Date().toISOString(),
        profile: user,
        workspace: currentWorkspace,
        assignments: tasks
      };

      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `flowmind-export-${user?.name.toLowerCase().replace(/\s+/g, "-")}.json`;
      link.click();
      URL.revokeObjectURL(url);
      addToast("Data exported successfully.", "success");
    } catch (err) {
      console.error(err);
      addToast("Failed to compile workspace backup.", "warn");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2 pb-6">
      
      {/* Column 1 & 2: Forms and sliders */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Profile Settings Box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-3 mb-5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <User className="w-4 h-4 text-indigo-600" />
              Profile Settings
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">Configure your personal and professional profile details.</p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Professional Focus / Occupation</label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-medium text-slate-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-medium text-slate-700"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Active Timezone</label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-medium text-slate-700"
                >
                  <option value="UTC">UTC (Coordinated Universal Time)</option>
                  <option value="America/New_York">EST (America/New York)</option>
                  <option value="America/Chicago">CST (America/Chicago)</option>
                  <option value="America/Denver">MST (America/Denver)</option>
                  <option value="America/Los_Angeles">PST (America/Los Angeles)</option>
                  <option value="Europe/London">GMT (Europe/London)</option>
                  <option value="Europe/Paris">CET (Europe/Paris)</option>
                  <option value="Asia/Tokyo">JST (Asia/Tokyo)</option>
                </select>
              </div>
            </div>

            {/* Avatar Preset Grid Selector */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-2">Preset Account Avatar</label>
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start py-2.5 px-3 bg-slate-50 border border-slate-200 rounded-xl max-w-lg">
                {AVATARS.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    onClick={() => setAvatar(emoji)}
                    className={`w-8 h-8 rounded text-base flex items-center justify-center transition-all ${avatar === emoji ? "bg-indigo-600 text-white scale-110" : "hover:bg-slate-200"}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile Settings</span>
            </button>
          </form>
        </div>

        {/* Cognitive & Flow Preferences Box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-3 mb-5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-indigo-600" />
              Focus & Work Preferences
            </h3>
            <p className="text-[11px] text-slate-500 mt-1">Calibrate focus windows, break intervals, and audio preferences.</p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-5">
            {/* Range Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div>
                <div className="flex justify-between items-center text-xs font-bold mb-1">
                  <span className="text-slate-500 uppercase text-[9px] tracking-wider">Deep Work Target (Minutes)</span>
                  <span className="text-indigo-600 font-mono">{deepWorkDuration}m</span>
                </div>
                <input
                  type="range"
                  min="20"
                  max="120"
                  step="5"
                  value={deepWorkDuration}
                  onChange={(e) => setDeepWorkDuration(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between items-center text-xs font-bold mb-1">
                  <span className="text-slate-500 uppercase text-[9px] tracking-wider">Break Buffer Interval</span>
                  <span className="text-indigo-600 font-mono">{breakInterval}m</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="45"
                  step="5"
                  value={breakInterval}
                  onChange={(e) => setBreakInterval(parseInt(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Productive peak</label>
                <select
                  value={productiveTime}
                  onChange={(e: any) => setProductiveTime(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  <option value="morning">Morning peak (7 AM - 12 PM)</option>
                  <option value="afternoon">Afternoon peak (12 PM - 5 PM)</option>
                  <option value="evening">Evening focus (5 PM - 9 PM)</option>
                  <option value="night">Night owl (9 PM - 1 AM)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Time Block Buffer Style</label>
                <select
                  value={planningStyle}
                  onChange={(e: any) => setPlanningStyle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  <option value="balanced">Balanced Blocks (70% density)</option>
                  <option value="pack">Pack My Day (Maximize output, tight breaks)</option>
                  <option value="breathe">Leave Breathing Room (30m buffers)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">AI Aggressiveness</label>
                <select
                  value={aiAggressiveness}
                  onChange={(e: any) => setAiAggressiveness(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  <option value="low">Gentle Reminders</option>
                  <option value="medium">Standard Time-boxing Warnings</option>
                  <option value="high">Strict ADHD/Procrastination Audits</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Default Focus audio Preset</label>
                <select
                  value={focusMusic}
                  onChange={(e) => setFocusMusic(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  <option value="Ambient Synth">Ambient Synth Loop</option>
                  <option value="Lo-Fi Beats">Lo-Fi Beats Stream</option>
                  <option value="Rain & Nature">Rain & Forest Nature</option>
                  <option value="None">Silent focus</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Workday Start Time</label>
                <input
                  type="time"
                  value={workingHoursStart}
                  onChange={(e) => setWorkingHoursStart(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 outline-none font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Workday End Time</label>
                <input
                  type="time"
                  value={workingHoursEnd}
                  onChange={(e) => setWorkingHoursEnd(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 outline-none font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50/50 border border-indigo-100 rounded-xl">
              <input
                type="checkbox"
                id="wknd"
                checked={weekendWorking}
                onChange={(e) => setWeekendWorking(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <label htmlFor="wknd" className="text-xs text-indigo-900 cursor-pointer font-medium select-none">
                Factor in Weekend Work (Enable schedule suggestions on Saturdays and Sundays)
              </label>
            </div>

            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Save Preferences</span>
            </button>
          </form>
        </div>

      </div>

      {/* Column 3: Security, Export, Account Deletion */}
      <div className="space-y-6">
        
        {/* Security / Password reset */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-2 mb-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-indigo-600" />
              Security credentials
            </h3>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-3.5">
            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Current Password</label>
              <input
                type="password"
                required
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
              />
            </div>

            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">New Password</label>
              <input
                type="password"
                required
                placeholder="Enter new strong password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold transition-all"
            >
              Change Password
            </button>
          </form>
        </div>

        {/* Export / Backups */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="border-b border-slate-100 pb-2 mb-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <HardDrive className="w-4 h-4 text-indigo-600" />
              Data Portability
            </h3>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed mb-4">
            Download a backup of your profile details, workspaces, task checklists, and calendar events.
          </p>

          <button
            onClick={handleExportData}
            className="w-full py-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition-all"
          >
            Export Complete Archive
          </button>
        </div>

        {/* Account Purge / Danger zone */}
        <div className="bg-red-50/40 border border-red-200 rounded-2xl p-6 shadow-sm">
          <h3 className="text-xs font-bold text-red-800 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
            <Trash2 className="w-4 h-4 text-red-600" />
            Danger Zone
          </h3>
          <p className="text-[11px] text-red-700/80 leading-relaxed mb-4">
            Completely delete your user account, workspaces, and calendar blocks. This action cannot be undone.
          </p>

          <button
            onClick={() => {
              if (window.confirm("Are you absolutely sure you want to permanently delete your user profile and all workspace data? This cannot be undone.")) {
                onDeleteAccount();
              }
            }}
            className="w-full py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs transition-colors"
          >
            Purge All Account Data
          </button>
        </div>

      </div>

    </div>
  );
}
