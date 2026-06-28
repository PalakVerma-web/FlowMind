import React from "react";
import { Task, CalendarEvent } from "../types";
import { calculateDeadlineRisk, RiskLevel } from "../riskEngine";
import { AlertCircle, ChevronRight, Sparkles } from "lucide-react";

interface RiskSummaryCardProps {
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  onSelectCategory: (category: "critical" | "high" | "attention" | "safe") => void;
}

export default function RiskSummaryCard({
  tasks,
  calendarEvents,
  onSelectCategory
}: RiskSummaryCardProps) {
  // Only calculate risk for active/open tasks
  const openTasks = tasks.filter(t => t.status === "open");

  // Recalculate risks
  const stats = openTasks.reduce(
    (acc, task) => {
      const analysis = calculateDeadlineRisk(task, calendarEvents);
      acc[analysis.level] = (acc[analysis.level] || 0) + 1;
      return acc;
    },
    { critical: 0, high: 0, attention: 0, safe: 0 } as Record<RiskLevel, number>
  );

  const categories = [
    {
      id: "critical" as const,
      label: "Critical Tasks",
      count: stats.critical,
      color: "text-rose-600 bg-rose-50 border-rose-100 hover:bg-rose-100/50",
      indicator: "🔴"
    },
    {
      id: "high" as const,
      label: "High Risk Tasks",
      count: stats.high,
      color: "text-amber-600 bg-amber-50 border-amber-100 hover:bg-amber-100/50",
      indicator: "🟠"
    },
    {
      id: "attention" as const,
      label: "Attention Tasks",
      count: stats.attention,
      color: "text-yellow-800 bg-yellow-50 border-yellow-100 hover:bg-yellow-100/50",
      indicator: "🟡"
    },
    {
      id: "safe" as const,
      label: "Safe Tasks",
      count: stats.safe,
      color: "text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-100/50",
      indicator: "🟢"
    }
  ];

  const totalAtRisk = stats.critical + stats.high;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-3.5">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-indigo-600" />
            Deadline Risk Overview
          </h3>
          {totalAtRisk > 0 && (
            <span className="text-[9px] text-rose-600 font-extrabold bg-rose-50 px-2 py-0.5 rounded-full font-mono uppercase animate-pulse">
              {totalAtRisk} Action Required
            </span>
          )}
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed mb-4">
          Automated schedule risk analytics powered by real calendar occupancy and remaining effort estimations.
        </p>
      </div>

      <div className="space-y-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => onSelectCategory(cat.id)}
            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-bold transition-all duration-200 cursor-pointer ${cat.color}`}
          >
            <div className="flex items-center gap-2">
              <span className="text-sm leading-none">{cat.indicator}</span>
              <span className="tracking-tight">{cat.label}</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="font-mono text-xs px-2 py-0.5 bg-white/80 rounded-md border border-black/5">
                {cat.count}
              </span>
              <ChevronRight className="w-3.5 h-3.5 opacity-60" />
            </div>
          </button>
        ))}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-[10px] text-indigo-600 font-semibold">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Click any category to filter and take action</span>
      </div>
    </div>
  );
}
