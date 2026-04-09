import { Link } from "react-router-dom";

const featureCards = [
  {
    title: "Plan smarter",
    description:
      "Create subject-wise sessions, set priorities, and keep every study block scheduled in one calm workspace.",
  },
  {
    title: "Stay in focus",
    description:
      "Run timer blocks, track minutes against a session, and turn scattered effort into measurable progress.",
  },
  {
    title: "See your growth",
    description:
      "Reports, streaks, and analytics make it easy to understand how consistently you're actually studying.",
  },
];

const platformHighlights = [
  "Session planner for daily and weekly study flow",
  "Focus timer with progress logging",
  "Reports and consistency heatmap",
  "Analytics for tracked minutes and completion",
];

const trustStats = [
  { value: "All-in-one", label: "planner, focus, analytics, and reports" },
  { value: "Role-based", label: "student and admin access supported" },
  {
    value: "Responsive",
    label: "designed to work cleanly on mobile and desktop",
  },
];

function LandingPage({ user }) {
  const primaryCta = user ? "/dashboard/planner" : "/register";
  const primaryLabel = user ? "Open your planner" : "Start planning free";
  const secondaryCta = user ? "/dashboard/reports" : "/login";
  const secondaryLabel = user ? "View reports" : "Log in";

  return (
    <main className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_28%),radial-gradient(circle_at_80%_20%,_rgba(245,158,11,0.14),_transparent_24%),radial-gradient(circle_at_bottom_right,_rgba(148,163,184,0.12),_transparent_30%)]"
      />

      <section className="relative mx-auto flex max-w-7xl flex-col gap-16 px-4 py-10 sm:px-6 sm:py-14 lg:gap-20 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
          <div className="max-w-3xl">
            <p className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2 text-[11px] uppercase tracking-[0.28em] text-cyan-100/80 sm:text-xs">
              Student Study Planner Platform
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-7xl">
              Study planning that feels focused, modern, and actually usable
              every day.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base sm:leading-8">
              Our platform helps students organize sessions, run focused work
              blocks, track progress, and review performance without jumping
              between multiple tools.
            </p>

            <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <Link
                to={primaryCta}
                className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-cyan-200/40 bg-cyan-300 px-6 py-3 text-sm font-semibold text-black shadow-[0_10px_30px_rgba(34,211,238,0.25)] transition hover:bg-cyan-200"
              >
                {primaryLabel}
              </Link>
              <Link
                to={secondaryCta}
                className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.04] px-6 py-3 text-sm font-medium text-white transition hover:bg-white/[0.08]"
              >
                {secondaryLabel}
              </Link>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-3">
              {trustStats.map((item) => (
                <article
                  key={item.label}
                  className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-4 backdrop-blur"
                >
                  <p className="text-lg font-semibold text-white">
                    {item.value}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {item.label}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-4">
            <article className="rounded-[2rem] border border-white/10 bg-[linear-gradient(145deg,rgba(34,211,238,0.16),rgba(15,23,42,0.92))] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:p-7">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/75">
                Why students use it
              </p>
              <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
                One workspace from planning to performance review.
              </h2>
              <div className="mt-6 space-y-3">
                {platformHighlights.map((item) => (
                  <div
                    key={item}
                    className="rounded-[1.25rem] border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-slate-200"
                  >
                    {item}
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-[2rem] border border-amber-300/[0.15] bg-amber-400/[0.07] p-6 shadow-[0_12px_50px_rgba(0,0,0,0.18)]">
              <p className="text-xs uppercase tracking-[0.28em] text-amber-100/75">
                Built for momentum
              </p>
              <p className="mt-3 text-sm leading-7 text-slate-200">
                Instead of showing random clutter, the platform gives students a
                clear path: plan sessions, enter focus mode, track work, and
                reflect using reports.
              </p>
            </article>
          </div>
        </div>

        <section className="grid gap-4 md:grid-cols-3">
          {featureCards.map((feature) => (
            <article
              key={feature.title}
              className="rounded-[2rem] border border-white/10 bg-[#0d1527]/82 p-6 shadow-[0_10px_40px_rgba(0,0,0,0.18)]"
            >
              <h2 className="text-2xl font-semibold text-white">
                {feature.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                {feature.description}
              </p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <article className="rounded-[2rem] border border-white/10 bg-[#0d1527]/88 p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
              How it works
            </p>

            <ol className="mt-5 space-y-4">
              {[
                "Create your study sessions with date, duration, subject, and priority.",
                "Jump into focus mode and log actual minutes while you study.",
                "Review analytics and reports to understand consistency and improvement.",
              ].map((step, index) => (
                <li
                  key={index}
                  className="flex gap-4 rounded-[1.5rem] bg-white/[0.04] p-4"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-300 text-sm font-semibold text-slate-950">
                    0{index + 1}
                  </span>
                  <p className="text-sm leading-7 text-slate-300">{step}</p>
                </li>
              ))}
            </ol>
          </article>

          <article className="rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
              Platform story
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
              Built to explain the platform clearly, not just show a dashboard.
            </h2>
            <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base sm:leading-8">
              This landing page introduces what the product does, who it helps,
              and why the workflow matters. It gives visitors a proper first
              impression before they sign up or log in.
            </p>
            <div className="mt-6 rounded-[1.5rem] border border-cyan-300/20 bg-cyan-300/10 p-4 text-sm leading-7 text-cyan-50">
              Students need a single place to plan, focus, and measure progress.
              That is exactly what this platform is designed to deliver.
            </div>
          </article>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-[linear-gradient(135deg,rgba(34,211,238,0.14),rgba(15,23,42,0.92))] p-6 shadow-[0_18px_70px_rgba(0,0,0,0.22)] sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/75">
                Ready to use it?
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-white sm:text-4xl">
                Start building a better study routine today.
              </h2>
              <p className="mt-3 text-sm leading-7 text-slate-200 sm:text-base">
                Open the planner, create your first session, and turn study time
                into structured progress with clear reports and focus tracking.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <Link
                to={primaryCta}
                className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-cyan-200/40 bg-cyan-300 px-6 py-3 text-sm font-semibold text-black shadow-[0_10px_30px_rgba(34,211,238,0.25)] transition hover:bg-cyan-200"
              >
                {primaryLabel}
              </Link>
              <Link
                to={secondaryCta}
                className="inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white/[0.15] bg-white/[0.06] px-6 py-3 text-sm font-medium text-white transition hover:bg-white/[0.12]"
              >
                {secondaryLabel}
              </Link>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

export default LandingPage;
