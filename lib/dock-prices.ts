export type DockPrice = {
  id: string; name: string; city: string; lat: number; lng: number; pageUrl: string; reportUrl: string;
  display: { label: string; price: string | null; product: string | null; date: string | null };
};

export function parseDockPrices(value: unknown): DockPrice[] | null {
  if (!value || typeof value !== "object") return null;
  const body = value as { generatedAt?: unknown; docks?: unknown };
  if (typeof body.generatedAt !== "string" || !Array.isArray(body.docks)) return null;
  const docks: DockPrice[] = [];
  for (const row of body.docks) {
    if (!row || typeof row !== "object") return null;
    const dock = row as DockPrice & { display?: DockPrice["display"] };
    const shown = dock.display;
    if (
      !dock.id || !dock.name || !dock.city || typeof dock.lat !== "number" || typeof dock.lng !== "number" ||
      !dock.pageUrl || !dock.reportUrl || !shown?.label
    ) return null;
    if (shown.price != null && (!shown.product || !shown.date)) return null;
    docks.push({
      id: dock.id, name: dock.name, city: dock.city, lat: dock.lat, lng: dock.lng,
      pageUrl: dock.pageUrl, reportUrl: dock.reportUrl,
      display: { label: shown.label, price: shown.price ?? null, product: shown.product ?? null, date: shown.date ?? null },
    });
  }
  return docks;
}
function miles(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function nearestDocks(docks: DockPrice[], lat: number, lng: number) {
  return docks
    .map((dock) => ({ dock, miles: miles(lat, lng, dock.lat, dock.lng) }))
    .filter((row) => row.miles <= 25)
    .sort((a, b) => a.miles - b.miles)
    .slice(0, 3)
    .map((row) => row.dock);
}
export async function nearbyDockPrices(lat: number, lng: number) {
  try {
    const res = await fetch(process.env.DOCK_PRICES_URL || "https://www.dockposted.com/api/docks/prices", { signal: AbortSignal.timeout(3000), next: { revalidate: 600 } });
    if (!res.ok) return null;
    const docks = parseDockPrices(await res.json());
    if (!docks) return null;
    const near = nearestDocks(docks, lat, lng);
    return near.length ? near : null;
  } catch {
    return null;
  }
}
