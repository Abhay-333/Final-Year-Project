import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";

const categoryOptions = ["General", "Bug", "Feature", "Support"];

function StudentFeedbackPanel() {
  const [feedbackList, setFeedbackList] = useState([]);
  const [category, setCategory] = useState("General");
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function loadMyFeedback() {
    const data = await apiFetch("/feedback/mine");
    setFeedbackList(data.feedback || []);
  }

  useEffect(() => {
    let ignore = false;

    async function bootstrap() {
      setIsLoading(true);
      try {
        const data = await apiFetch("/feedback/mine");
        if (!ignore) {
          setFeedbackList(data.feedback || []);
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

    bootstrap();

    return () => {
      ignore = true;
    };
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!message.trim()) {
      setErrorMessage("Please enter your feedback message.");
      return;
    }

    setIsSubmitting(true);

    try {
      await apiFetch("/feedback", {
        method: "POST",
        body: {
          category,
          rating: Number(rating),
          message: message.trim(),
        },
      });
      setMessage("");
      setRating(5);
      setCategory("General");
      setSuccessMessage("Feedback submitted to admin.");
      await loadMyFeedback();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rounded-[2rem] border border-white/10 bg-[#0d1527]/88 p-5 shadow-[0_10px_50px_rgba(0,0,0,0.22)] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
            Feedback
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-white">
            Share feedback with admin
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm text-zinc-300">Category</span>
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            >
              {categoryOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm text-zinc-300">Rating (1-5)</span>
            <input
              type="number"
              min="1"
              max="5"
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-3 text-white outline-none transition focus:border-cyan-300"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm text-zinc-300">Message</span>
          <textarea
            rows={4}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write your experience, issue, or suggestion."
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
          className="rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Submitting..." : "Send Feedback"}
        </button>
      </form>

      <div className="mt-8">
        <h3 className="text-lg font-semibold text-white">Your submitted feedback</h3>
        <div className="mt-3 space-y-3">
          {isLoading ? (
            <p className="text-sm text-slate-400">Loading feedback...</p>
          ) : feedbackList.length ? (
            feedbackList.map((item) => (
              <article
                key={item._id}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-white">
                    {item.category} . {item.rating || "N/A"}/5
                  </p>
                  <span className="text-xs text-slate-400">{item.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-300">{item.message}</p>
                {item.adminNote ? (
                  <p className="mt-2 text-xs text-cyan-100/80">Admin note: {item.adminNote}</p>
                ) : null}
              </article>
            ))
          ) : (
            <p className="text-sm text-slate-400">No feedback submitted yet.</p>
          )}
        </div>
      </div>
    </section>
  );
}

export default StudentFeedbackPanel;
