import React from "react";
import { RiskLevel } from "../riskEngine";

interface RiskBadgeProps {
  level: RiskLevel;
  className?: string;
}

export default function RiskBadge({ level, className = "" }: RiskBadgeProps) {
  let badgeStyles = "";
  let icon = "";
  let label = "";

  switch (level) {
    case "critical":
      badgeStyles = "bg-rose-50 text-rose-700 border-rose-200/60";
      icon = "🔴";
      label = "Critical";
      break;
    case "high":
      badgeStyles = "bg-amber-50 text-amber-700 border-amber-200/60";
      icon = "🟠";
      label = "High Risk";
      break;
    case "attention":
      badgeStyles = "bg-yellow-50 text-yellow-800 border-yellow-200/60";
      icon = "🟡";
      label = "Attention";
      break;
    case "safe":
    default:
      badgeStyles = "bg-emerald-50 text-emerald-700 border-emerald-200/60";
      icon = "🟢";
      label = "Safe";
      break;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-bold tracking-tight font-mono capitalize shadow-xs shrink-0 ${badgeStyles} ${className}`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </span>
  );
}
