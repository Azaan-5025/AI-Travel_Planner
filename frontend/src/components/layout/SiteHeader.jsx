import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, Compass, Menu, X } from "lucide-react";

const links = [
  { href: "#modules", label: "Workspace" },
  { href: "#agent", label: "How the agent works" },
  { href: "#destinations", label: "Destinations" },
];

export default function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [location.hash]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/10 bg-ink/90 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-7xl items-center gap-6 px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-white">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber text-ink">
            <Compass size={18} strokeWidth={2.2} />
          </span>
          <span className="font-display text-lg leading-none">
            Wayfarer
            <span className="ml-2 rounded-full border border-white/25 px-2 py-0.5 align-middle text-[9px] font-sans font-semibold uppercase tracking-[0.16em] text-white/70">
              AI
            </span>
          </span>
        </Link>

        <nav className="ml-6 hidden items-center gap-7 text-sm text-white/70 md:flex">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="transition hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-white/45">
            LangChain project
          </span>
          <Link
            to="/planner"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:bg-sand"
          >
            Open workspace
            <ArrowRight size={14} />
          </Link>
        </div>

        <button
          onClick={() => setOpen((value) => !value)}
          className="ml-auto grid h-10 w-10 place-items-center rounded-xl border border-white/25 text-white md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-white/10 bg-ink/95 px-5 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-2.5 text-sm text-white/75 hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/planner"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink"
            >
              Open workspace
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
