export type WaterFaqItem = { question: string; answer: string };

/**
 * Visible questions for Texas /water pages. The JSON-LD uses this same list.
 */
const TEXAS_WATER_FAQ: Record<string, WaterFaqItem[]> = {
  aransas: [
    {
      question: "Aransas Bay fishing report this weekend?",
      answer:
        "This weekend the Aransas Bay fishing report on this page is the tide stage today, the wind, the water temperature when the NOAA gauge has it, the go or wait read, and the As of time. The page updates through the day. That read is conditions on Aransas Bay, not a bite report.",
    },
    {
      question: "Rockport trout tide and wind today?",
      answer:
        "The Rockport tide and wind today are on this page, with the tide stage, the go or wait read, and the As of time for Aransas Bay. Speckled trout conditions here means that tide and wind read, not a bite report. The page updates through the day.",
    },
    {
      question: "What does this Aransas Bay page read?",
      answer:
        "This page reads the tide stage, the wind, the water temperature when the NOAA gauge has it, and the go or wait read for Aransas Bay. The As of time is on the page. It is a condition read, not a bite report.",
    },
    {
      question: "When does this Aransas Bay page update?",
      answer:
        "This page updates through the day. Each read keeps the current tide stage, wind, water temperature when the NOAA gauge has it, go or wait read, and As of time for Aransas Bay.",
    },
  ],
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
        "For the weekend, this page gives the live wind, tide, and go or wait read for Galveston, updated each morning, Saturday and Sunday included. The Saturday Field Letter brings the same read to your inbox. The page reads conditions, not spots.",
    },
  ],
};

export function waterPageFaq(id: string): WaterFaqItem[] | null {
  return TEXAS_WATER_FAQ[id] ?? null;
}
