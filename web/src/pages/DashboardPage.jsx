import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import DashboardStatCard from "../components/DashboardStatCard";
import ProductivityPanel from "../components/ProductivityPanel";
import SessionForm from "../components/SessionForm";
import SessionList from "../components/SessionList";
import StudentReport from "../components/StudentReport";
import AdvancedAnalyticsDashboard from "../components/AdvancedAnalyticsDashboard";
import StudentFeedbackPanel from "../components/StudentFeedbackPanel";
import { useAuth } from "../hooks/useAuth";
import { useSessions } from "../hooks/useSessions";
import { getSessionInsights } from "../lib/sessionInsights";

const sectionHeadings = {
  "focus-timer": {
    eyebrow: "Focus Timer",
    title: "Single-task mode for the current session.",
    description:
      "Work deeply on the selected session and log elapsed minutes directly into progress.",
  },
  "student-report": {
    eyebrow: "Reports",
    title: "Consistency, heatmap, and study report in one place.",
    description:
      "Use the report view to see completed sessions as contributions.",
  },
  analytics: {
    eyebrow: "Analytics",
    title: "Daily and weekly performance without clutter.",
    description:
      "Tracked minutes, completion rate, focus blocks, and suggestions are grouped here.",
  },
  planner: {
    eyebrow: "Planner",
    title: "Create, edit, and manage study sessions.",
    description:
      "Session planning and schedule management are organized in a dedicated workspace.",
  },
  feedback: {
    eyebrow: "Feedback",
    title: "Send your experience and suggestions to admin.",
    description:
      "Use this section to report bugs, request features, and share platform feedback.",
  },
};

function DashboardPage({ section = "planner" }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    sessions,
    isLoading,
    deleteSession,
    toggleSessionCompletion,
    trackSessionProgress,
  } = useSessions();
  
  const [editingSession, setEditingSession] = useState(null);
  const [showComposer, setShowComposer] = useState(false);
  const [focusSessionId, setFocusSessionId] = useState(null);
  
  const searchParams = useMemo(
    () => new URLSearchParams(location.search),
    [location.search]
  );

  // Flaw Fix: Wrapped heavy calculations in useMemo to prevent unnecessary re-renders
  const todaysCount = useMemo(() => {
    const todayString = new Date().toDateString();
    return sessions.filter((session) => {
      const sessionDate = new Date(session.date);
      return sessionDate.toDateString() === todayString;
    }).length;
  }, [sessions]);

  const focusSession = useMemo(() => {
    return sessions.find((session) => session._id === focusSessionId) || null;
  }, [sessions, focusSessionId]);

  const activeDailyGoal = Number(user?.dailyGoal || 120);
  const insights = useMemo(() => {
    return getSessionInsights(sessions, activeDailyGoal);
  }, [activeDailyGoal, sessions]);

  const activeSection = sectionHeadings[section] ? section : "planner";
  const activeHeading = sectionHeadings[activeSection];
  const shouldOpenComposer = searchParams.get("compose") === "1";
  const requestedFocusSessionId = searchParams.get("session");
  const shouldAutoStartFocus = searchParams.get("autostart") === "1";
  
  const isComposerVisible =
    activeSection === "planner" && (showComposer || shouldOpenComposer);
    
  const autoStartToken =
    activeSection === "focus-timer" && focusSession && shouldAutoStartFocus
      ? `${focusSession._id}:${location.search}`
      : null;

  // Flaw Fix: Ensure state syncs properly even if the URL parameter is removed
  useEffect(() => {
    if (requestedFocusSessionId) {
      setFocusSessionId(requestedFocusSessionId);
    } else {
      setFocusSessionId(null);
    }
  }, [requestedFocusSessionId]);

  function handleStartFocus(session) {
    setFocusSessionId(session._id);
    navigate(`/dashboard/focus?session=${session._id}&autostart=1`);
  }

  function handleAutoStartHandled() {
    if (!requestedFocusSessionId) {
      return;
    }
    navigate(`/dashboard/focus?session=${requestedFocusSessionId}`, {
      replace: true,
    });
  }

  function handleClearFocus() {
    setFocusSessionId(null);
    if (activeSection === "focus-timer") {
      navigate("/dashboard/focus", { replace: true });
    }
  }

  function handleOpenComposer() {
    setEditingSession(null);

    if (activeSection === "planner") {
      if (isComposerVisible) {
        setShowComposer(false);
        if (shouldOpenComposer) {
          navigate("/dashboard/planner", { replace: true });
        }
      } else {
        setShowComposer(true);
      }
      return;
    }
    navigate("/dashboard/planner?compose=1");
  }

  return (
    <main className="relative overflow-hidden px-4 py-6 sm:px-6 sm:py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(242,201,76,0.12),_transparent_24%),radial-gradient(circle_at_top_right,_rgba(56,189,248,0.14),_transparent_30%),linear-gradient(180deg,_rgba(8,15,29,0.96),_rgba(8,15,29,1))]" />
      
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6">
        <section
          id={activeSection}
          className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0e1729]/85 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.32)] backdrop-blur-xl"
        >
          <div className="flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.32em] text-cyan-200/70">
                {activeHeading.eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                {activeHeading.title}
              </h1>
              {/* Flaw Fix: Graceful handling if user name is not yet loaded */}
              <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
                Welcome back{user?.name ? `, ${user.name}` : ""}. {activeHeading.description}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[420px]">
              <DashboardStatCard
                label="Today"
                value={todaysCount}
                description="planned sessions"
              />
              <DashboardStatCard
                label="Total"
                value={sessions.length}
                description="saved in planner"
              />
              <DashboardStatCard
                label="Focus"
                value={insights.totalTrackedMinutes}
                description="mins tracked overall"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleOpenComposer}
              className="rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
            >
              {isComposerVisible ? "Hide composer" : "Add new session"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard/planner")}
              className="rounded-full border border-white/10 bg-white/[0.03] px-5 py-3 text-sm font-medium text-white transition hover:bg-white/[0.08]"
            >
              Open planner
            </button>
          </div>
        </section>

        {/* Flaw Fix: Cleaner Conditional Rendering using && instead of ? : null */}
        {isComposerVisible && (
          <section className="rounded-[2rem] border border-white/10 bg-[#10192c]/88 p-5 shadow-[0_10px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl sm:p-6">
            <SessionForm
              editingSession={editingSession}
              clearEditingSession={() => {
                setEditingSession(null);
                setShowComposer(false);
              }}
            />
          </section>
        )}

        {activeSection === "focus-timer" && (
          <section id="focus-timer" className="scroll-mt-28">
            <ProductivityPanel
              sessions={sessions}
              focusSession={focusSession}
              onClearFocus={handleClearFocus}
              onTrackProgress={trackSessionProgress}
              autoStartToken={autoStartToken}
              onAutoStartHandled={handleAutoStartHandled}
            />
          </section>
        )}

        {activeSection === "student-report" && (
          <div id="student-report" className="scroll-mt-28">
            <StudentReport sessions={sessions} insights={insights} />
          </div>
        )}

        {activeSection === "analytics" && (
          <div id="analytics" className="space-y-6 scroll-mt-28">
            <AdvancedAnalyticsDashboard
              sessions={sessions}
              userName={user?.name}
              dailyGoal={activeDailyGoal}
            />
          </div>
        )}

        {activeSection === "planner" && (
          <section
            id="planner"
            className="rounded-[2rem] border border-white/10 bg-[#0d1527]/88 p-4 shadow-[0_10px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl scroll-mt-28 sm:p-6"
          >
            <SessionList
              sessions={sessions}
              isLoading={isLoading}
              onEdit={(session) => {
                setEditingSession(session);
                setShowComposer(true);
                navigate("/dashboard/planner");
              }}
              onDelete={deleteSession}
              onToggleComplete={toggleSessionCompletion}
              onStartFocus={handleStartFocus}
            />
          </section>
        )}

        {activeSection === "feedback" && (
          <section id="feedback" className="scroll-mt-28">
            <StudentFeedbackPanel />
          </section>
        )}
      </div>
    </main>
  );
}

export default DashboardPage;
