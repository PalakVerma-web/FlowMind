import React, { useState } from "react";
import { List, LayoutGrid, Search, Plus, Trash2, CheckSquare, Square, ChevronRight, Copy, Wand2, Calendar, AlertCircle, Sparkles, Filter, Check, Clock, Tag, ArrowUpDown } from "lucide-react";
import { Task, Subtask, Workspace, CalendarEvent } from "../types";
import { calculateDeadlineRisk } from "../riskEngine";
import RiskBadge from "./RiskBadge";
import TaskRiskPanel from "./TaskRiskPanel";

interface TaskManagerViewProps {
  tasks: Task[];
  currentWorkspace: Workspace | null;
  onAddTask: (title: string, priority: 'critical' | 'high' | 'medium' | 'low', due: string, est: number, tagStr: string, project: string) => Promise<void>;
  onUpdateTask: (id: string, body: Partial<Task>) => void;
  onDeleteTask: (id: string) => void;
  onCompleteTask: (id: string) => void;
  onDuplicateTask: (id: string) => void;
  addToast: (text: string, type: "success" | "warn") => void;
  calendarEvents: CalendarEvent[];
  riskFilter: string;
  onRiskFilterChange: (filter: string) => void;
  sortOption: string;
  onSortOptionChange: (sort: string) => void;
}

export default function TaskManagerView({
  tasks,
  currentWorkspace,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onCompleteTask,
  onDuplicateTask,
  addToast,
  calendarEvents,
  riskFilter,
  onRiskFilterChange,
  sortOption,
  onSortOptionChange
}: TaskManagerViewProps) {
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [search, setSearch] = useState("");
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [selectedProject, setSelectedProject] = useState<string>("all");

  // Task Dialog & Detailed Editing Drawer
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  // New task form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<'critical' | 'high' | 'medium' | 'low'>("medium");
  const [dueDate, setDueDate] = useState("");
  const [estMins, setEstMins] = useState(45);
  const [tagsStr, setTagsStr] = useState("");
  const [projectCat, setProjectCat] = useState("");

  // Subtask local states
  const [newSubTitle, setNewSubTitle] = useState("");
  const [newSubEst, setNewSubEst] = useState(15);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    await onAddTask(title, priority, dueDate, estMins, tagsStr, projectCat);
    
    // Reset
    setTitle("");
    setDescription("");
    setPriority("medium");
    setDueDate("");
    setEstMins(45);
    setTagsStr("");
    setProjectCat("");
    setShowAddModal(false);
  };

  // Filter tasks
  const filteredTasks = tasks.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) || 
                          (t.description || "").toLowerCase().includes(search.toLowerCase()) ||
                          (t.tags || []).some(tag => tag.toLowerCase().includes(search.toLowerCase()));
    
    const matchesPriority = selectedPriority === "all" || t.priority === selectedPriority;
    const matchesProject = selectedProject === "all" || t.projectId === selectedProject;

    const analysis = calculateDeadlineRisk(t, calendarEvents);
    const matchesRisk = riskFilter === "all" || analysis.level === riskFilter;

    return matchesSearch && matchesPriority && matchesProject && matchesRisk;
  });

  // Sort tasks
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortOption === "deadlineRisk") {
      const riskWeights = { critical: 4, high: 3, attention: 2, safe: 1 };
      const riskA = calculateDeadlineRisk(a, calendarEvents).level;
      const riskB = calculateDeadlineRisk(b, calendarEvents).level;
      return riskWeights[riskB] - riskWeights[riskA];
    }
    if (sortOption === "dueDate") {
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    }
    if (sortOption === "priority") {
      const priorityWeights = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityWeights[b.priority] - priorityWeights[a.priority];
    }
    return 0; // default order
  });

  // AI Checklist breakdown
  const handleAIBreakdown = async (taskId: string) => {
    setAiLoading(true);
    addToast("Generating subtasks with AI...", "success");
    try {
      const res = await fetch(`/api/v1/tasks/${taskId}/breakdown`, {
        method: "POST"
      });
      const data = await res.json();
      if (res.ok && data.success) {
        addToast("Subtasks generated successfully!", "success");
        // Refetch active task
        const updated = { ...activeTask, subtasks: data.subtasks } as Task;
        setActiveTask(updated);
        onUpdateTask(taskId, {}); // Trigger refetch in parent
      } else {
        addToast("Simulating offline procedural subtask breakdown...", "success");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !newSubTitle.trim()) return;

    try {
      const res = await fetch(`/api/v1/tasks/${activeTask.id}/subtasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newSubTitle, estimatedMinutes: newSubEst })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updatedSubtasks = [...(activeTask.subtasks || []), data.subtask];
        setActiveTask({ ...activeTask, subtasks: updatedSubtasks });
        setNewSubTitle("");
        onUpdateTask(activeTask.id, {}); // Trigger parent sync
        addToast("Subtask logged.", "success");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleSubtask = async (sub: Subtask) => {
    if (!activeTask) return;
    try {
      const res = await fetch(`/api/v1/subtasks/${sub.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !sub.completed })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const updated = (activeTask.subtasks || []).map(s => s.id === sub.id ? data.subtask : s);
        setActiveTask({ ...activeTask, subtasks: updated });
        onUpdateTask(activeTask.id, {});
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSubtask = async (subId: string) => {
    if (!activeTask) return;
    try {
      const res = await fetch(`/api/v1/subtasks/${subId}`, {
        method: "DELETE"
      });
      if (res.ok) {
        const updated = (activeTask.subtasks || []).filter(s => s.id !== subId);
        setActiveTask({ ...activeTask, subtasks: updated });
        onUpdateTask(activeTask.id, {});
        addToast("Subtask discarded.", "success");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Status colors helper
  const getPriorityBadge = (p: string) => {
    switch (p) {
      case "critical": return "bg-red-50 text-red-700 border-red-200";
      case "high": return "bg-orange-50 text-orange-700 border-orange-200";
      case "medium": return "bg-yellow-50 text-yellow-700 border-yellow-200";
      default: return "bg-green-50 text-green-700 border-green-200";
    }
  };

  return (
    <div className="space-y-6 relative h-full">
      
      {/* Search & Layout Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-64 bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none shadow-sm"
            />
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-lg shadow-sm">
            <button
              onClick={() => setSelectedPriority("all")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded ${selectedPriority === "all" ? "bg-slate-100 text-slate-800" : "text-slate-500 hover:text-slate-800"}`}
            >
              All Priorities
            </button>
            <button
              onClick={() => setSelectedPriority("critical")}
              className={`px-2 py-1 text-[11px] font-bold rounded ${selectedPriority === "critical" ? "bg-red-50 text-red-700" : "text-slate-500 hover:text-red-600"}`}
            >
              🔴 Critical
            </button>
            <button
              onClick={() => setSelectedPriority("high")}
              className={`px-2 py-1 text-[11px] font-bold rounded ${selectedPriority === "high" ? "bg-orange-50 text-orange-700" : "text-slate-500 hover:text-orange-600"}`}
            >
              🟠 High
            </button>
          </div>

          {currentWorkspace?.projects && (
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-600 outline-none font-medium shadow-sm"
            >
              <option value="all">📁 All Project Areas</option>
              {currentWorkspace.projects.map((p, i) => (
                <option key={i} value={p}>{p}</option>
              ))}
            </select>
          )}

          {/* Deadline Risk Filter Dropdown */}
          <select
            value={riskFilter}
            onChange={(e) => onRiskFilterChange(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-600 outline-none font-medium shadow-sm cursor-pointer"
          >
            <option value="all">⚠️ All Risk Categories</option>
            <option value="critical">🔴 Critical Only</option>
            <option value="high">🟠 High Risk Only</option>
            <option value="attention">🟡 Attention Only</option>
            <option value="safe">🟢 Safe Only</option>
          </select>

          {/* Sort Option Dropdown */}
          <select
            value={sortOption}
            onChange={(e) => onSortOptionChange(e.target.value)}
            className="bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-600 outline-none font-medium shadow-sm cursor-pointer"
          >
            <option value="default">⇅ Default Sort</option>
            <option value="deadlineRisk">🔥 Deadline Risk</option>
            <option value="dueDate">📅 Target Date</option>
            <option value="priority">🚨 Priority Level</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-slate-200 rounded-lg p-1 shadow-sm">
            <button
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded transition-all ${viewMode === "list" ? "bg-slate-100 text-indigo-600" : "text-slate-400 hover:text-slate-700"}`}
              title="List layout view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              className={`p-1.5 rounded transition-all ${viewMode === "kanban" ? "bg-slate-100 text-indigo-600" : "text-slate-400 hover:text-slate-700"}`}
              title="Kanban Board"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {/* Render Lists/Boards */}
      {sortedTasks.length === 0 ? (
        <div className="text-center py-20 bg-white border border-slate-200/60 rounded-2xl shadow-sm">
          <AlertCircle className="w-12 h-12 mx-auto mb-3 text-indigo-400 opacity-60" />
          <h3 className="text-sm font-bold text-slate-800">No Tasks Found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Create your first task to get started.
          </p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 px-4 py-2 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg text-xs transition-all cursor-pointer"
          >
            Log First Task
          </button>
        </div>
      ) : viewMode === "list" ? (
        
        // --- LIST VIEW ---
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="divide-y divide-slate-100">
            {sortedTasks.map(task => {
              const completedCount = task.subtasks?.filter(s => s.completed).length || 0;
              const totalSubs = task.subtasks?.length || 0;
              const analysis = calculateDeadlineRisk(task, calendarEvents);

              return (
                <div
                  key={task.id}
                  className="p-4 hover:bg-slate-50 flex items-center justify-between gap-4 transition-colors group cursor-pointer"
                  onClick={() => setActiveTask(task)}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onCompleteTask(task.id);
                      }}
                      className="text-slate-400 hover:text-indigo-600 shrink-0"
                    >
                      {task.status === "completed" ? (
                        <CheckSquare className="w-5 h-5 text-indigo-600" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <h4 className={`text-xs font-extrabold text-slate-800 tracking-tight ${task.status === "completed" ? "line-through text-slate-400" : ""}`}>
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-lg">{task.description}</p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <RiskBadge level={analysis.level} />

                        <span className={`text-[9px] font-bold border rounded px-1.5 py-0.5 capitalize font-mono ${getPriorityBadge(task.priority)}`}>
                          {task.priority}
                        </span>

                        {task.projectId && (
                          <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50/60 border border-indigo-100/40 rounded px-1.5 py-0.5 font-mono">
                            📁 {task.projectId}
                          </span>
                        )}

                        {task.dueDate && (
                          <span className="text-[9px] text-slate-400 flex items-center gap-1 font-mono">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        )}

                        {task.estimatedMinutes && (
                          <span className="text-[9px] text-slate-400 flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            Est: {task.estimatedMinutes}m
                          </span>
                        )}

                        {totalSubs > 0 && (
                          <span className="text-[9px] font-bold text-slate-500 bg-slate-100 rounded px-1.5 py-0.5 font-mono">
                            ☑️ {completedCount}/{totalSubs} subtasks
                          </span>
                        )}

                        {(task.tags || []).map(tg => (
                          <span key={tg} className="text-[9px] text-slate-500 bg-slate-100 border border-slate-200 rounded px-1 flex items-center gap-0.5 font-mono">
                            <Tag className="w-2.5 h-2.5" />
                            {tg}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicateTask(task.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                      title="Duplicate Task"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteTask(task.id);
                      }}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      title="Delete Task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ChevronRight className="w-4 h-4 text-slate-300" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        
        // --- KANBAN BOARD VIEW ---
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {["open", "completed", "archived"].map(columnStatus => {
            const columnTasks = sortedTasks.filter(t => {
              if (columnStatus === "open") return t.status === "open";
              if (columnStatus === "completed") return t.status === "completed";
              return false; // archived excluded from active boards
            });

            // Skip rendering archived column if there's no tasks
            if (columnStatus === "archived") return null;

            return (
              <div key={columnStatus} className="bg-slate-50 border border-slate-200/60 rounded-2xl p-4 flex flex-col min-h-[400px]">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-4">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <span className={`w-2.5 h-2.5 rounded-full ${columnStatus === 'completed' ? 'bg-green-500' : 'bg-indigo-500'}`}></span>
                    {columnStatus} Tasks
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-200/60 px-2 py-0.5 rounded-full font-mono">
                    {columnTasks.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1 overflow-y-auto">
                  {columnTasks.map(task => {
                    const analysis = calculateDeadlineRisk(task, calendarEvents);

                    return (
                      <div
                        key={task.id}
                        onClick={() => setActiveTask(task)}
                        className="p-4 bg-white border border-slate-200 rounded-xl hover:border-indigo-300 transition-all cursor-pointer shadow-sm relative group"
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <RiskBadge level={analysis.level} />
                            <span className={`text-[9px] font-bold border rounded px-1.5 py-0.5 capitalize font-mono ${getPriorityBadge(task.priority)}`}>
                              {task.priority}
                            </span>
                          </div>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCompleteTask(task.id);
                            }}
                            className="text-slate-400 hover:text-indigo-600 transition-colors"
                          >
                            {task.status === "completed" ? (
                              <CheckSquare className="w-4 h-4 text-indigo-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        <h4 className="text-xs font-bold text-slate-800 leading-tight tracking-tight mb-1 truncate">{task.title}</h4>
                        {task.description && (
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">{task.description}</p>
                        )}

                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {task.projectId && (
                          <span className="text-[9px] text-indigo-600 font-bold bg-indigo-50 rounded px-1.5 py-0.5 font-mono">
                            📁 {task.projectId}
                          </span>
                        )}
                        {task.dueDate && (
                          <span className="text-[9px] text-slate-400 flex items-center gap-0.5 font-mono">
                            📅 {new Date(task.dueDate).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>

                      <div className="absolute right-3 bottom-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateTask(task.id);
                          }}
                          className="p-1 text-slate-400 hover:text-indigo-600"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteTask(task.id);
                          }}
                          className="p-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* --- TASK MICRO-DETAILS DRAWER SHEET --- */}
      {activeTask && (
        <div className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="fixed inset-0" onClick={() => setActiveTask(null)}></div>
          
          <div className="relative w-full max-w-md bg-white h-screen shadow-2xl p-6 flex flex-col justify-between overflow-y-auto animate-[slideIn_0.2s_ease-out] z-50">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Task Details</span>
                <button
                  onClick={() => setActiveTask(null)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-800"
                >
                  Close ✕
                </button>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-sm font-extrabold text-slate-900 tracking-tight">{activeTask.title}</h3>
                {activeTask.description && (
                  <p className="text-xs text-slate-500 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-100">{activeTask.description}</p>
                )}
              </div>

              {/* Deadline Risk section */}
              <TaskRiskPanel task={activeTask} calendarEvents={calendarEvents} />

              {/* Urgency warning banner */}
              {activeTask.urgencyScore >= 75 && (
                <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex items-start gap-2 text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <div>
                    <p className="text-[11px] font-bold">High Urgency</p>
                    <p className="text-[10px] opacity-90 leading-relaxed">This task has an urgency score of {activeTask.urgencyScore}%. Highly recommended to start a focus session.</p>
                  </div>
                </div>
              )}

              {/* Custom Properties */}
              <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Priority Class</span>
                  <select
                    value={activeTask.priority}
                    onChange={(e: any) => {
                      onUpdateTask(activeTask.id, { priority: e.target.value });
                      setActiveTask({ ...activeTask, priority: e.target.value });
                    }}
                    className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 outline-none w-full"
                  >
                    <option value="critical">🔴 Critical Priority</option>
                    <option value="high">🟠 High Priority</option>
                    <option value="medium">🟡 Medium Priority</option>
                    <option value="low">🟢 Low Priority</option>
                  </select>
                </div>

                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Target Date</span>
                  <input
                    type="date"
                    value={activeTask.dueDate || ""}
                    onChange={(e) => {
                      onUpdateTask(activeTask.id, { dueDate: e.target.value });
                      setActiveTask({ ...activeTask, dueDate: e.target.value });
                    }}
                    className="bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs text-slate-700 outline-none w-full font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Time Estimated (m)</span>
                  <input
                    type="number"
                    value={activeTask.estimatedMinutes || 0}
                    onChange={(e) => {
                      const est = parseInt(e.target.value) || 0;
                      onUpdateTask(activeTask.id, { estimatedMinutes: est });
                      setActiveTask({ ...activeTask, estimatedMinutes: est });
                    }}
                    className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 outline-none w-full"
                  />
                </div>

                <div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Time Focused (m)</span>
                  <input
                    type="number"
                    value={activeTask.actualMinutes || 0}
                    onChange={(e) => {
                      const act = parseInt(e.target.value) || 0;
                      onUpdateTask(activeTask.id, { actualMinutes: act });
                      setActiveTask({ ...activeTask, actualMinutes: act });
                    }}
                    className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 outline-none w-full"
                  />
                </div>
              </div>

              {/* Subtask Section */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    <CheckSquare className="w-4 h-4 text-indigo-600" />
                    Actionable subtasks
                  </span>

                  <button
                    onClick={() => handleAIBreakdown(activeTask.id)}
                    disabled={aiLoading}
                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded cursor-pointer"
                  >
                    <Wand2 className={`w-3 h-3 ${aiLoading ? "animate-spin" : ""}`} />
                    <span>AI Breakdown</span>
                  </button>
                </div>

                {/* Subtask list */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {(activeTask.subtasks || []).map(sub => (
                    <div key={sub.id} className="flex items-center justify-between gap-2 text-xs py-1.5 px-2 bg-slate-50 hover:bg-slate-100/80 rounded border border-slate-100 transition-colors">
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          onClick={() => handleToggleSubtask(sub)}
                          className="text-slate-400 hover:text-indigo-600 shrink-0"
                        >
                          {sub.completed ? (
                            <CheckSquare className="w-4 h-4 text-indigo-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        <span className={`truncate font-medium text-slate-700 ${sub.completed ? "line-through text-slate-400" : ""}`}>{sub.title}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {sub.estimatedMinutes && <span className="text-[9px] text-slate-400 font-mono font-bold">{sub.estimatedMinutes}m</span>}
                        <button
                          onClick={() => handleDeleteSubtask(sub.id)}
                          className="text-slate-300 hover:text-red-600 transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Create Subtask inline */}
                <form onSubmit={handleAddSubtask} className="flex gap-2 items-center">
                  <input
                    type="text"
                    required
                    placeholder="New micro-task title..."
                    value={newSubTitle}
                    onChange={(e) => setNewSubTitle(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded px-2.5 py-1 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                  <input
                    type="number"
                    placeholder="Min"
                    value={newSubEst}
                    onChange={(e) => setNewSubEst(parseInt(e.target.value) || 15)}
                    className="w-12 bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-xs text-center focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                  <button
                    type="submit"
                    className="p-1 bg-indigo-600 text-white hover:bg-indigo-700 rounded transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </div>

              {/* Task notes */}
              <div className="space-y-1.5">
                <span className="text-[9px] font-bold text-slate-400 uppercase block">Task Notes</span>
                <textarea
                  value={activeTask.notes || ""}
                  onChange={(e) => {
                    onUpdateTask(activeTask.id, { notes: e.target.value });
                    setActiveTask({ ...activeTask, notes: e.target.value });
                  }}
                  placeholder="Record ideas, code fragments, research citations..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 outline-none h-24 resize-none focus:border-indigo-500"
                ></textarea>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-3">
              <button
                onClick={() => {
                  onCompleteTask(activeTask.id);
                  setActiveTask(null);
                }}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all"
              >
                {activeTask.status === 'completed' ? 'Mark Task Active' : 'Mark Task Completed'}
              </button>
              <button
                onClick={() => {
                  onDeleteTask(activeTask.id);
                  setActiveTask(null);
                }}
                className="py-2 px-3 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded-lg text-xs font-bold"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ADD TASK MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-md w-full p-6 animate-[slideIn_0.2s_ease-out]">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-2">Create New Task</h3>
            <p className="text-xs text-slate-500 mb-4">Fill in the details below to create a new task.</p>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Map system requirements"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Detailed Description</label>
                <textarea
                  placeholder="Focus guidelines, expected milestones..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs outline-none h-16 resize-none focus:ring-1 focus:ring-indigo-500"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Priority Class</label>
                  <select
                    value={priority}
                    onChange={(e: any) => setPriority(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="critical">🔴 Critical Priority</option>
                    <option value="high">🟠 High Priority</option>
                    <option value="medium">🟡 Medium Priority</option>
                    <option value="low">🟢 Low Priority</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Estimated minutes</label>
                  <input
                    type="number"
                    value={estMins}
                    onChange={(e) => setEstMins(parseInt(e.target.value) || 45)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Target Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Project Category</label>
                  <select
                    value={projectCat}
                    onChange={(e) => setProjectCat(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="">📁 General Inbox</option>
                    {currentWorkspace?.projects.map((p, i) => (
                      <option key={i} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Design, Frontend, Review"
                  value={tagsStr}
                  onChange={(e) => setTagsStr(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-colors cursor-pointer"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
