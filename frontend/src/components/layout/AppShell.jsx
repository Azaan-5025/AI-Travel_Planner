import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BedDouble,
  CloudSun,
  Compass,
  LayoutDashboard,
  MapPinned,
  Menu,
  Plane,
  RefreshCw,
  Sparkles,
  Wallet,
  X,
} from "lucide-react";
import { getHealth } from "../../lib/api.js";

export const navItems = [
  { to: "/planner", label: "Trip Planner", icon: Compass },
  { to: "/ai-planner", label: "AI Trip Planner", icon: Sparkles },
  { to: "/flights", label: "Flight Search", icon: Plane },
  { to: "/hotels", label: "Hotel Recommendations", icon: BedDouble },
  { to: "/explore", label: "Explore Places", icon: MapPinned },
  { to: "/weather", label: "Weather", icon: CloudSun },
  { to: "/budget", label: "Budget Planner", icon: Wallet },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-amber text-ink shadow-soft">
        <Compass size={20} strokeWidth={2.2} />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-lg text-sand">Wayfarer</span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-sand/45">
          AI Travel Studio
        </span>
      </span>
    </Link>
  );
}

function NavLinks({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                isActive
                  ? "bg-white/[0.09] font-semibold text-sand"
                  : "text-sand/60 hover:bg-white/[0.05] hover:text-sand"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`grid h-8 w-8 place-items-center rounded-lg transition ${
                    isActive
                      ? "bg-amber text-ink"
                      : "bg-white/[0.06] text-sand/60 group-hover:text-sand"
                  }`}
                >
                  <Icon size={15} strokeWidth={2} />
                </span>
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function BackendStatusWidget() {
  const [status, setStatus] = useState({ state: "checking", data: null, error: null });

  const check = () => {
    setStatus((prev) => ({ ...prev, state: "checking" }));
    getHealth()
      .then((data) => {
        setStatus({ state: "online", data, error: null });
      })
      .catch((err) => {
        setStatus({ state: "offline", data: null, error: err.message });
      });
  };

  useEffect(() => {
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, []);

  const isOnline = status.state === "online";
  const isChecking = status.state === "checking";

  const apiUrl =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_BASE_URL) ||
    "http://127.0.0.1:8000";
  const isLocal = apiUrl.includes("127.0.0.1") || apiUrl.includes("localhost");

  return (
    <div className="mx-4 mb-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em]">
          <span
            className={`h-2 w-2 rounded-full ${
              isOnline
                ? "bg-emerald-400 animate-pulse"
                : isChecking
                ? "bg-amber animate-pulse"
                : "bg-red-400"
            }`}
          />
          <span
            className={
              isOnline
                ? "text-emerald-400"
                : isChecking
                ? "text-amber"
                : "text-red-400"
            }
          >
            {isOnline
              ? "Backend Online"
              : isChecking
              ? "Checking API..."
              : "Backend Offline"}
          </span>
        </div>
        <button
          type="button"
          onClick={check}
          title="Refresh connection status"
          className="text-white/40 hover:text-white transition"
          aria-label="Refresh backend status"
        >
          <RefreshCw size={11} className={isChecking ? "animate-spin" : ""} />
        </button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-sand/55">
        {isOnline
          ? `${status.data?.model_name || "Gemini"} · ${
              status.data?.model_configured ? "AI Agent Ready" : "Rule Fallback"
            }`
          : isChecking
          ? isLocal
            ? "Connecting to local FastAPI..."
            : "Connecting to cloud API (may take ~45s on cold start)..."
          : isLocal
          ? "FastAPI server at 127.0.0.1:8000 is not reachable."
          : "Cloud backend is offline or waking up. Click Retry."}
      </p>

      {!isOnline && !isChecking ? (
        <button
          type="button"
          onClick={check}
          className="mt-2 text-[11px] font-medium text-amber hover:underline inline-block"
        >
          Retry connection
        </button>
      ) : null}

      <Link
        to="/"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sand/80 hover:text-sand"
      >
        <LayoutDashboard size={13} />
        Back to landing page
      </Link>
    </div>
  );
}

function SidebarContent({ onNavigate }) {
  return (
    <>
      <div className="px-6 pt-6">
        <Brand />
      </div>

      <div className="mt-7 flex-1 overflow-y-auto px-4 pb-4">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-sand/30">
          Workspace
        </p>
        <NavLinks onNavigate={onNavigate} />
      </div>

      <BackendStatusWidget />

      <div className="flex items-center gap-3 border-t border-white/10 px-5 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-pine-light/25 text-xs font-semibold text-sand">
          SA
        </span>
        <div className="min-w-0 leading-tight">
          <p className="truncate text-xs font-semibold text-sand">
            Student workspace
          </p>
          <p className="truncate text-[11px] text-sand/45">
            College project · Sem VIII
          </p>
        </div>
      </div>
    </>
  );
}

export default function AppShell() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const current = navItems.find((item) => item.to === location.pathname);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-cloud">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[276px] flex-col bg-ink lg:flex">
        <div
          className="pointer-events-none absolute inset-0 bg-grain opacity-[0.35]"
          style={{ backgroundSize: "18px 18px" }}
          aria-hidden="true"
        />
        <div className="relative flex flex-1 flex-col overflow-hidden">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            className="absolute inset-0 h-full w-full bg-ink/60 backdrop-blur-sm"
            aria-label="Close navigation"
            onClick={() => setOpen(false)}
          />
          <div className="relative flex h-full w-[280px] flex-col bg-ink shadow-lift">
            <button
              className="absolute right-4 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-sand"
              onClick={() => setOpen(false)}
              aria-label="Close navigation"
            >
              <X size={16} />
            </button>
            <SidebarContent onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[276px]">
        <header className="sticky top-0 z-30 border-b border-ink/5 bg-cloud/85 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-10">
            <button
              onClick={() => setOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-xl border border-ink/10 bg-white text-ink lg:hidden"
              aria-label="Open navigation"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ink/40">
                Wayfarer AI
              </p>
              <p className="truncate text-sm font-semibold text-ink">
                {current?.label ?? "Workspace"}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full border border-amber/40 bg-amber/10 px-3 py-1.5 text-[11px] font-semibold text-ink/70 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-amber" />
                Sample data · UI only
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-pine text-[11px] font-semibold text-white">
                SA
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
          <Outlet />
        </main>

        <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-2 sm:px-6 lg:px-10">
          <div className="flex flex-col gap-1 border-t border-ink/10 pt-5 text-[11px] text-ink/40 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Agentic AI-Based Travel Planning Assistant · LangChain college
              project
            </p>
            <p>Frontend prototype · No live bookings or tracking</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
