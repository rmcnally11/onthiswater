export type WaterFaqItem = { question: string; answer: string };

/**
 * Visible questions for Texas /water pages. The JSON-LD uses this same list.
 */
const TEXAS_WATER_FAQ: Record<string, WaterFaqItem[]> = {
  aransas: [
    {
      question: "Is there an Aransas Bay fishing report for this weekend?",
      answer:
        "Yes. This page reads Aransas Bay through the day: tide stage, wind speed and direction, water temperature when the NOAA gauge is reporting, and a go-or-wait call, each with the time it was read. Check it the morning you go. It shows conditions, not whether fish are biting.",
    },
    {
      question: "What are the tide and wind at Rockport today?",
      answer:
        "The current tide stage and wind for Aransas Bay off Rockport are at the top of this page, with the time of the read. Speckled trout anglers can use the same read to plan a wade or a drift.",
    },
    {
      question: "How often does this page update?",
      answer:
        "Through the day. The As of time shows when the latest read was taken. If the NOAA gauge misses, the water temperature line shows the last good reading and its time.",
    },
  ],
  matagorda: [
    {
      question: "Matagorda Bay fishing report this weekend",
      answer:
        "The Matagorda Bay fishing report this weekend is the tide stage, wind, and go-or-wait read on this page, with the water temperature when the NOAA gauge has it and the As of time. The page updates through the day. This is a condition read, not a bite report.",
    },
    {
      question: "What does this page show on Matagorda Bay today?",
      answer:
        "This page shows the tide stage today, the wind, and the go-or-wait read for Matagorda Bay. It also shows the water temperature when the NOAA gauge has it, and the As of time.",
    },
    {
      question: "When does this Matagorda Bay page update?",
      answer:
        "This page updates through the day. It keeps the latest tide stage, wind, go-or-wait read, water temperature when the NOAA gauge has it, and As of time for Matagorda Bay.",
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
