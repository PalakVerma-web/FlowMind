import React from "react";
import { Task, CalendarEvent } from "../types";
import { calculateDeadlineRisk } from "../riskEngine";
import RiskBadge from "./RiskBadge";
import { AlertCircle, Clock, Calendar, CheckSquare, Sparkles } from "lucide-react";

interface TaskRiskPanelProps {
  task: Task;
  calendarEvents: CalendarEvent[];
}

export default function TaskRiskPanel({ task, calendarEvents }: TaskRiskPanelProps) {
  const analysis = calculateDeadlineRisk(task, calendarEvents);

  const formatMins = (mins: number) => {
    if (mins >= 60) {
      const hrs = mins / 60;
      return `${hrs.toFixed(1)}h`;
    }
    return `${mins}m`;
  };

  const formatDurationLeft = (mins: number | null) => {
    if (mins === null) return "N/A";
    if (mins < 0) return "Overdue";
    return formatMins(mins);
  };

  return (
    <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4.5 space-y-3.5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
        <h4 className="text-xs font-extrabold text-slate-800 tracking-tight uppercase flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0" />
          Deadline Risk Engine
        </h4>
        <RiskBadge level={analysis.level} />
      </div>

      <div className="space-y-3">
        {/* Main analytical reason */}
        <div>
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Assessment Reason</span>
          <p className="text-xs text-slate-700 font-medium leading-relaxed">
            {analysis.reason}
          </p>
        </div>

        {/* Recommended action */}
        <div className="p-3 bg-white border border-slate-200 rounded-xl">
          <span className="text-[9px] font-extrabold text-indigo-600 uppercase tracking-wider block mb-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            Recommended Action
          </span>
          <p className="text-xs text-slate-700 font-semibold leading-relaxed">
            {analysis.recommendedAction}
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3.5 pt-1.5 border-t border-slate-200/60">
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Remaining Work</span>
              <span className="text-xs font-extrabold text-slate-800 font-mono">
                {formatMins(analysis.estimatedRemainingWork)}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <div>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Time Left</span>
              <span className="text-xs font-extrabold text-slate-800 font-mono">
                {formatDurationLeft(analysis.availableTimeBeforeDeadline)}
              </span>
            </div>
          </div>
        </div>

        {/* Diagnostic Factors List */}
        {analysis.factors.length > 0 && (
          <div className="pt-2 border-t border-slate-200/60">
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Contributing Factors</span>
            <div className="flex flex-wrap gap-1.5">
              {analysis.factors.map((factor, idx) => (
                <span
                  key={idx}
                  className="bg-slate-100 text-slate-600 border border-slate-200 px-2 py-0.5 rounded-md text-[9px] font-semibold font-mono"
                >
                  • {factor}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
