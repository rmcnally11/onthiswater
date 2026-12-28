const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");

const catalog = JSON.parse(readFileSync(resolve(__dirname, "lighthouse/urls.json"), "utf8"));
const origin = process.env.LIGHTHOUSE_ORIGIN || catalog.origin;

module.exports = {
  ci: {
    collect: {
      url: catalog.urls.map((entry) => new URL(entry.path, origin).href),
      numberOfRuns: catalog.runs,
      settings: {
        formFactor: "mobile",
        screenEmulation: {
          mobile: true,
          width: 412,
          height: 823,
          deviceScaleFactor: 1.75,
          disabled: false,
        },
        throttlingMethod: "simulate",
        onlyCategories: ["performance"],
        chromeFlags: "--no-sandbox --disable-dev-shm-usage --disable-gpu",
      },
    },
    upload: {
      target: "temporary-public-storage",
    },
  },
};
