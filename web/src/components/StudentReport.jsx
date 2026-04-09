import { useMemo } from "react";
import { getConsistencyHeatmapData } from "../lib/sessionInsights";
import DashboardStatCard from "./DashboardStatCard";

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const heatmapStyles = {
  0: "bg-slate-900/80 border-white/6",
  1: "bg-[#08104f] border-[#0E21A0]/20",
  2: "bg-[#0E21A0] border-[#2846db]/25",
  3: "bg-[#4d67eb] border-[#6c82f0]/30",
  4: "bg-[#98a8ff] border-[#b7c2ff]/40",
};

function StudentReport({ sessions, insights }) {
  const heatmap = getConsistencyHeatmapData(sessions, 126, true);
  const completionShare = insights.completionRate;
  const progressShare = insights.averageProgress;
  const consistencyShare = heatmap.activeDays
    ? Math.min(100, Math.round((heatmap.activeDays / 126) * 100))
    : 0;
  const weeklyEfficiency = insights.weeklyPlannedMinutes
    ? Math.min(
        100,
        Math.round((insights.weeklyTrackedMinutes / insights.weeklyPlannedMinutes) * 100),
      )
    : 0;
  const recentStudyLog = useMemo(
    () =>
      [...sessions]
        .filter((session) => Number(session.trackedMinutes || 0) > 0)
        .sort((left, right) => new Date(right.date) - new Date(left.date))
        .slice(0, 8),
    [sessions],
  );
  const subjectStudySummary = useMemo(() => {
    const subjectMap = new Map();

    sessions.forEach((session) => {
      const subject = session.subject || "General";
      const trackedMinutes = Number(session.trackedMinutes || 0);
      const current = subjectMap.get(subject) || { subject, trackedMinutes: 0, sessions: 0 };
      current.trackedMinutes += trackedMinutes;
      current.sessions += 1;
      subjectMap.set(subject, current);
    });

    return [...subjectMap.values()].sort(
      (left, right) => right.trackedMinutes - left.trackedMinutes,
    );
  }, [sessions]);

  return (
    <section className="rounded-[2rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_50px_rgba(0,0,0,0.18)] sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs uppercase tracking-[0.24em] text-[#98a8ff]/80">
            Student Report
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Progress report with consistency heatmap
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            Each completed study session is counted like a contribution. When
            more sessions are completed on the same day, the heat intensity
            increases.
          </p>
        </div>
        <div className="rounded-[1.4rem] border border-[#4d67eb]/20 bg-[#0E21A0]/15 px-4 py-3 text-sm text-[#c7d0ff]">
          {heatmap.totalContributions} total contributions
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-12">
        <article className="rounded-[1.75rem] border border-[#4d67eb]/20 bg-[linear-gradient(145deg,rgba(14,33,160,0.18),rgba(15,23,42,0.92))] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)] xl:col-span-5">
          <p className="text-xs uppercase tracking-[0.24em] text-[#c7d0ff]">
            Report Dashboard
          </p>
          <h3 className="mt-3 text-2xl font-semibold text-white">
            Progress summary for your current study cycle
          </h3>
          <p className="mt-3 text-sm leading-7 text-slate-300">
            This dashboard combines progress, consistency, and completion data
            so you can read your report before drilling into the heatmap.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[1.3rem] border border-white/8 bg-white/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Total tracked time
              </p>
              <p className="mt-2 text-3xl font-semibold text-white">
                {insights.totalTrackedMinutes}
              </p>
              <p className="mt-1 text-sm text-slate-400">minutes logged overall</p>
            </div>
            <div className="rounded-[1.3rem] border border-white/8 bg-white/[0.04] p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Weekly efficiency
              </p>
              <p className="mt-2 text-3xl font-semibold text-white">
                {weeklyEfficiency}%
              </p>
              <p className="mt-1 text-sm text-slate-400">
                tracked vs planned this week
              </p>
            </div>
          </div>
        </article>

        <div className="grid gap-4 xl:col-span-7 md:grid-cols-2">
          {[
            [
              "Completion health",
              `${completionShare}%`,
              "Completed tasks against total planned workload.",
              completionShare,
            ],
            [
              "Average progress",
              `${progressShare}%`,
              "How far tasks have moved based on tracked study time.",
              progressShare,
            ],
            [
              "Consistency score",
              `${consistencyShare}%`,
              "Based on active contribution days in the heatmap window.",
              consistencyShare,
            ],
            [
              "Best day impact",
              `${insights.bestDayCount}`,
              `Peak contribution output recorded on ${insights.bestDayLabel}.`,
              Math.min(100, insights.bestDayCount * 25),
            ],
          ].map(([label, value, note, percent]) => (
            <DashboardStatCard
              key={label}
              label={label}
              value={value}
              description={note}
              progress={percent}
              progressClassName="bg-[#4d67eb]"
            />
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Completed sessions"
          value={insights.totalCompletedSessions}
        />
        <DashboardStatCard
          label="Completion minutes"
          value={insights.completionMinutes}
        />
        <DashboardStatCard
          label="Active completion days"
          value={insights.activeCompletionDays}
        />
        <DashboardStatCard
          label="Best contribution day"
          value={insights.bestDayCount}
          footer={<p className="text-sm text-slate-500">{insights.bestDayLabel}</p>}
        />
      </div>

      <div className="mt-6 rounded-[1.75rem] border border-white/8 bg-slate-950/35 p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-white">Consistency Heatmap</p>
            <p className="mt-1 text-sm text-slate-400">
              Contribution activity over the last 126 days with visible
              intensity levels for lighter and heavier study streaks.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <span
                  key={level}
                  className={`h-3 w-3 rounded-[4px] border ${heatmapStyles[level]}`}
                />
              ))}
              <span>More</span>
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <div className="inline-flex min-w-full gap-3">
            <div className="grid gap-[3px] pt-4 text-[11px] uppercase tracking-[0.18em] text-slate-500">
              {dayLabels.map((label) => (
                <div key={label} className="flex h-4 items-center">
                  {label}
                </div>
              ))}
            </div>

            <div className="min-w-[720px] flex-1">
              <div className="mb-[3px] grid auto-cols-max grid-flow-col gap-3 text-[11px] uppercase tracking-[0.18em] text-slate-500">
                {heatmap.monthLabels.map((label, index) => (
                  <div key={`${label}-${index}`} className="w-4 text-left">
                    {index === 0 || label !== heatmap.monthLabels[index - 1] ? label : ""}
                  </div>
                ))}
              </div>

              <div className="grid auto-cols-max grid-flow-col gap-1">
                {heatmap.weeks.map((week, weekIndex) => (
                  <div key={`week-${weekIndex}`} className="grid gap-y-[3px] gap-x-0">
                    {week.map((day, dayIndex) =>
                      day ? (
                        <div
                          key={day.dateKey}
                          title={`${day.date.toLocaleDateString("en-IN")}: ${day.count} contribution${day.count === 1 ? "" : "s"}`}
                          className={`h-4 w-4 rounded-[5px] border transition hover:scale-110 ${heatmapStyles[day.level]} ${
                            day.isToday ? "ring-1 ring-[#98a8ff]/70" : ""
                          }`}
                        />
                      ) : (
                        <div
                          key={`empty-${weekIndex}-${dayIndex}`}
                          className="h-4 w-4 rounded-[5px] border border-transparent"
                        />
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <DashboardStatCard label="Current streak" value={`${insights.streak} days`} />
          <DashboardStatCard label="Heatmap active days" value={heatmap.activeDays} />
          <DashboardStatCard
            label="Completion rate"
            value={`${insights.completionRate}%`}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1fr_1.2fr]">
        <article className="rounded-[1.75rem] border border-white/8 bg-slate-950/35 p-4 sm:p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Subject Time Split
          </p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            What you studied and for how long
          </h3>
          <div className="mt-4 space-y-3">
            {subjectStudySummary.length ? (
              subjectStudySummary.slice(0, 6).map((subject) => (
                <div
                  key={subject.subject}
                  className="rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-white">{subject.subject}</p>
                    <p className="text-sm text-slate-300">
                      {subject.trackedMinutes} mins
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {subject.sessions} planned session
                    {subject.sessions === 1 ? "" : "s"}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400">
                Start tracking sessions to view subject-wise study time.
              </p>
            )}
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-white/8 bg-slate-950/35 p-4 sm:p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Recent Study Log
          </p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            Latest topics you actually studied
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm text-slate-300">
              <thead className="text-xs uppercase tracking-[0.18em] text-slate-500">
                <tr>
                  <th className="pb-3">Topic</th>
                  <th className="pb-3">Subject</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Time</th>
                </tr>
              </thead>
              <tbody>
                {recentStudyLog.length ? (
                  recentStudyLog.map((session) => (
                    <tr key={session._id} className="border-t border-white/8">
                      <td className="py-3 font-medium text-white">{session.topic}</td>
                      <td className="py-3">{session.subject}</td>
                      <td className="py-3">
                        {new Date(session.date).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3">
                        {session.trackedMinutes || 0} / {session.duration || 0} mins
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="py-5 text-center text-slate-400">
                      No tracked study time yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  );
}

export default StudentReport;
