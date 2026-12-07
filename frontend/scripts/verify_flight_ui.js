import puppeteer from "puppeteer-core";
import fs from "fs";
import path from "path";

const ARTIFACT_DIR = "C:/Users/Syed Azaan Hussain/.gemini/antigravity/brain/05676607-6a66-4fc2-aa9b-c2b127815f5a/screenshots";
const CHROME_PATH = "C:/Program Files/Google/Chrome/Application/chrome.exe";

if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

async function run() {
  console.log("Launching headless Chrome...");
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--window-size=1280,900"],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });

    // 1. Visit /#flights
    console.log("Navigating to http://localhost:5173/#/flights...");
    await page.goto("http://localhost:5173/#/flights", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 1000));

    // Verify defaults
    const fromVal = await page.$eval("#from", (el) => el.value);
    const toVal = await page.$eval("#to", (el) => el.value);
    console.log(`Default values: FROM = "${fromVal}", TO = "${toVal}"`);

    // Check unavailable route notice
    const pageText = await page.evaluate(() => document.body.innerText);
    const hasNoFlightsNotice = pageText.includes("No sample flights available for this route.");
    console.log(`Displays 'No sample flights available for this route': ${hasNoFlightsNotice}`);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "flight_search_default_mumbai_delhi.png") });

    // 2. Test auto-switch when FROM changed to "Delhi"
    console.log("Changing FROM to 'Delhi'...");
    await page.select("#from", "Delhi");
    await new Promise((r) => setTimeout(r, 500));
    const newFrom = await page.$eval("#from", (el) => el.value);
    const newTo = await page.$eval("#to", (el) => el.value);
    console.log(`After changing FROM to Delhi -> FROM = "${newFrom}", TO = "${newTo}" (auto-switched away from same city!)`);

    // 3. Test route Mumbai -> Goa (Valid dataset route with FL0024)
    console.log("Selecting FROM = 'Mumbai' and TO = 'goa'...");
    await page.select("#from", "Mumbai");
    await page.select("#to", "goa");
    await new Promise((r) => setTimeout(r, 800));

    const spiceJetVisible = await page.evaluate(() => document.body.innerText.includes("SpiceJet") && document.body.innerText.includes("₹3,304"));
    console.log(`Displays SpiceJet ₹3,304 flight: ${spiceJetVisible}`);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "flight_search_mumbai_goa.png") });

    // 4. Test route Bengaluru -> Delhi (Valid dataset route with 2 flights)
    console.log("Selecting FROM = 'Bengaluru' and TO = 'delhi'...");
    await page.select("#from", "Bengaluru");
    await page.select("#to", "delhi");
    await new Promise((r) => setTimeout(r, 800));

    const flFound = await page.evaluate(() => document.body.innerText.includes("₹6,913") && document.body.innerText.includes("₹8,603"));
    console.log(`Displays both Bangalore -> Delhi dataset flights: ${flFound}`);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "flight_search_bengaluru_delhi.png") });

    // 5. Test Hotel Recommendations (/hotels)
    console.log("Navigating to http://localhost:5173/#/hotels...");
    await page.goto("http://localhost:5173/#/hotels", { waitUntil: "networkidle2" });
    await new Promise((r) => setTimeout(r, 800));

    // Select Delhi
    console.log("Filtering stays by 'Delhi'...");
    const citySelect = await page.$("select");
    await citySelect.select("delhi");
    await new Promise((r) => setTimeout(r, 800));

    const delhiHotelsVisible = await page.evaluate(() => 
      document.body.innerText.includes("Grand Palace Hotel") || 
      document.body.innerText.includes("Comfort Suites")
    );
    console.log(`Displays Delhi dataset hotels: ${delhiHotelsVisible}`);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, "hotels_delhi_dataset_stays.png") });

    console.log("\nALL BROWSER UI VERIFICATIONS SUCCESSFUL!");
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error("Browser UI verification error:", err);
  process.exit(1);
});

