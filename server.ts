import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK if API key is present
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  try {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    console.log("Gemini API initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize Gemini API:", err);
  }
} else {
  console.log("No GEMINI_API_KEY found. AI features will use high-quality simulated fallbacks.");
}

// ─────────────────────────────────────────
// SERVER DATABASE (JSON File Persistence)
// ─────────────────────────────────────────
const DB_PATH = path.join(process.cwd(), "src", "db.json");

// Ensure directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  password?: string;
  avatar?: string;
  timezone: string;
  country: string;
  occupation: string;
  workingHoursStart: string; // "09:00"
  workingHoursEnd: string;   // "17:00"
  productiveTime: 'morning' | 'afternoon' | 'evening' | 'night';
  userType: 'student' | 'freelancer' | 'remote' | 'entrepreneur' | 'other';
  mainChallenge: 'starting' | 'deadlines' | 'focus' | 'all';
  planningStyle: 'pack' | 'breathe' | 'balanced';
  aiTone: 'professional' | 'friendly' | 'direct';
  aiAggressiveness: 'low' | 'medium' | 'high';
  deepWorkDuration: number; // minutes
  breakInterval: number;     // minutes
  focusMusic: string;        // "ambient", "lofi", "nature", "none"
  meetingPreference: 'morning' | 'afternoon' | 'none';
  weekendWorking: boolean;
  productivityGoal: string;
  calendarConnected: boolean;
}

interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  members: { email: string; role: 'owner' | 'admin' | 'member'; name: string }[];
  projects: string[];
}

interface Task {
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
}

interface Subtask {
  id: string;
  taskId: string;
  title: string;
  estimatedMinutes?: number;
  completed: boolean;
  order: number;
}

interface DBState {
  sessionUserId: string | null;
  users: UserProfile[];
  workspaces: Workspace[];
  tasks: Task[];
  subtasks: Subtask[];
  plannerCache: {
    planDate: string;
    userId: string;
    workspaceId: string;
    planData: any[];
    generatedAt: string;
  } | null;
  notifications: any[];
  calendarEvents: any[];
}

const DEFAULT_STATE: DBState = {
  sessionUserId: null,
  users: [],
  workspaces: [
    {
      id: "w1",
      name: "Personal Workspace",
      ownerId: "system",
      members: [
        { email: "imakebillions87@gmail.com", role: "owner", name: "FlowMind Creator" }
      ],
      projects: ["Sprint Tasks", "Admin Sync", "Personal Focus"]
    }
  ],
  tasks: [],
  subtasks: [],
  plannerCache: null,
  notifications: [],
  calendarEvents: []
};

function readDB(): DBState {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(data);
      // Migrate or merge default arrays if missing
      return {
        sessionUserId: parsed.sessionUserId ?? null,
        users: parsed.users ?? [],
        workspaces: parsed.workspaces ?? DEFAULT_STATE.workspaces,
        tasks: parsed.tasks ?? [],
        subtasks: parsed.subtasks ?? [],
        plannerCache: parsed.plannerCache ?? null,
        notifications: parsed.notifications ?? [],
        calendarEvents: parsed.calendarEvents ?? []
      };
    }
  } catch (err) {
    console.error("Error reading database:", err);
  }
  return DEFAULT_STATE;
}

function writeDB(state: DBState) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(state, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing database:", err);
  }
}

// Recalculate Urgency Score
function calculateUrgencyScore(task: any): number {
  if (!task.dueDate) return 5;

  const now = Date.now();
  const due = new Date(task.dueDate).getTime();
  const hoursUntilDue = (due - now) / (1000 * 60 * 60);

  let score = 0;
  if (hoursUntilDue <= 0) score = 100; // Overdue
  else if (hoursUntilDue <= 12) score = 95;
  else if (hoursUntilDue <= 24) score = 85;
  else if (hoursUntilDue <= 48) score = 70;
  else if (hoursUntilDue <= 72) score = 55;
  else if (hoursUntilDue <= 168) score = 35; // 7 days
  else score = 15;

  if (task.estimatedMinutes) {
    if (task.estimatedMinutes > 180) score = Math.min(100, score + 10);
    else if (task.estimatedMinutes > 60) score = Math.min(100, score + 5);
  }

  if (task.priority === 'critical') score = Math.min(100, score + 20);
  if (task.priority === 'high') score = Math.min(100, score + 10);
  if (task.priority === 'low') score = Math.max(0, score - 10);

  return Math.round(score);
}

// Clean JSON response from Gemini
function cleanJSONString(str: string): string {
  return str.replace(/```json|```/g, "").trim();
}

// Generate contents with retry
async function generateContentWithRetry(
  aiInstance: GoogleGenAI,
  options: {
    model: string;
    contents: string;
    config?: any;
  },
  maxRetries = 2,
  delayMs = 1000
): Promise<any> {
  let attempt = 0;
  while (true) {
    try {
      return await aiInstance.models.generateContent(options);
    } catch (err: any) {
      attempt++;
      const isTemporaryError = 
        err?.status === 503 || 
        err?.statusCode === 503 ||
        err?.status === 429 ||
        err?.statusCode === 429 ||
        String(err).includes("503") ||
        String(err).includes("429") ||
        String(err).includes("UNAVAILABLE") ||
        String(err).includes("RESOURCE_EXHAUSTED");

      if (isTemporaryError && attempt <= maxRetries) {
        let nextModel = options.model;
        if (options.model === "gemini-3.5-flash") nextModel = "gemini-2.5-flash";
        else nextModel = "gemini-2.5-flash";
        
        const backoff = delayMs * Math.pow(1.5, attempt - 1);
        console.warn(`Gemini API error. Retrying with ${nextModel} in ${backoff}ms...`);
        options.model = nextModel;
        await new Promise(resolve => setTimeout(resolve, backoff));
        continue;
      }
      throw err;
    }
  }
}

// ─────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────

// Helper to manually parse cookies from requests
function getCookie(req: any, name: string): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (let c of cookies) {
    const [k, v] = c.trim().split('=');
    if (k === name) return v ? decodeURIComponent(v) : null;
  }
  return null;
}

// Get active user context (SaaS Session simulator)
function getActiveSession(db: DBState, req?: any): { user: UserProfile | null; workspace: Workspace | null } {
  let userId: string | null = null;
  if (req) {
    userId = getCookie(req, "session_token");
    if (!userId && req.headers.authorization) {
      const authHeader = req.headers.authorization;
      if (authHeader.startsWith("Bearer ")) {
        userId = authHeader.substring(7);
      }
    }
    if (!userId && req.headers["x-session-token"]) {
      userId = req.headers["x-session-token"] as string;
    }
  }

  if (!userId) {
    return { user: null, workspace: null };
  }
  const user = db.users.find(u => u.id === userId) || null;
  if (!user) return { user: null, workspace: null };

  // Find a workspace the user is in. Fallback to first workspace.
  const workspace = db.workspaces.find(w => w.members.some(m => m.email.toLowerCase() === user.email.toLowerCase())) || db.workspaces[0] || null;
  return { user, workspace };
}

// Authentication endpoints
app.get("/api/v1/auth/me", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  res.json({ user, workspace });
});

app.post("/api/v1/auth/signup", (req, res) => {
  const db = readDB();
  const { email, password, name, onboardingForm } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: "Missing required profile fields." });
  }

  const existing = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: "An account with this email already exists." });
  }

  const newUserId = "usr_" + Math.random().toString(36).substring(2, 11);
  const newUser: UserProfile = {
    id: newUserId,
    email,
    name,
    password,
    avatar: onboardingForm?.avatar || "🎨",
    timezone: onboardingForm?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    country: onboardingForm?.country || "United States",
    occupation: onboardingForm?.occupation || "Software Engineer",
    workingHoursStart: onboardingForm?.workingHoursStart || "09:00",
    workingHoursEnd: onboardingForm?.workingHoursEnd || "17:00",
    productiveTime: onboardingForm?.productiveTime || "morning",
    userType: onboardingForm?.userType || "remote",
    mainChallenge: onboardingForm?.mainChallenge || "starting",
    planningStyle: onboardingForm?.planningStyle || "balanced",
    aiTone: onboardingForm?.aiTone || "friendly",
    aiAggressiveness: onboardingForm?.aiAggressiveness || "medium",
    deepWorkDuration: onboardingForm?.deepWorkDuration || 45,
    breakInterval: onboardingForm?.breakInterval || 15,
    focusMusic: onboardingForm?.focusMusic || "Ambient Synth",
    meetingPreference: onboardingForm?.meetingPreference || "afternoon",
    weekendWorking: onboardingForm?.weekendWorking ?? false,
    productivityGoal: onboardingForm?.productivityGoal || "Achieve high concentration blocks daily",
    calendarConnected: onboardingForm?.calendarConnected ?? false,
  };

  // Add workspace for new user
  const newWorkspaceId = "w_" + Math.random().toString(36).substring(2, 11);
  const newWorkspace: Workspace = {
    id: newWorkspaceId,
    name: `${name}'s Workspace`,
    ownerId: newUserId,
    members: [
      { email, role: "owner", name }
    ],
    projects: ["Engineering Goals", "Marketing Plan", "Operations Flow"]
  };

  db.users.push(newUser);
  db.workspaces.push(newWorkspace);
  db.sessionUserId = newUserId;

  writeDB(db);

  // Set individual session token cookie
  res.setHeader(
    "Set-Cookie",
    `session_token=${newUserId}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`
  );

  res.json({ success: true, user: newUser, workspace: newWorkspace });
});

app.post("/api/v1/auth/login", (req, res) => {
  const db = readDB();
  const { email, password, rememberMe } = req.body;

  const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  db.sessionUserId = user.id;
  writeDB(db);

  // Set individual session token cookie with conditional Max-Age based on Remember Me
  const maxAgeStr = rememberMe ? "; Max-Age=31536000" : ""; // session-only if not remembered
  res.setHeader(
    "Set-Cookie",
    `session_token=${user.id}; Path=/; HttpOnly; SameSite=Lax${maxAgeStr}`
  );

  const workspace = db.workspaces.find(w => w.members.some(m => m.email.toLowerCase() === user.email.toLowerCase())) || db.workspaces[0];
  res.json({ success: true, user, workspace });
});

app.post("/api/v1/auth/logout", (req, res) => {
  const db = readDB();
  db.sessionUserId = null;
  writeDB(db);

  // Clear cookie
  res.setHeader(
    "Set-Cookie",
    "session_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
  );

  res.json({ success: true });
});

// User profile & Preferences updates
app.put("/api/v1/users/me", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const idx = db.users.findIndex(u => u.id === user.id);
  db.users[idx] = {
    ...db.users[idx],
    ...req.body,
    id: user.id, // safe lock
    email: user.email // locked
  };

  writeDB(db);
  res.json({ success: true, user: db.users[idx] });
});

app.post("/api/v1/users/me/password", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { currentPassword, newPassword } = req.body;
  const idx = db.users.findIndex(u => u.id === user.id);

  if (db.users[idx].password !== currentPassword) {
    return res.status(400).json({ error: "Current password matches incorrectly." });
  }

  db.users[idx].password = newPassword;
  writeDB(db);
  res.json({ success: true });
});

app.post("/api/v1/users/me/delete", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  db.users = db.users.filter(u => u.id !== user.id);
  db.tasks = db.tasks.filter(t => t.userId !== user.id);
  db.sessionUserId = null;

  writeDB(db);
  res.json({ success: true });
});

// Workspace management
app.get("/api/v1/workspaces", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const workspaces = db.workspaces.filter(w => w.members.some(m => m.email.toLowerCase() === user.email.toLowerCase()));
  res.json({ workspaces });
});

app.post("/api/v1/workspaces", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { name, members, projects } = req.body;
  const newWorkspace: Workspace = {
    id: "w_" + Math.random().toString(36).substring(2, 11),
    name: name || "New Team Workspace",
    ownerId: user.id,
    members: members || [{ email: user.email, role: "owner", name: user.name }],
    projects: projects || ["Sprint Tasks", "Focus Blocks"]
  };

  db.workspaces.push(newWorkspace);
  writeDB(db);
  res.json({ success: true, workspace: newWorkspace });
});

app.put("/api/v1/workspaces/:id", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const idx = db.workspaces.findIndex(w => w.id === id);
  if (idx === -1) return res.status(404).json({ error: "Workspace not found" });

  db.workspaces[idx] = {
    ...db.workspaces[idx],
    ...req.body,
    id // lock ID
  };

  writeDB(db);
  res.json({ success: true, workspace: db.workspaces[idx] });
});

// Tasks management (With workspace scoped fetching)
app.get("/api/v1/tasks", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const activeTasks = db.tasks.filter(t => t.workspaceId === workspace.id && t.status !== "archived");
  const tasksWithSubtasks = activeTasks.map(task => {
    return {
      ...task,
      subtasks: db.subtasks.filter(s => s.taskId === task.id).sort((a, b) => a.order - b.order)
    };
  });

  res.json({ tasks: tasksWithSubtasks });
});

app.post("/api/v1/tasks", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const { title, description, dueDate, priority, estimatedMinutes, tags, projectId, notes } = req.body;

  const newTask: Task = {
    id: "task_" + Math.random().toString(36).substring(2, 11),
    userId: user.id,
    workspaceId: workspace.id,
    title,
    description,
    status: "open",
    priority: priority || "medium",
    dueDate,
    estimatedMinutes: estimatedMinutes ? parseInt(estimatedMinutes) : undefined,
    tags: tags || [],
    notes: notes || "",
    urgencyScore: 0,
    projectId: projectId || undefined,
    createdAt: new Date().toISOString()
  };

  newTask.urgencyScore = calculateUrgencyScore(newTask);
  db.tasks.push(newTask);
  
  writeDB(db);
  res.json({ success: true, task: newTask });
});

app.put("/api/v1/tasks/:id", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const index = db.tasks.findIndex(t => t.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Task not found" });
  }

  db.tasks[index] = {
    ...db.tasks[index],
    ...req.body
  };

  db.tasks[index].urgencyScore = calculateUrgencyScore(db.tasks[index]);
  writeDB(db);

  res.json({ success: true, task: db.tasks[index] });
});

app.delete("/api/v1/tasks/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const index = db.tasks.findIndex(t => t.id === id);

  if (index !== -1) {
    db.tasks[index].status = "archived";
    writeDB(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: "Task not found" });
  }
});

app.post("/api/v1/tasks/:id/complete", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const index = db.tasks.findIndex(t => t.id === id);

  if (index === -1) {
    return res.status(404).json({ error: "Task not found" });
  }

  const currentStatus = db.tasks[index].status;
  db.tasks[index].status = currentStatus === "completed" ? "open" : "completed";
  db.tasks[index].completedAt = db.tasks[index].status === "completed" ? new Date().toISOString() : undefined;

  writeDB(db);
  res.json({ success: true, task: db.tasks[index] });
});

app.post("/api/v1/tasks/:id/duplicate", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { id } = req.params;
  const task = db.tasks.find(t => t.id === id);
  if (!task) return res.status(404).json({ error: "Task not found" });

  const newTask: Task = {
    ...task,
    id: "task_" + Math.random().toString(36).substring(2, 11),
    title: `${task.title} (Copy)`,
    status: "open",
    createdAt: new Date().toISOString()
  };

  // Duplicate subtasks
  const subs = db.subtasks.filter(s => s.taskId === id);
  subs.forEach(s => {
    db.subtasks.push({
      ...s,
      id: "sub_" + Math.random().toString(36).substring(2, 11),
      taskId: newTask.id,
      completed: false
    });
  });

  db.tasks.push(newTask);
  writeDB(db);
  res.json({ success: true, task: newTask });
});

// Subtask management
app.post("/api/v1/tasks/:id/subtasks", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const { title, estimatedMinutes } = req.body;

  const newSub = {
    id: "sub_" + Math.random().toString(36).substring(2, 11),
    taskId: id,
    title,
    estimatedMinutes,
    completed: false,
    order: db.subtasks.filter(s => s.taskId === id).length + 1
  };

  db.subtasks.push(newSub);
  writeDB(db);

  res.json({ success: true, subtask: newSub });
});

app.put("/api/v1/subtasks/:subId", (req, res) => {
  const db = readDB();
  const { subId } = req.params;
  const index = db.subtasks.findIndex(s => s.id === subId);

  if (index === -1) {
    return res.status(404).json({ error: "Subtask not found" });
  }

  db.subtasks[index] = {
    ...db.subtasks[index],
    ...req.body
  };

  writeDB(db);
  res.json({ success: true, subtask: db.subtasks[index] });
});

app.delete("/api/v1/subtasks/:subId", (req, res) => {
  const db = readDB();
  const { subId } = req.params;
  db.subtasks = db.subtasks.filter(s => s.id !== subId);
  writeDB(db);
  res.json({ success: true });
});

// Gemini-powered checklist breakdown
app.post("/api/v1/tasks/:id/breakdown", async (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const task = db.tasks.find(t => t.id === id);

  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }

  if (ai) {
    try {
      const prompt = `You are a productivity engine. For the task titled "${task.title}" (${task.description || "No description"}), breakdown into 3-5 clear, sequentially ordered actionable subtasks. Each subtask must be specific, have a suggested duration in minutes, and be completely feasible.
      Return ONLY a JSON array, no formatting, no markdown. Matching this format:
      [{"title": "Detailed action name", "estimatedMinutes": number}]`;

      const response = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: prompt,
        config: { temperature: 0.2 }
      });

      const cleaned = cleanJSONString(response.text || "");
      const list = JSON.parse(cleaned);

      if (Array.isArray(list)) {
        const subs = list.map((item, index) => ({
          id: "sub_ai_" + Math.random().toString(36).substring(2, 11),
          taskId: id,
          title: item.title,
          estimatedMinutes: item.estimatedMinutes || 25,
          order: index + 1,
          completed: false
        }));

        db.subtasks = db.subtasks.filter(s => s.taskId !== id);
        db.subtasks.push(...subs);
        writeDB(db);
        return res.json({ success: true, subtasks: subs });
      }
    } catch (err) {
      console.error("AI breakdown failed, using standard fallback:", err);
    }
  }

  // Fallback Breakdown
  const defaultSubs = [
    { id: "sub_f1_" + Math.random().toString(36).substring(2, 11), taskId: id, title: "Initial prep & gather notes", estimatedMinutes: 20, order: 1, completed: false },
    { id: "sub_f2_" + Math.random().toString(36).substring(2, 11), taskId: id, title: "Core implementation/drafting", estimatedMinutes: 45, order: 2, completed: false },
    { id: "sub_f3_" + Math.random().toString(36).substring(2, 11), taskId: id, title: "Review specs & peer review", estimatedMinutes: 30, order: 3, completed: false },
    { id: "sub_f4_" + Math.random().toString(36).substring(2, 11), taskId: id, title: "Final checklist polish", estimatedMinutes: 15, order: 4, completed: false },
  ];

  db.subtasks = db.subtasks.filter(s => s.taskId !== id);
  db.subtasks.push(...defaultSubs);
  writeDB(db);

  res.json({ success: true, subtasks: defaultSubs, fallback: true });
});

// Daily Planner - Intelligent scheduling API
app.get("/api/v1/planner/today", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const todayStr = new Date().toISOString().split("T")[0];

  if (db.plannerCache && db.plannerCache.planDate === todayStr && db.plannerCache.userId === user.id && db.plannerCache.workspaceId === workspace.id) {
    return res.json({ plan: db.plannerCache.planData });
  }

  res.json({ plan: null });
});

app.post("/api/v1/planner/refresh", async (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const openTasks = db.tasks.filter(t => t.workspaceId === workspace.id && t.status === "open").sort((a, b) => b.urgencyScore - a.urgencyScore);
  const todayStr = new Date().toISOString().split("T")[0];

  if (openTasks.length === 0) {
    return res.json({ success: true, plan: [] });
  }

  if (ai) {
    try {
      const systemPrompt = `You are FlowMind's scheduling engine. Generate an actionable, realistic daily schedule for the user today.
      Output ONLY a valid JSON array matching the schema exactly.
      RULES:
      - Start hours at user starting hours: ${user.workingHoursStart} (or local productive window: ${user.productiveTime}).
      - Leave break interval of ${user.breakInterval} minutes between focus blocks if planning style is "breathe".
      - Maximum 6 tasks scheduled.
      - Return exact start time ISO string for today.
      - JSON output ONLY:
      [{"taskId": "string", "title": "string", "suggestedStartTime": "ISOString", "durationMinutes": number, "reason": "string"}]`;

      const response = await generateContentWithRetry(ai, {
        model: "gemini-3.5-flash",
        contents: `Tasks: ${JSON.stringify(openTasks.slice(0, 8))} \nCalendar Events: ${JSON.stringify(db.calendarEvents)}`,
        config: { systemInstruction: systemPrompt, temperature: 0.3 }
      });

      const cleaned = cleanJSONString(response.text || "");
      const plan = JSON.parse(cleaned);

      if (Array.isArray(plan)) {
        db.plannerCache = {
          planDate: todayStr,
          userId: user.id,
          workspaceId: workspace.id,
          planData: plan,
          generatedAt: new Date().toISOString()
        };
        writeDB(db);
        return res.json({ success: true, plan });
      }
    } catch (err) {
      console.error("AI scheduling failed, falling back to algorithm:", err);
    }
  }

  // Pure Deterministic Algorithm for Workspace
  const plan: any[] = [];
  let baseHour = 9;
  if (user.workingHoursStart) {
    baseHour = parseInt(user.workingHoursStart.split(":")[0]) || 9;
  } else {
    if (user.productiveTime === "afternoon") baseHour = 13;
    if (user.productiveTime === "evening") baseHour = 17;
    if (user.productiveTime === "night") baseHour = 21;
  }

  const today = new Date();
  today.setHours(baseHour, 0, 0, 0);

  let currentCursor = today.getTime();
  const bufferMinutes = user.planningStyle === "breathe" ? user.breakInterval : user.planningStyle === "balanced" ? 10 : 5;

  openTasks.slice(0, 5).forEach((task) => {
    const duration = task.estimatedMinutes || user.deepWorkDuration || 45;
    
    plan.push({
      taskId: task.id,
      title: task.title,
      suggestedStartTime: new Date(currentCursor).toISOString(),
      durationMinutes: duration,
      reason: task.priority === "critical"
        ? "Classified as critical. Placed first in your high-energy window."
        : "Prioritized based on estimated focus duration & productivity style."
    });

    currentCursor += (duration + bufferMinutes) * 60 * 1000;
  });

  db.plannerCache = {
    planDate: todayStr,
    userId: user.id,
    workspaceId: workspace.id,
    planData: plan,
    generatedAt: new Date().toISOString()
  };

  writeDB(db);
  res.json({ success: true, plan });
});

// Calendar events management
app.get("/api/v1/calendar/events", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const events = db.calendarEvents.filter(e => e.workspaceId === workspace.id || e.userId === user.id);
  res.json({ events });
});

app.post("/api/v1/calendar/events", (req, res) => {
  const db = readDB();
  const { user, workspace } = getActiveSession(db, req);
  if (!user || !workspace) return res.status(401).json({ error: "Unauthorized" });

  const { title, start, end, description } = req.body;
  const newEvent = {
    id: "e_" + Math.random().toString(36).substring(2, 11),
    userId: user.id,
    workspaceId: workspace.id,
    title,
    start,
    end,
    description: description || ""
  };

  db.calendarEvents.push(newEvent);
  writeDB(db);
  res.json({ success: true, event: newEvent });
});

app.delete("/api/v1/calendar/events/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  db.calendarEvents = db.calendarEvents.filter(e => e.id !== id);
  writeDB(db);
  res.json({ success: true });
});

// Notifications
app.post("/api/v1/notifications", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { title, body, type, relatedEntityId } = req.body;
  const newNotif = {
    id: "n_" + Math.random().toString(36).substring(2, 11),
    userId: user.id,
    type: type || "info",
    title,
    body,
    relatedEntityId,
    read: false,
    createdAt: new Date().toISOString()
  };

  db.notifications.push(newNotif);
  writeDB(db);

  res.json({ success: true, notification: newNotif });
});

app.get("/api/v1/notifications", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.json({ notifications: [] });

  const activeNotifs = db.notifications.filter(n => n.userId === user.id);
  res.json({ notifications: activeNotifs });
});

app.post("/api/v1/notifications/read-all", (req, res) => {
  const db = readDB();
  const { user } = getActiveSession(db, req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  db.notifications.forEach(n => {
    if (n.userId === user.id) {
      n.read = true;
    }
  });

  writeDB(db);
  res.json({ success: true });
});

// Background loop for notifications checking
setInterval(() => {
  const db = readDB();
  const now = Date.now();
  let modified = false;

  db.tasks.forEach(task => {
    if (task.status === "open" && task.dueDate) {
      const dueTime = new Date(task.dueDate).getTime();
      const hoursUntilDue = (dueTime - now) / (1000 * 3600);

      if (hoursUntilDue > 0 && hoursUntilDue <= 24) {
        const exists = db.notifications.some(n => n.relatedEntityId === task.id && n.type === "deadline_alert");
        if (!exists) {
          db.notifications.push({
            id: "n_" + Math.random().toString(36).substring(2, 11),
            userId: task.userId,
            type: "deadline_alert",
            title: "⏰ Tight Deadline Ahead",
            body: `"${task.title}" is due in ${Math.round(hoursUntilDue)} hours. Complete it to avoid backlog.`,
            relatedEntityId: task.id,
            read: false,
            createdAt: new Date().toISOString()
          });
          modified = true;
        }
      }
    }
  });

  if (modified) {
    writeDB(db);
  }
}, 45000);

// Serve static assets or mount Vite dev server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
