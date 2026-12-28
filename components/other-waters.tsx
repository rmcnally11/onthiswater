import { THEATER_META, theaterLabel } from "@/lib/data/theaters";
import { waterPageById } from "@/lib/water-pages";

export function OtherWaters() {
  return (
    <nav aria-labelledby="other-waters-heading" className="mx-auto w-full max-w-3xl">
      <h2 id="other-waters-heading" className="font-heading text-2xl text-[color:var(--cream)]">
        Other waters
      </h2>
      {THEATER_META.map((theater) => {
        const pages = theater.areas.flatMap((id) => {
          const page = waterPageById(id);
          return page ? [page] : [];
        });
        if (pages.length === 0) return null;
        return (
          <div key={theater.id} className="mt-4">
            <p className="kicker text-[color:var(--copper)]">{theaterLabel(theater.id)}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {pages.map((page) => (
                <li key={page.id}>
                  <a
                    href={page.path}
                    className="text-sm text-[color:var(--cream)]/75 underline decoration-[color:var(--copper)]/40 underline-offset-2"
                  >
                    {page.waterName}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
