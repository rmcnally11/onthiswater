import assert from "node:assert/strict";
import { register } from "node:module";
import { indexableLetterArchives } from "@/lib/archive-paths";
import { addDaysYmd, mostRecentSaturday } from "@/lib/time";

// Node ESM does not resolve Next's extensionless package entries. The page
// imports next/navigation, and the letter imports next/image.
const nextResolver = `
export async function resolve(specifier, context, nextResolve) {
  if (
    specifier.startsWith("next/") &&
    !specifier.endsWith(".js") &&
    !specifier.endsWith(".json") &&
    !specifier.endsWith(".css")
  ) {
    return nextResolve(specifier + ".js", context);
  }
  if (specifier.endsWith(".css")) {
    return { url: "data:text/javascript,export {}", shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
`;
await register(`data:text/javascript,${encodeURIComponent(nextResolver)}`);

const { default: WeekLetterPage, generateMetadata, generateStaticParams } = await import(
  "../app/(public)/newsletter/[week]/page.tsx"
);

const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";

function params(week: string) {
  return { params: Promise.resolve({ week }) };
}

async function expectNotFound(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    const digest = typeof error === "object" && error && "digest" in error ? error.digest : undefined;
    assert.equal(digest, NOT_FOUND);
    return;
  }
  assert.fail("expected notFound()");
}

type RenderNode = {
  props?: {
    issue?: { weekId?: string; frozen?: boolean };
    weekPath?: boolean;
    children?: RenderNode | RenderNode[] | null;
  };
};

function walk(node: unknown, visit: (props: NonNullable<RenderNode["props"]>) => void) {
  if (!node || typeof node !== "object" || !("props" in node)) return;
  const props = (node as RenderNode).props;
  if (!props) return;
  visit(props);
  const children = props.children;
  const list = Array.isArray(children) ? children : children ? [children] : [];
  for (const child of list) walk(child, visit);
}

type LetterCache = {
  isOnDemandRevalidate: boolean;
  generateSimpleCacheKey(invocationKey: string): Promise<string>;
  get(cacheKey: string): Promise<{
    isStale: boolean;
    value: {
      kind: "FETCH";
      data: { headers: Record<string, never>; body: string; status: number; url: string };
    };
  } | null>;
  set(): Promise<void>;
};

function installLetterCache() {
  const cache: LetterCache = {
    isOnDemandRevalidate: false,
    async generateSimpleCacheKey(invocationKey) {
      return invocationKey;
    },
    async get(cacheKey) {
      const week = cacheKey.match(/\d{4}-\d{2}-\d{2}/)?.[0];
      if (!week) return null;
      return {
        isStale: false,
        value: {
          kind: "FETCH",
          data: {
            headers: {},
            body: JSON.stringify({
              weekId: week,
              weekLabel: `Week of ${week}`,
              weekNumber: 1,
              year: Number(week.slice(0, 4)),
              month: Number(week.slice(5, 7)),
              monthName: "November",
              rangeLabel: week,
              letter: "Wind, sky, and the water.",
              desks: [],
              peaks: [],
              closures: [],
              generatedAt: `${week}T16:00:00.000Z`,
              frozen: false,
            }),
            status: 200,
            url: "",
          },
        },
      };
    },
    async set() {},
  };
  (globalThis as typeof globalThis & { __incrementalCache?: LetterCache }).__incrementalCache = cache;
}

const archives = indexableLetterArchives();
const valid = archives[0];
const first = archives[archives.length - 1];
assert.ok(valid);
assert.ok(first);
const friday = addDaysYmd(valid, -1);
const beforeLaunch = addDaysYmd(first, -7);
const future = addDaysYmd(mostRecentSaturday(), 7);
const current = mostRecentSaturday();

assert.equal(generateStaticParams().some((row) => row.week === valid), true);
assert.equal(archives.includes(current), false, "this week stays off the sitemap");

const missing = ["not-a-week", "2019-03-05", friday, "2026-11-27", beforeLaunch, future];
for (const week of missing) {
  await expectNotFound(() => generateMetadata(params(week)));
  await expectNotFound(() => WeekLetterPage(params(week)));
}

for (const week of archives) {
  const meta = await generateMetadata(params(week));
  assert.equal(meta.title, `Saturday ${week}`);
  assert.deepEqual(meta.robots, { index: true, follow: true });
  assert.match(String(meta.alternates?.canonical), new RegExp(`/newsletter/${week}$`));
}

const currentMeta = await generateMetadata(params(current));
assert.equal(currentMeta.title, `Saturday ${current}`);
assert.deepEqual(currentMeta.robots, { index: true, follow: true });

installLetterCache();
const rendered: unknown = await WeekLetterPage(params(valid));
let issue: { weekId?: string; frozen?: boolean } | undefined;
let weekPath: boolean | undefined;
walk(rendered, (props) => {
  if (props.issue?.weekId) issue = props.issue;
  if (typeof props.weekPath === "boolean") weekPath = props.weekPath;
});
assert.equal(issue?.weekId, valid);
assert.equal(issue?.frozen, true);
assert.equal(weekPath, true);

console.log(`ok letter week ${valid} (${archives.length} archived)`);
