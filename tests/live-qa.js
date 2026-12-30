const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  let offline = false;
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => { if (!offline) errors.push("REQUEST " + request.url() + " " + (request.failure()?.errorText || "")); });
  page.on("console", message => { if (!offline && message.type() === "error" && !message.text().includes("AppId ")) errors.push("CONSOLE " + message.text()); });
  try {
    await page.goto(process.env.BASE_URL || "https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
    try {
      await page.waitForFunction(() => {
        const select = document.querySelector("#bibleTranslation");
        return select && select.options.length > 1 && select.value && !select.value.includes("Loading");
      }, { timeout: 45000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        readerStatus: document.querySelector("#readerStatus")?.textContent,
        lowDataChecked: document.querySelector("#lowDataMode")?.checked,
        lowDataStored: localStorage.getItem("prynce-low-data-mode"),
        translationOptions: [...(document.querySelector("#bibleTranslation")?.options || [])].map(option => ({ value: option.value, text: option.textContent })),
        scripts: [...document.scripts].map(script => script.src),
        loadedAppScripts: performance.getEntriesByType("resource").filter(entry => entry.name.includes("app.js") || entry.name.includes("edition-catalog.js")).map(entry => entry.name)
      }));
      throw new Error("Bible catalogue did not initialise. " + JSON.stringify(debug) + " Errors: " + errors.join(" | ") + " " + error.message);
    }
    const lowDataDefault = await page.locator("#lowDataMode").isChecked();
    if (!lowDataDefault) throw new Error("Low-data mode must be enabled for first-time visitors.");
    const easyStartCards = await page.locator("#easyStart .easy-start-card").count();
    if (easyStartCards !== 3) throw new Error("Expected three simple, child-friendly start actions; got " + easyStartCards);
    if (!(await page.locator("#easyBottomNav").isVisible())) throw new Error("Mobile quick navigation is not visible.");
    const defaultEdition = await page.locator("#bibleTranslation").inputValue();
    if (defaultEdition !== "eng_kjv") throw new Error("King James Version should be the first-open default; got " + defaultEdition);
    try {
      await page.waitForSelector("#verseList .verse-item", { timeout: 45000 });
    } catch (error) {
      const debug = await page.evaluate(() => ({
        readerStatus: document.querySelector("#readerStatus")?.textContent,
        translationOptions: [...(document.querySelector("#bibleTranslation")?.options || [])].map(option => ({ value: option.value, text: option.textContent })),
        bookOptions: [...(document.querySelector("#bibleBook")?.options || [])].map(option => ({ value: option.value, text: option.textContent }))
      }));
      throw new Error("Reader did not render. " + JSON.stringify(debug) + " " + error.message);
    }
    const lowData = page.locator("#lowDataMode");
    await lowData.check();
    await page.waitForFunction(() => document.querySelector("#bibleTranslation")?.options.length === 3, { timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    const firstChapterVerses = await page.locator("#verseList .verse-item").count();
    if (!firstChapterVerses) throw new Error("Bible reader did not render a chapter.");
    const verseQuote = page.locator("#verseList .verse-text-link").first();
    if (!(await verseQuote.count())) throw new Error("Bible verse quotation is not tappable.");
    await verseQuote.click();
    await page.waitForSelector("#verseList .verse-item", { timeout: 20000 });

    await page.locator("#verseReference").fill("John 3:16");
    await page.locator("#verseSearch button[type=submit]").click();
    await page.waitForFunction(() => document.querySelector("#bibleBook")?.value === "JHN" && document.querySelector("#bibleChapter")?.value === "3", { timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });

    await page.waitForFunction(() => document.querySelectorAll(".inspiration-video-card").length >= 2, { timeout: 20000 });
    const videoCards = await page.locator(".inspiration-video-card").count();
    const refs = await page.locator(".inspiration-video-card .inspiration-reference").count();
    const originalSources = await page.locator(".inspiration-video-card a[href*=\"youtube.com/watch\"]").count();
    if (refs < 4 || originalSources < 2) throw new Error("Expected each publisher-verified video to have Scripture links and an original-source link.");
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        startCards: document.querySelectorAll("#easyStart .easy-start-card").length
      }));
      if (layout.document > layout.viewport + 1) throw new Error("Horizontal overflow at " + width + "px: " + JSON.stringify(layout));
      if (layout.startCards !== 3) throw new Error("Simple start actions missing at " + width + "px.");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('[aria-label="Open Scripture Luke 9:1-2"]').click();
    await page.waitForFunction(() => document.querySelector("#bibleBook")?.value === "LUK" && document.querySelector("#bibleChapter")?.value === "9", { timeout: 30000 });

    await page.waitForFunction(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.some(item => item.active?.scriptURL.includes("prynce-sw.js"));
    }, { timeout: 25000 });
    const worker = await page.evaluate(async () => {
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.find(item => item.active?.scriptURL.includes("prynce-sw.js"))?.active?.scriptURL || false;
    });

    offline = true;
    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    const offlineVerses = await page.locator("#verseList .verse-item").count();
    if (!offlineVerses) throw new Error("Previously loaded Scripture did not reopen offline.");
    await page.context().setOffline(false);

    if (errors.length) throw new Error("Browser errors: " + errors.join(" | "));
    process.stdout.write(JSON.stringify({ ok: true, firstChapterVerses, scriptureSearch: "John 3:16", inspirationVideoCards: videoCards, inspirationReferenceButtons: refs, verifiedOriginalSources: originalSources, serviceWorker: worker, offlineVerses }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
