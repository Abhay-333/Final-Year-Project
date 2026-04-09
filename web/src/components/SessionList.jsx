import { useMemo, useState } from "react";
import SessionCard from "./SessionCard";

function SessionList({
  sessions,
  isLoading,
  onEdit,
  onDelete,
  onToggleComplete,
  onStartFocus,
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("upcoming");
  const [sortBy, setSortBy] = useState("date-asc");
  const [subjectFilter, setSubjectFilter] = useState("All");

  const subjects = useMemo(
    () => ["All", ...new Set(sessions.map((session) => session.subject))],
    [sessions],
  );

  const filteredSessions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const today = new Date();
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );

    const nextSessions = sessions.filter((session) => {
      const sessionDate = new Date(session.date);
      const matchesQuery =
        !normalizedQuery ||
        session.topic.toLowerCase().includes(normalizedQuery) ||
        session.subject.toLowerCase().includes(normalizedQuery) ||
        (session.notes || "").toLowerCase().includes(normalizedQuery);

      if (!matchesQuery) {
        return false;
      }

      if (subjectFilter !== "All" && session.subject !== subjectFilter) {
        return false;
      }

      if (view === "today") {
        return sessionDate.toDateString() === todayStart.toDateString();
      }

      if (view === "overdue") {
        return sessionDate < todayStart && !session.completed;
      }

      if (view === "completed") {
        return session.completed;
      }

      if (view === "in-progress") {
        return session.status === "In Progress";
      }

      if (view === "upcoming") {
        return sessionDate >= todayStart && !session.completed && session.status !== "Skipped";
      }

      return true;
    });

    const priorityOrder = { High: 0, Medium: 1, Low: 2 };
    const statusOrder = {
      "In Progress": 0,
      Planned: 1,
      Completed: 2,
      Skipped: 3,
    };

    nextSessions.sort((left, right) => {
      if (sortBy === "date-desc") {
        return new Date(right.date).getTime() - new Date(left.date).getTime();
      }

      if (sortBy === "priority") {
        return priorityOrder[left.priority] - priorityOrder[right.priority];
      }

      if (sortBy === "duration") {
        return Number(right.duration) - Number(left.duration);
      }

      if (sortBy === "status") {
        return statusOrder[left.status] - statusOrder[right.status];
      }

      return new Date(left.date).getTime() - new Date(right.date).getTime();
    });

    return nextSessions;
  }, [query, sessions, sortBy, subjectFilter, view]);

  const nextSession = [...sessions]
    .filter((session) => !session.completed && session.status !== "Skipped")
    .sort((left, right) => new Date(left.date).getTime() - new Date(right.date).getTime())[0];

  const todayCount = sessions.filter((session) => {
    const today = new Date();
    return new Date(session.date).toDateString() === today.toDateString();
  }).length;

  if (isLoading) {
    return (
      <div className="rounded-[2rem] border border-white/10 bg-white/5 px-6 py-16 text-center text-zinc-300">
        Loading sessions...
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-white/8 pb-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
              Study Schedule
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              A quieter view of your work queue
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {todayCount} sessions planned for today. Filter by subject, notes, or
              current status.
            </p>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_180px]">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              type="text"
              placeholder="Search topic, subject, or notes"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            />
            <select
              value={subjectFilter}
              onChange={(event) => setSubjectFilter(event.target.value)}
              className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            >
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            >
              <option value="date-asc">Upcoming first</option>
              <option value="date-desc">Latest first</option>
              <option value="priority">Priority first</option>
              <option value="duration">Longest block</option>
              <option value="status">Status first</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ["upcoming", "Upcoming"],
            ["today", "Today"],
            ["in-progress", "In Progress"],
            ["overdue", "Overdue"],
            ["completed", "Completed"],
            ["all", "All"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setView(value)}
              className={`rounded-full px-4 py-2 text-sm transition ${
                view === value
                  ? "bg-white text-slate-950"
                  : "border border-white/10 bg-white/[0.02] text-slate-200 hover:bg-white/[0.08]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {nextSession ? (
        <div className="rounded-[1.75rem] border border-white/8 bg-[linear-gradient(135deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] p-5">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
            Recommended Next Session
          </p>
          <div className="mt-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-xl font-semibold text-white">
                {nextSession.topic}
              </h3>
              <p className="mt-2 text-sm text-slate-300">
                {nextSession.subject} . {nextSession.duration} mins .{" "}
                {new Date(nextSession.date).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartFocus(nextSession)}
              className="inline-flex rounded-full bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-200"
            >
              Start focus
            </button>
          </div>
        </div>
      ) : null}

      {filteredSessions.length ? (
        <div className="grid gap-4 2xl:grid-cols-2">
          {filteredSessions.map((session) => (
            <SessionCard
              key={session._id}
              session={session}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleComplete={onToggleComplete}
              onStartFocus={onStartFocus}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-[2rem] border border-dashed border-white/10 bg-slate-950/40 px-6 py-16 text-center">
          <p className="text-xl font-semibold text-white">
            {sessions.length ? "No matching sessions found" : "No study sessions yet"}
          </p>
          <p className="mt-2 text-sm text-zinc-400">
            {sessions.length
              ? "Try a different filter, subject, or schedule view."
              : "Create your first study block and the workspace will organize it here."}
          </p>
        </div>
      )}
    </section>
  );
}

export default SessionList;
