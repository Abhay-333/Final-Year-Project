import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { apiFetch } from "../lib/api";
import { useSessions } from "../hooks/useSessions";

const defaultSubjects = ["DSA", "Web Dev", "DBMS", "OS"];
const defaultValues = {
  topic: "",
  subject: "DSA",
  duration: 30,
  priority: "Medium",
  status: "Planned",
  notes: "",
  date: "",
};

function SessionForm({ editingSession, clearEditingSession }) {
  const { addSession, updateSession } = useSessions();
  const [subjects, setSubjects] = useState(defaultSubjects);
  const [isSubjectLoading, setIsSubjectLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const { register, handleSubmit, reset, getValues, watch, setValue } = useForm({
    defaultValues,
  });

  const watchedNotes = watch("notes", "");
  const selectedSubject = watch("subject");

  useEffect(() => {
    let ignore = false;

    async function loadSubjects() {
      setIsSubjectLoading(true);
      try {
        const data = await apiFetch("/sessions/subjects");
        const names = (data.subjects || []).map((subject) => subject.name).filter(Boolean);
        if (!ignore && names.length) {
          setSubjects(names);
        }
      } catch {
        if (!ignore) {
          setSubjects(defaultSubjects);
        }
      } finally {
        if (!ignore) {
          setIsSubjectLoading(false);
        }
      }
    }

    loadSubjects();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (editingSession) {
      return;
    }

    if (!subjects.length) {
      return;
    }

    if (!subjects.includes(selectedSubject)) {
      setValue("subject", subjects[0], { shouldDirty: false });
    }
  }, [editingSession, selectedSubject, setValue, subjects]);

  function applyPreset(subject, duration, priority) {
    reset({
      ...getValues(),
      subject,
      duration,
      priority,
    });
  }

  useEffect(() => {
    if (editingSession) {
      setSuccessMessage("");
      reset({
        topic: editingSession.topic,
        subject: editingSession.subject,
        duration: editingSession.duration,
        priority: editingSession.priority,
        status: editingSession.status || "Planned",
        notes: editingSession.notes || "",
        date: editingSession.date?.slice(0, 10),
      });
      return;
    }

    reset(defaultValues);
  }, [editingSession, reset]);

  async function onSubmit(formData) {
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const payload = {
        ...formData,
        completed: formData.status === "Completed",
      };

      if (editingSession?._id) {
        await updateSession(editingSession._id, payload);
        clearEditingSession();
        setSuccessMessage("Session updated successfully.");
      } else {
        await addSession(payload);
        reset(defaultValues);
        setSuccessMessage("Session added successfully.");
      }
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[0.64fr_1fr]">
      <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-5">
        <p className="text-xs uppercase tracking-[0.26em] text-slate-400">
          Quick Presets
        </p>
        <h3 className="mt-2 text-xl font-semibold text-white">Start faster</h3>
        <div className="mt-5 grid gap-3">
          {[
            ["Deep Revision", subjects[0] || "DSA", 45, "High"],
            ["Practice Block", subjects[1] || subjects[0] || "DSA", 60, "Medium"],
            ["Theory Review", subjects[2] || subjects[0] || "DSA", 30, "Low"],
          ].map(([label, subject, duration, priority]) => (
            <button
              key={label}
              type="button"
              onClick={() => applyPreset(subject, duration, priority)}
              className="rounded-[1.4rem] border border-white/8 bg-[#0b1324] px-4 py-4 text-left transition hover:border-cyan-300/30 hover:bg-[#101a31]"
            >
              <p className="font-medium text-white">{label}</p>
              <p className="mt-1 text-sm text-slate-400">
                {subject} . {duration} mins . {priority}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
              Session Composer
            </p>
            <h2 className="mt-2 text-2xl font-semibold text-white">
              {editingSession ? "Update study session" : "Add new study session"}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Manage the topic, status, notes, and schedule in one place.
            </p>
          </div>
          {editingSession ? (
            <button
              type="button"
              onClick={clearEditingSession}
              className="rounded-full border border-white/10 px-4 py-2 text-sm text-zinc-200 transition hover:bg-white/10"
            >
              Cancel
            </button>
          ) : null}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-300">Topic</span>
            <input
              {...register("topic", { required: true })}
              type="text"
              placeholder="Revise binary trees"
              className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-zinc-300">Subject</span>
              <select
                {...register("subject", { required: true })}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              >
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
                {!subjects.includes(selectedSubject) && selectedSubject ? (
                  <option value={selectedSubject}>{selectedSubject}</option>
                ) : null}
              </select>
              <span className="mt-2 block text-xs text-slate-500">
                {isSubjectLoading
                  ? "Loading admin-managed subjects..."
                  : "Subject list is managed by admin."}
              </span>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-zinc-300">
                Duration (mins)
              </span>
              <input
                {...register("duration", { required: true, min: 10 })}
                type="number"
                min="10"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-2 block text-sm text-zinc-300">Priority</span>
              <select
                {...register("priority", { required: true })}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-zinc-300">Status</span>
              <select
                {...register("status", { required: true })}
                className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              >
                <option value="Planned">Planned</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
                <option value="Skipped">Skipped</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm text-zinc-300">Date</span>
              <input
                {...register("date", { required: true })}
                type="date"
                className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
              />
            </label>
          </div>

          <label className="block">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="block text-sm text-zinc-300">Notes</span>
              <span className="text-xs text-slate-500">{watchedNotes.length}/500</span>
            </div>
            <textarea
              {...register("notes", { maxLength: 500 })}
              rows="4"
              placeholder="Add quick checklist, chapter names, or what to revise."
              className="w-full resize-none rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            />
          </label>

          {errorMessage ? (
            <p className="rounded-2xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {errorMessage}
            </p>
          ) : null}

          {successMessage ? (
            <p className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
              {successMessage}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-cyan-300 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? "Saving..."
              : editingSession
                ? "Update Session"
                : "Add Session"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default SessionForm;
