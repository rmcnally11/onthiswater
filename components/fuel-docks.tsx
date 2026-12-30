import type { DockPrice } from "@/lib/dock-prices";

export function FuelDocks({ docks, headingId = "fuel-docks-title" }: { docks: DockPrice[]; headingId?: string }) {
  return (
    <section aria-labelledby={headingId} className="mt-6 border-t border-[color:var(--line)] pt-8">
      <h2 id={headingId} className="font-heading text-2xl text-[color:var(--cream)]">Fuel at the docks nearby</h2>
      <ul className="mt-4 space-y-4">
        {docks.map((dock) => (
          <li key={dock.id} className="text-sm leading-relaxed text-[color:var(--cream)]">
            <a href={dock.pageUrl} className="underline decoration-[color:var(--copper)]/40 underline-offset-2">{dock.name}</a>
            <span className="text-[color:var(--cream)]/75"> · {dock.city}</span>
            <p className="mt-1">{dock.display.label}</p>
            {dock.display.price != null ? <p className="mt-1">{dock.display.price} · {dock.display.product} · {dock.display.date}</p> : null}
            <a href={dock.reportUrl} rel="nofollow" className="mt-1 inline-block underline decoration-[color:var(--copper)]/40 underline-offset-2">Post today&apos;s price</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
