import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";
import fs from "fs";
import path from "path";

export default async function runLighthouse(url, config = {}) {
  const chrome = await launch({ chromeFlags: ["--headless"] });

  // Default options
  const defaultOptions = {
    port: chrome.port,
    output: ["json", "html"],
    logLevel: "info",
    throttlingMethod: "provided",
    formFactor: "desktop",
    screenEmulation: {
      disabled: false,
      width: 1350,
      height: 940,
      deviceScaleFactor: 1,
      mobile: false
    },
    emulatedUserAgent: "desktop"
  };

  // Merge user config
  const options = { ...defaultOptions, ...config };

  try {
    const runnerResult = await lighthouse(url, options);

    const [jsonString, htmlString] = runnerResult.report;
    const jsonResult = JSON.parse(jsonString);

    const outDir = path.resolve("tmp");
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const htmlPath = path.join(outDir, "lighthouse-report.html");
    fs.writeFileSync(htmlPath, htmlString, "utf-8");

    await chrome.kill();
    return { json: jsonResult, htmlPath };
  } catch (err) {
    await chrome.kill();
    throw err;
  }
}

// Run from CLI
if (process.argv[2]) {
  const url = process.argv[2];
  const config = process.argv[3] ? JSON.parse(process.argv[3]) : {};
  
  runLighthouse(url, config)
    .then(result => {
      console.log(
        JSON.stringify({
          ...result.json,
          htmlReport: result.htmlPath,
        })
      );
    })
    .catch(err => {
      console.error("❌ Error running Lighthouse:", err);
      process.exit(1);
    });
}
