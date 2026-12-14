/** Query string for FilterBar. Lives outside the client module so server pages can call it. */
export function filterQuery(query: Record<string, string | undefined | null>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value) params.set(key, value);
  }
  return params.toString();
}
