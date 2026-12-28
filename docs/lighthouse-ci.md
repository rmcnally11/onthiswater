# Lighthouse CI

Mobile performance check for pull requests and `workflow_dispatch`. Free and open source: [`@lhci/cli`](https://github.com/GoogleChrome/lighthouse-ci) on GitHub-hosted runners. No paid Lighthouse service and no new secrets.

## What runs

The workflow [`.github/workflows/lighthouse.yml`](../.github/workflows/lighthouse.yml) builds the site, serves it with `next start` on `127.0.0.1:43217`, and runs Lighthouse with the mobile form factor, 5 runs per URL, median. The job installs `@lhci/cli@0.18.0` for that run only, so the app lockfile stays unchanged.

There is no `/tide-charts` route. The covered URLs are the pages that actually draw tide charts, plus home:

| Path | Why |
| --- | --- |
| `/` | Home |
| `/newsletter` | Field Letter, one tide chart per desk |
| `/?area=galveston` | Area brief with the interactive tide chart |
| `/water/galveston` | Water landing with the tide chart on the card |

The job records performance score, LCP, CLS, and TBT.

Vercel preview URLs are not used. Branch aliases truncate, `vercel.json` skips a preview when the tip commit is markdown-only, and `workflow_dispatch` has no preview. Local `next start` is the same host for every run, so the TBT baseline stays comparable.

## Where to see results

- The Actions job summary on the Lighthouse check
- The `lighthouse-mobile` artifact (HTML/JSON reports plus `lighthouse-results/summary.md`)
- Temporary public report links, when the upload step succeeds

## Baseline and the TBT gate

[`lighthouse/baseline.json`](../lighthouse/baseline.json) stores current `main` median mobile TBT per covered URL, measured by this workflow. Do not type numbers into that file.

`scripts/lighthouse-report.mjs` prints the percentage change in TBT against that baseline. Default mode is `warn`: a miss stays green so unrelated PRs are not blocked.

The upcoming tide-charts work needs a drop in mobile TBT on the tide-charts URLs (`/newsletter`, `/?area=galveston`, `/water/galveston`). A pass needs both a 25% drop and an absolute drop of at least 50 ms versus the baseline. Home is reported and is not part of that bar.

Any URL whose baseline TBT is under 100 ms is reported only and is never hard-gated. Same-code runs have swung by tens of milliseconds on those small numbers, so a percent-only bar is not stable there.

In hard mode a regression guard also fails the job if median TBT rises by more than `max(25%, 50 ms)` versus the baseline, on any URL whose baseline is at least 100 ms.

After this sampling change lands, re-measure `lighthouse/baseline.json` with 5 runs (`workflow_dispatch` on `main`). The committed file is still the 3-run median.

### Flip to a hard TBT gate

On the tide-charts PR only:

1. In [`.github/workflows/lighthouse.yml`](../.github/workflows/lighthouse.yml), set `LIGHTHOUSE_TBT_GATE: hard`.
2. Leave the baseline file as the last measured `main` numbers.
3. The job fails if any tide-charts URL with baseline TBT of at least 100 ms has not dropped median TBT by both 25% and 50 ms, or if median TBT on a URL with baseline at least 100 ms rises by more than `max(25%, 50 ms)`.

Set it back to `warn` after that PR if later work should not be blocked.

## Update the baseline

After a change lands on `main`, or when the recorded numbers are stale:

1. Open Actions → Lighthouse → Run workflow on `main` (or re-run the merged commit).
2. Download the `lighthouse-mobile` artifact, or read `lighthouse-results/metrics.json` from that run.
3. Replace `lighthouse/baseline.json` with those medians. Keep `status` as `measured`, and record the commit SHA and the Actions run URL.
4. Or, from a checkout that already has `.lighthouseci/` reports from that run: `node scripts/lighthouse-report.mjs --write-baseline`.

`node scripts/lighthouse-report.mjs --self-test` checks the warn/hard gate without Chrome.
