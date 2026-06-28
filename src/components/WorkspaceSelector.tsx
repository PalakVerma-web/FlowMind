import React, { useState } from "react";
import { FolderGit2, Users, Plus, Check, Briefcase, Settings2, UserPlus } from "lucide-react";
import { Workspace } from "../types";

interface WorkspaceSelectorProps {
  currentWorkspace: Workspace | null;
  workspaces: Workspace[];
  onSelectWorkspace: (w: Workspace) => void;
  onRefreshWorkspaces: () => void;
  addToast: (text: string, type: "success" | "warn") => void;
}

export default function WorkspaceSelector({
  currentWorkspace,
  workspaces,
  onSelectWorkspace,
  onRefreshWorkspaces,
  addToast
}: WorkspaceSelectorProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);

  // Create Workspace Form
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [newProjects, setNewProjects] = useState("Sprint Tasks, Focus Blocks");

  // Invite Member Form
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>("member");

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;

    try {
      const res = await fetch("/api/v1/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newWorkspaceName,
          projects: newProjects.split(",").map(p => p.trim()).filter(Boolean)
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(`Workspace "${data.workspace.name}" established successfully!`, "success");
        onRefreshWorkspaces();
        onSelectWorkspace(data.workspace);
        setShowCreateModal(false);
        setNewWorkspaceName("");
      } else {
        addToast(data.error || "Could not construct workspace.", "warn");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to create workspace.", "warn");
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentWorkspace || !inviteEmail.trim()) return;

    const updatedMembers = [
      ...currentWorkspace.members,
      { email: inviteEmail.trim(), role: inviteRole, name: inviteName.trim() || inviteEmail.split("@")[0] }
    ];

    try {
      const res = await fetch(`/api/v1/workspaces/${currentWorkspace.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ members: updatedMembers })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast(`Dispatched workspace invitation to ${inviteEmail}`, "success");
        onRefreshWorkspaces();
        setShowInviteModal(false);
        setInviteEmail("");
        setInviteName("");
      } else {
        addToast(data.error || "Failed to invite teammate.", "warn");
      }
    } catch (err) {
      console.error(err);
      addToast("Network failure during invite.", "warn");
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 transition-all cursor-pointer"
        >
          <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
          <span>{currentWorkspace ? currentWorkspace.name : "Personal Workspace"}</span>
          <span className="text-[9px] text-slate-400 font-normal">▼</span>
        </button>

        <button
          onClick={() => setShowInviteModal(true)}
          className="p-1.5 text-slate-500 hover:text-indigo-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-all"
          title="Invite workspace colleagues"
        >
          <UserPlus className="w-3.5 h-3.5" />
        </button>
      </div>

      {dropdownOpen && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setDropdownOpen(false)}></div>
          <div className="absolute left-0 mt-2 w-64 bg-white border border-slate-200 shadow-xl rounded-xl p-3 z-30 animate-[slideIn_0.15s_ease-out]">
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest px-2 mb-2">Switch Workspace</p>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {workspaces.map(w => {
                const isActive = currentWorkspace?.id === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      onSelectWorkspace(w);
                      setDropdownOpen(false);
                      addToast(`Switched workspace context to ${w.name}`, "success");
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${isActive ? "bg-indigo-50 font-bold text-indigo-700" : "hover:bg-slate-50 text-slate-600"}`}
                  >
                    <span className="truncate">{w.name}</span>
                    {isActive && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            <div className="h-[1px] bg-slate-100 my-2"></div>

            <button
              onClick={() => {
                setShowCreateModal(true);
                setDropdownOpen(false);
              }}
              className="w-full text-left px-2 py-1.5 rounded-lg text-xs font-bold text-indigo-600 hover:bg-indigo-50 flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Workspace</span>
            </button>
          </div>
        </>
      )}

      {/* CREATE WORKSPACE MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-xl max-w-sm w-full p-6 animate-[slideIn_0.2s_ease-out]">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-2">Establish New Workspace</h3>
            <p className="text-xs text-slate-500 mb-4">Perfect for segmenting projects, freelance clients, or student workgroups.</p>
            
            <form onSubmit={handleCreateWorkspace} className="space-y-3">
              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Workspace Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Acme Marketing"
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Projects (Comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Engineering, Creative Assets, QA"
                  value={newProjects}
                  onChange={(e) => setNewProjects(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVITE MEMBERS MODAL */}
      {showInviteModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-xl max-w-sm w-full p-6 animate-[slideIn_0.2s_ease-out]">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-1 flex items-center gap-1.5">
              <Users className="w-5 h-5 text-indigo-600" />
              Invite Teammates
            </h3>
            <p className="text-xs text-slate-500 mb-4">Add members to collaborate on assignments and schedules.</p>

            <form onSubmit={handleInviteMember} className="space-y-3">
              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Teammate Name</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="john@company.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Teammate Role</label>
                <select
                  value={inviteRole}
                  onChange={(e: any) => setInviteRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                >
                  <option value="member">Workspace Member</option>
                  <option value="admin">Workspace Admin</option>
                </select>
              </div>

              {/* Show current workspace members */}
              <div className="bg-slate-50 border border-slate-200 rounded p-3 my-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Active Teammates ({currentWorkspace?.members.length})</p>
                <div className="space-y-1.5 max-h-24 overflow-y-auto">
                  {currentWorkspace?.members.map((m, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700 truncate">{m.name}</span>
                      <span className="text-[9px] text-indigo-600 bg-indigo-50 px-1.5 rounded capitalize">{m.role}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="flex-1 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold"
                >
                  Send Invitation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
