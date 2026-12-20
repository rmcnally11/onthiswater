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
        "No. This page does not name a place or a spot. It reads the conditions on Galveston Bay for the morning: wind, tide, sky, and the moon. That is a condition read, not a bite.",
    },
  ],
};

export function waterPageFaq(id: string): WaterFaqItem[] | null {
  return TEXAS_WATER_FAQ[id] ?? null;
}
