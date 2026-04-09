import { useEffect, useMemo, useState } from "react";
import ProgressMeter from "./ProgressMeter";
import DashboardStatCard from "./DashboardStatCard";
import { createAnalyticsReportMarkup } from "../lib/advancedAnalytics";
import { apiDownload, apiFetch } from "../lib/api";

function getHeatCellClasses(intensity) {
  if (intensity >= 76) {
    return "border-cyan-200/40 bg-cyan-300 text-slate-950";
  }

  if (intensity >= 51) {
    return "border-cyan-300/30 bg-cyan-300/65 text-slate-950";
  }

  if (intensity >= 26) {
    return "border-cyan-300/20 bg-cyan-300/30 text-cyan-50";
  }

  if (intensity > 0) {
    return "border-white/10 bg-white/[0.06] text-slate-200";
  }

  return "border-white/8 bg-slate-950/45 text-slate-500";
}

function AdvancedAnalyticsDashboard({ sessions, userName, dailyGoal = 120 }) {
  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const sessionSignature = useMemo(
    () =>
      sessions
        .map((session) => [
          session._id,
          session.updatedAt,
          session.lastTrackedAt,
          session.completed,
          session.trackedMinutes,
        ].join(":"))
        .join("|"),
    [sessions],
  );

  useEffect(() => {
    let ignore = false;

    async function loadAnalytics() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await apiFetch("/analytics");
        if (!ignore) {
          setAnalytics(data.dashboard);
        }
      } catch (error) {
        if (!ignore) {
          setErrorMessage(error.message);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadAnalytics();

    return () => {
      ignore = true;
    };
  }, [dailyGoal, sessionSignature]);

  if (isLoading) {
    return (
      <div className="rounded-[2rem] border border-white/10 bg-[#0d1527]/88 px-6 py-16 text-center text-slate-300">
        Loading analytics dashboard...
      </div>
    );
  }

  if (errorMessage || !analytics) {
    return (
      <div className="rounded-[2rem] border border-rose-400/20 bg-rose-500/10 px-6 py-6 text-sm text-rose-100">
        {errorMessage || "Analytics could not be loaded right now."}
      </div>
    );
  }

  function handleExportPdf() {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.setAttribute("aria-hidden", "true");

    let hasCleanedUp = false;
    const cleanup = () => {
      if (hasCleanedUp) {
        return;
      }
      hasCleanedUp = true;
      window.setTimeout(() => {
        iframe.remove();
      }, 250);
    };

    iframe.onload = () => {
      const frameWindow = iframe.contentWindow;

      if (!frameWindow) {
        cleanup();
        return;
      }

      frameWindow.onafterprint = cleanup;
      frameWindow.focus();
      window.setTimeout(() => {
        frameWindow.print();
      }, 180);
      window.setTimeout(cleanup, 45000);
    };

    document.body.appendChild(iframe);
    iframe.srcdoc = createAnalyticsReportMarkup({
      analytics,
      userName,
      dailyGoal,
    });
  }

  async function handleDownloadPdf() {
    setIsDownloading(true);
    setDownloadMessage("");

    try {
      const { blob, filename } = await apiDownload("/analytics/reports/download", {
        fallbackFilename: "study-report.pdf",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setDownloadMessage(
        `Downloaded successfully. Pressure score ${analytics.burnout.score}/100 also saved in backend.`,
      );
    } catch (error) {
      setDownloadMessage(error.message || "PDF download failed.");
    } finally {
      setIsDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Goal probability"
          value={`${analytics.goals.probability}%`}
          description={analytics.goals.label}
          progress={analytics.goals.probability}
          className="bg-[linear-gradient(145deg,rgba(34,211,238,0.11),rgba(15,23,42,0.88))]"
        />
        <DashboardStatCard
          label="Burnout risk"
          value={`${analytics.burnout.score}/100`}
          description={analytics.burnout.level}
          progress={analytics.burnout.score}
          progressClassName={
            analytics.burnout.level === "High"
              ? "bg-rose-300"
              : analytics.burnout.level === "Moderate"
                ? "bg-amber-300"
                : "bg-emerald-300"
          }
        />
        <DashboardStatCard
          label="Peak study slot"
          value={analytics.heatmap.peakSlot}
          description={`${analytics.heatmap.peakSlotMinutes} mins tracked`}
        />
        <DashboardStatCard
          label="Top subject"
          value={analytics.comparisons.bestSubject?.subject || "N/A"}
          description={
            analytics.comparisons.bestSubject
              ? `${analytics.comparisons.bestSubject.trackedMinutes} mins tracked`
              : "Add study sessions to unlock comparison insights"
          }
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/75">
                Productivity Heatmap
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Which day and time windows are most productive
              </h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">
                Heat intensity is based on tracked study time. This gives a quick view
                of your strongest weekly study windows.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                className="rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
              >
                Export PDF report
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={isDownloading}
                className="rounded-full border border-cyan-200/40 bg-transparent px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDownloading ? "Downloading..." : "Download PDF"}
              </button>
            </div>
          </div>
          {downloadMessage ? (
            <p className="mt-4 text-sm text-cyan-100/85">{downloadMessage}</p>
          ) : null}

          <div className="mt-6 overflow-x-auto">
            <div className="min-w-[720px]">
              <div className="grid grid-cols-[110px_repeat(6,minmax(90px,1fr))] gap-2 text-xs uppercase tracking-[0.18em] text-slate-500">
                <div />
                {analytics.heatmap.slots.map((slot) => (
                  <div key={slot} className="px-2 py-1 text-center">
                    {slot}
                  </div>
                ))}
              </div>

              <div className="mt-2 space-y-2">
                {analytics.heatmap.rows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[110px_repeat(6,minmax(90px,1fr))] gap-2"
                  >
                    <div className="flex items-center rounded-2xl bg-white/[0.03] px-4 py-3 text-sm font-medium text-white">
                      {row.label}
                    </div>
                    {row.cells.map((cell) => (
                      <div
                        key={`${row.label}-${cell.slot}`}
                        className={`rounded-2xl border px-3 py-3 text-center text-sm transition ${getHeatCellClasses(cell.intensity)}`}
                        title={`${row.label} ${cell.slot}: ${cell.trackedMinutes} mins across ${cell.sessions} session${cell.sessions === 1 ? "" : "s"}`}
                      >
                        <p className="font-semibold">{cell.trackedMinutes}</p>
                        <p className="mt-1 text-[11px] uppercase tracking-[0.16em] opacity-75">
                          mins
                        </p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <p className="text-xs uppercase tracking-[0.24em] text-amber-100/75">
            Burnout Prediction
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Study intensity pressure forecast
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            This prediction uses recent workload concentration, overdue pressure,
            and late-night study behavior as heuristic burnout signals.
          </p>

          <div className="mt-5 rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4">
            <p className="text-4xl font-semibold text-white">{analytics.burnout.score}</p>
            <p className="mt-1 text-sm text-slate-400">{analytics.burnout.level} risk</p>
            <p className="mt-3 text-sm leading-7 text-slate-300">
              {analytics.burnout.summary}
            </p>
            <div className="mt-4">
              <ProgressMeter
                progress={analytics.burnout.score}
                value={`${analytics.burnout.score}%`}
                label="Pressure score"
                barClassName={
                  analytics.burnout.level === "High"
                    ? "bg-rose-300"
                    : analytics.burnout.level === "Moderate"
                      ? "bg-amber-300"
                      : "bg-emerald-300"
                }
              />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {analytics.burnout.drivers.map((driver) => (
              <div
                key={driver}
                className="rounded-[1.25rem] border border-white/10 bg-slate-950/35 px-4 py-3 text-sm text-slate-300"
              >
                {driver}
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <article className="rounded-[1.75rem] border border-white/10 bg-[linear-gradient(135deg,rgba(56,189,248,0.08),rgba(15,23,42,0.9))] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <p className="text-xs uppercase tracking-[0.24em] text-cyan-200/75">
            Goal Achievement Probability
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Likelihood of hitting your study goal
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-300">
            Probability is calculated from current completion rate, streak strength,
            and recent daily pace against a {dailyGoal}-minute target.
          </p>

          <div className="mt-5 rounded-[1.5rem] border border-cyan-300/15 bg-cyan-400/[0.05] p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-4xl font-semibold text-white">
                  {analytics.goals.probability}%
                </p>
                <p className="mt-1 text-sm text-cyan-100/80">{analytics.goals.label}</p>
              </div>
              <p className="text-sm text-slate-300">
                7-day avg: {analytics.goals.basis.avgTrackedLast7} mins/day
              </p>
            </div>

            <div className="mt-4">
              <ProgressMeter
                progress={analytics.goals.probability}
                label="Achievement probability"
                value={`${analytics.goals.probability}%`}
                helper={`14-day avg pace is ${analytics.goals.basis.avgTrackedLast14} mins/day.`}
              />
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <DashboardStatCard
              label="Consistency"
              value={Math.round(analytics.goals.basis.consistencyFactor)}
              description="derived from streak strength"
            />
            <DashboardStatCard
              label="Completion"
              value={Math.round(analytics.goals.basis.completionFactor)}
              description="based on completed workload"
            />
            <DashboardStatCard
              label="Pace"
              value={Math.round(analytics.goals.basis.paceFactor)}
              description="recent study rhythm contribution"
            />
          </div>
        </article>

        <article className="rounded-[1.75rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                Comparative Analytics
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-white">
                Subject-wise performance comparison
              </h2>
            </div>
            <p className="text-sm text-slate-400">
              {analytics.subjects.length} subject group{analytics.subjects.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="mt-5 space-y-4">
            {analytics.subjects.length ? (
              analytics.subjects.map((subject) => (
                <div
                  key={subject.subject}
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">{subject.subject}</h3>
                      <p className="mt-1 text-sm text-slate-400">
                        {subject.sessions} session{subject.sessions === 1 ? "" : "s"} .{" "}
                        {subject.trackedMinutes} mins tracked
                      </p>
                    </div>
                    <div className="rounded-full bg-white/[0.05] px-3 py-2 text-sm text-slate-200">
                      {subject.completionRate}% completion
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    <ProgressMeter
                      label="Average progress"
                      value={`${subject.averageProgress}%`}
                      progress={subject.averageProgress}
                    />
                    <ProgressMeter
                      label="Efficiency"
                      value={`${subject.efficiency}%`}
                      progress={Math.min(subject.efficiency, 100)}
                      barClassName="bg-amber-300"
                    />
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[1.5rem] border border-dashed border-white/10 bg-slate-950/35 px-6 py-12 text-center text-slate-400">
                Add study sessions to unlock subject-wise comparison insights.
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-[1.75rem] border border-emerald-300/15 bg-emerald-400/[0.06] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <p className="text-xs uppercase tracking-[0.24em] text-emerald-100/75">
            Strongest Subject
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {analytics.comparisons.bestSubject?.subject || "No data yet"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-200">
            {analytics.comparisons.bestSubject
              ? `${analytics.comparisons.bestSubject.trackedMinutes} minutes tracked with ${analytics.comparisons.bestSubject.completionRate}% completion.`
              : "Once you start logging sessions, your best-performing subject will appear here."}
          </p>
        </article>

        <article className="rounded-[1.75rem] border border-rose-300/15 bg-rose-400/[0.06] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)]">
          <p className="text-xs uppercase tracking-[0.24em] text-rose-100/75">
            Needs Support
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            {analytics.comparisons.needsSupportSubject?.subject || "No data yet"}
          </h2>
          <p className="mt-2 text-sm leading-7 text-slate-200">
            {analytics.comparisons.needsSupportSubject
              ? `${analytics.comparisons.needsSupportSubject.completionRate}% completion suggests this subject may need tighter scheduling or shorter focus blocks.`
              : "Your weaker subject trend will be highlighted here when enough data exists."}
          </p>
        </article>
      </section>
    </div>
  );
}

export default AdvancedAnalyticsDashboard;
