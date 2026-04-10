import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  Doughnut,
  Line,
} from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import DashboardStatCard from "../components/DashboardStatCard";
import { apiFetch } from "../lib/api";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatHours(minutes) {
  return `${(Number(minutes || 0) / 60).toFixed(1)} hrs`;
}

function toDateInputValue(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function AdminDashboardPage() {
  const [statsPayload, setStatsPayload] = useState(null);
  const [users, setUsers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [feedbackEntries, setFeedbackEntries] = useState([]);
  const [subjectsCatalog, setSubjectsCatalog] = useState([]);
  const [filters, setFilters] = useState({
    userId: "All",
    subject: "All",
    date: "",
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionsLoading, setIsSessionsLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [sessionForm, setSessionForm] = useState({
    topic: "",
    subject: "",
    duration: 30,
    trackedMinutes: 0,
    priority: "Medium",
    status: "Planned",
    date: "",
    notes: "",
    completed: false,
  });
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [isSavingSubject, setIsSavingSubject] = useState(false);
  const [feedbackEditMap, setFeedbackEditMap] = useState({});

  const loadDashboardData = useCallback(async () => {
    const [statsData, usersData, subjectsData, feedbackData] = await Promise.all([
      apiFetch("/admin/stats"),
      apiFetch("/admin/users"),
      apiFetch("/admin/subjects"),
      apiFetch("/admin/feedback"),
    ]);

    setStatsPayload(statsData);
    setUsers(usersData.users);
    setSubjectsCatalog(subjectsData.subjects || []);
    setFeedbackEntries(feedbackData.feedback || []);
  }, []);

  const loadSessions = useCallback(async (currentFilters) => {
    const params = new URLSearchParams();

    if (currentFilters.userId && currentFilters.userId !== "All") {
      params.set("userId", currentFilters.userId);
    }

    if (currentFilters.subject && currentFilters.subject !== "All") {
      params.set("subject", currentFilters.subject);
    }

    if (currentFilters.date) {
      params.set("date", currentFilters.date);
    }

    setIsSessionsLoading(true);

    try {
      const query = params.toString();
      const data = await apiFetch(`/admin/sessions${query ? `?${query}` : ""}`);
      setSessions(data.sessions);
    } finally {
      setIsSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function bootstrap() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const [statsData, usersData, sessionsData, subjectsData, feedbackData] = await Promise.all([
          apiFetch("/admin/stats"),
          apiFetch("/admin/users"),
          apiFetch("/admin/sessions"),
          apiFetch("/admin/subjects"),
          apiFetch("/admin/feedback"),
        ]);

        if (ignore) {
          return;
        }

        setStatsPayload(statsData);
        setUsers(usersData.users);
        setSessions(sessionsData.sessions);
        setSubjectsCatalog(subjectsData.subjects || []);
        setFeedbackEntries(feedbackData.feedback || []);
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
          setIsSessionsLoading(false);
        }
      }
    }

    bootstrap();

    return () => {
      ignore = true;
    };
  }, [loadDashboardData, loadSessions]);

  useEffect(() => {
    if (!statsPayload) {
      return;
    }

    loadSessions(filters).catch((error) => {
      setErrorMessage(error.message);
    });
  }, [filters, loadSessions, statsPayload]);

  const subjects = useMemo(
    () => [
      "All",
      ...new Set(
        [
          ...(statsPayload?.charts?.subjectBreakdown || []).map((item) => item.subject),
          ...subjectsCatalog.map((subject) => subject.name),
        ],
      ),
    ],
    [statsPayload, subjectsCatalog],
  );

  const dailyChartData = useMemo(() => {
    const points = statsPayload?.charts?.dailySessions || [];

    return {
      labels: points.map((item) => item.date),
      datasets: [
        {
          label: "Total sessions",
          data: points.map((item) => item.totalSessions),
          borderColor: "#67e8f9",
          backgroundColor: "rgba(103, 232, 249, 0.2)",
          tension: 0.35,
        },
        {
          label: "Completed sessions",
          data: points.map((item) => item.completedSessions),
          borderColor: "#facc15",
          backgroundColor: "rgba(250, 204, 21, 0.2)",
          tension: 0.35,
        },
      ],
    };
  }, [statsPayload]);

  const subjectChartData = useMemo(() => {
    const points = statsPayload?.charts?.subjectBreakdown || [];

    return {
      labels: points.map((item) => item.subject),
      datasets: [
        {
          label: "Sessions",
          data: points.map((item) => item.totalSessions),
          backgroundColor: [
            "#67e8f9",
            "#facc15",
            "#fb7185",
            "#86efac",
            "#c084fc",
            "#fdba74",
          ],
          borderWidth: 0,
        },
      ],
    };
  }, [statsPayload]);

  const activeVsInactiveData = useMemo(() => {
    const totalUsers = statsPayload?.stats?.totalUsers || 0;
    const activeUsersToday = statsPayload?.stats?.activeUsersToday || 0;

    return {
      labels: ["Active today", "Inactive today"],
      datasets: [
        {
          data: [activeUsersToday, Math.max(0, totalUsers - activeUsersToday)],
          backgroundColor: ["#67e8f9", "rgba(255,255,255,0.12)"],
          borderWidth: 0,
        },
      ],
    };
  }, [statsPayload]);

  async function handleBanToggle(user) {
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch(`/admin/users/${user._id}/ban`, {
        method: "PATCH",
        body: { isBanned: !user.isBanned },
      });
      await loadDashboardData();
      setFeedback(user.isBanned ? "User unbanned successfully." : "User banned successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function handleDeleteUser(userId) {
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch(`/admin/users/${userId}`, { method: "DELETE" });
      await Promise.all([loadDashboardData(), loadSessions(filters)]);
      setFeedback("User deleted successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function handleDeleteSession(sessionId) {
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch(`/admin/sessions/${sessionId}`, { method: "DELETE" });
      await Promise.all([loadDashboardData(), loadSessions(filters)]);
      setFeedback("Session deleted successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  function handleEditSession(session) {
    setEditingSessionId(session._id);
    setSessionForm({
      topic: session.topic || "",
      subject: session.subject || "",
      duration: Number(session.duration || 30),
      trackedMinutes: Number(session.trackedMinutes || 0),
      priority: session.priority || "Medium",
      status: session.status || "Planned",
      date: toDateInputValue(session.date),
      notes: session.notes || "",
      completed: Boolean(session.completed),
    });
  }

  function handleSessionFieldChange(field, value) {
    setSessionForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSaveSession() {
    if (!editingSessionId) {
      return;
    }

    setFeedback("");
    setErrorMessage("");
    setIsSavingSession(true);

    try {
      await apiFetch(`/admin/sessions/${editingSessionId}`, {
        method: "PATCH",
        body: sessionForm,
      });

      await Promise.all([loadDashboardData(), loadSessions(filters)]);
      setFeedback("Session updated successfully.");
      setEditingSessionId(null);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingSession(false);
    }
  }

  async function handleAddSubject() {
    const name = newSubjectName.trim();

    if (!name) {
      setErrorMessage("Subject name is required.");
      return;
    }

    setIsSavingSubject(true);
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch("/admin/subjects", {
        method: "POST",
        body: { name },
      });
      const data = await apiFetch("/admin/subjects");
      setSubjectsCatalog(data.subjects || []);
      setNewSubjectName("");
      setFeedback("Subject added successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingSubject(false);
    }
  }

  async function handleDeleteSubject(subjectId) {
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch(`/admin/subjects/${subjectId}`, { method: "DELETE" });
      const data = await apiFetch("/admin/subjects");
      setSubjectsCatalog(data.subjects || []);
      setFeedback("Subject deleted successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  function handleFeedbackDraftChange(feedbackId, field, value) {
    setFeedbackEditMap((current) => ({
      ...current,
      [feedbackId]: {
        ...(current[feedbackId] || {}),
        [field]: value,
      },
    }));
  }

  async function handleUpdateFeedback(entry) {
    setFeedback("");
    setErrorMessage("");

    const draft = feedbackEditMap[entry._id] || {};
    const status = draft.status || entry.status;
    const adminNote = typeof draft.adminNote === "string" ? draft.adminNote : entry.adminNote || "";

    try {
      await apiFetch(`/admin/feedback/${entry._id}`, {
        method: "PATCH",
        body: {
          status,
          adminNote,
        },
      });
      const data = await apiFetch("/admin/feedback");
      setFeedbackEntries(data.feedback || []);
      setFeedback("Feedback updated successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  async function handleDeleteFeedback(feedbackId) {
    setFeedback("");
    setErrorMessage("");

    try {
      await apiFetch(`/admin/feedback/${feedbackId}`, { method: "DELETE" });
      const data = await apiFetch("/admin/feedback");
      setFeedbackEntries(data.feedback || []);
      setFeedback("Feedback deleted successfully.");
    } catch (error) {
      setErrorMessage(error.message);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="rounded-[2rem] border border-white/10 bg-white/5 px-6 py-20 text-center text-slate-300">
          Loading admin workspace...
        </div>
      </main>
    );
  }

  const stats = statsPayload?.stats || {
    totalUsers: 0,
    totalSessions: 0,
    totalStudyHours: 0,
    activeUsersToday: 0,
  };

  return (
    <main className="relative overflow-hidden px-4 py-6 sm:px-6 sm:py-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.16),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(244,114,182,0.14),_transparent_28%),linear-gradient(180deg,_rgba(8,15,29,0.96),_rgba(8,15,29,1))]" />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-6">
        <section className="rounded-[2rem] border border-white/10 bg-[#0e1729]/85 p-6 shadow-[0_20px_80px_rgba(0,0,0,0.32)] backdrop-blur-xl">
          <p className="text-xs uppercase tracking-[0.32em] text-cyan-200/70">
            Admin Control Room
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
            Platform-wide users, sessions, and activity in one dashboard.
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300 sm:text-base">
            Monitor user activity, review study sessions, and manage account access
            through role-based admin controls.
          </p>
        </section>

        {errorMessage ? (
          <div className="rounded-[1.5rem] border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {errorMessage}
          </div>
        ) : null}

        {feedback ? (
          <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
            {feedback}
          </div>
        ) : null}

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard label="Total users" value={stats.totalUsers} />
          <DashboardStatCard label="Total sessions" value={stats.totalSessions} />
          <DashboardStatCard label="Study hours" value={stats.totalStudyHours} description="tracked globally" />
          <DashboardStatCard label="Active today" value={stats.activeUsersToday} description="users logged in today" />
        </section>

        <section className="grid gap-6 xl:grid-cols-12">
          <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)] xl:col-span-7">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
              Session Trend
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              Daily activity across all study sessions
            </h2>
            <div className="mt-5 h-[320px]">
              <Line
                data={dailyChartData}
                options={{
                  maintainAspectRatio: false,
                  responsive: true,
                  plugins: {
                    legend: {
                      labels: { color: "#cbd5e1" },
                    },
                  },
                  scales: {
                    x: {
                      ticks: { color: "#94a3b8" },
                      grid: { color: "rgba(255,255,255,0.06)" },
                    },
                    y: {
                      ticks: { color: "#94a3b8" },
                      grid: { color: "rgba(255,255,255,0.06)" },
                    },
                  },
                }}
              />
            </div>
          </article>

          <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)] xl:col-span-5">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
              Subject Split
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              Subject-wise session distribution
            </h2>
            <div className="mt-5 h-[320px]">
              <Bar
                data={subjectChartData}
                options={{
                  maintainAspectRatio: false,
                  responsive: true,
                  plugins: {
                    legend: { display: false },
                  },
                  scales: {
                    x: {
                      ticks: { color: "#94a3b8" },
                      grid: { display: false },
                    },
                    y: {
                      ticks: { color: "#94a3b8" },
                      grid: { color: "rgba(255,255,255,0.06)" },
                    },
                  },
                }}
              />
            </div>
          </article>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                  User Management
                </p>
                <h2 className="mt-2 text-2xl font-semibold text-white">
                  View, ban, or remove users
                </h2>
              </div>
              <p className="text-sm text-slate-400">{users.length} user accounts</p>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-300">
                <thead className="text-xs uppercase tracking-[0.18em] text-slate-500">
                  <tr>
                    <th className="pb-3">User</th>
                    <th className="pb-3">Study Time</th>
                    <th className="pb-3">Completed</th>
                    <th className="pb-3">Last Login</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id} className="border-t border-white/8">
                      <td className="py-4">
                        <p className="font-medium text-white">{user.name}</p>
                        <p className="text-xs text-slate-400">{user.email}</p>
                      </td>
                      <td className="py-4">{formatHours(user.totalStudyMinutes)}</td>
                      <td className="py-4">{user.sessionsCompleted}</td>
                      <td className="py-4">{formatDate(user.lastLoginAt)}</td>
                      <td className="py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            user.isBanned
                              ? "bg-rose-500/15 text-rose-200"
                              : "bg-emerald-500/15 text-emerald-200"
                          }`}
                        >
                          {user.isBanned ? "Banned" : "Active"}
                        </span>
                      </td>
                      <td className="py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleBanToggle(user)}
                            className="rounded-full border border-white/10 px-3 py-2 text-xs text-white transition hover:bg-white/10"
                          >
                            {user.isBanned ? "Unban" : "Ban"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(user._id)}
                            className="rounded-full border border-rose-300/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-100 transition hover:bg-rose-500/20"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>

          <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
              User Activity
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              Active vs inactive today
            </h2>
            <div className="mt-5 h-[280px]">
              <Doughnut
                data={activeVsInactiveData}
                options={{
                  maintainAspectRatio: false,
                  responsive: true,
                  plugins: {
                    legend: {
                      position: "bottom",
                      labels: { color: "#cbd5e1" },
                    },
                  },
                }}
              />
            </div>
          </article>
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                Subject Control
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Manage global subject list for all students
              </h2>
            </div>
            <div className="flex w-full gap-2 lg:w-auto">
              <input
                type="text"
                value={newSubjectName}
                onChange={(event) => setNewSubjectName(event.target.value)}
                placeholder="Add new subject"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300 lg:w-72"
              />
              <button
                type="button"
                disabled={isSavingSubject}
                onClick={handleAddSubject}
                className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSavingSubject ? "Adding..." : "Add"}
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {subjectsCatalog.length ? (
              subjectsCatalog.map((subject) => (
                <div
                  key={subject._id}
                  className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2"
                >
                  <span className="text-sm text-white">{subject.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubject(subject._id)}
                    className="rounded-full border border-rose-300/20 bg-rose-500/10 px-2 py-1 text-xs text-rose-100 transition hover:bg-rose-500/20"
                  >
                    Remove
                  </button>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">No subjects available yet.</p>
            )}
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                Student Feedback
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Review and respond to student feedback
              </h2>
            </div>
            <p className="text-sm text-slate-400">{feedbackEntries.length} feedback entries</p>
          </div>

          <div className="mt-5 space-y-4">
            {feedbackEntries.length ? (
              feedbackEntries.map((entry) => {
                const draft = feedbackEditMap[entry._id] || {};
                const currentStatus = draft.status || entry.status;
                const currentNote =
                  typeof draft.adminNote === "string" ? draft.adminNote : entry.adminNote || "";

                return (
                  <article
                    key={entry._id}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium text-white">
                          {entry.user?.name || "Unknown"} . {entry.category}
                        </p>
                        <p className="text-xs text-slate-400">
                          {entry.user?.email || "No email"} . {entry.rating || "N/A"}/5
                        </p>
                      </div>
                      <p className="text-xs text-slate-500">{formatDate(entry.createdAt)}</p>
                    </div>

                    <p className="mt-3 text-sm text-slate-300">{entry.message}</p>

                    <div className="mt-4 grid gap-3 md:grid-cols-[180px_1fr_auto]">
                      <select
                        value={currentStatus}
                        onChange={(event) =>
                          handleFeedbackDraftChange(entry._id, "status", event.target.value)
                        }
                        className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                      >
                        {["Open", "Reviewed", "Resolved"].map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={currentNote}
                        onChange={(event) =>
                          handleFeedbackDraftChange(entry._id, "adminNote", event.target.value)
                        }
                        placeholder="Admin note"
                        className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleUpdateFeedback(entry)}
                          className="rounded-full bg-cyan-300 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-200"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(entry._id)}
                          className="rounded-full border border-rose-300/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-100 transition hover:bg-rose-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            ) : (
              <p className="text-sm text-slate-400">No feedback submitted by students yet.</p>
            )}
          </div>
        </section>

        <section className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                Session Monitoring
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Review all user sessions and remove bad entries
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <select
                value={filters.userId}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, userId: event.target.value }))
                }
                className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              >
                <option value="All">All users</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name}
                  </option>
                ))}
              </select>
              <select
                value={filters.subject}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, subject: event.target.value }))
                }
                className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              >
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={filters.date}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, date: event.target.value }))
                }
                className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              />
            </div>
          </div>

          {editingSessionId ? (
            <div className="mt-5 rounded-2xl border border-cyan-300/20 bg-cyan-500/5 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-200/80">
                Editing Session
              </p>
              <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <input
                  type="text"
                  value={sessionForm.topic}
                  onChange={(event) => handleSessionFieldChange("topic", event.target.value)}
                  placeholder="Topic"
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                />
                <input
                  type="text"
                  value={sessionForm.subject}
                  onChange={(event) => handleSessionFieldChange("subject", event.target.value)}
                  placeholder="Subject"
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                />
                <input
                  type="number"
                  min="10"
                  value={sessionForm.duration}
                  onChange={(event) =>
                    handleSessionFieldChange("duration", Number(event.target.value || 0))
                  }
                  placeholder="Duration"
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                />
                <input
                  type="number"
                  min="0"
                  value={sessionForm.trackedMinutes}
                  onChange={(event) =>
                    handleSessionFieldChange("trackedMinutes", Number(event.target.value || 0))
                  }
                  placeholder="Tracked minutes"
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                />
                <select
                  value={sessionForm.priority}
                  onChange={(event) => handleSessionFieldChange("priority", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                >
                  {["Low", "Medium", "High"].map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
                <select
                  value={sessionForm.status}
                  onChange={(event) => handleSessionFieldChange("status", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                >
                  {["Planned", "In Progress", "Completed", "Skipped"].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={sessionForm.date}
                  onChange={(event) => handleSessionFieldChange("date", event.target.value)}
                  className="rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
                />
                <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-sm text-slate-200">
                  <input
                    type="checkbox"
                    checked={sessionForm.completed}
                    onChange={(event) =>
                      handleSessionFieldChange("completed", event.target.checked)
                    }
                    className="h-4 w-4"
                  />
                  Mark completed
                </label>
              </div>
              <textarea
                value={sessionForm.notes}
                onChange={(event) => handleSessionFieldChange("notes", event.target.value)}
                rows={3}
                placeholder="Notes"
                className="mt-3 w-full rounded-2xl border border-white/10 bg-slate-950/40 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isSavingSession}
                  onClick={handleSaveSession}
                  className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSavingSession ? "Saving..." : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingSessionId(null)}
                  className="rounded-full border border-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          <div className="mt-5 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase tracking-[0.18em] text-slate-500">
                <tr>
                  <th className="pb-3">Session</th>
                  <th className="pb-3">User</th>
                  <th className="pb-3">Subject</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Study Time</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {isSessionsLoading ? (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      Loading sessions...
                    </td>
                  </tr>
                ) : sessions.length ? (
                  sessions.map((session) => (
                    <tr key={session._id} className="border-t border-white/8">
                      <td className="py-4">
                        <p className="font-medium text-white">{session.topic}</p>
                        <p className="text-xs text-slate-400">{session.notes || "No notes"}</p>
                      </td>
                      <td className="py-4">
                        <p>{session.user?.name || "Unknown"}</p>
                        <p className="text-xs text-slate-500">{session.user?.email || ""}</p>
                      </td>
                      <td className="py-4">{session.subject}</td>
                      <td className="py-4">{formatDate(session.date)}</td>
                      <td className="py-4">
                        {session.trackedMinutes || 0} / {session.duration || 0} mins
                      </td>
                      <td className="py-4">{session.status}</td>
                      <td className="py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditSession(session)}
                            className="rounded-full border border-white/10 px-3 py-2 text-xs text-white transition hover:bg-white/10"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSession(session._id)}
                            className="rounded-full border border-rose-300/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-100 transition hover:bg-rose-500/20"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="py-8 text-center text-slate-400">
                      No sessions match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AdminDashboardPage;
