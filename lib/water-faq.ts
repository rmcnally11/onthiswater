export type WaterFaqItem = { question: string; answer: string };

/**
 * Visible questions for Texas letter waters. The JSON-LD uses this same list.
 * Galveston is the only Texas /water page. Matagorda, Rockport, and Port
 * O'Connor are morning areas, not letter waters.
 */
const TEXAS_WATER_FAQ: Record<string, WaterFaqItem[]> = {
  galveston: [
    {
      question: "What does this page read?",
      answer:
        "Wind, tide, sky, and the moon on Galveston Bay. The wind often moves more water than the tide table. That is a condition read, not a bite.",
    },
    {
      question: "Galveston Bay tide and wind today?",
      answer:
        "A live NOAA tide on Galveston Bay, set next to the wind. The page shows the tide curve, the stage, and the next high and low.",
    },
    {
      question: "When does this page update?",
      answer: "About every five minutes. It keeps the latest read of this morning on the bay.",
    },
    {
      question: "Where to fish Galveston this weekend?",
      answer:
        "For the weekend, this page gives the live wind, tide, and go or wait read for Galveston, updated each morning. On Saturday and Sunday the morning read is on this page, and the Saturday Field Letter is the Saturday note. The page reads conditions, not spots.",
    },
  ],
};

export function waterPageFaq(id: string): WaterFaqItem[] | null {
  return TEXAS_WATER_FAQ[id] ?? null;
}
