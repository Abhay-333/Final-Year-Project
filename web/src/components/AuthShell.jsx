function AuthShell({ title, subtitle, children, footer }) {
  return (
    <main className="relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.18),_transparent_35%),radial-gradient(circle_at_bottom_right,_rgba(245,158,11,0.15),_transparent_28%)]" />
      <div className="relative mx-auto flex min-h-[calc(100vh-81px)] max-w-6xl items-center px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="flex flex-col justify-center">
            <p className="text-sm uppercase tracking-[0.34em] text-cyan-200/70">
              Production-ready MERN
            </p>
            <h1 className="mt-4 max-w-xl text-3xl font-semibold leading-tight text-white sm:text-5xl">
              Secure auth, protected routes, and a planner that actually saves
              your work.
            </h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-zinc-300">
              Register or log in to add, update, and delete your study
              sessions. The frontend runs on React, and the backend uses
              Express, MongoDB, and cookie-based authentication.
            </p>
          </section>

          <section className="rounded-[2rem] border border-white/10 bg-slate-950/65 p-6 shadow-2xl shadow-black/25 backdrop-blur-xl sm:p-8">
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-200/70">
              Welcome back
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-white">{title}</h2>
            <p className="mt-2 text-sm text-zinc-400">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 text-sm text-zinc-400">{footer}</div>
          </section>
        </div>
      </div>
    </main>
  );
}

export default AuthShell;
