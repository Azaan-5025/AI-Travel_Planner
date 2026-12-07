import { Info } from "lucide-react";

export default function SampleDataNote({ children, className = "" }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-2xl border border-amber/30 bg-amber/[0.08] px-4 py-3 text-xs leading-relaxed text-ink/70 ${className}`}
    >
      <Info size={15} className="mt-0.5 shrink-0 text-amber" />
      <p>
        {children ?? (
          <>
            <span className="font-semibold text-ink">UI prototype data.</span>{" "}
            Flights, hotels, weather and prices on this screen are sample values
            for layout and charts. No live provider is connected, and nothing
            can be booked.
          </>
        )}
      </p>
    </div>
  );
}
