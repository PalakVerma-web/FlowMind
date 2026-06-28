import React, { useState } from "react";
import { Key, User, Mail, Eye, EyeOff, Lock, Sparkles, CheckCircle2 } from "lucide-react";
import { motion } from "motion/react";

interface AuthScreenProps {
  onLoginSuccess: (user: any, workspace: any) => void;
  addToast: (text: string, type: "success" | "warn") => void;
}

const AVATAR_PRESETS = ["🎯", "⚡", "🔮", "🚀", "🦊", "🐯", "🐼", "🧠", "💼", "🌟"];

export default function AuthScreen({ onLoginSuccess, addToast }: AuthScreenProps) {
  const [tab, setTab] = useState<"login" | "signup" | "forgot">("login");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [occupation, setOccupation] = useState("Software Engineer");
  const [avatar, setAvatar] = useState("🎯");

  // Onboarding Step state inside signup
  const [signupStep, setSignupStep] = useState(1);
  const [productiveTime, setProductiveTime] = useState<'morning' | 'afternoon' | 'evening' | 'night'>("morning");
  const [userType, setUserType] = useState<'student' | 'freelancer' | 'remote' | 'entrepreneur' | 'other'>("remote");
  const [mainChallenge, setMainChallenge] = useState<'starting' | 'deadlines' | 'focus' | 'all'>("focus");
  const [planningStyle, setPlanningStyle] = useState<'pack' | 'breathe' | 'balanced'>("balanced");

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Persist session token in localStorage to bypass iframe cookie block
        localStorage.setItem("flowmind_session_token", data.user.id);
        addToast(`Welcome back, ${data.user.name}!`, "success");
        onLoginSuccess(data.user, data.workspace);
      } else {
        addToast(data.error || "Invalid login credentials.", "warn");
      }
    } catch (err) {
      console.error(err);
      addToast("Failed to authenticate. Server is starting up.", "warn");
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signupStep === 1) {
      if (!name || !email || !password) {
        addToast("Please fill out all registration fields.", "warn");
        return;
      }
      setSignupStep(2);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          name,
          onboardingForm: {
            avatar,
            occupation,
            productiveTime,
            userType,
            mainChallenge,
            planningStyle,
            aiTone: "friendly",
            deepWorkDuration: 45,
            breakInterval: 15,
            focusMusic: "Ambient Synth",
            meetingPreference: "afternoon",
            weekendWorking: false,
            productivityGoal: "Achieve consistent peak focus blocks",
            calendarConnected: false
          }
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        // Persist session token in localStorage to bypass iframe cookie block
        localStorage.setItem("flowmind_session_token", data.user.id);
        addToast(`Account created! Simulating verification email dispatch...`, "success");
        setTimeout(() => {
          addToast(`Verification code sent to ${email}. Logging in.`, "success");
        }, 1200);
        onLoginSuccess(data.user, data.workspace);
      } else {
        addToast(data.error || "Could not register account.", "warn");
      }
    } catch (err) {
      console.error(err);
      addToast("Network registration failure.", "warn");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      addToast("Please enter your registered email address.", "warn");
      return;
    }
    addToast(`Password recovery instructions dispatched to ${email}. Check spam folder.`, "success");
    setTab("login");
  };

  return (
    <div className="min-h-screen bg-[#FAFBFF] flex relative overflow-hidden font-sans text-slate-800">
      
      {/* BACKGROUND DECORATIONS */}
      
      {/* 1. Subtle radial/dotted grid overlay at 2% opacity */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-[0.02] z-0"
        style={{
          backgroundImage: `radial-gradient(#4f46e5 1px, transparent 1.5px)`,
          backgroundSize: "24px 24px"
        }}
      />

      {/* 2. Large moving blurred purple gradient behind the card (4-6% opacity) */}
      <motion.div
        className="absolute w-[600px] h-[600px] rounded-full bg-indigo-500/5 blur-[130px] pointer-events-none z-0"
        animate={{
          x: [-60, 40, -60],
          y: [-40, 60, -40],
          scale: [1, 1.15, 1],
        }}
        transition={{
          duration: 22,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{
          top: "30%",
          left: "40%",
        }}
      />

      {/* 3. Second smaller glowing purple orb in the upper-left / other corner */}
      <motion.div
        className="absolute w-[350px] h-[350px] rounded-full bg-purple-500/4 blur-[100px] pointer-events-none z-0"
        animate={{
          x: [40, -40, 40],
          y: [30, -30, 30],
          scale: [1, 1.25, 1],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{
          top: "10%",
          left: "10%",
        }}
      />

      {/* 4. Soft floating glassmorphic shapes (Circle & Rounded Rectangle) */}
      <motion.div
        className="absolute w-28 h-28 rounded-3xl bg-white/10 border border-white/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(99,102,241,0.03)] pointer-events-none hidden md:block z-0"
        style={{ top: "15%", left: "38%" }}
        animate={{
          y: [-12, 12, -12],
          rotate: [0, 8, 0],
        }}
        transition={{
          duration: 7,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <motion.div
        className="absolute w-20 h-20 rounded-full bg-white/15 border border-white/20 backdrop-blur-lg shadow-[0_8px_32px_rgba(99,102,241,0.02)] pointer-events-none hidden md:block z-0"
        style={{ bottom: "12%", right: "42%" }}
        animate={{
          y: [10, -10, 10],
          x: [-6, 6, -6],
        }}
        transition={{
          duration: 9,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      {/* MAIN CONTAINER */}
      <div className="w-full flex relative z-10">
        
        {/* LEFT COLUMN: Logo, Feature Highlights, abstract illustration (45% Width) */}
        <div className="hidden md:flex md:w-[45%] flex-col justify-between p-10 lg:p-16 border-r border-slate-200/40 bg-white/15 backdrop-blur-[2px]">
          
          {/* Top Branding Header */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-600/20">
              FM
            </div>
            <span className="text-lg font-extrabold text-slate-950 tracking-tight">
              FlowMind
            </span>
          </div>

          {/* Hero Section & Abstract Productivity Illustration */}
          <div className="my-auto py-8 space-y-9">
            <div className="space-y-4">
              <h1 className="text-3xl lg:text-4.5xl font-extrabold tracking-tight text-slate-900 leading-[1.15]">
                Plan smarter.<br />
                Focus deeper.<br />
                <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">Achieve more.</span>
              </h1>

            </div>

            {/* Three feature highlights */}
            <div className="space-y-4 max-w-md">
              <div className="flex items-center gap-3.5 group">
                <div className="w-6.5 h-6.5 rounded-lg bg-indigo-50 border border-indigo-100/70 flex items-center justify-center text-indigo-600 text-[10px] font-bold shrink-0 shadow-xs group-hover:scale-105 transition-all">
                  ✦
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 leading-none">AI-powered task prioritization</h4>
                </div>
              </div>

              <div className="flex items-center gap-3.5 group">
                <div className="w-6.5 h-6.5 rounded-lg bg-indigo-50 border border-indigo-100/70 flex items-center justify-center text-indigo-600 text-[10px] font-bold shrink-0 shadow-xs group-hover:scale-105 transition-all">
                  ✦
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 leading-none">Intelligent scheduling</h4>
                </div>
              </div>

              <div className="flex items-center gap-3.5 group">
                <div className="w-6.5 h-6.5 rounded-lg bg-indigo-50 border border-indigo-100/70 flex items-center justify-center text-indigo-600 text-[10px] font-bold shrink-0 shadow-xs group-hover:scale-105 transition-all">
                  ✦
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-800 leading-none">Focus sessions that keep work on track</h4>
                </div>
              </div>
            </div>

            {/* Abstract Productivity Illustration */}
            <div className="pt-4 border-t border-slate-100 max-w-sm">
              <div className="relative w-full h-40 bg-slate-50/60 rounded-2xl border border-slate-200/50 overflow-hidden flex items-center justify-center shadow-inner">
                {/* Embedded subtle grid */}
                <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:10px_10px]" />
                
                {/* SVG Curves representing Organized Scheduling & Focus Flow */}
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 380 160" fill="none">
                  {/* Bezier track */}
                  <path d="M 40 120 Q 140 20 230 110 T 340 40" stroke="url(#indigoGrad)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="3 3" />
                  
                  {/* Glowing moving segment along curve */}
                  <path d="M 40 120 Q 140 20 230 110 T 340 40" stroke="url(#glowingGrad)" strokeWidth="2.5" strokeLinecap="round" className="animate-[dash_12s_linear_infinite]" style={{ strokeDasharray: "15 150" }} />
                  
                  <defs>
                    <linearGradient id="indigoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.7" />
                      <stop offset="100%" stopColor="#c084fc" stopOpacity="0.3" />
                    </linearGradient>
                    <linearGradient id="glowingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#6366f1" />
                      <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                  </defs>

                  {/* Pulsing Nodes */}
                  <circle cx="40" cy="120" r="3.5" fill="#4f46e5" />
                  <circle cx="150" cy="55" r="4.5" fill="#6366f1" />
                  <circle cx="230" cy="110" r="3.5" fill="#a855f7" />
                  <circle cx="340" cy="40" r="5" fill="#4f46e5" />
                </svg>

                {/* Floating focus block mini-card */}
                <motion.div 
                  className="absolute bottom-5 left-5 bg-white/85 backdrop-blur-md border border-slate-200/50 px-2.5 py-1.5 rounded-xl shadow-md flex items-center gap-2 max-w-[150px]"
                  animate={{ y: [-4, 4, -4] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <div className="w-5 h-5 rounded-md bg-indigo-50 border border-indigo-100 flex items-center justify-center text-[9px]">⚡</div>
                  <div className="min-w-0">
                    <div className="text-[8px] font-extrabold text-slate-800 uppercase tracking-tight leading-none">Task Active</div>
                    <div className="text-[7.5px] text-indigo-600 font-bold font-mono mt-0.5">PM Focus • 45m</div>
                  </div>
                </motion.div>

                {/* Floating Priority list mini-card */}
                <motion.div 
                  className="absolute top-5 right-5 bg-white/85 backdrop-blur-md border border-slate-200/50 p-2 rounded-xl shadow-md flex flex-col gap-1 w-32"
                  animate={{ y: [4, -4, 4] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                >
                  <span className="text-[7.5px] text-slate-400 font-extrabold uppercase tracking-wider block border-b border-slate-100 pb-0.5">Top Priority</span>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] shrink-0 text-emerald-500">✓</span>
                      <span className="text-[8px] font-semibold text-slate-500 line-through truncate">Sync Calendars</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[8px] shrink-0 text-indigo-500">▶</span>
                      <span className="text-[8px] font-bold text-slate-800 truncate">Timebox Project</span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>


        </div>

        {/* RIGHT COLUMN: Center Authentication Card (55% Width on Desktop, 100% on Tablet/Mobile) */}
        <div className="flex-1 flex items-center justify-center p-5 md:p-10 lg:p-14">
          
          {/* Glassmorphic Auth Card */}
          <motion.div 
            id="auth-card"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[460px] bg-white/80 border border-white/60 backdrop-blur-md rounded-[24px] p-7 md:p-9 shadow-[0_32px_64px_-16px_rgba(99,102,241,0.08)] hover:shadow-[0_40px_80px_-12px_rgba(99,102,241,0.12)] hover:bg-white/85 relative transition-all duration-300"
          >
            
            {/* Header Branding (Visible on Mobile to replace left column header) */}
            <div className="flex flex-col items-center mb-6 text-center md:hidden">
              <div className="w-8.5 h-8.5 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-black text-sm shadow-md shadow-indigo-600/10 mb-2">
                FM
              </div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                FlowMind
              </h2>
              <p className="text-[10.5px] text-slate-500 mt-1 font-semibold">
                Plan smarter. Focus deeper. Achieve more.
              </p>
            </div>

            {/* Desktop Brand Header mini (Replaces mobile centering header for desktop card spacing) */}
            <div className="hidden md:flex items-center gap-2 mb-6">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100/60 px-2 py-0.5 rounded-md border border-slate-200/40">
                {tab === "login" ? "Secure Login" : tab === "signup" ? `Workspace Creation (Step ${signupStep}/2)` : "Reset Credentials"}
              </span>
            </div>

            {/* Segmented Tab Controls (Omit on forgot password state) */}
            {tab !== "forgot" && (
              <div className="bg-slate-100/65 p-1 rounded-xl flex gap-1 mb-6 border border-slate-200/40">
                <button
                  type="button"
                  onClick={() => { setTab("login"); }}
                  className={`flex-1 text-center py-2 text-xs font-extrabold rounded-lg transition-all duration-200 cursor-pointer ${
                    tab === "login" 
                      ? "bg-white text-indigo-600 shadow-sm border border-slate-200/20" 
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => { setTab("signup"); setSignupStep(1); }}
                  className={`flex-1 text-center py-2 text-xs font-extrabold rounded-lg transition-all duration-200 cursor-pointer ${
                    tab === "signup" 
                      ? "bg-white text-indigo-600 shadow-sm border border-slate-200/20" 
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Sign Up
                </button>
              </div>
            )}

            {/* Login Form */}
            {tab === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type="email"
                        required
                        placeholder="sarah@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block">Password</label>
                      <button
                        type="button"
                        onClick={() => setTab("forgot")}
                        className="text-[10px] text-indigo-600 hover:text-indigo-700 font-extrabold transition-colors cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between py-1">
                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none font-bold">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
                    />
                    Remember Me
                  </label>
                </div>

                <motion.button
                  whileHover={{ y: -2, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55"
                >
                  {loading ? "Authenticating..." : "Log In to Workspace"}
                </motion.button>
              </form>
            )}

            {/* Sign Up Form */}
            {tab === "signup" && (
              <form onSubmit={handleSignupSubmit} className="space-y-4">
                
                {signupStep === 1 ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block mb-1.5">Full Name</label>
                      <div className="relative">
                        <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="Sarah Connor"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block mb-1.5">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                        <input
                          type="email"
                          required
                          placeholder="sarah@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block mb-1.5">Password</label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                        <input
                          type={showPassword ? "text" : "password"}
                          required
                          placeholder="Create a strong password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-600 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase block mb-1.5">Occupation / Focus</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Designer, Researcher"
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        className="w-full bg-white/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                      />
                    </div>

                    <motion.button
                      whileHover={{ y: -2, scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      type="submit"
                      className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-600/10 hover:shadow-indigo-600/20 active:scale-[0.98] mt-4 flex items-center justify-center cursor-pointer"
                    >
                      Configure Workspace Preferences →
                    </motion.button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <h3 className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Personalize your workspace
                    </h3>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Productive Peak</label>
                        <select
                          value={productiveTime}
                          onChange={(e: any) => setProductiveTime(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-[11px] text-slate-900 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                        >
                          <option value="morning">Morning (7 AM - 12 PM)</option>
                          <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                          <option value="evening">Evening (5 PM - 9 PM)</option>
                          <option value="night">Night (9 PM - 1 AM)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Planning Method</label>
                        <select
                          value={planningStyle}
                          onChange={(e: any) => setPlanningStyle(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-[11px] text-slate-900 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                        >
                          <option value="balanced">Balanced Blocks</option>
                          <option value="pack">Pack My Day (Max)</option>
                          <option value="breathe">Leave Buffers</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Role / Focus</label>
                        <select
                          value={userType}
                          onChange={(e: any) => setUserType(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-[11px] text-slate-900 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                        >
                          <option value="remote">Remote Worker</option>
                          <option value="freelancer">Freelancer</option>
                          <option value="student">Student</option>
                          <option value="entrepreneur">Entrepreneur</option>
                          <option value="other">General Focus</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Core Challenge</label>
                        <select
                          value={mainChallenge}
                          onChange={(e: any) => setMainChallenge(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-[11px] text-slate-900 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all"
                        >
                          <option value="focus">Sustaining Focus</option>
                          <option value="starting">Task Initiation</option>
                          <option value="deadlines">Nearing Deadlines</option>
                          <option value="all">All Challenges</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Select Account Avatar</label>
                      <div className="flex flex-wrap gap-1.5 justify-center py-2.5 bg-slate-50/50 rounded-xl border border-slate-200/60 backdrop-blur-xs">
                        {AVATAR_PRESETS.map((p) => (
                          <button
                            type="button"
                            key={p}
                            onClick={() => setAvatar(p)}
                            className={`w-8.5 h-8.5 rounded-lg text-sm flex items-center justify-center transition-all duration-200 ${
                              avatar === p 
                                ? "bg-indigo-600 text-white scale-110 shadow-sm" 
                                : "hover:bg-slate-200/50"
                            }`}
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => setSignupStep(1)}
                        className="flex-1 py-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 font-extrabold rounded-xl text-xs transition-all cursor-pointer"
                      >
                        ← Back
                      </motion.button>
                      <motion.button
                        whileHover={{ y: -2, scale: 1.01 }}
                        whileTap={{ scale: 0.99 }}
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                      >
                        {loading ? "Creating..." : "Create Workspace"}
                      </motion.button>
                    </div>
                  </div>
                )}
              </form>
            )}

            {/* Forgot Password Form */}
            {tab === "forgot" && (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-1">Retrieve Password</h3>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">Enter your registered email and we'll dispatch password recovery instructions immediately.</p>
                </div>

                <div>
                  <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider block mb-1.5">Registered Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      placeholder="sarah@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-white/70 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 outline-none transition-all duration-200"
                    />
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => setTab("login")}
                    className="flex-1 py-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-600 font-extrabold rounded-xl text-xs transition-all cursor-pointer"
                  >
                    Back to Login
                  </motion.button>
                  <motion.button
                    whileHover={{ y: -2, scale: 1.01 }}
                    whileTap={{ scale: 0.99 }}
                    type="submit"
                    className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                  >
                    Dispatch Link
                  </motion.button>
                </div>
              </form>
            )}

          </motion.div>
        </div>
      </div>
    </div>
  );
}
