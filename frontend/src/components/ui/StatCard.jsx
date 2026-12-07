export default function StatCard({ icon: Icon, label, value, hint, tone = "light" }) {
  const dark = tone === "dark";
  return (
    <div
      className={`rounded-2xl border p-4 ${
        dark
          ? "border-white/10 bg-white/5 text-sand"
          : "border-ink/5 bg-white text-ink shadow-soft"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
            dark ? "text-sand/55" : "text-ink/45"
          }`}
        >
          {label}
        </span>
        {Icon ? (
          <span
            className={`grid h-8 w-8 place-items-center rounded-full ${
              dark ? "bg-amber/20 text-amber-soft" : "bg-pine/[0.08] text-pine"
            }`}
          >
            <Icon size={15} strokeWidth={2} />
          </span>
        ) : null}
      </div>
      <p className="mt-2 font-display text-2xl leading-none">{value}</p>
      {hint ? (
        <p
          className={`mt-1.5 text-xs ${
            dark ? "text-sand/55" : "text-ink/50"
          }`}
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
