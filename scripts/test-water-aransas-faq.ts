import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { WaterFaq } from "../components/water-faq.tsx";
import { faqJsonLd } from "../lib/seo.ts";
import { waterPageFaq } from "../lib/water-faq.ts";

const faq = waterPageFaq("aransas");
assert.ok(faq);
assert.ok(faq.length >= 3 && faq.length <= 4, String(faq.length));
assert.equal(faq.some((item) => item.question === "Is there an Aransas Bay fishing report for this weekend?"), true);
assert.equal(faq.some((item) => item.question === "What are the tide and wind at Rockport today?"), true);
assert.equal(faq.some((item) => item.question === "How often does this page update?"), true);
const html = renderToStaticMarkup(createElement(WaterFaq, { items: faq }));
const ld = faqJsonLd(faq);
assert.equal(ld["@type"], "FAQPage");
assert.equal(ld.mainEntity.length, faq.length);
for (const [index, item] of faq.entries()) {
  assert.equal(html.includes(item.question), true, item.question);
  assert.equal(html.includes(item.answer), true, item.answer);
  assert.equal(ld.mainEntity[index]?.name, item.question);
  assert.equal(ld.mainEntity[index]?.acceptedAnswer.text, item.answer);
  assert.equal(item.answer.startsWith("No"), false, item.answer);
}
assert.doesNotMatch(html, /Rollover/);
assert.doesNotMatch(JSON.stringify(ld), /Rollover/);
assert.match(readFileSync(new URL("../app/(public)/water/[id]/page.tsx", import.meta.url), "utf8"), /waterPageFaq\(page\.id\)/);
console.log("test-water-aransas-faq: visible FAQ matches FAQPage JSON-LD");
