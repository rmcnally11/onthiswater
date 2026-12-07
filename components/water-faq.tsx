import type { WaterFaqItem } from "@/lib/water-faq";

export function WaterFaq({ items }: { items: WaterFaqItem[] }) {
  return (
    <section aria-labelledby="water-faq-title" className="border-t border-[color:var(--line)] pt-8">
      <p className="kicker text-[color:var(--copper)]">On this page</p>
      <h2 id="water-faq-title" className="mt-3 font-heading text-2xl text-[color:var(--cream)]">
        Questions
      </h2>
      <dl className="mt-6 space-y-6">
        {items.map((item) => (
          <div key={item.question}>
            <dt className="font-heading text-xl text-[color:var(--cream)]">{item.question}</dt>
            <dd className="mt-2 max-w-2xl text-sm leading-relaxed text-[color:var(--cream)]">
              {item.answer}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
