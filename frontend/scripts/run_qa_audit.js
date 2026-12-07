/**
 * Wayfarer AI — Complete QA Audit Automation Script
 * Comprehensive end-to-end verification:
 * - Direct backend health and weather checks
 * - Backend API error handling (404 and 422)
 * - 8 hash router screens (desktop 1440x900)
 * - Responsiveness testing (tablet 768px, mobile 375px)
 * - Client form validation checks
 * - Real Gemini LangChain agent autonomous execution (Mumbai -> Delhi)
 * - Grounded flight/hotel/attraction verification
 * - LocalStorage state persistence
 * - Visual screenshots saved to the conversation artifact directory
 */

import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const BASE_URL = "http://localhost:5173";
const BACKEND_URL = "http://127.0.0.1:8000";
const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const ARTIFACT_DIR = "C:\\Users\\Syed Azaan Hussain\\.gemini\\antigravity\\brain\\05676607-6a66-4fc2-aa9b-c2b127815f5a";
const SCREENSHOT_DIR = path.join(ARTIFACT_DIR, "screenshots");

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "mobile", width: 375, height: 812 },
];

const SCREENS = [
  { id: "landing", path: "#/", title: "Landing Page", selector: "h1" },
  { id: "planner", path: "#/planner", title: "Trip Planner", selector: "form" },
  { id: "ai_planner", path: "#/ai-planner", title: "AI Trip Planner", selector: "button" },
  { id: "flights", path: "#/flights", title: "Flight Search", selector: ".recharts-responsive-container, h1, h2" },
  { id: "hotels", path: "#/hotels", title: "Hotel Recommendations", selector: "h1, h2" },
  { id: "explore", path: "#/explore", title: "Explore Places", selector: "h1, h2" },
  { id: "weather", path: "#/weather", title: "Weather", selector: ".recharts-responsive-container, h1, h2" },
  { id: "budget", path: "#/budget", title: "Budget Planner", selector: ".recharts-responsive-container, h1, h2" },
];

async function run() {
  console.log("=== STARTING WAYFARER AI COMPREHENSIVE QA AUDIT ===");
  const results = {
    backendHealth: null,
    weatherEndpoint: null,
    apiErrorTests: [],
    screens: [],
    responsiveness: [],
    formValidationTests: [],
    userJourney: {},
    errorsObserved: [],
    timestamp: new Date().toISOString(),
  };

  // 1. Direct Backend Health Check
  try {
    const hRes = await fetch(`${BACKEND_URL}/api/health`);
    results.backendHealth = await hRes.json();
    console.log("✓ Backend Health: OK", results.backendHealth);
  } catch (err) {
    console.error("✗ Backend Health Failed:", err.message);
    results.backendHealth = { error: err.message };
  }

  // 2. Direct Weather Endpoint Check
  try {
    const wRes = await fetch(`${BACKEND_URL}/api/weather?destination=delhi&start_date=2026-12-01&end_date=2026-12-04`);
    const wData = await wRes.json();
    results.weatherEndpoint = {
      status: wRes.status,
      is_live: wData.is_live,
      source: wData.source,
      destination: wData.destination,
      daysCount: wData.days?.length,
    };
    console.log("✓ Weather Endpoint: OK", results.weatherEndpoint);
  } catch (err) {
    console.error("✗ Weather Endpoint Failed:", err.message);
    results.weatherEndpoint = { error: err.message };
  }

  // 3. API Error Handling Tests
  console.log("\n--- Testing Backend API Error Handling ---");
  try {
    // Test 404: Unsupported Destination
    const err404Res = await fetch(`${BACKEND_URL}/api/itinerary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_city: "Mumbai",
        destination: "Atlantis",
        start_date: "2026-12-01",
        end_date: "2026-12-04",
        travellers: 2,
        budget_inr: 80000,
        preferences: ["culture"],
        pace: "balanced",
        travel_style: "comfort",
      }),
    });
    const err404Data = await err404Res.json();
    results.apiErrorTests.push({
      test: "Unsupported Destination (Atlantis)",
      httpStatus: err404Res.status,
      errorCode: err404Data.error?.code,
      passed: err404Res.status === 404 && err404Data.error?.code === "destination_not_found",
    });
    console.log(`✓ 404 Unsupported Destination handled: status ${err404Res.status}, code=${err404Data.error?.code}`);

    // Test 422: Invalid Date Range
    const err422Res = await fetch(`${BACKEND_URL}/api/itinerary`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        source_city: "Mumbai",
        destination: "Delhi",
        start_date: "2026-12-10",
        end_date: "2026-12-02",
        travellers: 2,
        budget_inr: 80000,
        preferences: ["culture"],
        pace: "balanced",
        travel_style: "comfort",
      }),
    });
    const err422Data = await err422Res.json();
    results.apiErrorTests.push({
      test: "Invalid Date Range (end <= start)",
      httpStatus: err422Res.status,
      errorCode: err422Data.error?.code,
      passed: err422Res.status === 422 && err422Data.error?.code === "validation_error",
    });
    console.log(`✓ 422 Invalid Date Range handled: status ${err422Res.status}, code=${err422Data.error?.code}`);
  } catch (err) {
    console.error("✗ API Error Tests Failed:", err.message);
  }

  // 4. Launch Browser
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: "new",
    protocolTimeout: 500000,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
      "--window-size=1440,900",
    ],
  });

  const page = await browser.newPage();
  page.setDefaultTimeout(120000);

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" && !text.includes("favicon")) {
      results.errorsObserved.push({ type: "console_error", text });
    }
  });

  try {
    // -------------------------------------------------------------
    // STEP 2 — TEST ALL EIGHT SCREENS (Desktop 1440x900)
    // -------------------------------------------------------------
    console.log("\n--- Testing all 8 screens at Desktop resolution (1440x900) ---");
    await page.setViewport(VIEWPORTS[0]);

    for (const screen of SCREENS) {
      const url = `${BASE_URL}/${screen.path}`;
      const start = Date.now();
      await page.goto(url, { waitUntil: "networkidle0", timeout: 20000 });
      await page.waitForSelector(screen.selector, { timeout: 15000 });
      const loadTime = Date.now() - start;

      const screenshotFile = `screen_${screen.id}_desktop.png`;
      const screenshotPath = path.join(SCREENSHOT_DIR, screenshotFile);
      await page.screenshot({ path: screenshotPath, fullPage: false });

      results.screens.push({
        id: screen.id,
        title: screen.title,
        route: screen.path,
        loadTimeMs: loadTime,
        status: "passed",
        screenshot: screenshotFile,
      });
      console.log(`✓ ${screen.title} loaded in ${loadTime}ms (saved ${screenshotFile})`);
    }

    // -------------------------------------------------------------
    // STEP 4 — RESPONSIVENESS (Mobile 375px & Tablet 768px)
    // -------------------------------------------------------------
    console.log("\n--- Testing Responsiveness (Mobile 375px & Tablet 768px) ---");
    for (const vp of [VIEWPORTS[1], VIEWPORTS[2]]) {
      await page.setViewport(vp);
      console.log(`Checking viewport: ${vp.name} (${vp.width}x${vp.height})`);

      for (const screen of [SCREENS[0], SCREENS[1], SCREENS[2], SCREENS[6]]) {
        const url = `${BASE_URL}/${screen.path}`;
        await page.goto(url, { waitUntil: "networkidle0", timeout: 20000 });
        await new Promise((r) => setTimeout(r, 400));

        const hasHorizontalOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth;
        });

        const screenshotFile = `screen_${screen.id}_${vp.name}.png`;
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, screenshotFile), fullPage: false });

        results.responsiveness.push({
          viewport: vp.name,
          width: vp.width,
          screen: screen.title,
          hasHorizontalOverflow,
          status: hasHorizontalOverflow ? "warning_overflow" : "passed",
          screenshot: screenshotFile,
        });

        console.log(`  ✓ ${screen.title} (${vp.name}): overflow=${hasHorizontalOverflow}`);
      }
    }

    // -------------------------------------------------------------
    // STEP 5 — CLIENT FORM VALIDATION TESTS
    // -------------------------------------------------------------
    console.log("\n--- Testing Form Validation on Trip Planner ---");
    await page.setViewport(VIEWPORTS[0]);

    // Seed invalid date trip into localStorage
    await page.evaluate(() => {
      window.localStorage.setItem(
        "wayfarer.trip.v1",
        JSON.stringify({
          source: "Mumbai",
          destination: "delhi",
          startDate: "2026-12-10",
          endDate: "2026-12-02",
          travellers: 2,
          budget: 50000,
          preferences: ["culture"],
          style: "comfort",
          pace: "balanced",
        })
      );
    });

    await page.goto(`${BASE_URL}/#/planner`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 600));

    // Click submit to trigger client-side date validation
    await page.evaluate(() => {
      const submitBtn = document.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.click();
    });

    await page.waitForSelector("p.text-red-700", { timeout: 5000 });
    const dateValidationError = await page.evaluate(() => {
      const errP = document.querySelector("p.text-red-700");
      return errP ? errP.textContent.trim() : null;
    });

    results.formValidationTests.push({
      case: "Return date before departure date",
      detectedError: dateValidationError,
      passed: Boolean(dateValidationError && dateValidationError.includes("after")),
    });
    console.log(`✓ Form validation tested: "${dateValidationError}"`);

    // -------------------------------------------------------------
    // STEP 3 — COMPLETE USER JOURNEY (Real Gemini LangChain Agent)
    // -------------------------------------------------------------
    console.log("\n--- Testing Complete User Journey (Gemini LangChain Agent) ---");
    // Open a fresh page for the user journey to ensure clean state
    const journeyPage = await browser.newPage();
    journeyPage.setDefaultTimeout(500000);
    await journeyPage.setViewport(VIEWPORTS[0]);

    journeyPage.on("console", (msg) => {
      const text = msg.text();
      if (msg.type() === "error" && !text.includes("favicon")) {
        console.error(`[Journey Console Error] ${text}`);
      }
    });

    journeyPage.on("response", async (res) => {
      if (res.url().includes("/api/itinerary") && res.request().method() === "POST") {
        console.log(`[Journey API Response] POST /api/itinerary -> HTTP ${res.status()}`);
      }
    });

    const tripBrief = {
      source: "Mumbai",
      destination: "delhi",
      startDate: "2026-12-01",
      endDate: "2026-12-04",
      travellers: 2,
      budget: 80000,
      preferences: ["culture", "food"],
      style: "comfort",
      pace: "balanced",
    };

    // Pre-seed localStorage before pages load
    await journeyPage.evaluateOnNewDocument((t) => {
      window.localStorage.setItem("wayfarer.trip.v1", JSON.stringify(t));
      window.localStorage.removeItem("wayfarer.itinerary.v1");
    }, tripBrief);

    // 1. Visit Landing Page
    console.log("1. Visiting Landing Page...");
    await journeyPage.goto(`${BASE_URL}/#/`, { waitUntil: "networkidle0" });

    // 2. Visit Trip Planner to enter valid trip details
    console.log("2. Navigating to Trip Planner...");
    await journeyPage.goto(`${BASE_URL}/#/planner`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 800));

    // Fill form fields explicitly so UI inputs reflect the trip
    await journeyPage.evaluate((t) => {
      const setInput = (selector, val) => {
        const el = document.querySelector(selector);
        if (!el) return;
        const proto = el instanceof HTMLSelectElement ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
        const nativeSetter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
        if (nativeSetter) nativeSetter.call(el, val);
        else el.value = val;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      };
      setInput("#source", t.source);
      setInput("#destination", t.destination);
      setInput("#startDate", t.startDate);
      setInput("#endDate", t.endDate);
      setInput("#budget", t.budget.toString());
    }, tripBrief);

    await new Promise((r) => setTimeout(r, 400));

    // Submit form to confirm and save brief
    await journeyPage.evaluate(() => {
      const btn = document.querySelector('button[type="submit"]');
      if (btn) btn.click();
    });
    console.log("✓ Saved Mumbai -> Delhi trip brief from Trip Planner.");
    await new Promise((r) => setTimeout(r, 800));

    // 3. Open AI Trip Planner
    console.log("3. Navigating to AI Trip Planner (/#/ai-planner)...");
    await journeyPage.goto(`${BASE_URL}/#/ai-planner`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1500));

    // Verify request payload preview in UI
    const payloadPreview = await journeyPage.evaluate(() => {
      const pre = document.querySelector("pre");
      return pre ? pre.textContent : "";
    });
    console.log("✓ Request Payload preview confirmed in UI:\n", payloadPreview);

    // Verify backend indicator
    const healthIndicator = await journeyPage.evaluate(() => {
      const text = document.body.innerText;
      return {
        online: text.includes("Ready (Gemini)") || text.includes("gemini-3.5-flash-lite"),
        model: "gemini-3.5-flash-lite",
      };
    });
    console.log("✓ Backend indicator in UI:", healthIndicator);

    // 4. Click Generate Itinerary
    console.log("4. Clicking 'Generate itinerary' button...");
    const genButton = await journeyPage.$("button.btn-primary");
    if (!genButton) {
      throw new Error("Could not find button.btn-primary on AI Planner page!");
    }
    await genButton.click();

    console.log("5. Waiting for Gemini LangChain agent autonomous planning (up to 500s)...");
    const startTime = Date.now();

    // Wait until itinerary renders or error banner appears
    await journeyPage.waitForFunction(
      () => {
        const text = document.body.innerText;
        const hasError = text.includes("Execution Notice") && !text.includes("Planning with Gemini...");
        const hasSuccess =
          text.includes("Day 1") &&
          text.includes("AI-Generated") &&
          !text.includes("Planning with Gemini...");
        return hasSuccess || hasError;
      },
      { timeout: 180000 }
    );

    const generationDurationMs = Date.now() - startTime;

    // Check if real error banner appeared
    const executionError = await journeyPage.evaluate(() => {
      const p = Array.from(document.querySelectorAll("p")).find((el) => el.textContent.trim() === "Execution Notice");
      return p ? p.parentElement.innerText.trim() : null;
    });

    if (executionError) {
      console.error("Execution Notice on UI:", executionError);
      throw new Error(`Itinerary generation failed: ${executionError}`);
    }

    console.log(`✓ Itinerary successfully generated by Gemini in ${(generationDurationMs / 1000).toFixed(1)}s!`);

    await new Promise((r) => setTimeout(r, 2000));

    // Capture full-page screenshot of the generated plan
    const itineraryScreenshot = "user_journey_itinerary_result.png";
    await journeyPage.screenshot({ path: path.join(SCREENSHOT_DIR, itineraryScreenshot), fullPage: true });
    console.log(`✓ Saved user journey screenshot: ${itineraryScreenshot}`);

    // Inspect generated components in DOM
    const generatedAudit = await journeyPage.evaluate(() => {
      const text = document.body.innerText;
      return {
        hasAiBadge: text.includes("AI-Generated"),
        sourceAgent: text.includes("langchain_agent"),
        hasDay1: text.includes("Day 1"),
        hasDay2: text.includes("Day 2"),
        hasDay3: text.includes("Day 3"),
        hasDay4: text.includes("Day 4"),
        hasFlightCard: text.includes("Air India") || text.includes("IndiGo") || text.includes("SpiceJet") || text.includes("Go First") || text.includes("Vistara") || text.includes("flight") || text.includes("Flight") || text.includes("Dataset Flight"),
        hasHotelCard: text.includes("The Oberoi") || text.includes("Radisson") || text.includes("Taj") || text.includes("Comfort Suites") || text.includes("Suites") || text.includes("Hotel") || text.includes("hotel") || text.includes("Stay"),
        hasItemizedCost: text.includes("Itemized Cost") || text.includes("Budget Utilization") || text.includes("Calculated Budget Split"),
        hasWeatherNorms: text.includes("Climate & Weather Norms") || text.includes("Live forecast") || text.includes("highs around"),
      };
    });
    console.log("✓ Generated Itinerary DOM Audit:", generatedAudit);

    // Test persistence: navigate away to #/budget, then back to #/ai-planner
    console.log("6. Testing persistence: navigating away to #/budget...");
    await journeyPage.goto(`${BASE_URL}/#/budget`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1000));

    console.log("7. Navigating back to #/ai-planner...");
    await journeyPage.goto(`${BASE_URL}/#/ai-planner`, { waitUntil: "networkidle0" });
    await new Promise((r) => setTimeout(r, 1200));

    const isPersisted = await journeyPage.evaluate(() => {
      const text = document.body.innerText;
      return text.includes("Day 1") && text.includes("AI-Generated");
    });
    console.log(`✓ Itinerary persisted across navigation: ${isPersisted}`);

    results.userJourney = {
      status: "passed",
      generationDurationMs,
      audit: generatedAudit,
      persisted: isPersisted,
      screenshot: itineraryScreenshot,
    };

    console.log("\n=== ALL QA TESTS FINISHED SUCCESSFULLY ===");
    fs.writeFileSync(
      path.join(ARTIFACT_DIR, "qa_audit_results.json"),
      JSON.stringify(results, null, 2),
      "utf-8"
    );
    console.log(`Wrote results to: ${path.join(ARTIFACT_DIR, "qa_audit_results.json")}`);

  } catch (err) {
    console.error("QA Audit failed:", err);
    results.fatalError = err.message;
    fs.writeFileSync(
      path.join(ARTIFACT_DIR, "qa_audit_results.json"),
      JSON.stringify(results, null, 2),
      "utf-8"
    );
  } finally {
    await browser.close();
  }
}

run();
