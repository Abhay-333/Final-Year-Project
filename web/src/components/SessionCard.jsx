const priorityStyles = {
  High: "bg-rose-500/12 text-rose-200 ring-1 ring-inset ring-rose-400/25",
  Medium: "bg-amber-500/12 text-amber-200 ring-1 ring-inset ring-amber-400/25",
  Low: "bg-emerald-500/12 text-emerald-200 ring-1 ring-inset ring-emerald-400/25",
};

const statusStyles = {
  Planned: "bg-slate-500/12 text-slate-200 ring-1 ring-inset ring-slate-400/20",
  "In Progress":
    "bg-cyan-500/12 text-cyan-200 ring-1 ring-inset ring-cyan-400/20",
  Completed:
    "bg-emerald-500/12 text-emerald-200 ring-1 ring-inset ring-emerald-400/20",
  Skipped: "bg-zinc-500/14 text-zinc-200 ring-1 ring-inset ring-zinc-400/20",
};

function getProgressPercent(session) {
  const trackedMinutes = Number(session.trackedMinutes || 0);
  const duration = Number(session.duration || 0);

  if (!duration) {
    return 0;
  }

  return Math.min(100, Math.round((trackedMinutes / duration) * 100));
}

function SessionCard({
  session,
  onEdit,
  onDelete,
  onToggleComplete,
  onStartFocus,
}) {
  const formattedDate = new Date(session.date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const progressPercent = getProgressPercent(session);

  return (
    <article
      className={`group flex min-w-0 flex-col rounded-[1.75rem] border p-5 transition ${
        session.completed
          ? "border-emerald-300/18 bg-emerald-400/[0.05]"
          : "border-white/8 bg-white/[0.03] hover:border-white/16 hover:bg-white/[0.045]"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <p className="inline-flex max-w-full rounded-full bg-cyan-300/10 px-3 py-1 text-[11px] font-medium tracking-[0.18em] text-cyan-100">
              {session.subject}
            </p>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-medium ${statusStyles[session.status] || statusStyles.Planned}`}
            >
              {session.status || "Planned"}
            </span>
          </div>
          <h3
            className={`mt-3 break-words text-xl font-semibold ${
              session.completed ? "text-emerald-100 line-through" : "text-white"
            }`}
          >
            {session.topic}
          </h3>
          <p className="mt-2 text-sm text-slate-400">
            Scheduled for {formattedDate}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${priorityStyles[session.priority]}`}
        >
          {session.priority}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 text-sm text-zinc-300">
        <div className="rounded-2xl border border-white/6 bg-slate-950/30 p-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
            Duration
          </p>
          <p className="mt-2 text-base font-semibold text-white">
            {session.duration} mins
          </p>
        </div>

        <div className="rounded-2xl border border-white/6 bg-slate-950/30 p-3">
          <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
            Progress
          </p>
          <p className="mt-2 text-base font-semibold text-white">
            {progressPercent}% tracked
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {session.trackedMinutes || 0} / {session.duration} mins
          </p>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-slate-500">
          <span>Progress Tracking</span>
          <span>{progressPercent}%</span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-cyan-300 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {session.notes ? (
        <div className="mt-4 rounded-2xl border border-white/6 bg-slate-950/25 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Notes
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-300">
            {session.notes}
          </p>
        </div>
      ) : null}

      <div className="mt-auto grid gap-3 pt-5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onStartFocus(session)}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.09]"
        >
          Focus
        </button>
        <button
          type="button"
          onClick={() => onToggleComplete(session._id, !session.completed)}
          className={`rounded-2xl px-4 py-3 text-sm font-semibold transition ${
            session.completed
              ? "border border-white/10 bg-white/[0.04] text-white hover:bg-white/[0.09]"
              : "bg-emerald-300 text-slate-950 hover:bg-emerald-200"
          }`}
        >
          {session.completed ? "Reopen" : "Complete"}
        </button>
        <button
          type="button"
          onClick={() => onEdit(session)}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.09]"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(session._id)}
          className="rounded-2xl bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
        >
          Remove
        </button>
      </div>
    </article>
  );
}

export default SessionCard;
