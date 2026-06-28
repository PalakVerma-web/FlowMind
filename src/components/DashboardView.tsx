import React, { useState, useEffect } from "react";
import { Sparkles, Clock, CheckCircle2, Play, Pause, RotateCcw, Volume2, Plus, Zap, AlertCircle, RefreshCw, Calendar, Flame } from "lucide-react";
import { Task, PlannerItem, Workspace, CalendarEvent } from "../types";
import RiskSummaryCard from "./RiskSummaryCard";

interface DashboardViewProps {
  tasks: Task[];
  planner: PlannerItem[];
  plannerLoading: boolean;
  currentWorkspace: Workspace | null;
  onRefreshPlanner: () => void;
  onAddTask: (title: string, priority: 'critical' | 'high' | 'medium' | 'low', due: string, est: number, tagStr: string, project: string) => Promise<void>;
  onScheduleToCalendar: (item: PlannerItem) => void;
  onCompleteTask: (id: string) => void;
  addToast: (text: string, type: "success" | "warn") => void;
  calendarEvents: CalendarEvent[];
  onSelectRiskCategory: (category: "critical" | "high" | "attention" | "safe") => void;
}

export default function DashboardView({
  tasks,
  planner,
  plannerLoading,
  currentWorkspace,
  onRefreshPlanner,
  onAddTask,
  onScheduleToCalendar,
  onCompleteTask,
  addToast,
  calendarEvents,
  onSelectRiskCategory
}: DashboardViewProps) {
  // Focus Timer States
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [timerSeconds, setTimerSeconds] = useState(2700); // 45 minutes default
  const [timerMax, setTimerMax] = useState(2700);
  const [timerActive, setTimerActive] = useState(false);
  const [focusMusic, setFocusMusic] = useState("Ambient Synth");

  // Quick Task Entry States
  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState<'critical' | 'high' | 'medium' | 'low'>("medium");
  const [quickDue, setQuickDue] = useState("");
  const [quickEst, setQuickEst] = useState(30);
  const [quickTags, setQuickTags] = useState("");
  const [quickProject, setQuickProject] = useState("");

  const openTasks = tasks.filter(t => t.status === "open");
  const completedTasks = tasks.filter(t => t.status === "completed");

  // Automatically select first task if none selected
  useEffect(() => {
    if (!selectedTaskId && openTasks.length > 0) {
      setSelectedTaskId(openTasks[0].id);
    }
  }, [openTasks, selectedTaskId]);

  // Focus Timer Loop
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(s => s - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerActive) {
      setTimerActive(false);
      addToast("Focus Block completed! Exceptional deep work session recorded.", "success");
      // Log some actual focus minutes
      if (selectedTaskId) {
        handleLogFocusMinutes(selectedTaskId, Math.round(timerMax / 60));
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  const handleLogFocusMinutes = async (taskId: string, mins: number) => {
    try {
      const taskObj = tasks.find(t => t.id === taskId);
      if (!taskObj) return;

      const currentActual = taskObj.actualMinutes || 0;
      const res = await fetch(`/api/v1/tasks/${taskId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualMinutes: currentActual + mins })
      });
      if (res.ok) {
        addToast(`Registered ${mins} focus minutes to task "${taskObj.title}"`, "success");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    await onAddTask(quickTitle, quickPriority, quickDue, quickEst, quickTags, quickProject);
    setQuickTitle("");
    setQuickDue("");
    setQuickTags("");
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Productivity Analytics calculated metrics
  const totalDueToday = tasks.filter(t => t.dueDate?.startsWith(new Date().toISOString().split("T")[0])).length;
  const completedToday = completedTasks.filter(t => t.completedAt?.startsWith(new Date().toISOString().split("T")[0])).length;
  
  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;
  const totalFocusTime = tasks.reduce((acc, t) => acc + (t.actualMinutes || 0), 0);

  return (
    <div className="space-y-6">
      
      {/* Dynamic Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-100 text-indigo-700 text-[9px] font-bold tracking-wider uppercase">Overview</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Focus & Intelligent Schedule</h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onRefreshPlanner}
            disabled={plannerLoading}
            className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${plannerLoading ? "animate-spin" : ""}`} />
            <span>Regenerate Focus Schedule</span>
          </button>
        </div>
      </div>

      {/* Grid: Bento Focus Timer & Productivity Index */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Bento Focus Block Timer */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-6 text-white flex flex-col justify-between relative overflow-hidden shadow-xl">
          {/* Audio Ripples animation overlay when active */}
          {timerActive && (
            <div className="absolute inset-x-0 bottom-0 h-16 flex items-end justify-center gap-1 opacity-20 pointer-events-none">
              <div className="w-1.5 bg-indigo-500 rounded-t animate-[pulse_1s_infinite_0.1s]" style={{ height: '30%' }}></div>
              <div className="w-1.5 bg-indigo-400 rounded-t animate-[pulse_0.8s_infinite_0.3s]" style={{ height: '60%' }}></div>
              <div className="w-1.5 bg-indigo-600 rounded-t animate-[pulse_1.2s_infinite_0.5s]" style={{ height: '45%' }}></div>
              <div className="w-1.5 bg-indigo-300 rounded-t animate-[pulse_0.9s_infinite_0.2s]" style={{ height: '80%' }}></div>
              <div className="w-1.5 bg-indigo-500 rounded-t animate-[pulse_1.1s_infinite_0.4s]" style={{ height: '50%' }}></div>
            </div>
          )}

          <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-indigo-400 shrink-0" />
              Focus Timer
            </span>

            <div className="flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-slate-400" />
              <select
                value={focusMusic}
                onChange={(e) => setFocusMusic(e.target.value)}
                className="bg-slate-800 border-none text-[10px] rounded px-2 py-0.5 text-slate-300 focus:outline-none"
              >
                <option value="Ambient Synth">Ambient Synth</option>
                <option value="Lo-Fi Beats">Lo-Fi Beats</option>
                <option value="Rain & Nature">Rain & Nature</option>
                <option value="None">Silent</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col items-center py-6">
            <h2 className="text-5xl font-black tracking-tight font-mono text-white mb-2">
              {formatTime(timerSeconds)}
            </h2>
            
            {/* Active Task Selector */}
            <div className="max-w-xs w-full text-center">
              <select
                value={selectedTaskId}
                onChange={(e) => {
                  setSelectedTaskId(e.target.value);
                  const found = tasks.find(t => t.id === e.target.value);
                  if (found) {
                    const duration = (found.estimatedMinutes || 45) * 60;
                    setTimerSeconds(duration);
                    setTimerMax(duration);
                  }
                }}
                className="w-full bg-slate-800/80 border border-slate-700 text-xs rounded-lg px-3 py-1.5 text-slate-200 text-center font-medium focus:outline-none"
              >
                <option value="">-- Select a Task to Focus --</option>
                {openTasks.map(t => (
                  <option key={t.id} value={t.id}>{t.title} ({t.estimatedMinutes || 45}m)</option>
                ))}
              </select>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3 mt-4">
            <button
              onClick={() => {
                setTimerSeconds(timerMax);
                setTimerActive(false);
                addToast("Focus timer reset.", "success");
              }}
              className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded-full transition-colors cursor-pointer"
              title="Reset Timer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => setTimerActive(!timerActive)}
              className={`px-6 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow ${timerActive ? "bg-amber-600 hover:bg-amber-700 text-white" : "bg-indigo-600 hover:bg-indigo-700 text-white"}`}
            >
              {timerActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{timerActive ? "Pause Timer" : "Start Session"}</span>
            </button>

            <button
              onClick={() => {
                if (timerSeconds > 60) {
                  setTimerSeconds(s => s - 60);
                }
              }}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-[10px] rounded text-slate-300 font-mono"
            >
              -1m
            </button>
            <button
              onClick={() => {
                setTimerSeconds(s => s + 60);
                setTimerMax(m => m + 60);
              }}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-[10px] rounded text-slate-300 font-mono"
            >
              +1m
            </button>
          </div>
        </div>

        {/* Cognitive Load Metric Bento */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1">
              <Zap className="w-4 h-4 text-indigo-600" />
              Today's Progress
            </h3>
            <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
              Real-time visualization of task completion rate and productive hours. Keep up the momentum!
            </p>
          </div>

          {/* SVG Ring Progress */}
          <div className="flex items-center justify-center py-2 relative">
            <svg className="w-28 h-28 transform -rotate-90">
              <circle cx="56" cy="56" r="48" className="stroke-slate-100" strokeWidth="8" fill="none" />
              <circle
                cx="56"
                cy="56"
                r="48"
                className="stroke-indigo-600 transition-all duration-500"
                strokeWidth="8"
                strokeDasharray={2 * Math.PI * 48}
                strokeDashoffset={2 * Math.PI * 48 * (1 - completionRate / 100)}
                fill="none"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-black text-slate-900">{completionRate}%</span>
              <span className="text-[8px] text-slate-400 uppercase font-mono">Completion</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center pt-4 border-t border-slate-100 mt-4">
            <div>
              <p className="text-[9px] text-slate-400 uppercase font-mono">Completed Today</p>
              <p className="text-base font-extrabold text-slate-800">{completedToday} / {totalDueToday || 1}</p>
            </div>
            <div>
              <p className="text-[9px] text-slate-400 uppercase font-mono">Hours Focused</p>
              <p className="text-base font-extrabold text-slate-800">{(totalFocusTime / 60).toFixed(1)}h</p>
            </div>
          </div>
        </div>

      </div>

      {/* Main Grid: AI Focused Planner, Deadline Risk & Rapid Create */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Today's Focus Action Plan */}
        <div className="lg:col-span-1 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Today's Focus Schedule
            </span>
            <span className="text-[9px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full font-mono uppercase">
              Schedule
            </span>
          </div>

          {plannerLoading ? (
            <div className="space-y-3 py-6">
              <div className="h-6 bg-slate-100 rounded animate-pulse w-3/4"></div>
              <div className="h-6 bg-slate-100 rounded animate-pulse w-5/6"></div>
              <div className="h-6 bg-slate-100 rounded animate-pulse w-2/3"></div>
            </div>
          ) : planner.length > 0 ? (
            <div className="space-y-3.5">
              {planner.map((item, index) => {
                const startTime = new Date(item.suggestedStartTime);
                const formattedTime = startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                return (
                  <div key={item.taskId + index} className="p-3 bg-slate-50 border border-slate-200/60 rounded-xl flex items-start gap-3 hover:border-indigo-200 transition-all group">
                    <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 text-[10px] flex items-center justify-center font-bold shrink-0 mt-0.5">
                      {index + 1}
                    </span>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-bold text-indigo-600 flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {formattedTime} ({item.durationMinutes}m)
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => onScheduleToCalendar(item)}
                            className="text-[10px] text-indigo-600 hover:text-indigo-800 font-bold bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5 cursor-pointer"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Book Calendar</span>
                          </button>
                        </div>
                      </div>

                      <h4 className="text-xs font-bold text-slate-900 truncate">{item.title}</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-relaxed italic">"{item.reason}"</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 text-slate-400 bg-slate-50 border border-slate-200/50 rounded-xl">
              <Sparkles className="w-10 h-10 mx-auto mb-2 text-indigo-400 opacity-70 animate-pulse" />
              <p className="text-xs font-bold text-slate-800">Your custom focus schedule is clear</p>
              <p className="text-[11px] max-w-xs mx-auto mt-1">
                Create tasks with estimated durations and click 'Regenerate Focus Schedule' to build your schedule.
              </p>
            </div>
          )}
        </div>

        {/* Deadline Risk Overview Bento Card */}
        <RiskSummaryCard
          tasks={tasks}
          calendarEvents={calendarEvents}
          onSelectCategory={onSelectRiskCategory}
        />

        {/* Rapid Task Entry */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">
              Rapid Task Capture
            </h3>

            <form onSubmit={handleQuickAdd} className="space-y-3">
              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Conduct literary review draft"
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Priority</label>
                  <select
                    value={quickPriority}
                    onChange={(e: any) => setQuickPriority(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="critical">🔴 Critical</option>
                    <option value="high">🟠 High</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="low">🟢 Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Est. Duration (mins)</label>
                  <input
                    type="number"
                    value={quickEst}
                    onChange={(e) => setQuickEst(parseInt(e.target.value) || 30)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={quickDue}
                    onChange={(e) => setQuickDue(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Project Category</label>
                  <select
                    value={quickProject}
                    onChange={(e) => setQuickProject(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">General Inbox</option>
                    {currentWorkspace?.projects.map((p, i) => (
                      <option key={i} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Research, Writing"
                  value={quickTags}
                  onChange={(e) => setQuickTags(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1 shadow-md transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Task</span>
              </button>
            </form>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-[10px] text-slate-400 leading-relaxed">
            <AlertCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span>Tasks are instantly queued and factored into active workspace metrics.</span>
          </div>
        </div>

      </div>

    </div>
  );
}
