"use client";

import { useState, useSyncExternalStore } from "react";
import { AREAS, areasInTheater, waterChipLabel } from "@/lib/data/areas";
import { THEATER_IDS, THEATER_META } from "@/lib/data/theaters";
import { CADENCE_META, letterDeskForArea, type Cadence } from "@/lib/coasts";
import type { TheaterId } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { subscribePayload } from "@/lib/join-ref";
import { captureBrowserLanding, signupAttributionFields, type SignupAttribution } from "@/lib/signup-attribution";

let cachedLanding = "{}";

function emptySubscribe() {
  return () => {};
}

function landingSnapshot() {
  const next = JSON.stringify(captureBrowserLanding());
  if (next === cachedLanding) return cachedLanding;
  cachedLanding = next;
  return cachedLanding;
}

function landingServerSnapshot() {
  return "{}";
}

function formText(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

/** Hidden fields carry the landing. sessionStorage fills anything still blank. */
function carriedAttribution(data: FormData): SignupAttribution {
  const fromForm = signupAttributionFields({
    signup_path: formText(data, "signup_path"),
    utm_source: formText(data, "utm_source"),
    utm_medium: formText(data, "utm_medium"),
    utm_campaign: formText(data, "utm_campaign"),
  });
  const stored = captureBrowserLanding();
  return signupAttributionFields({
    signup_path: fromForm.signup_path || stored.signup_path,
    utm_source: fromForm.utm_source || stored.utm_source,
    utm_medium: fromForm.utm_medium || stored.utm_medium,
    utm_campaign: fromForm.utm_campaign || stored.utm_campaign,
  });
}

export function MorningMail({
  defaultDesk,
  defaultDesks,
  compact = false,
  join = false,
  source = "Brief",
  entry = "",
}: {
  defaultDesk?: string;
  defaultDesks?: string[];
  compact?: boolean;
  join?: boolean;
  source?: "Brief" | "Letter" | "Morning";
  entry?: string;
}) {
  const homeDesk = letterDeskForArea(defaultDesk) ?? "galveston";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [zip, setZip] = useState("");
  const [desks, setDesks] = useState<string[]>(defaultDesks?.length ? defaultDesks : [homeDesk]);
  const [cadence, setCadence] = useState<Cadence[]>(["daily", "weekly", "calendar", "seasonal"]);
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [note, setNote] = useState<string | null>(null);
  const landing = JSON.parse(
    useSyncExternalStore(emptySubscribe, landingSnapshot, landingServerSnapshot),
  ) as SignupAttribution;

  function toggleDesk(id: string) {
    setDesks((cur) => (cur.includes(id) ? cur.filter((d) => d !== id) : [...cur, id]));
  }

  function toggleTheater(theater: TheaterId) {
    const ids = areasInTheater(theater).map((a) => a.id);
    setDesks((cur) => {
      const allOn = ids.every((id) => cur.includes(id));
      return allOn ? cur.filter((id) => !ids.includes(id)) : [...new Set([...cur, ...ids])];
    });
  }

  function toggleCadence(id: Cadence) {
    setCadence((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id]));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setNote(null);
    const data = new FormData(e.currentTarget);
    const carried = carriedAttribution(data);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          subscribePayload({
            name,
            email,
            zip,
            desks,
            cadence,
            source,
            ref: entry,
            signup_path: carried.signup_path,
            utm_source: carried.utm_source,
            utm_medium: carried.utm_medium,
            utm_campaign: carried.utm_campaign,
          }),
        ),
      });
      const json = (await res.json()) as { error?: string; note?: string };
      if (!res.ok) {
        setStatus("err");
        setNote(json.error ?? "Could not subscribe.");
        return;
      }
      setStatus("ok");
      setNote(json.note ?? "You are on the list for the water you picked.");
      setName("");
      setEmail("");
      setZip("");
      if (join) {
        window.location.replace(`/join/thanks${window.location.search}`);
      }
    } catch {
      setStatus("err");
      setNote("The list did not answer.");
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className={
        compact
          ? "rounded-2xl border border-[color:var(--line)] bg-[color:var(--panel)] p-4"
          : "rounded-3xl border border-[color:var(--line)] bg-[color:var(--panel)] p-5"
      }
    >
      <input type="hidden" name="signup_path" value={landing.signup_path ?? ""} />
      <input type="hidden" name="utm_source" value={landing.utm_source ?? ""} />
      <input type="hidden" name="utm_medium" value={landing.utm_medium ?? ""} />
      <input type="hidden" name="utm_campaign" value={landing.utm_campaign ?? ""} />
      <p className="text-[11px] uppercase tracking-[0.18em] text-[color:var(--copper)]">The list</p>
      <h2 className={`mt-1 font-heading text-[color:var(--cream)] ${compact ? "text-xl" : "text-2xl"}`}>
        {join ? "Who you are, and which water" : "Get the water you fish"}
      </h2>
      <p className="mt-2 text-sm text-[color:var(--cream)]/65">
        {join
          ? "Texas water is selected. Take the whole coast, or only the bays you fish. Florida is not just Islamorada — you can leave Key Largo, Flamingo, Jupiter, or the rest on. Each water you leave on gets its own 5am line."
          : "Name and home ZIP first, then the water you actually fish. Take a whole coast or only the subsections. A Texas-only list does not get Andros or Seychelles."}
      </p>
      <div className={`mt-4 grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div className="space-y-2">
          <Label htmlFor="join-name" className="text-[color:var(--cream)]/70">
            Name you go by
          </Label>
          <Input
            id="join-name"
            name="name"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="First last"
            className="h-10 border-[color:var(--line)] bg-[color:var(--ink)] text-[color:var(--cream)]"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="join-zip" className="text-[color:var(--cream)]/70">
            Home ZIP or postal code
          </Label>
          <Input
            id="join-zip"
            name="postal-code"
            autoComplete="postal-code"
            required
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            placeholder="ZIP or postal"
            className="h-10 border-[color:var(--line)] bg-[color:var(--ink)] text-[color:var(--cream)]"
          />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Label htmlFor="join-email" className="text-[color:var(--cream)]/70">
          Email the brief should reach
        </Label>
        <Input
          id="join-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@boat.com"
          className="h-10 border-[color:var(--line)] bg-[color:var(--ink)] text-[color:var(--cream)]"
        />
      </div>
      <fieldset className="mt-5">
        <legend className="text-xs uppercase tracking-[0.14em] text-[color:var(--cream)]/75">
          Water you want mail for
        </legend>
        <p className="mt-1 text-xs text-[color:var(--cream)]/75">
          Take a whole coast, or only the subsections. Each water you leave on gets its own 5am
          brief and Sunday calendar. Saturday’s letter follows the coasts you touched.
        </p>
        <div className="mt-3 space-y-3">
          {THEATER_IDS.map((theater) => {
            const meta = THEATER_META.find((t) => t.id === theater);
            const waters = AREAS.filter((a) => a.theater === theater);
            const selected = waters.filter((a) => desks.includes(a.id)).length;
            const allOn = selected === waters.length && waters.length > 0;
            return (
              <div
                key={theater}
                className="rounded-2xl border border-[color:var(--line)] bg-[color:var(--ink)]/40 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-[color:var(--cream)]">{meta?.label}</p>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[color:var(--cream)]/75">
                    <input
                      type="checkbox"
                      className="size-3.5 accent-[color:var(--copper)]"
                      checked={allOn}
                      onChange={() => toggleTheater(theater)}
                      aria-label={`All ${meta?.label ?? theater}`}
                    />
                    {allOn ? `All ${meta?.label}` : selected ? `${selected} of ${waters.length}` : `All ${meta?.label}`}
                  </label>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {waters.map((a) => {
                    const on = desks.includes(a.id);
                    return (
                      <label
                        key={a.id}
                        className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs ${
                          on
                            ? "border-[color:var(--copper)] bg-[color:var(--copper)]/15 text-[color:var(--cream)]"
                            : "border-[color:var(--line)] text-[color:var(--cream)]/75"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={on}
                          onChange={() => toggleDesk(a.id)}
                        />
                        {waterChipLabel(a)}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="text-xs uppercase tracking-[0.14em] text-[color:var(--cream)]/75">
          What you want in the inbox
        </legend>
        <p className="mt-1 text-xs text-[color:var(--cream)]/75">
          All four stay on unless you turn one off. Each is a different letter, not a louder copy of the same one.
        </p>
        <div className="mt-3 space-y-2">
          {CADENCE_META.map((c) => {
            const on = cadence.includes(c.id);
            return (
              <label
                key={c.id}
                className={`flex cursor-pointer gap-3 rounded-2xl border px-3 py-3 ${
                  on
                    ? "border-[color:var(--sea)] bg-[color:var(--sea)]/10"
                    : "border-[color:var(--line)]"
                }`}
              >
                <input
                  type="checkbox"
                  className="mt-1 size-4 shrink-0 accent-[color:var(--sea)]"
                  checked={on}
                  onChange={() => toggleCadence(c.id)}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-[color:var(--cream)]">{c.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[color:var(--cream)]/75">
                    {c.blurb}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <Button
        type="submit"
        disabled={status === "loading" || desks.length === 0 || cadence.length === 0}
        className="mt-5 grid h-11 bg-[color:var(--copper-deep)] px-5 text-white hover:bg-[color:var(--copper-deep-hover)]"
      >
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          Join the list
        </span>
        <span className="invisible col-start-1 row-start-1" aria-hidden>
          Saving…
        </span>
        <span className="col-start-1 row-start-1">{status === "loading" ? "Saving…" : "Join the list"}</span>
      </Button>
      <p
        className={`mt-3 min-h-10 text-sm ${status === "err" ? "text-[color:var(--copper)]" : "text-[color:var(--cream)]/70"}`}
        role="status"
      >
        {note ?? ""}
      </p>
    </form>
  );
}
