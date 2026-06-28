import { Task, CalendarEvent, UserPreferences } from "./types";

export type RiskLevel = "safe" | "attention" | "high" | "critical";

export interface RiskAnalysis {
  level: RiskLevel;
  score: number; // 0 to 100
  reason: string;
  recommendedAction: string;
  estimatedRemainingWork: number; // in minutes
  availableTimeBeforeDeadline: number | null; // in minutes (null if no deadline)
  factors: string[];
}

export function calculateDeadlineRisk(
  task: Task,
  calendarEvents: CalendarEvent[] = [],
  userPrefs: UserPreferences | null = null
): RiskAnalysis {
  // 1. Completed or archived tasks are always Safe
  if (task.status === "completed" || task.status === "archived") {
    return {
      level: "safe",
      score: 0,
      reason: "This task has been successfully completed.",
      recommendedAction: "No action required.",
      estimatedRemainingWork: 0,
      availableTimeBeforeDeadline: null,
      factors: ["Task is marked as completed"]
    };
  }

  // 2. Tasks without due dates are Safe
  if (!task.dueDate) {
    return {
      level: "safe",
      score: 5,
      reason: "No target deadline has been set for this task.",
      recommendedAction: "Specify a due date to enable automated deadline risk tracking.",
      estimatedRemainingWork: task.estimatedMinutes || 45,
      availableTimeBeforeDeadline: null,
      factors: ["No deadline specified"]
    };
  }

  const now = new Date();
  const deadline = new Date(task.dueDate);
  const msLeft = deadline.getTime() - now.getTime();
  const minutesLeft = msLeft / (1000 * 60);
  const hoursLeft = minutesLeft / 60;

  // Calculate remaining work
  let estimatedWorkMins = task.estimatedMinutes || 45;
  let remainingWorkMins = estimatedWorkMins;

  // If there are subtasks, remaining work is the sum of uncompleted subtasks
  if (task.subtasks && task.subtasks.length > 0) {
    const uncompletedSubtasks = task.subtasks.filter(s => !s.completed);
    if (uncompletedSubtasks.length > 0) {
      remainingWorkMins = uncompletedSubtasks.reduce((acc, s) => acc + (s.estimatedMinutes || 15), 0);
    } else {
      // All subtasks are completed but the parent task is still open
      remainingWorkMins = Math.max(10, estimatedWorkMins - (task.actualMinutes || 0));
    }
  } else {
    remainingWorkMins = Math.max(0, estimatedWorkMins - (task.actualMinutes || 0));
  }

  const remainingWorkHours = remainingWorkMins / 60;

  // 3. Overdue handling
  if (msLeft <= 0) {
    return {
      level: "critical",
      score: 100,
      reason: `The task deadline passed ${Math.abs(hoursLeft).toFixed(1)} hours ago, but the task remains open.`,
      recommendedAction: "Reschedule the deadline or complete the task immediately to clear the block.",
      estimatedRemainingWork: remainingWorkMins,
      availableTimeBeforeDeadline: 0,
      factors: [
        "Deadline has already passed",
        `Task is overdue by ${Math.abs(hoursLeft).toFixed(1)}h`,
        `${remainingWorkMins}m of estimated work is still pending`
      ]
    };
  }

  // 4. Calculate ratio and build risk score
  // Ratio of time left to work left. Lower is worse.
  const workRatio = hoursLeft / (remainingWorkHours || 0.1);
  let score = 0;
  const factors: string[] = [];

  // Base score calculation based on ratio and time left
  if (hoursLeft <= 12 && remainingWorkHours > hoursLeft) {
    score = 95;
  } else if (remainingWorkHours > hoursLeft) {
    // Impossible to complete within normal track
    score = 90;
  } else if (hoursLeft <= 24 && workRatio < 1.8) {
    score = 80;
  } else if (workRatio < 1.8) {
    score = 75;
  } else if (hoursLeft <= 36 || workRatio < 3.0) {
    score = 55;
  } else if (hoursLeft <= 72 || workRatio < 5.0) {
    score = 30;
  } else {
    score = 15;
  }

  // Factor in Task Priority
  if (task.priority === "critical") {
    score += 15;
    factors.push("Task has critical priority");
  } else if (task.priority === "high") {
    score += 8;
    factors.push("Task has high priority");
  } else if (task.priority === "low") {
    score -= 5;
  }

  // Factor in Calendar Events & Busy Blocks
  // Let's look for calendar events scheduled for today
  const todayStr = now.toISOString().split("T")[0];
  const todayEvents = calendarEvents.filter(e => e.start.startsWith(todayStr));
  let busyMinutesToday = 0;
  let hasDedicatedFocusSession = false;

  todayEvents.forEach(e => {
    const startMs = new Date(e.start).getTime();
    const endMs = new Date(e.end).getTime();
    const durationMins = (endMs - startMs) / (1000 * 60);
    busyMinutesToday += durationMins;

    // Check if there is a booked session for this specific task
    if (
      e.title.toLowerCase().includes(task.title.toLowerCase()) ||
      e.title.toLowerCase().includes("time-box")
    ) {
      hasDedicatedFocusSession = true;
    }
  });

  if (busyMinutesToday > 180) {
    // More than 3 hours busy today
    if (hoursLeft <= 48) {
      score += 10;
      factors.push("Calendar has significant busy blocks today");
    }
  }

  if (hasDedicatedFocusSession) {
    score -= 10; // Reduce risk because we scheduled focus blocks
    factors.push("Dedicated focus session is scheduled");
  } else if (hoursLeft <= 48 && remainingWorkMins > 0) {
    score += 5;
    factors.push("No dedicated focus block scheduled today");
  }

  // Keep score within bounds [0, 100]
  score = Math.max(0, Math.min(100, score));

  // Determine final risk category based on score
  let level: RiskLevel = "safe";
  let reason = "";
  let recommendedAction = "";

  if (score >= 80 || remainingWorkHours > hoursLeft) {
    level = "critical";
    reason = `Only ${hoursLeft.toFixed(1)} hours remain before the deadline while the estimated work requires ${remainingWorkHours.toFixed(1)} hours.`;
    recommendedAction = "Schedule an additional focus session today, delegate subtasks, or request a deadline extension.";
  } else if (score >= 60) {
    level = "high";
    reason = `Schedule buffer is extremely tight. You have ${hoursLeft.toFixed(1)} hours left before the deadline with ${remainingWorkHours.toFixed(1)} hours of active work required.`;
    recommendedAction = "Configure an immediate high-focus session and defer non-essential commitments.";
  } else if (score >= 35) {
    level = "attention";
    reason = `The deadline is approaching in ${hoursLeft.toFixed(1)} hours. Your calendar buffer is beginning to narrow.`;
    recommendedAction = "Book a focus block on your calendar to progress this task before the risk escalates.";
  } else {
    level = "safe";
    reason = "The schedule buffer is healthy. Plenty of working time remains to complete this task.";
    recommendedAction = "Continue working at your current pace or complete early to free up focus time.";
  }

  // Capture additional logical factors
  if (hoursLeft <= 24) {
    factors.push("Deadline is tomorrow");
  } else if (hoursLeft <= 48) {
    factors.push("Deadline is approaching within 48 hours");
  }
  if (remainingWorkMins > (task.estimatedMinutes || 45) * 0.8) {
    factors.push("Very little progress made relative to estimate");
  }

  return {
    level,
    score,
    reason,
    recommendedAction,
    estimatedRemainingWork: remainingWorkMins,
    availableTimeBeforeDeadline: Math.round(minutesLeft),
    factors: Array.from(new Set(factors)) // deduplicate
  };
}
