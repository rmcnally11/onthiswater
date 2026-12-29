# Cursor lessons

Read this before changing the repo. The notes below come from `git log` and PRs #18–#23. Follow them.

Before any UI, layout, or visual change, read [DESIGN.md](./DESIGN.md). It records the colors, type, and components that already ship. Do not invent a token to fill a gap it marks.

## 1. The Nov 3 digest never read the list (PR #23)

On 2026-11-03 the cron fired at 10:00 UTC, which was 4:00am CST. The Airtable subscriber read timed out at 8 seconds (`AIRTABLE_TIMEOUT_MS` in `lib/airtable-list.ts`, error `upstream timed out after 8000ms`). That run read 0 subscribers and sent 0 mail.

PR #23 moved that one dispatch read to a 20s timeout and 3 attempts (backoff 2s, then 5s). It merged at 2026-11-03 12:39:28 UTC (6:39am CST), after the failed run. The first cron that could exercise the retry was the next day: 2026-11-04 10:00 UTC (4:00am CST).

The PR description and `npm run test:dispatch` did not prove a slow or timed-out Airtable read. `scripts/test-dispatch.ts` calls `setExternalTimeoutScaleForTests(0.05)` before the hang case, so the assertion is `upstream timed out after 1000ms` and the whole sequence must finish in under 8s. `hangAirtable` never returns a body. A “recovered” attempt is an instant HTTP 500 followed by an instant empty 200, not a slow read that then returns rows. The description never says when the next cron would run the change, or which log line to check after merge.

**Rule.** Any change to the cron or the dispatch path must do all three:

1. Include a test that simulates an Airtable timeout and a slow response: a read that takes real time, then either times out or returns rows. Scaling the clock and asserting the suite stayed fast does not count.
2. State when the next cron run will exercise the change. Use the clock in the next section.
3. Give a post-merge check that names the log line. A good read is one JSON line with `scope` `"dispatch"`, `stage` `"subscribers"`, `ok` true, and `count` greater than 0. A miss is `ok` false, `count` 0, and an `error` containing `timed out`, with no later `stage` `"send"`. After three failed attempts the job throws `Subscriber list could not be read. No mail was sent.` and `GET /api/cron/dispatch` returns 502.

The same PR keeps Status `Excluded` sticky: a re-signup leaves the row `Excluded`, returns the normal success JSON, and queues no welcome. Dispatch still lists only `Active` or `Paid`.

## 2. Say the cron clock, including DST

`vercel.json` schedules `/api/cron/dispatch` at `0 10 * * *` UTC. That is 4:00am CST and 5:00am CDT (America/Chicago). DST starts the second Sunday in March and ends the first Sunday in November. 2026-11-03 was already CST, so that morning was 4:00am, not 5:00am.

Any PR that touches the cron, the digest, or “the 5am mail” names both CST and CDT. README’s list section currently says `0 10 * * *` = 5:00 a.m. Galveston CDT. That line is the CDT half only.

## 3. One address per message (PR #19)

Mail each subscriber alone. `To` is one address. There is no `Cc` and no `Bcc`. Batches to Resend are chunks of at most 100, and each request is still one address. The idempotency key is `cadence/yyyy-mm-dd/<sha256 prefix>` from `dispatchIdempotencyKey` in `lib/send.ts`. A same-day re-run replays or gets 409. Treat 409 as already sent.

When Airtable is configured and the subscriber read throws, log it and skip the send. Return 502. Do not fall through to `SUBSCRIBER_EMAILS`.

## 4. Answer `/api/subscribe` before the welcome mail (PR #18)

A production `POST /api/subscribe` on 2026-10-27 took about 148 seconds. Airtable had the row in about 2 seconds. The route was awaiting welcome mail that loaded every Saturday desk.

Save the row, respond, then send. The JSON keeps `sentNow: false`. Welcome mail is queued with `after()` and cannot throw back into the response. The welcome build uses only the desks on that request.

## 5. A malformed `/book` URI is 404 (PR #20)

A probe hit `/book` with a broken percent-escape. Decoding `searchParams` and the water cookie threw `URIError: URI malformed` and the page returned 500.

A malformed path or query on `/book` resolves to the normal not-found page (404). Well-formed links (`area=galveston`, `%20`, `%25`) still decode and render.

## 6. How a change ships

- One PR per change.
- The Vercel preview is green.
- All tests pass.
- Nothing merges without Robert’s explicit yes. An open PR is not a yes. PR #22 is still open.
- No environment-variable changes and no deploy changes (`vercel.json`, domains, project settings) unless that is the change Robert asked for.

Do not send mail, post, or hit a live webhook to prove a change.

## 7. Weekly upkeep notes (PR #22, 2026-11-01)

- In a React href, `&` is just `&`. Writing `&amp;` inside the quote does not become an ampersand. The link goes out with the word `amp` in the query, so `theater` never arrives. The bot rules page was doing this on `/card`, `/calendar`, and `/card/calendar`.
- This site is a light page: navy text on white. Text set to about half strength (`/40` through `/55`) is too faint to read, and a white wash (`bg-white/8`) disappears on the white background. Off months on the species year-bar were blank for that reason. Darken the type instead of reaching for a redesign.
- `npm audit fix` will not move a package that is pinned to an exact version. Next was pinned at 16.3.2, so the security fixes in 16.4.3 needed an explicit minor bump. Do not use `npm audit fix --force` here. It wants to downgrade ESLint to version 4 and shadcn to version 1.

## 8. A timeout on a live gov host is an exclude (2026-11-27)

Timeout-only failures on a gov host that loads in a browser → exclude with a dated comment; never widen `accept`.

The Link check on `main` failed after PR #41 ([run 45399329692](https://github.com/rmcnally11/onthiswater/actions/runs/45399329692), 2026-11-24 13:02 UTC, 7:02am CST). All five failures were `TIMEOUT` on `https://www.drna.pr.gov/` (`lib/layers.ts` 672, 682, 692, `lib/regs.ts` 51, `README.md` 141). The same URL returned HTTP 200 in a browser on 2026-11-27. `accept` stays `200`, `204`, `206`, and `429`. A timeout is not a status to add there.

A Cloudflare 403 is the same kind of miss. Do not add `403` to `accept`. Miami-Dade parks (`www.miamidade.gov`) answered a "Just a moment..." challenge on 2026-11-27, including on the pull-request run after the Puerto Rico exclude. Those three park URLs were HTTP 200 on 2026-11-04 and were not errors on the 2026-11-24 link check. Exclude the host.

That exclude-the-host rule is how the next red main happened. See section 9. Do not add another host exclude for a timeout or a TLS error. The three hosts named there are the last of that kind.

## 9. Timeouts and TLS errors warn; HTTP statuses still fail (2026-11-27)

PR #42 excluded one host, then the next. The merge commit on main was still red ([run 46015912504](https://github.com/rmcnally11/onthiswater/actions/runs/46015912504), 2026-11-27 14:26 UTC, 8:26am CST). `dshs.texas.gov` returned a TLS `InternalError` (`lib/data/texas-hab.ts`). `cityofkeywest-fl.gov` and `monroecounty-fl.gov` timed out (`lib/layers.ts`).

Do not keep adding hosts to `exclude` for this. Lychee still retries first (`max_retries` 3, `retry_wait_time` 2 seconds, `timeout` 20). `scripts/lychee-gate.mjs` then reads the JSON report (`--format json`). An `error_map` entry with a 4xx `status.code` outside `accept` fails the job. That includes 404, 410, and 403. 429 stays in `accept`. 403 is not in `accept`, so a 403 that is not already excluded still fails. A 5xx is a warning. Lychee only retries a rejected status when the code is 429, so a 503 is stored as the final result after one try. On the first run of this gate, `github.com` blob pages for `SUBSTACK.md` and `TWITTER.md` returned 503 and were 200 a minute later. A `timeout_map` entry, or a network error with no HTTP code (`Network error:`, TLS, connection reset), is also a warning in the job summary.

`accept` stays `200`, `204`, `206`, and `429`. Do not add `404` or `403`. Do not add `503` either. The gate warns on the whole 5xx range instead of accepting one code.

`node scripts/lychee-gate.mjs --self-test` is the deterministic check: a fixture 404 fails, and a fixture timeout or TLS error warns. The Link check workflow runs that step before the network check.

The three hosts from run 46015912504 are also excluded, with a 2026-11-27 comment, so the checker does not wait out their timeouts. The next flaky host is a warning, not a new exclude line.

## 10. What the test scripts need in CI (2026-11-27)

`npm run test:openmeteo` is the only `test:*` script that leaves the machine. It calls `https://api.open-meteo.com/v1/forecast` through `fetchOpenMeteo` in `lib/openmeteo.ts`. There is no key. The CI step is `continue-on-error` because a timeout or a blocked host is the network, not a regression. The other 21 scripts stub `fetch` or never call it. They do not read `RESEND_API_KEY`, `AIRTABLE_API_KEY`, `AIRTABLE_TOKEN`, `BLOB_READ_WRITE_TOKEN`, or `CRON_SECRET` from the runner. A few assign those names a fake value and delete it before the process exits.

The scripts run on Node 22 with `node --experimental-strip-types`. `test:upstream` and `test:routes` sleep on purpose (about 17s and 22s here) against a mocked fetch. That is still inside the 15 minute job.

`test:hrefs` still required `/card?area=galveston&theater=texas` after PR #30 took the Twitter block off `/for-the-letter`. The check now locks the desk links that page prints (`/?area=<id>&theater=<theater>` from `lib/desks.ts`) plus `/for-the-letter`, `/api/letter`, and `/newsletter`. It still rejects `amp;` inside an href. In a React href, `&` is just `&`.

`npm run lint` already exits 1 on main. The plugin files in `@next/eslint-plugin-next` 16.4.3 and 16.4.6 match, so the 16.4.6 pin did not add those errors. They are `react-hooks/error-boundaries`, `react-hooks/set-state-in-effect`, and `@next/next/no-html-link-for-pages`. CI keeps those three as warnings. Any other ESLint error still fails the job. Do not rewrite `/book`, the letter page, or the header just to silence them.

## 11. Internal links use the canonical URL (2026-11-28)

Internal links must point at the canonical URL, not a URL that canonicalizes elsewhere.

The Saturday letter linked each desk to `/?area=<desk>&theater=<coast>`. The home page canonical for that query is `/morning/<desk>`, so Google was shown the query string. The link is `/morning/<desk>`. Keep a query only when that page already reads it: `/morning/<desk>` reads `activity`. It does not read `theater` or `date`. A dated morning is the path `/morning/<desk>/<yyyy-mm-dd>`.

## 12. A newsletter week that is not an issue is a 404 (2026-11-28)

Dynamic routes must 404 on slugs that aren't real content; never 200 + index on junk.

`/newsletter/not-a-week` and `/newsletter/2019-03-05` answered HTTP 200 with `robots: index, follow`. The 2019 date also emitted Article JSON-LD claiming that day was published. Each of those requests ran the letter function for about 8 seconds. `app/(public)/newsletter/[week]/page.tsx` calls `notFound()` from `generateMetadata` and the page unless the slug is a real Saturday. This week's Saturday still redirects to `/newsletter` in `proxy.ts`. The sitemap window is not that floor. See section 27.

## 13. Personalized dynamic pages still cache upstream fetches; never chain independent awaits (2026-11-28)

`/newsletter` stays `force-dynamic` because it reads the coasts cookie and the query. That personalization does not have to make every gauge read `cache: "no-store"`. Wrap those briefing fetches in `withFetchRevalidate(300, …)`, the same helper this week's `/newsletter/[week]` path uses, so visitors in a five-minute window share one upstream read. The HTML stays per visitor.

`loadLetterTomorrows` used to wait until every desk's briefing had settled, then start a second round. Start each desk's tomorrow fetch when that desk's briefing resolves so the two rounds overlap. Do not await one independent batch and only then start the next.

On 2026-11-28 the wait that remained after `withFetchRevalidate(300)` was the Blob snapshot read inside `getBriefing`, which that helper does not cover. The live letter stores the gauge itself for 300 seconds (`letter-gauge-v1` in `lib/newsletter.ts`). Dispatch, `/api/letter`, and `/newsletter/[week]` do not use that cache.

The default `/newsletter` document no longer reads the cookie. See section 16.

## 14. Hobby cron is once a day, so a short letter cache must not block the next reader (2026-11-28)

Hobby cron jobs run once per day. A schedule that runs more often fails the deploy with `Hobby accounts are limited to daily cron jobs. This cron expression would run more than once per day.` That includes every 4 minutes. Do not add that expression to `vercel.json`. The dispatch cron stays `0 10 * * *` UTC, which is 4:00am CST and 5:00am CDT.

The 300-second letter gauge went cold for the next visitor: production measured 3.28s, over the 2.5s target, while a warm read was about half a second. `letter-gauge-v2` keeps the last gauge (`revalidate: false`) and, once it is 4 minutes old, refreshes it after the response. The visitor who arrives after a quiet stretch is served the stored gauge. The first fill after a deploy still computes, because nothing on Hobby can run every 4 minutes to do that ahead of them. Write the next copy into its own slot before moving the pointer. Replacing the live slot first makes the following visitor rebuild it.

## 15. Join thank-you is a page, and `join` is a prefix of `join-thanks` (2026-11-29)

`scripts/test-join-ref.ts` requires `app/(public)/join/page.tsx` to contain no `searchParams`. Desks and `ref` stay on `window.location.search` inside `JoinMail`, so `/join` is one document. The thank-you after a successful `POST /api/subscribe` is `/join/thanks`. The form reaches it with `location.replace`, keeping the query. That page does not read the query either. Its HTML carries `utm_content=join-thanks`. `/join` carries `utm_content=join`.

`utm_content=join` is a prefix of `utm_content=join-thanks`. A check that searches the HTML for `utm_content=join` matches the thank-you link. Match the end of the href (`utm_content=join` versus `utm_content=join-thanks`).

The share card is the `HouseCardFrame` returned by `MorningCard` and `CalendarCard` (1200×675 in the morning, 1200 wide for the month). The Almanac block is a sibling under that frame. It is not inside the frame. Card metadata still uses the default `/og.jpg`. `/api/og/tide` is untouched. Twitter’s instructions screenshot the `/card` document as rendered, so a full-page capture includes the block under the frame. The frame element itself is unchanged.

## 16. The default letter is cached; the coast edition is not (2026-11-30)

The default `/newsletter` is cached at the edge. Cookie and query editions stay dynamic and are rewritten off that cache.

`app/(public)/newsletter/page.tsx` exports `revalidate = 300` and does not call `cookies()` or `readCoastsPref()`. The document is the all-coasts letter. `proxy.ts` rewrites `/newsletter` to `/newsletter/me` when `fb_coasts` is set or `coasts` / `desks` is in the query. That route stays `force-dynamic`. Do not put `force-dynamic` back on the default page, and do not add `s-maxage` on the personalized route. Do not add a sub-daily cron to `vercel.json`. A build that cannot read Blob must not fail the deploy; CI leaves `VERCEL` unset and uses the memory snapshot store.

2026-11-30: Dynamic routes must 404 on slugs that aren't real content; never 200 + index on junk.

## 17. Coast hubs share one page; the footer link is not the card (2026-12-01)

The 11 indexed coast hubs are one route, `app/(public)/[coast]/page.tsx`: `/texas`, `/louisiana`, `/florida`, `/keys`, `/bahamas`, `/mexico`, `/puerto-rico`, `/seychelles`, `/north-carolina`, `/south-carolina`, `/azores`. `AlmanacSubscribe placement="coast"` sits under the waters list. `dynamic` stays `force-dynamic`. Do not add a page per slug, and do not change `dynamic`, `dynamicParams`, or `generateStaticParams` to place the block.

The footer line is `almanacSubscribeHref("footer")`, the copper button above the 5am text link. It is not `<AlmanacSubscribe>`. Home, morning, the letter, join, and each coast hub already render that card. A second card in `SiteFooter` would show twice on those pages. `utm_content` is `coast` on the hub and `footer` in the footer. In the href, `&` is `&`.

2026-12-05: The footer's primary control goes to the list we score. The 5am list stays a text link under it. Do not put the AlmanacSubscribe card in the footer.

2026-12-02: Page titles name the place and state the way a searcher types it; brand voice lives in the H1.

## 18. The mid-page strip is the Almanac, not the 5am list (2026-12-03)

`JoinStrip` is the copper bar in the middle of a desk and on `/newsletter`. Its button is `almanacSubscribeHref("join-strip")`. The label is `Get the Saturday letter free`. The line under the kicker is the Saturday Field Letter, free. It does not promise the 5am morning brief, and it does not link to `/join`.

`utm_content=join` is a prefix of `utm_content=join-strip`, the same way it is a prefix of `utm_content=join-thanks`. Match the end of the href. `/join` still uses `utm_content=join`. The footer still uses `utm_content=footer` under "Want the Saturday letter?" and `Join the list` for the morning list. Do not edit those to change the strip.

In the href, `&` is `&`.

## 19. A homepage area title names a hidden region (2026-12-04)

2026-12-04: A `/?area=` title keeps the short name when that name already contains the region, and for Galveston and Vieques; otherwise it uses the desk place and region, and a dated brief spells the day instead of `YYYY-MM-DD`.

## 20. The coast-top row sits after the second water (2026-12-04)

`utm_content=coast-top` is the compact Almanac row after the second water card on a coast hub (after the first when the hub has only one); `placement="coast"` stays under the list and the footer stays `footer`.

## 21. The header button is the Almanac (2026-12-05)

2026-12-05: The header's one button goes to the list we score. Other lists keep a text link.

## 22. A water landing is the share card (2026-12-05)

2026-12-05: The 15 letter waters live at `/water/<id>`, rendered `force-dynamic` like `/card`, with `MorningCard` and `getMorningSnapshot`. `/morning/<id>` stays the brief. Seychelles on the letter list is Alphonse (`alphonse`). Mahé (`mahe`) is a different area. The Almanac placement is `water-page`. Leave `header` and `site-header.tsx` alone. Do not print a score on the landing.

## 23. The footer fallback is not a score (2026-12-05)

2026-12-05: The footer fallback names scores as a go-or-wait read, not a bite forecast, because scores stay on the site.

## 24. A coast is a registry row (2026-12-05)

2026-12-05: Coasts, hub slugs, area ids, letter desks, and `/water` ids live in `lib/data/theaters.ts`. Timezone, the desk-title region, NOAA versus modeled tide, and NWS coverage are read from that row. Do not add a coast by extending a switch in `lib/time.ts`, `lib/desk-title.ts`, `lib/conditions.ts`, or `usesModeledOcean`.

## 25. Public records do not claim a hidden coast (2026-12-05)

`REGION_ESSAYS` and `MONTH_THEATER` are keyed by `PublicCoastId`, which is the registry's `PublicTheaterId`. The old `as unknown as Record<TheaterId, …>` said `alabama` had an essay and a month line. It does not. Do not put that cast back.

`regsStamp` returns `null` when the coast has no stamp. It must not throw. `daysUntilRollover` returns `null` with it. `RegsStamp` renders nothing in that case, so a public coast's stamp paragraph stays the one it already had.

`scripts/test-region-registry.ts` locks both facts: `regsStamp("alabama")` is `null`, and the essay keys and each month's keys equal `THEATER_IDS`.

`DESIGN.md` is the brand on the site now. A gap in that file stays a gap. `TYPE_SCALE.md` still lists cream `#FBF8F3` and diesel `#2F8FD6`. Those hexes are not in `app/globals.css`.

## 26. Alabama is a public coast (2026-12-06)

2026-12-06: Alabama is a public coast: hub `/alabama`, letter desk Mobile Bay at `/water/mobile-bay`, an ADCNR stamp, and real month lines. Section 25 described the hidden row.

## 27. A published week is a permalink (2026-12-07)

A real published week is a permalink. The sitemap window is not the 404 window.

`LETTER_ARCHIVE_WEEKS` is 11. That list is what the sitemap emits. `/newsletter/[week]` answers 200 for every Saturday from the first public issue, `/newsletter/2026-08-22` (week of August 17–23; the route shipped 2026-08-24), through today in America/Chicago. `/newsletter/2026-09-12` and `/newsletter/2026-09-05` 404d after they aged out of those 11 weeks. They are still issues. `/newsletter/2026-08-15` was never an issue. Junk, other weekdays, and future dates stay 404. This week's Saturday still redirects to `/newsletter` in `proxy.ts`.

## 28. A dated query is not a second page (2026-12-07)

Search Console had the homepage indexed and `/water/galveston` as discovered, not indexed. The sitemap was handing Google hundreds of dated `/morning/[area]/[date]` URLs, and homepage `?date=` / `?activity=` URLs were their own crawl targets.

A request with `date` or `activity` in the query sets `alternates.canonical` to that page's path with the query removed. `/morning/[area]/[date]` is indexable, with its own canonical, only from 7 days before today through 14 days after today in America/Chicago. Outside that window the robots tag is `noindex, follow`. `robots.txt` stays the original allow and the four disallows (`/api/`, `/card`, `/enter`, `/book`). It does not disallow morning years. That file is built once, so a year rule goes stale and would block January 1–14 after about December 18. The sitemap keeps the home page, `/newsletter`, the coast hubs, the undated `/morning/<area>` desks, the letter waters, calendar, compare, map, join, method, species, fundamentals, and published Field Letter Saturdays whose URL does not redirect. It does not list a dated morning or a query string. Section 27 still says which newsletter weeks answer 200. That 11-week list is not the sitemap.

**Rule.** Do not put a `?date=` URL, a `?activity=` URL, or a `/morning/<area>/<date>` path in the sitemap. Do not disallow those paths in `robots.txt` either. A noindex morning stays crawlable, because Google has to fetch the page to read `noindex`.

## 29. A Texas water title is the search (2026-12-07)

The Galveston letter water title is `Galveston Fishing Report & Conditions | On This Water`, set absolute so the layout suffix is not added again. The visible questions on that page and the FAQPage JSON-LD are the same strings. They name wind, tide, sky, and the moon, and that the page updates about every five minutes. They do not name a spot, a score, or a bite.

Matagorda, Rockport / Aransas, and Port O'Connor are morning areas. They are not `/water` pages. Only Galveston is a Texas letter water.

**Rule.** A Texas `/water` title uses that pattern and `absoluteTitle`. The FAQ copy and the JSON-LD come from one list. Do not add a score, a honey hole, Rollover Pass, or a jack to it.

2026-12-08: /water titles follow the #86 "<Place> Fishing Report & Conditions" pattern, and descriptions and H1s keep the go-or-wait read.

2026-12-23: Sabine, Matagorda, Aransas, Corpus, Baffin, and Lower Laguna Madre have `/water/<id>` landings. They are not Saturday-letter desks. The sitemap lists each base `/water/<id>` once, hourly, priority 0.8, with no `?date`, `?activity`, or dated `/morning` variant. Those six titles are `<Place> fishing report: tide & wind`, absolute, under 60 characters. Galveston keeps `Galveston Fishing Report & Conditions | On This Water`. `public/llms.txt` still lists the letter waters only.

2026-12-26: When Search Console shows a non-desk water drawing fragmented /?area= demand with existing NOAA stations, promote it to WATER_PAGES directly rather than widening /water/[id] or sitemap.ts.

2026-12-28: Key West and Biscayne Bay follow that same WATER_PAGES promotion. Keep the NOAA station already on the area when datagetter returns hourly predictions. A closer subordinate with hilo-only predictions is not a live gauge.

## 30. The shop is one footer line (2026-12-08)

2026-12-08: The shop appears only as one footer line, never in titles, H1s, the FAQ, JSON-LD, water cards, card images or the header.

2026-12-10: Area-view meta descriptions name tides in the searcher's words and say 'modeled' where there is no NOAA gauge (13 of 43 waters).

## 31. The fallback face has to exist (2026-12-14)

next/font's Geist fallback is `local(Arial)` and Newsreader's is `local(Times New Roman)`, with size-adjust on those faces. This Linux Chrome has neither face, and Android does not ship Arial, so the adjust never applied. The page drew an unadjusted fallback, then Geist, and lines and chips reflowed. One size-adjust cannot match Geist capitals and lowercase. The faces that ship are `OTW Sans Fallback`: U+0000–0040 and U+005B–10FFFF at 104%, A–Z at 95%, `local("Arial"), local("Liberation Sans")`, with next/font's ascent and descent. `OTW Mono Fallback` keeps next/font's mono ratios on `local("Arial"), local("Liberation Sans")`. `OTW Serif Fallback` keeps the Newsreader ratios on `local("Times New Roman"), local("Liberation Serif")`. Tune those percentages against the live chip row at 1440, not a replica: 108% on the lowercase range made Boca Grande leave its row, and 90% on capitals put SOUTH CAROLINA on the wrong row.

`/?area=galveston` at 1440 was a second shift. `FilterBar` called `useSearchParams()`, which suspends the client subtree. The desktop bar is `hidden md:block` (theater chips, area chips, method chips, about 140px) and the `<Suspense>` around it had no fallback, so the bar was absent from the first HTML and appeared above the briefing after load. Pass the query string in from the server page. `usePathname` does not suspend.

`/book` flashed "Name your book" for a returning visitor. `if (!ready || !book.handle || !unlocked) return <OpenBook />` mounts the form while `ready` is still false. `OpenBook` also called `useBook()` itself, so a second store starts unread and flashes the form again. While the store is loading, render a placeholder the size of the screen that is about to show. A blocking script reads `otw-book-v1` and sets `data-otw-book` before those shells paint: `saved` keeps the book chrome, `new` keeps a form-sized card with the words unpainted, `locked` keeps the lock card. Mount `OpenBook` only once `ready` is true and there is no handle or the book is still locked, and pass `book`, `openBook`, and `unlock` in. Do not give `OpenBook` its own `useBook()`.

**Rule.** Do not render `OpenBook` while `ready` is false. Do not call `useSearchParams` in a bar that has to be in the first HTML. Do not leave the size-adjust fallback on a `local()` face this browser does not have.

## 33. Weekly upkeep, 2026-12-20

The HTML letter already linked each desk to `/morning/<desk>`. `/api/letter` still emitted `https://onthiswater.com/?area=<desk>&theater=<coast>` from `letterDeskFields`. A bot that posts the JSON href sends Google the query string. Check the API field, not only the rendered letter. Season chips and the Texas long-record bays had the same query href. The long-record default was `bayLink = "home"`.

A redirect that still lands on 200 is not a dead link, but a moved official page should be rewritten to the URL that answered 200. NOAA red snapper, Bahamas fishing, and Palm Beach parks had moved. The public My Maps links used `/maps/d/u/0/edit`, which redirects to the viewer.

On `/join`, the coast checkbox label is `All Texas` until some waters are off, then it becomes `1 of 7`. A screen reader then loses the coast name. Keep `aria-label="All Texas"` on that checkbox.

`npm audit fix` patched `cross-spawn`, `minimatch`, `semver`, and `typescript-eslint` with no `package.json` change. PR #94 later landed `next` and `eslint-config-next` 16.5.3 on main, and this branch took that bump in the merge. Do not run `npm audit fix --force`. The leftover high finding is `@vercel/blob` 2.9.0, and the only fix offered is 3.0.0.

A local production server logs one 404 for `/_vercel/insights/script.js`. That file is not on this machine. It is not a missing site asset.

Lychee checks a repeated URL once. The later copies are `Error (cached)` with no status code. On 2026-12-20 the Actions runner got `Connection refused` from `tpwd.texas.gov`. The first copy was a warning. The cached copies failed the job. `scripts/lychee-gate.mjs` now treats a cached error as a warning when the same URL already warned as a network error. A cached 404 still fails. Do not add `tpwd.texas.gov` to `exclude` for this.

`vercel.json` skips a preview when the tip commit changes only markdown. Put the lessons commit before the last code commit, or the preview stays on the previous deploy.

## 32. Pin both Next packages past the December 2026 security release (2026-12-17)

Next.js 16.5.2 (2026-12-15) is the security release. Advisories affect `>= 16.0.0` and `<= 16.5.1`, including high GHSA-4f2j-f7g9-g3gf, GHSA-rq6j-fh97-5944, GHSA-88fg-wmqf-r2vf, GHSA-8887-pcm3-cj28, and GHSA-7v27-pfr2-q832. `next` and `eslint-config-next` are exact pins, so `npm audit fix` leaves them where they are (section 7). Bump both pins together. 16.5.3 is the current patch on that line and adds no security note past 16.5.2.

**Rule.** Both pins move together, and both stay above 16.5.1. Do not use `npm audit fix --force`.

2026-12-20: Expired `/?date=` homepage queries 308-redirect in `proxy.ts` to the live undated view; `/morning/<desk>/<past>` remains the historical archive.

2026-12-20: The undated `/?area=hilton-head` document title is exactly `Hilton Head tides today — wind, go or wait — On This Water`. Set it absolute so the layout suffix is not added again. Dated Hilton Head area titles, `/morning/hilton-head`, and `/water/hilton-head` keep their existing titles.

2026-12-21: `JoinStrip` `place` was unused. `scripts/test-join-ref.ts` grepped `desk-${area.id}` on the briefing strip and `place="newsletter"` on the letter. Dropping that prop fails CI until those greps name the new call.

2026-12-23: Before adding a data fetch, check whether the page already fetches the number searchers want and just hides it.

2026-12-23: A NOAA `/water` miss is not a stored hour. Retry CO-OPS and do not cache a modeled tide for a station that has a gauge.

2026-12-23: Store a NOAA hour when the temp station answered with no reading, and when the gauge answered that it has no predictions. Do not store a failed temp read.

## 34. Last-good tide cache is a lookup (2026-12-28)

PR #114 stored last-good NOAA predictions in `unstable_cache`. The callback read an in-process Map and threw `no last good NOAA predictions` when that Map was empty. A miss on read was caught, but after 8 hours Next revalidated the stale entry on an instance with nothing staged and logged `revalidating cache with key`. That started 2026-12-26 13:34 UTC (7:34am CST) on `/`, `/compare`, and `/morning/[area]/[date]`. Pages still returned 200.

**Rule.** Keep last-good in the Blob snapshot store, keyed by station and UTC day. A miss returns null. Read with `head` then `fetch` of the returned url and `next.revalidate`; `@vercel/blob` `get()` cannot set Next cache, and `/water` `fetchCache = "force-cache"` would freeze that GET. Write only after a live NOAA read succeeds, and skip the put when that slot was saved less than 6 hours ago. Do not throw from a cached callback to mean empty, and do not rebuild `unstable_cache` keys from internals. A live NOAA miss still logs once through `logTideMiss`. Keep `TIDE_PREDICTION_REVALIDATE_S` at 8 hours.
