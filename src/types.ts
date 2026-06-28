export interface UserPreferences {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  timezone: string;
  country: string;
  occupation: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  productiveTime: 'morning' | 'afternoon' | 'evening' | 'night';
  userType: 'student' | 'freelancer' | 'remote' | 'entrepreneur' | 'other';
  mainChallenge: 'starting' | 'deadlines' | 'focus' | 'all';
  planningStyle: 'pack' | 'breathe' | 'balanced';
  aiTone: 'professional' | 'friendly' | 'direct';
  aiAggressiveness: 'low' | 'medium' | 'high';
  deepWorkDuration: number;
  breakInterval: number;
  focusMusic: string;
  meetingPreference: 'morning' | 'afternoon' | 'none';
  weekendWorking: boolean;
  productivityGoal: string;
  calendarConnected: boolean;
}

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  members: { email: string; role: 'owner' | 'admin' | 'member'; name: string }[];
  projects: string[];
}

export interface Task {
  id: string;
  userId: string;
  workspaceId: string;
  title: string;
  description?: string;
  status: 'open' | 'completed' | 'archived';
  priority: 'critical' | 'high' | 'medium' | 'low';
  dueDate?: string;
  estimatedMinutes?: number;
  actualMinutes?: number;
  tags?: string[];
  notes?: string;
  reminder?: string;
  completedAt?: string;
  urgencyScore: number;
  projectId?: string;
  createdAt: string;
  subtasks?: Subtask[];
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  estimatedMinutes?: number;
  completed: boolean;
  order: number;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  workspaceId: string;
  title: string;
  start: string;
  end: string;
  description?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  relatedEntityId?: string;
  read: boolean;
  createdAt: string;
}

export interface PlannerItem {
  taskId: string;
  title: string;
  suggestedStartTime: string;
  durationMinutes: number;
  reason: string;
}
