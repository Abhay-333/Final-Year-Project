import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

const dashboardLinks = [
  { to: "/dashboard/planner", label: "Planner" },
  { to: "/dashboard/focus", label: "Focus Timer" },
  { to: "/dashboard/reports", label: "Reports" },
  { to: "/dashboard/analytics", label: "Analytics" },
  { to: "/dashboard/feedback", label: "Feedback" },
];

const adminLinks = [{ to: "/admin", label: "Admin Dashboard" }];

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function handleLogout() {
    try {
      await logout();
      setIsMenuOpen(false);
      navigate("/login");
    } catch (error) {
      console.error(error);
    }
  }

  const navLinks = user?.role === "admin" ? adminLinks : dashboardLinks;
  const authLinks = user
    ? navLinks
    : [
        { to: "/login", label: "Login" },
        { to: "/admin/login", label: "Admin Login" },
        { to: "/register", label: "Register", primary: true },
      ];

  return (
    <header className="sticky top-0 z-20 border-b border-white/8 bg-[#08101d]/72 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[1.25rem] bg-cyan-300/15 text-lg font-bold text-cyan-100">
            SP
          </span>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.34em] text-slate-400">
              Focus Workspace
            </p>
            <p className="truncate text-sm font-semibold text-white">
              Student Study Planner
            </p>
          </div>
        </Link>

        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <>
              {navLinks.map((link) => {
                const isActive = location.pathname === link.to;

                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`rounded-full px-4 py-2 text-sm transition ${
                      isActive
                        ? "border border-cyan-300/25 bg-cyan-300/12 text-cyan-100"
                        : "border border-transparent text-zinc-200 hover:border-white/10 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/[0.09]"
              >
                Logout
              </button>
            </>
          ) : (
            authLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  link.primary
                    ? "bg-cyan-300 font-semibold text-slate-950 hover:bg-cyan-200"
                    : "text-zinc-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                {link.label}
              </NavLink>
            ))
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsMenuOpen((current) => !current)}
          className="inline-flex rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white transition hover:bg-white/[0.09] lg:hidden"
        >
          {isMenuOpen ? "Close" : "Menu"}
        </button>
      </div>

      {isMenuOpen ? (
        <div className="border-t border-white/8 px-4 py-4 lg:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-2">
            {authLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setIsMenuOpen(false)}
                className={`rounded-2xl px-4 py-3 text-sm transition ${
                  location.pathname === link.to
                    ? "border border-cyan-300/25 bg-cyan-300/12 text-cyan-100"
                    : link.primary
                      ? "bg-cyan-300 font-semibold text-slate-950 hover:bg-cyan-200"
                      : "border border-white/10 bg-white/[0.03] text-zinc-200 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {link.label}
              </NavLink>
            ))}
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left text-sm font-semibold text-white transition hover:bg-white/[0.08]"
              >
                Logout
              </button>
            ) : null}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
