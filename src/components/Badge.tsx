import React from "react";

interface BadgeProps {
  type: "critical" | "soon" | "comfortable" | "ai" | "neutral";
  children: React.ReactNode;
}

export default function Badge({ type, children }: BadgeProps) {
  let colorClass = "text-gray-400";

  if (type === "critical") colorClass = "text-red-500";
  if (type === "soon") colorClass = "text-amber-500";
  if (type === "comfortable") colorClass = "text-emerald-500";
  if (type === "ai") colorClass = "text-blue-500";

  return (
    <span className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium tracking-tight ${colorClass}`}>
      {type === "ai" && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />}
      {type === "critical" && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
      {type === "soon" && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
      {type === "comfortable" && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
      {children}
    </span>
  );
}
