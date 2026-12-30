const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    const synth = { paused: false, speaking: false, lastUtterance: null, getVoices: () => [{ lang: "en-US", name: "QA English" }], speak(utterance) { this.speaking = true; this.lastUtterance = utterance; }, cancel() { this.speaking = false; this.paused = false; }, pause() { this.paused = true; }, resume() { this.paused = false; }, addEventListener() {}, removeEventListener() {} };
    Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: class { constructor(text) { this.text = text; } }, configurable: true });
  });
  const errors = [];
  let offline = false;
  page.on("pageerror", error => errors.push(error.message));
  page.on("requestfailed", request => { if (!offline) errors.push("REQUEST " + request.url() + " " + (request.failure()?.errorText || "")); });
  page.on("console", message => { if (!offline && message.type() === "error" && !message.text().includes("AppId ")) errors.push("CONSOLE " + message.text()); });
  try {
    await page.goto(process.env.BASE_URL || "https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
    await page.waitForFunction(() => {
      const select = document.querySelector("#bibleTranslation");
      return select && select.options.length > 1 && select.value && !select.value.includes("Loading");
    }, { timeout: 45000 });
    if (!(await page.locator("#lowDataMode").isChecked())) throw new Error("Low-data mode must be enabled for first-time visitors.");
    if (!(await page.locator("#pauseSpeaking").isDisabled())) throw new Error("Speech pause must be disabled until narration starts.");
    await page.locator("#playbackSpeed").selectOption("1.25");
    const appliedRate = await page.locator("#prynceAudio").evaluate(audio => audio.playbackRate);
    if (appliedRate !== 1.25) throw new Error("Playback speed control did not update the audio player.");
    await page.locator("#speakChapter").click();
    await page.waitForFunction(() => !document.querySelector("#pauseSpeaking")?.disabled, { timeout: 10000 });
    const speechRate = await page.evaluate(() => window.speechSynthesis.lastUtterance?.rate);
    if (speechRate !== 1.25) throw new Error("Device speech did not receive the selected playback speed.");
    await page.locator("#pauseSpeaking").click();
    if ((await page.locator("#pauseSpeaking").textContent()).trim() !== "Resume reading") throw new Error("Speech pause control did not switch to Resume.");
    if (!(await page.evaluate(() => window.speechSynthesis.paused))) throw new Error("Speech synthesis did not pause.");
    await page.locator("#pauseSpeaking").click();
    if ((await page.locator("#pauseSpeaking").textContent()).trim() !== "Pause reading") throw new Error("Speech resume control did not switch back to Pause.");
    await page.locator("#stopSpeaking").click();
    await page.locator("#playbackSpeed").selectOption("1");
    if (await page.locator("#easyStart .easy-start-card").count() !== 3) throw new Error("Expected three simple, child-friendly start actions.");
    if (!(await page.locator("#easyBottomNav").isVisible())) throw new Error("Mobile quick navigation is not visible.");
    if ((await page.locator("#bibleTranslation").inputValue()) !== "eng_kjv") throw new Error("King James Version should be the first-open default.");
    await page.waitForSelector("#verseList .verse-item", { timeout: 45000 });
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
    const originalSources = await page.locator('.inspiration-video-card a[href*="youtube.com/watch"]').count();
    if (refs < 4 || originalSources < 2) throw new Error("Expected each publisher-verified video to have Scripture links and an original-source link.");

    // Verify the complete 66-book structure for every compact default edition.
    // For KJV, also request the first and final chapter of every book so broken
    // book/chapter routes are caught before a release is reported as healthy.
    const bibleApi = "https://bible.helloao.org/api";
    const editionChecks = {};
    for (const editionId of ["eng_kjv", "BSB", "ENGWEBP"]) {
      const response = await fetch(bibleApi + "/" + editionId + "/books.json", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(editionId + " book catalogue returned HTTP " + response.status);
      const catalogue = await response.json();
      const books = catalogue.books || [];
      if (books.length !== 66) throw new Error(editionId + " should expose 66 books; found " + books.length + ".");
      const ids = new Set(books.map(book => book.id));
      if (ids.size !== 66) throw new Error(editionId + " contains duplicate or missing book identifiers.");
      if (books.some(book => !Number.isInteger(Number(book.numberOfChapters)) || Number(book.numberOfChapters) < 1)) {
        throw new Error(editionId + " has a book with missing or invalid chapter counts.");
      }
      editionChecks[editionId] = { books: books.length, chapters: books.reduce((sum, book) => sum + Number(book.numberOfChapters), 0) };
      if (editionId === "eng_kjv") {
        const routes = books.flatMap(book => {
          const last = Number(book.numberOfChapters);
          return [{ book: book.id, chapter: 1 }, { book: book.id, chapter: last }];
        });
        let cursor = 0;
        const workers = Array.from({ length: 8 }, async () => {
          while (cursor < routes.length) {
            const route = routes[cursor++];
            const chapterResponse = await fetch(bibleApi + "/" + editionId + "/" + encodeURIComponent(route.book) + "/" + route.chapter + ".json", { headers: { Accept: "application/json" } });
            if (!chapterResponse.ok) throw new Error(editionId + " " + route.book + " " + route.chapter + " returned HTTP " + chapterResponse.status);
            const chapterData = await chapterResponse.json();
            const verses = (chapterData.chapter?.content || []).filter(item => item.type === "verse");
            if (!verses.length) throw new Error(editionId + " " + route.book + " " + route.chapter + " returned no verses.");
          }
        });
        await Promise.all(workers);
        editionChecks[editionId].firstAndLastChapterRoutesVerified = routes.length;
      }
    }

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth, startCards: document.querySelectorAll("#easyStart .easy-start-card").length }));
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
    const offlineShell = await page.evaluate(async () => {
      const cache = await caches.open("prynce-bible-shell-v13");
      const assets = ["home-experience.css", "home-experience.js", "easy-mode.css", "easy-mode.js"];
      return Promise.all(assets.map(async path => ({ path, cached: !!(await cache.match(new URL("./" + path, location.href).href)) })));
    });
    const missing = offlineShell.filter(item => !item.cached).map(item => item.path);
    if (missing.length) throw new Error("Required child-friendly homepage assets are missing from the offline shell cache: " + missing.join(", "));

    offline = true;
    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    const offlineVerses = await page.locator("#verseList .verse-item").count();
    if (!offlineVerses) throw new Error("Previously loaded Scripture did not reopen offline.");
    if (await page.locator("#easyStart .easy-start-card").count() !== 3) throw new Error("Child-friendly home actions did not survive offline reload.");
    await page.context().setOffline(false);

    if (errors.length) throw new Error("Browser errors: " + errors.join(" | "));
    process.stdout.write(JSON.stringify({ ok: true, firstChapterVerses, scriptureSearch: "John 3:16", editionChecks, inspirationVideoCards: videoCards, inspirationReferenceButtons: refs, verifiedOriginalSources: originalSources, offlineShell, offlineVerses }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
