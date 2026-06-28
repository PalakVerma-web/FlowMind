import React, { useState } from "react";
import { CalendarDays, Plus, Trash2, Calendar as CalendarIcon, Clock, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { CalendarEvent, Task } from "../types";

interface CalendarViewProps {
  events: CalendarEvent[];
  tasks: Task[];
  onAddEvent: (title: string, start: string, end: string, desc: string) => void;
  onDeleteEvent: (id: string) => void;
  onScheduleTaskBlock: (taskId: string, start: string, duration: number) => void;
  addToast: (text: string, type: "success" | "warn") => void;
}

const HOURS = Array.from({ length: 15 }, (_, i) => i + 8); // 8 AM to 10 PM
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView({
  events,
  tasks,
  onAddEvent,
  onDeleteEvent,
  onScheduleTaskBlock,
  addToast
}: CalendarViewProps) {
  const [view, setView] = useState<"day" | "week" | "month" | "agenda">("week");
  const [currentDate, setCurrentDate] = useState(new Date());

  // Modal State for custom event creation
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventStartHour, setEventStartHour] = useState("09:00");
  const [eventEndHour, setEventEndHour] = useState("10:00");
  const [eventDesc, setEventDesc] = useState("");

  // Quick Task Scheduler state
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split("T")[0]);
  const [scheduleTime, setScheduleTime] = useState("10:00");

  const openTasks = tasks.filter(t => t.status === "open");

  // Format Helper
  const getFormattedRange = () => {
    if (view === "day") {
      return currentDate.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
    }
    if (view === "week") {
      const start = new Date(currentDate);
      start.setDate(currentDate.getDate() - currentDate.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      return `${start.toLocaleDateString([], { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return currentDate.toLocaleDateString([], { month: 'long', year: 'numeric' });
  };

  const handlePrev = () => {
    const next = new Date(currentDate);
    if (view === "day") next.setDate(currentDate.getDate() - 1);
    else if (view === "week") next.setDate(currentDate.getDate() - 7);
    else next.setMonth(currentDate.getMonth() - 1);
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate);
    if (view === "day") next.setDate(currentDate.getDate() + 1);
    else if (view === "week") next.setDate(currentDate.getDate() + 7);
    else next.setMonth(currentDate.getMonth() + 1);
    setCurrentDate(next);
  };

  const handleAddEventSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim() || !eventDate) return;

    const startStr = `${eventDate}T${eventStartHour}:00`;
    const endStr = `${eventDate}T${eventEndHour}:00`;

    onAddEvent(eventTitle, startStr, endStr, eventDesc);
    
    // Reset
    setEventTitle("");
    setEventDesc("");
    setShowAddEvent(false);
    addToast(`Added event "${eventTitle}" to calendar`, "success");
  };

  const handleQuickScheduleTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskId || !scheduleDate || !scheduleTime) {
      addToast("Please select a task and time slot.", "warn");
      return;
    }

    const taskObj = tasks.find(t => t.id === selectedTaskId);
    if (!taskObj) return;

    const startStr = `${scheduleDate}T${scheduleTime}:00`;
    const duration = taskObj.estimatedMinutes || 60;

    onScheduleTaskBlock(selectedTaskId, startStr, duration);
    setSelectedTaskId("");
    addToast(`Scheduled focus block for "${taskObj.title}" on ${scheduleDate} at ${scheduleTime}`, "success");
  };

  return (
    <div className="space-y-6">
      
      {/* Calendar Header Control Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-slate-200 p-1 rounded-lg shadow-sm">
            <button
              onClick={handlePrev}
              className="p-1 hover:bg-slate-100 rounded text-slate-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-2 py-0.5 text-xs font-bold text-slate-700 hover:text-indigo-600 rounded transition-colors"
            >
              Today
            </button>
            <button
              onClick={handleNext}
              className="p-1 hover:bg-slate-100 rounded text-slate-600 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-sm font-extrabold text-slate-800 tracking-tight font-mono">
            {getFormattedRange()}
          </span>
        </div>

        {/* View selection controls */}
        <div className="flex items-center gap-3">
          <div className="flex bg-white border border-slate-200 p-1 rounded-lg shadow-sm">
            {["day", "week", "month", "agenda"].map((v: any) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 text-xs font-bold rounded-md capitalize transition-all ${view === v ? "bg-slate-100 text-indigo-600" : "text-slate-500 hover:text-slate-800"}`}
              >
                {v}
              </button>
            ))}
          </div>

          <button
            onClick={() => setShowAddEvent(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      {/* Main Grid split: Interactive Calendar View & Rapid Task Allocator */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Interactive Calendar Views container */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          
          {/* DAY VIEW LAYOUT */}
          {view === "day" && (
            <div className="space-y-1 max-h-[500px] overflow-y-auto pr-2">
              {HOURS.map(hour => {
                const hourStr = hour.toString().padStart(2, '0') + ":00";
                const dayStr = currentDate.toISOString().split("T")[0];
                const matchingEvents = events.filter(e => e.start.startsWith(`${dayStr}T${hour.toString().padStart(2, '0')}`));

                return (
                  <div key={hour} className="flex gap-4 border-b border-slate-100 py-3 min-h-[64px] hover:bg-slate-50/50 transition-colors">
                    <span className="w-12 text-right text-[10px] font-bold text-slate-400 font-mono mt-0.5">{hourStr}</span>
                    <div className="flex-1 flex flex-col gap-1.5">
                      {matchingEvents.map(ev => (
                        <div key={ev.id} className="p-2.5 bg-indigo-50 border-l-4 border-indigo-600 rounded-r-lg flex justify-between items-center">
                          <div>
                            <h5 className="text-xs font-bold text-slate-900">{ev.title}</h5>
                            {ev.description && <p className="text-[10px] text-slate-500">{ev.description}</p>}
                          </div>
                          <button
                            onClick={() => onDeleteEvent(ev.id)}
                            className="text-slate-300 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                      {matchingEvents.length === 0 && (
                        <button
                          onClick={() => {
                            setEventDate(dayStr);
                            setEventStartHour(hourStr);
                            setEventEndHour((hour + 1).toString().padStart(2, '0') + ":00");
                            setShowAddEvent(true);
                          }}
                          className="text-left text-[10px] text-slate-400 opacity-0 hover:opacity-100 flex items-center gap-1 transition-all"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Schedule focus block...</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* WEEK VIEW LAYOUT */}
          {view === "week" && (
            <div className="grid grid-cols-8 gap-1 text-center border border-slate-100 rounded-xl overflow-hidden">
              <div className="bg-slate-50/50 p-2.5 font-bold text-[10px] text-slate-400 uppercase font-mono border-b border-slate-100">Time</div>
              {WEEKDAYS.map((day, idx) => {
                const d = new Date(currentDate);
                d.setDate(currentDate.getDate() - currentDate.getDay() + idx);
                const isToday = d.toDateString() === new Date().toDateString();
                return (
                  <div key={day} className={`p-2 border-b border-slate-100 ${isToday ? "bg-indigo-50/50 text-indigo-700 font-black" : "bg-slate-50/20 text-slate-600"}`}>
                    <p className="text-[10px] font-bold uppercase">{day}</p>
                    <p className="text-xs font-mono mt-0.5">{d.getDate()}</p>
                  </div>
                );
              })}

              {/* Hourly Week Matrix */}
              {HOURS.map(hour => {
                const hourStr = hour.toString().padStart(2, '0') + ":00";
                return (
                  <React.Fragment key={hour}>
                    <div className="p-2 border-r border-b border-slate-100 text-[9px] font-bold text-slate-400 font-mono flex items-center justify-end">{hourStr}</div>
                    {WEEKDAYS.map((_, idx) => {
                      const d = new Date(currentDate);
                      d.setDate(currentDate.getDate() - currentDate.getDay() + idx);
                      const dayStr = d.toISOString().split("T")[0];
                      const matchingEvents = events.filter(e => e.start.startsWith(`${dayStr}T${hour.toString().padStart(2, '0')}`));

                      return (
                        <div key={idx} className="p-1 border-r border-b border-slate-100 min-h-[50px] relative hover:bg-slate-50/40 group flex flex-col justify-center">
                          {matchingEvents.map(ev => (
                            <div
                              key={ev.id}
                              className="p-1 bg-indigo-50 border-l-2 border-indigo-600 rounded-sm text-left relative"
                              title={`${ev.title}\n${ev.description || ""}`}
                            >
                              <p className="text-[9px] font-bold text-indigo-900 truncate">{ev.title}</p>
                              <button
                                onClick={() => onDeleteEvent(ev.id)}
                                className="absolute right-0.5 top-0.5 text-slate-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* MONTH VIEW LAYOUT */}
          {view === "month" && (
            <div className="grid grid-cols-7 gap-1 border border-slate-100 rounded-xl overflow-hidden">
              {WEEKDAYS.map(day => (
                <div key={day} className="p-2.5 bg-slate-50 font-bold text-[10px] text-slate-400 text-center uppercase tracking-wider border-b border-slate-100">
                  {day}
                </div>
              ))}

              {Array.from({ length: 35 }).map((_, idx) => {
                const startMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                const startDayOffset = startMonth.getDay();
                const d = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1 - startDayOffset + idx);
                const isToday = d.toDateString() === new Date().toDateString();
                const dayStr = d.toISOString().split("T")[0];
                const dayEvents = events.filter(e => e.start.startsWith(dayStr));

                return (
                  <div key={idx} className={`p-2 border-b border-r border-slate-100 min-h-[85px] text-left hover:bg-slate-50/50 transition-colors ${d.getMonth() === currentDate.getMonth() ? "" : "opacity-35"}`}>
                    <span className={`text-[10px] font-bold font-mono px-1 rounded ${isToday ? "bg-indigo-600 text-white" : "text-slate-500"}`}>{d.getDate()}</span>
                    <div className="space-y-1 mt-1.5">
                      {dayEvents.slice(0, 3).map(ev => (
                        <div key={ev.id} className="p-1 bg-indigo-50 border-l-2 border-indigo-500 text-[9px] rounded-sm truncate" title={ev.title}>
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <p className="text-[8px] text-slate-400 font-bold font-mono">+{dayEvents.length - 3} more</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* AGENDA TIMELINE LIST */}
          {view === "agenda" && (
            <div className="space-y-3.5 max-h-[500px] overflow-y-auto pr-1">
              {events.length > 0 ? (
                [...events]
                  .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
                  .map(event => {
                    const start = new Date(event.start);
                    const end = new Date(event.end);

                    return (
                      <div key={event.id} className="p-4 bg-slate-50/60 border border-slate-200 rounded-xl flex items-center justify-between hover:border-indigo-200 transition-all group">
                        <div className="flex gap-4">
                          <div className="text-right shrink-0 min-w-16">
                            <p className="text-[11px] font-bold text-indigo-600 font-mono">
                              {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">
                              to {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                          
                          <div className="w-[1px] bg-slate-200"></div>

                          <div>
                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
                              📅 {start.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                            <h4 className="text-xs font-bold text-slate-900">{event.title}</h4>
                            {event.description && <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{event.description}</p>}
                          </div>
                        </div>

                        <button
                          onClick={() => onDeleteEvent(event.id)}
                          className="p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100 rounded-lg opacity-0 group-hover:opacity-100 transition-all shrink-0"
                          title="Delete Event"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })
              ) : (
                <div className="text-center py-16 text-slate-400">
                  <CalendarDays className="w-10 h-10 mx-auto mb-2 opacity-50" />
                  <p className="text-xs font-semibold">Timeline agenda is empty</p>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Quick Task Time-Allocator Side Block */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 h-fit">
          <div className="border-b border-slate-100 pb-2">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
              <CalendarIcon className="w-4 h-4 text-indigo-600" />
              Rapid Task Allocator
            </h4>
            <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">Schedule a designated focus hour on your calendar timeline.</p>
          </div>

          <form onSubmit={handleQuickScheduleTask} className="space-y-3">
            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Select Active Task</label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-xs text-slate-700 outline-none"
              >
                <option value="">-- Choose Task --</option>
                {openTasks.map(t => (
                  <option key={t.id} value={t.id}>{t.title} ({t.estimatedMinutes || 45}m)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Target Date</label>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none font-mono"
              />
            </div>

            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Start Hour</label>
              <input
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 outline-none font-mono"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Schedule Task</span>
            </button>
          </form>
        </div>

      </div>

      {/* --- ADD BUSY BLOCK TIMELINE MODAL --- */}
      {showAddEvent && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-2xl max-w-sm w-full p-6 animate-[slideIn_0.2s_ease-out]">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight mb-2">Add Calendar Event</h3>
            
            <form onSubmit={handleAddEventSubmit} className="space-y-3.5">
              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sync with Acme Lead"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:ring-1 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Event Date</label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Start Time</label>
                  <input
                    type="time"
                    required
                    value={eventStartHour}
                    onChange={(e) => setEventStartHour(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">End Time</label>
                  <input
                    type="time"
                    required
                    value={eventEndHour}
                    onChange={(e) => setEventEndHour(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs focus:ring-1 focus:ring-indigo-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Description</label>
                <textarea
                  placeholder="Brief meeting goals..."
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none h-14 resize-none focus:ring-1 focus:ring-indigo-500"
                ></textarea>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEvent(false)}
                  className="flex-1 py-2 text-slate-600 hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-colors cursor-pointer"
                >
                  Book Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
