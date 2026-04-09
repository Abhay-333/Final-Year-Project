import { useEffect, useMemo, useRef, useState } from "react";
import DashboardStatCard from "./DashboardStatCard";
import { getSessionInsights, getSessionProgress } from "../lib/sessionInsights";
import PanelSection from "./PanelSection";
import ProgressMeter from "./ProgressMeter";
import { useAuth } from "../hooks/useAuth";

const TIMER_PRESETS = [
  { label: "Deep Focus", minutes: 50 },
  { label: "Pomodoro", minutes: 25 },
  { label: "Quick Sprint", minutes: 15 },
];

const GOAL_STORAGE_KEY = "ssp-daily-goal";

function formatTimer(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function DonutChart({
  value,
  accentColor,
  trailColor = "rgba(255,255,255,0.08)",
  size = 108,
}) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div
      className="relative grid place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${accentColor} ${safeValue}%, ${trailColor} ${safeValue}% 100%)`,
      }}
    >
      <div className="grid h-[72%] w-[72%] place-items-center rounded-full border border-white/10 bg-[#0f172a] text-white shadow-inner">
        <span className="text-lg font-semibold">{safeValue}%</span>
      </div>
    </div>
  );
}

function DonutChartCard({
  label,
  value,
  detail,
  accentColor,
  trailColor,
  className = "",
}) {
  return (
    <article
      className={`flex flex-col items-start gap-4 rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center ${className}`.trim()}
    >
      <DonutChart
        value={value}
        accentColor={accentColor}
        trailColor={trailColor}
      />
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
          {label}
        </p>
        <p className="mt-2 text-2xl font-semibold text-white">{value}%</p>
        <p className="mt-2 text-sm leading-6 text-slate-400">{detail}</p>
      </div>
    </article>
  );
}

function ProductivityPanel({
  sessions,
  focusSession,
  onClearFocus,
  onTrackProgress,
  autoStartToken,
  onAutoStartHandled,
}) {
  const { user, updateProfile } = useAuth();
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const lastAutoStartTokenRef = useRef(null);
  const [dailyGoal, setDailyGoal] = useState(() => {
    const stored = window.localStorage.getItem(GOAL_STORAGE_KEY);
    return Number(stored || user?.dailyGoal || 120);
  });

  useEffect(() => {
    window.localStorage.setItem(GOAL_STORAGE_KEY, String(dailyGoal));
  }, [dailyGoal]);

  useEffect(() => {
    if (!user?.dailyGoal) {
      return;
    }

    setDailyGoal(Number(user.dailyGoal));
  }, [user?.dailyGoal]);

  useEffect(() => {
    if (!user || user.role !== "user" || !dailyGoal || dailyGoal === Number(user.dailyGoal || 120)) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      updateProfile({ dailyGoal }).catch(() => {});
    }, 500);

    return () => window.clearTimeout(timer);
  }, [dailyGoal, updateProfile, user]);

  useEffect(() => {
    if (!isRunning || timeLeft <= 0) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((current) => current - 1);
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && isRunning) {
      setIsRunning(false);
      setFeedbackMessage(
        "Focus block complete. Log the elapsed minutes to update progress.",
      );
    }
  }, [isRunning, timeLeft]);

  const insights = useMemo(
    () => getSessionInsights(sessions, dailyGoal),
    [dailyGoal, sessions],
  );
  const trackedProgress = focusSession ? getSessionProgress(focusSession) : 0;
  const trackedMinutes = Number(focusSession?.trackedMinutes || 0);
  const focusDuration = Number(focusSession?.duration || 0);
  const remainingMinutes = Math.max(0, focusDuration - trackedMinutes);
  const timerProgress = selectedMinutes
    ? Math.min(
        100,
        Math.round(
          ((selectedMinutes * 60 - Math.max(timeLeft, 0)) /
            (selectedMinutes * 60)) *
            100,
        ),
      )
    : 0;
  const goalRemaining = Math.max(0, dailyGoal - insights.todayTrackedMinutes);
  const elapsedMinutes = Math.max(
    0,
    Math.round((selectedMinutes * 60 - timeLeft) / 60),
  );

  useEffect(() => {
    if (!focusSession) {
      return;
    }

    const sessionMinutes = Math.max(1, remainingMinutes || focusDuration || 25);
    setSelectedMinutes(sessionMinutes);
    setTimeLeft(sessionMinutes * 60);
    setIsRunning(false);
    setFeedbackMessage("");
  }, [focusDuration, focusSession, remainingMinutes]);

  useEffect(() => {
    if (!focusSession || !autoStartToken) {
      return;
    }

    if (lastAutoStartTokenRef.current === autoStartToken) {
      return;
    }

    const sessionMinutes = Math.max(1, remainingMinutes || focusDuration || 25);
    lastAutoStartTokenRef.current = autoStartToken;
    setSelectedMinutes(sessionMinutes);
    setTimeLeft(sessionMinutes * 60);
    setFeedbackMessage(`Focus timer started for ${focusSession.topic}.`);
    setIsRunning(true);
    onAutoStartHandled?.();
  }, [
    autoStartToken,
    focusDuration,
    focusSession,
    onAutoStartHandled,
    remainingMinutes,
  ]);

  function choosePreset(minutes) {
    setSelectedMinutes(minutes);
    setTimeLeft(minutes * 60);
    setIsRunning(false);
    setFeedbackMessage("");
  }

  async function handleLogProgress() {
    if (!focusSession || !elapsedMinutes) {
      return;
    }

    setIsLogging(true);
    setFeedbackMessage("");

    try {
      await onTrackProgress(focusSession._id, elapsedMinutes);
      setFeedbackMessage(
        `${elapsedMinutes} mins added to ${focusSession.topic}.`,
      );
      setTimeLeft(selectedMinutes * 60);
      setIsRunning(false);
    } catch (error) {
      setFeedbackMessage(error.message);
    } finally {
      setIsLogging(false);
    }
  }

  return (
    <aside className="space-y-5 xl:sticky xl:top-24">
      <PanelSection
        eyebrow="Focus Timer"
        title="Keep one task in front."
        actions={
          focusSession ? (
            <button
              type="button"
              onClick={onClearFocus}
              className="rounded-full border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:bg-white/10"
            >
              Clear focus
            </button>
          ) : null
        }
      >
        {focusSession ? (
          <div className="grid gap-4 xl:grid-cols-12">
            <article className="rounded-[1.75rem] border border-cyan-300/20 bg-[linear-gradient(145deg,rgba(34,211,238,0.16),rgba(15,23,42,0.94))] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)] xl:col-span-7">
              <p className="text-xs uppercase tracking-[0.24em] text-cyan-100/80">
                Current focus
              </p>
              <h3 className="mt-3 text-2xl font-semibold text-white">
                {focusSession.topic}
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-300">
                {focusSession.subject} session is currently{" "}
                {focusSession.status.toLowerCase()}. You have logged{" "}
                {trackedMinutes} of {focusDuration} planned minutes.
              </p>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="rounded-[1.3rem] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Tracked minutes
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-white">
                    {trackedMinutes}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    out of {focusDuration} planned minutes
                  </p>
                </div>
                <div className="rounded-[1.3rem] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Remaining load
                  </p>
                  <p className="mt-2 text-3xl font-semibold text-white">
                    {remainingMinutes}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    minutes still left in this focus plan
                  </p>
                </div>
              </div>

              {focusSession.notes ? (
                <div className="mt-5 rounded-[1.3rem] border border-white/10 bg-white/[0.04] p-4">
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Session notes
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {focusSession.notes}
                  </p>
                </div>
              ) : null}
            </article>

            <div className="grid gap-4 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
              <DonutChartCard
                label="Focus completion"
                value={trackedProgress}
                detail="Live progress against the selected session target."
                accentColor="#67e8f9"
                trailColor="rgba(103,232,249,0.16)"
                className="border-cyan-300/15 bg-cyan-400/[0.04]"
              />
              <DonutChartCard
                label="Work remaining"
                value={focusDuration ? Math.max(0, 100 - trackedProgress) : 0}
                detail="Percentage of the selected session still left to complete."
                accentColor="#fcd34d"
                trailColor="rgba(252,211,77,0.16)"
                className="border-white/10 bg-white/[0.03]"
              />
              <DonutChartCard
                label="Timer block"
                value={timerProgress}
                detail={
                  isRunning
                    ? "The active countdown is moving. Keep the current task in front."
                    : "Timer is ready. Start when you want the next focus block to begin."
                }
                accentColor="#86efac"
                trailColor="rgba(134,239,172,0.16)"
                className="border-white/10 bg-white/[0.03]"
              />
            </div>
          </div>
        ) : null}

        <div className="mt-5 rounded-[1.75rem] bg-[linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-5 text-center">
          <p className="text-5xl font-semibold tracking-tight text-white">
            {formatTimer(Math.max(timeLeft, 0))}
          </p>
          <p className="mt-2 text-sm text-slate-400">
            {isRunning
              ? "Stay with the current block."
              : focusSession
                ? "Timer ready for the selected session."
                : "Pick a session and begin."}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {TIMER_PRESETS.map((preset) => (
            <button
              key={preset.minutes}
              type="button"
              onClick={() => choosePreset(preset.minutes)}
              className={`rounded-full px-4 py-2 text-sm transition ${
                selectedMinutes === preset.minutes
                  ? "bg-cyan-300 text-slate-950"
                  : "border border-white/10 bg-white/[0.03] text-slate-200 hover:bg-white/[0.08]"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              setFeedbackMessage("");
              setIsRunning((current) => !current);
            }}
            className="flex-1 rounded-2xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
          >
            {isRunning ? "Pause" : "Start"}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimeLeft(selectedMinutes * 60);
              setIsRunning(false);
              setFeedbackMessage("");
            }}
            className="flex-1 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-medium text-white transition hover:bg-white/[0.08]"
          >
            Reset
          </button>
        </div>

        {focusSession ? (
          <div className="mt-4 space-y-3">
            <button
              type="button"
              onClick={handleLogProgress}
              disabled={isLogging || !elapsedMinutes}
              className="w-full rounded-2xl border border-emerald-300/20 bg-emerald-400/10 px-4 py-3 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-400/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLogging
                ? "Saving progress..."
                : `Log ${elapsedMinutes || 0} mins to session`}
            </button>
            {feedbackMessage ? (
              <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300">
                {feedbackMessage}
              </p>
            ) : null}
          </div>
        ) : null}
      </PanelSection>

      <PanelSection eyebrow="Daily Goal" title="Set your target minutes">
        <div className="grid gap-4 xl:grid-cols-12">
          <article className="rounded-[1.75rem] border border-cyan-300/15 bg-[linear-gradient(145deg,rgba(34,211,238,0.12),rgba(15,23,42,0.94))] p-5 xl:col-span-7">
            <p className="text-xs uppercase tracking-[0.24em] text-cyan-100/75">
              Goal dashboard
            </p>
            <h3 className="mt-3 text-2xl font-semibold text-white">
              Today's target is {dailyGoal} minutes
            </h3>
            <p className="mt-2 text-sm leading-7 text-slate-300">
              You have logged {insights.todayTrackedMinutes} minutes today, with{" "}
              {goalRemaining} minutes left to hit the target.
            </p>

            <div className="mt-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <input
                type="number"
                min="30"
                step="15"
                value={dailyGoal}
                onChange={(event) =>
                  setDailyGoal(Number(event.target.value) || 0)
                }
                className="w-28 rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              />
              <div className="text-sm text-slate-400">
                <p>
                  Today planned: {insights.todayPlannedMinutes} / {dailyGoal}{" "}
                  mins
                </p>
                <p className="text-slate-500">
                  Logged: {insights.todayTrackedMinutes} mins
                </p>
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-[auto,1fr] md:items-center">
              <DonutChart
                value={insights.goalProgress}
                accentColor="#67e8f9"
                trailColor="rgba(103,232,249,0.12)"
                size={138}
              />
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-cyan-100/70">
                  Daily goal progress
                </p>
                <p className="mt-2 text-lg font-semibold text-white">
                  {insights.goalProgress}% target complete
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  {goalRemaining} mins remaining to complete today's target.
                </p>
                <div className="mt-4">
                  <ProgressMeter progress={insights.goalProgress} />
                </div>
              </div>
            </div>
          </article>

          <div className="grid gap-4 sm:grid-cols-2 xl:col-span-5 xl:grid-cols-1">
            <DonutChartCard
              label="Tracked today"
              value={insights.goalProgress}
              detail={`${insights.todayTrackedMinutes} minutes already logged into today's sessions.`}
              accentColor="#67e8f9"
              trailColor="rgba(103,232,249,0.16)"
            />
            <DonutChartCard
              label="Goal remaining"
              value={dailyGoal ? Math.max(0, 100 - insights.goalProgress) : 0}
              detail={`${goalRemaining} minutes still needed to close today's target.`}
              accentColor="#fcd34d"
              trailColor="rgba(252,211,77,0.16)"
            />
          </div>
        </div>
      </PanelSection>

      {/* <section className="rounded-[2rem] border border-white/10 bg-[#10192c]/90 p-5">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
          Performance Snapshot
        </p>
        <h3 className="mt-2 text-xl font-semibold text-white">
          Progress across your plan
        </h3>

        <div className="mt-5 grid gap-3">
          <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-4">
            <p className="text-sm text-slate-400">Sessions due today</p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {insights.todaySessions}
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-4">
            <p className="text-sm text-slate-400">Overdue sessions</p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {insights.overdueSessions}
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-4">
            <p className="text-sm text-slate-400">Current streak</p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {insights.streak} days
            </p>
          </div>
          <div className="rounded-[1.5rem] border border-white/8 bg-white/[0.04] p-4">
            <p className="text-sm text-slate-400">Completion rate</p>
            <p className="mt-2 text-3xl font-semibold text-white">
              {insights.completionRate}%
            </p>
          </div>
        </div>
      </section> */}

      <PanelSection eyebrow="Weekly Load">
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <DashboardStatCard
            label="Planned minutes"
            value={insights.weeklyPlannedMinutes}
            footer={
              <p className="text-xs text-slate-500">scheduled next 7 days</p>
            }
          />
          <DashboardStatCard
            label="Tracked minutes"
            value={insights.weeklyTrackedMinutes}
          />
          <DashboardStatCard
            label="Completed minutes"
            value={insights.weeklyCompletedMinutes}
          />
        </div>
      </PanelSection>

      {/* <section className="rounded-[2rem] border border-white/10 bg-[#10192c]/90 p-5">
        <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
          Priority Mix
        </p>
        <div className="mt-5 space-y-4">
          {Object.entries(insights.priorityMix).map(([priority, count]) => {
            const width = sessions.length ? (count / sessions.length) * 100 : 0;
            return (
              <div key={priority}>
                <div className="mb-2 flex items-center justify-between text-sm text-slate-300">
                  <span>{priority}</span>
                  <span>{count}</span>
                </div>
                <div className="h-2 rounded-full bg-white/8">
                  <div
                    className={`h-full rounded-full ${
                      priority === "High"
                        ? "bg-rose-300"
                        : priority === "Medium"
                          ? "bg-amber-300"
                          : "bg-emerald-300"
                    }`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section> */}

      {/* <PanelSection eyebrow="Suggestions" title="Upgrade-ready recommendations">
        <div className="mt-5 space-y-3">
          {insights.suggestions.map((suggestion) => (
            <div
              key={suggestion.id}
              className={`rounded-[1.5rem] border p-4 ${
                suggestion.tone === "warning"
                  ? "border-amber-300/20 bg-amber-400/[0.06]"
                  : suggestion.tone === "success"
                    ? "border-emerald-300/20 bg-emerald-400/[0.06]"
                    : "border-cyan-300/20 bg-cyan-400/[0.06]"
              }`}
            >
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                {suggestion.tag}
              </p>
              <h4 className="mt-2 text-base font-semibold text-white">
                {suggestion.title}
              </h4>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {suggestion.description}
              </p>
            </div>
          ))}
        </div>
      </PanelSection> */}
    </aside>
  );
}

export default ProductivityPanel;
