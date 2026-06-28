import React, { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ListTodo,
  Calendar as CalendarIcon,
  Settings as SettingsIcon,
  Mic,
  MicOff,
  Bell,
  LogOut,
  Sparkles,
  Search,
  Menu,
  X,
  Plus,
  Info
} from "lucide-react";
import { Task, PlannerItem, Notification, CalendarEvent, UserPreferences, Workspace } from "./types";
import { calculateDeadlineRisk } from "./riskEngine";

// Modular Imports
import AuthScreen from "./components/AuthScreen";
import WorkspaceSelector from "./components/WorkspaceSelector";
import DashboardView from "./components/DashboardView";
import TaskManagerView from "./components/TaskManagerView";
import CalendarView from "./components/CalendarView";
import SettingsView from "./components/SettingsView";

export default function App() {
  // Navigation & View Layout
  const [currentTab, setCurrentTab] = useState<"dashboard" | "tasks" | "calendar" | "settings">("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // State Contexts
  const [user, setUser] = useState<UserPreferences | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [authChecking, setAuthChecking] = useState(true);
  
  const [tasks, setTasks] = useState<Task[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [planner, setPlanner] = useState<PlannerItem[]>([]);
  const [plannerLoading, setPlannerLoading] = useState(false);

  // Deadline Risk States
  const [taskRiskFilter, setTaskRiskFilter] = useState<string>("all");
  const [taskSortOption, setTaskSortOption] = useState<string>("default");
  const previousRisksRef = useRef<Record<string, string>>({});

  // Monitor task risk category transitions to create intelligent notifications
  useEffect(() => {
    if (!tasks || tasks.length === 0) return;

    const currentRisks: Record<string, string> = {};
    const transitions: { taskTitle: string; oldRisk: string; newRisk: string }[] = [];

    tasks.forEach(task => {
      if (task.status !== "open") return;
      const analysis = calculateDeadlineRisk(task, calendarEvents, user);
      const prevRisk = previousRisksRef.current[task.id];
      currentRisks[task.id] = analysis.level;

      // Only notify if we already had a recorded state for this task to avoid initial spam
      if (prevRisk && prevRisk !== analysis.level) {
        transitions.push({
          taskTitle: task.title,
          oldRisk: prevRisk,
          newRisk: analysis.level
        });
      }
    });

    // Update the ref with current states
    previousRisksRef.current = { ...previousRisksRef.current, ...currentRisks };

    if (transitions.length > 0) {
      transitions.forEach(async (t) => {
        const riskLabels: Record<string, string> = {
          safe: "🟢 Safe",
          attention: "🟡 Attention",
          high: "🟠 High Risk",
          critical: "🔴 Critical"
        };
        const title = `⚠️ Risk Level Shifted`;
        const body = `"${t.taskTitle}" changed from ${riskLabels[t.oldRisk]} to ${riskLabels[t.newRisk]}.`;

        addToast(`${t.taskTitle}: ${riskLabels[t.newRisk]}`, t.newRisk === "critical" || t.newRisk === "high" ? "warn" : "success");

        try {
          await fetch("/api/v1/notifications", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title,
              body,
              type: t.newRisk === "critical" || t.newRisk === "high" ? "deadline_alert" : "info"
            })
          });
          fetchNotifications();
        } catch (err) {
          console.error("Failed to record risk notification:", err);
        }
      });
    }
  }, [tasks, calendarEvents]);

  // Global Quick Add Modal State
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddTitle, setQuickAddTitle] = useState("");
  const [quickAddPriority, setQuickAddPriority] = useState<'critical' | 'high' | 'medium' | 'low'>("medium");
  const [quickAddDue, setQuickAddDue] = useState("");
  const [quickAddEst, setQuickAddEst] = useState(45);

  // Search Query (Header Context filter)
  const [searchQuery, setSearchQuery] = useState("");

  // Speech Recognition
  const [isListening, setIsListening] = useState(false);
  const [micPermissionDenied, setMicPermissionDenied] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Check microphone permission on mount
  useEffect(() => {
    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions.query({ name: 'microphone' as any }).then((permissionStatus) => {
        if (permissionStatus.state === 'denied') {
          setMicPermissionDenied(true);
        } else if (permissionStatus.state === 'granted') {
          setMicPermissionDenied(false);
        }
        permissionStatus.onchange = () => {
          if (permissionStatus.state === 'denied') {
            setMicPermissionDenied(true);
          } else {
            setMicPermissionDenied(false);
          }
        };
      }).catch(err => console.warn("Permissions query error:", err));
    }
  }, []);

  // Custom Toast Message list
  const [toasts, setToasts] = useState<{ id: string; text: string; type: "success" | "warn" }[]>([]);

  const addToast = (text: string, type: "success" | "warn" = "success") => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Initial Sync on Mount
  useEffect(() => {
    fetchSession();
  }, []);

  // Sync related data when workspace or user changes
  useEffect(() => {
    if (user) {
      fetchTasks();
      fetchCalendar();
      fetchNotifications();
      fetchPlanner();
      fetchWorkspaces();
    }
  }, [user, workspace?.id]);

  // Polling notifications loop every 12 seconds
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchNotifications();
    }, 12000);
    return () => clearInterval(interval);
  }, [user]);

  const fetchSession = async () => {
    try {
      const res = await fetch("/api/v1/auth/me");
      const data = await res.json();
      if (data.user) {
        setUser(data.user);
        setWorkspace(data.workspace);
      } else {
        setUser(null);
        setWorkspace(null);
      }
    } catch (err) {
      console.error("Session verification failed:", err);
    } finally {
      setAuthChecking(false);
    }
  };

  const fetchWorkspaces = async () => {
    try {
      const res = await fetch("/api/v1/workspaces");
      const data = await res.json();
      if (data.workspaces) {
        setWorkspaces(data.workspaces);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTasks = async () => {
    try {
      const res = await fetch("/api/v1/tasks");
      const data = await res.json();
      if (data.tasks) {
        setTasks(data.tasks);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCalendar = async () => {
    try {
      const res = await fetch("/api/v1/calendar/events");
      const data = await res.json();
      if (data.events) {
        setCalendarEvents(data.events);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/v1/notifications");
      const data = await res.json();
      if (data.notifications) {
        setNotifications(data.notifications);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPlanner = async () => {
    try {
      const res = await fetch("/api/v1/planner/today");
      const data = await res.json();
      if (data.plan) {
        setPlanner(data.plan);
      } else {
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRefreshPlan = async () => {
    setPlannerLoading(true);
    try {
      const res = await fetch("/api/v1/planner/refresh", { method: "POST" });
      const data = await res.json();
      if (data.plan) {
        setPlanner(data.plan);
        addToast("Workspace schedule blocks updated with Gemini!", "success");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to refresh schedule blocks.", "warn");
    } finally {
      setPlannerLoading(false);
    }
  };

  // Auth Operations
  const handleLoginSuccess = (usr: UserPreferences, wk: Workspace) => {
    setUser(usr);
    setWorkspace(wk);
    setCurrentTab("dashboard");
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      localStorage.removeItem("flowmind_session_token");
      setUser(null);
      setWorkspace(null);
      addToast("Successfully signed out.", "success");
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateUser = async (body: Partial<UserPreferences>) => {
    try {
      const res = await fetch("/api/v1/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setUser(data.user);
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAccount = async () => {
    try {
      const res = await fetch("/api/v1/users/me/delete", { method: "POST" });
      if (res.ok) {
        localStorage.removeItem("flowmind_session_token");
        setUser(null);
        setWorkspace(null);
        addToast("Account and workspace elements completely purged.", "warn");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Task Operations
  const handleAddTask = async (
    title: string,
    priority: 'critical' | 'high' | 'medium' | 'low',
    due: string,
    est: number,
    tagStr: string,
    project: string
  ) => {
    try {
      const tags = tagStr.split(",").map(t => t.trim()).filter(Boolean);
      const res = await fetch("/api/v1/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          priority,
          dueDate: due || undefined,
          estimatedMinutes: est,
          tags,
          projectId: project || undefined
        })
      });
      if (res.ok) {
        addToast(`Assignment "${title}" queued!`, "success");
        fetchTasks();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpdateTask = async (id: string, body: Partial<Task>) => {
    try {
      const res = await fetch(`/api/v1/tasks/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      if (res.ok) {
        fetchTasks();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/tasks/${id}`, { method: "DELETE" });
      if (res.ok) {
        addToast("Task assignment discarded.", "warn");
        fetchTasks();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCompleteTask = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/tasks/${id}/complete`, { method: "POST" });
      if (res.ok) {
        addToast("Productivity metrics updated successfully!", "success");
        fetchTasks();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDuplicateTask = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/tasks/${id}/duplicate`, { method: "POST" });
      if (res.ok) {
        addToast("Task assignment duplicated successfully.", "success");
        fetchTasks();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Calendar Operations
  const handleAddCalendarEvent = async (title: string, start: string, end: string, description: string) => {
    try {
      const res = await fetch("/api/v1/calendar/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, start, end, description })
      });
      if (res.ok) {
        fetchCalendar();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCalendarEvent = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/calendar/events/${id}`, { method: "DELETE" });
      if (res.ok) {
        addToast("Calendar busy block cleared.", "warn");
        fetchCalendar();
        handleRefreshPlan();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleScheduleTaskBlock = async (taskId: string, start: string, duration: number) => {
    const taskObj = tasks.find(t => t.id === taskId);
    if (!taskObj) return;

    const startDate = new Date(start);
    const endDate = new Date(startDate.getTime() + duration * 60 * 1000);

    await handleAddCalendarEvent(
      `🎯 Time-Box: ${taskObj.title}`,
      start,
      endDate.toISOString(),
      `Dedicated FlowMind scheduled concentration block for "${taskObj.title}"`
    );
  };

  // Toast notifications dismissal helper
  const handleDismissAlerts = async () => {
    try {
      const res = await fetch("/api/v1/notifications/read-all", { method: "POST" });
      if (res.ok) {
        fetchNotifications();
        addToast("Cleared critical dashboard alerts.", "success");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Voice speech transcription
  const handleToggleVoice = async () => {
    if (micPermissionDenied) {
      addToast("Microphone access is denied. Please enable it in browser settings.", "warn");
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      addToast("Speech transcription not supported in this browser.", "warn");
      return;
    }

    // Try requesting permission explicitly if status is not known yet, but only once
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Release microphone stream immediately after checking/getting permission
      stream.getTracks().forEach(track => track.stop());
      setMicPermissionDenied(false);
    } catch (err) {
      console.warn("Microphone access denied:", err);
      setMicPermissionDenied(true);
      addToast("Microphone access was denied. Voice controls are disabled.", "warn");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      addToast("Listening... Describe your task.", "success");
    };

    rec.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      setQuickAddTitle(transcript);
      setQuickAddOpen(true);
      addToast(`Captured: "${transcript}"`, "success");
    };

    rec.onerror = (e: any) => {
      console.error("Speech recognition error:", e);
      setIsListening(false);
      if (e.error === "not-allowed" || e.error === "permission-blocked") {
        setMicPermissionDenied(true);
        addToast("Microphone permission denied. Voice controls disabled.", "warn");
      } else if (e.error === "no-speech") {
        // Silently end without repeated annoying warnings
        console.log("Speech recognition timeout: no speech detected.");
      } else if (e.error !== "aborted") {
        addToast(`Voice input error: ${e.error}`, "warn");
      }
    };

    rec.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = rec;
    rec.start();
  };

  const handleGlobalQuickAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickAddTitle.trim()) return;

    await handleAddTask(quickAddTitle, quickAddPriority, quickAddDue, quickAddEst, "", "");
    setQuickAddTitle("");
    setQuickAddDue("");
    setQuickAddOpen(false);
  };

  // Computed badges
  const unreadNotifications = notifications.filter(n => !n.read);

  // While initializing or checking credentials, display a polished loading state
  if (authChecking) {
    return (
      <div className="w-full h-screen bg-slate-900 flex flex-col items-center justify-center font-sans relative overflow-hidden">
        <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl translate-x-1/2 translate-y-1/2"></div>
        <div className="flex flex-col items-center gap-4 relative z-10">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-indigo-600/30 animate-[pulse_1.5s_infinite]">
            FM
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <h2 className="text-sm font-bold text-slate-200 tracking-tight">Synchronizing FlowMind Workspace</h2>
            <p className="text-[11px] text-slate-400">Restoring your custom time-blocking parameters...</p>
          </div>
        </div>
      </div>
    );
  }

  // If no active authenticated session, present the premium auth view
  if (!user) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} addToast={addToast} />;
  }

  return (
    <div className="w-full h-screen bg-[#f0f0ee] text-slate-900 flex flex-col font-sans overflow-hidden">
      
      {/* Absolute floating toast overlay */}
      <div className="fixed top-16 right-6 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-start gap-2 border animate-[slideIn_0.2s_ease-out] ${
              t.type === "warn" 
                ? "bg-amber-50 border-amber-200 text-amber-800" 
                : "bg-emerald-50 border-emerald-200 text-emerald-800"
            }`}
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      {/* --- PREMIUM TOP HEADER --- */}
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-20 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 hover:bg-slate-100 rounded-lg md:hidden text-slate-600 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-sm shadow-md">
            FM
          </div>
          <span className="font-extrabold text-sm tracking-tight text-slate-800 hidden sm:block">FlowMind</span>
          
          <div className="h-4 w-[1px] bg-slate-200 hidden md:block"></div>

          {/* Real Workspaces selector */}
          <div className="hidden sm:block">
            <WorkspaceSelector
              currentWorkspace={workspace}
              workspaces={workspaces}
              onSelectWorkspace={(w) => {
                setWorkspace(w);
              }}
              onRefreshWorkspaces={fetchWorkspaces}
              addToast={addToast}
            />
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2.5">
          {/* Quick Voice capture */}
          <button
            onClick={handleToggleVoice}
            disabled={micPermissionDenied}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              micPermissionDenied
                ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60"
                : isListening 
                  ? "bg-red-50 border-red-300 text-red-600 animate-pulse" 
                  : "text-slate-600 hover:bg-slate-50 border-slate-200 bg-white"
            }`}
            title={micPermissionDenied ? "Voice input disabled (microphone access denied)" : "Voice transcribe new task"}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          {/* Global New Task modal toggle */}
          <button
            onClick={() => setQuickAddOpen(true)}
            className="px-3.5 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg shadow-md hover:shadow-indigo-600/10 transition-all flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Task</span>
          </button>

          {/* Notification Alert Count Bell */}
          <div className="relative">
            <button
              onClick={handleDismissAlerts}
              className={`p-2 rounded-xl border transition-all relative cursor-pointer ${
                unreadNotifications.length > 0 
                  ? "bg-amber-50 border-amber-200 text-amber-600" 
                  : "text-slate-500 border-slate-200 hover:bg-slate-50 bg-white"
              }`}
              title="Dismiss critical notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-amber-500 text-white text-[8px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {unreadNotifications.length}
                </span>
              )}
            </button>
          </div>

          <div className="h-4 w-[1px] bg-slate-200 hidden sm:block"></div>

          {/* User profile dropdown action */}
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-base border border-slate-200 shadow-sm">
              {user.avatar || "🎯"}
            </span>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-indigo-600 rounded-xl transition-colors cursor-pointer"
              title="Sign Out Session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* --- MAIN PAGE CONTENT --- */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* --- SIDEBAR NAVIGATION --- */}
        <aside className={`w-64 bg-white border-r border-slate-200 p-4 shrink-0 flex flex-col justify-between z-10 transition-transform duration-200 fixed md:static inset-y-0 left-0 ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}`}>
          <div className="space-y-6">
            <div className="flex items-center justify-between md:hidden pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500">Navigation Menu</span>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-slate-100 rounded text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Navigation links */}
            <nav className="space-y-1.5">
              <button
                onClick={() => { setCurrentTab("dashboard"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === "dashboard" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <LayoutDashboard className="w-4 h-4 shrink-0" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => { setCurrentTab("tasks"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === "tasks" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <ListTodo className="w-4 h-4 shrink-0" />
                <span>Task Manager</span>
              </button>

              <button
                onClick={() => { setCurrentTab("calendar"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === "calendar" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <CalendarIcon className="w-4 h-4 shrink-0" />
                <span>Calendar</span>
              </button>

              <button
                onClick={() => { setCurrentTab("settings"); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${currentTab === "settings" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50"}`}
              >
                <SettingsIcon className="w-4 h-4 shrink-0" />
                <span>Settings</span>
              </button>
            </nav>
          </div>

          {/* Quick Info Block */}
          <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/60 text-[11px] text-slate-500 leading-relaxed font-medium">
            <p className="font-bold text-slate-700 mb-1 flex items-center gap-1 text-[10px] uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Active Workspace
            </p>
            Connected to <strong>{workspace ? workspace.name : "Personal Workspace"}</strong>
          </div>
        </aside>

        {/* --- MOBILE DETACHED NAVIGATION BACKGROUND --- */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs z-5 md:hidden" onClick={() => setMobileMenuOpen(false)}></div>
        )}

        {/* --- CORE MAIN SCREEN ROUTER VIEW --- */}
        <main className="flex-1 overflow-hidden p-4 sm:p-6 md:p-8 relative h-full">
          {currentTab === "dashboard" && (
            <DashboardView
              tasks={tasks}
              planner={planner}
              plannerLoading={plannerLoading}
              currentWorkspace={workspace}
              onRefreshPlanner={handleRefreshPlan}
              onAddTask={handleAddTask}
              onScheduleToCalendar={(item) => handleScheduleTaskBlock(item.taskId, item.suggestedStartTime, item.durationMinutes)}
              onCompleteTask={handleCompleteTask}
              addToast={addToast}
              calendarEvents={calendarEvents}
              onSelectRiskCategory={(category) => {
                setTaskRiskFilter(category);
                setCurrentTab("tasks");
              }}
            />
          )}

          {currentTab === "tasks" && (
            <TaskManagerView
              tasks={tasks}
              currentWorkspace={workspace}
              onAddTask={handleAddTask}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onCompleteTask={handleCompleteTask}
              onDuplicateTask={handleDuplicateTask}
              addToast={addToast}
              calendarEvents={calendarEvents}
              riskFilter={taskRiskFilter}
              onRiskFilterChange={setTaskRiskFilter}
              sortOption={taskSortOption}
              onSortOptionChange={setTaskSortOption}
            />
          )}

          {currentTab === "calendar" && (
            <CalendarView
              events={calendarEvents}
              tasks={tasks}
              onAddEvent={handleAddCalendarEvent}
              onDeleteEvent={handleDeleteCalendarEvent}
              onScheduleTaskBlock={handleScheduleTaskBlock}
              addToast={addToast}
            />
          )}

          {currentTab === "settings" && (
            <SettingsView
              user={user}
              currentWorkspace={workspace}
              onUpdateUser={handleUpdateUser}
              onDeleteAccount={handleDeleteAccount}
              addToast={addToast}
            />
          )}
        </main>
      </div>

      {/* --- RESPONSIVE MOBILE TAP BAR --- */}
      <nav className="h-14 bg-white border-t border-slate-200 flex items-center justify-around px-4 shrink-0 md:hidden z-20">
        <button
          onClick={() => setCurrentTab("dashboard")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${currentTab === "dashboard" ? "text-indigo-600 font-extrabold" : "text-slate-500"}`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Center</span>
        </button>

        <button
          onClick={() => setCurrentTab("tasks")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${currentTab === "tasks" ? "text-indigo-600 font-extrabold" : "text-slate-500"}`}
        >
          <ListTodo className="w-4 h-4" />
          <span>Tasks</span>
        </button>

        <button
          onClick={() => setCurrentTab("calendar")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${currentTab === "calendar" ? "text-indigo-600 font-extrabold" : "text-slate-500"}`}
        >
          <CalendarIcon className="w-4 h-4" />
          <span>Calendar</span>
        </button>

        <button
          onClick={() => setCurrentTab("settings")}
          className={`flex flex-col items-center gap-1 text-[10px] font-bold ${currentTab === "settings" ? "text-indigo-600 font-extrabold" : "text-slate-500"}`}
        >
          <SettingsIcon className="w-4 h-4" />
          <span>Prefs</span>
        </button>
      </nav>

      {/* --- GLOBAL QUICK ADD OVERLAY MODAL --- */}
      {quickAddOpen && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-sm w-full p-6 animate-[slideIn_0.2s_ease-out]">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-3">Quick Task Assignment</h3>

            <form onSubmit={handleGlobalQuickAddSubmit} className="space-y-3.5">
              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Task Assignment Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Gather literary notes"
                  value={quickAddTitle}
                  onChange={(e) => setQuickAddTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Priority</label>
                  <select
                    value={quickAddPriority}
                    onChange={(e: any) => setQuickAddPriority(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="critical">🔴 Critical</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="low">🟢 Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Est. Minutes</label>
                  <input
                    type="number"
                    value={quickAddEst}
                    onChange={(e) => setQuickAddEst(parseInt(e.target.value) || 45)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Target Date</label>
                <input
                  type="date"
                  value={quickAddDue}
                  onChange={(e) => setQuickAddDue(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuickAddOpen(false)}
                  className="flex-1 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-all cursor-pointer"
                >
                  Add Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
