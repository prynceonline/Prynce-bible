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
  page.on("pageerror", error => errors.push("PAGE "+error.message));
  page.on("response", response => { if (!offline && response.status() >= 400) errors.push("HTTP " + response.status() + " " + response.url()); });
  page.on("requestfailed", request => { const failure=request.failure()?.errorText||""; const optionalBlockedImage=failure==="net::ERR_BLOCKED_BY_ORB" && request.resourceType()==="image"; if (!offline && failure!=="net::ERR_ABORTED" && !optionalBlockedImage) errors.push("REQUEST " + request.url() + " " + failure); });
  page.on("console", message => { if (!offline && message.type() === "error" && !message.text().includes("AppId ")) errors.push("CONSOLE " + message.text()); });
  try {
    await page.goto(process.env.BASE_URL || "https://headless-ajmgoogcbwq-prynceonline-140c.wix-site-host.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
    const readerFirst = await page.evaluate(() => ({
      simpleMode: document.body.classList.contains("prynce-simple-mode"),
      sections: [...document.querySelectorAll("main > section")].map(section => ({
        id: section.id,
        hidden: section.hidden,
        display: getComputedStyle(section).display,
        visibility: getComputedStyle(section).visibility
      })),
      address: document.querySelector("#founderProfile address")?.textContent || ""
    }));
    const hiddenSections = readerFirst.sections.filter(section =>
      section.hidden || section.display === "none" || section.visibility === "hidden"
    );
    if (readerFirst.simpleMode || hiddenSections.length || !readerFirst.address.includes("Gbawe Topbass")) {
      throw new Error("Complete Bible ecosystem must be visible by default: " + JSON.stringify({ readerFirst, hiddenSections }));
    }
    for (const href of ["#biblePage", "#livePage"]) {
      if (!(await page.locator("#mainNav a[href='" + href + "']").count())) {
        throw new Error("Complete ecosystem navigation link is missing: " + href);
      }
      if (!(await page.locator(href).count())) throw new Error("Navigation destination does not exist: " + href);
    }
    await page.addScriptTag({ path: require.resolve("axe-core") });
    const accessibility = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } }));
    const blockingAccessibility = accessibility.violations.filter(item => item.impact === "critical" || item.impact === "serious");
    if (blockingAccessibility.length) throw new Error("Serious or critical accessibility violations: " + JSON.stringify(blockingAccessibility.map(item => ({ id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.map(node => ({ html: node.html, failureSummary: node.failureSummary })) }))));
    console.log("axe-core WCAG scan: " + accessibility.passes.length + " passed, " + accessibility.violations.length + " violations; details: " + JSON.stringify(accessibility.violations.map(item => ({ id: item.id, impact: item.impact, help: item.help, nodes: item.nodes.map(node => node.html) }))));
    if (await page.locator("#mainNav a").count() !== 2 || await page.locator("main > .psl-primary-page").count() !== 2) throw new Error("Exactly two primary page destinations are required.");
    if (!(await page.locator("#biblePage").isVisible()) || !(await page.locator("#read").isVisible())) throw new Error("Bible page must open first.");
    for (const section of ["#originalStudy","#founderProfile","#discover","#growthDashboard","#listen","#studyWorkspace"]) {
      if (!(await page.locator("#biblePage "+section).count())) throw new Error("Bible feature missing from Bible page: "+section);
    }
    await page.locator("#mainNav a[href='#livePage']").click();
    if (!(await page.locator("#livePage").isVisible()) || !(await page.locator("#churchLiveHub").isVisible())) throw new Error("Live page must contain church player.");
    if (!(await page.locator("#scriptureVideos").isVisible())) throw new Error("Scripture video cards must remain in Live.");
    await page.locator("#mainNav a[href='#biblePage']").click();
    await page.locator("#mainNav a[href='#livePage']").click();
    await page.locator("#scriptureVideos").waitFor({ state: "visible" });
    if (await page.locator("#scriptureVideoGrid .scripture-video-card").count() !== 3) throw new Error("Scripture video cards did not render.");
    await page.locator("#scriptureVideoGrid .scripture-video-card img").first().waitFor({ state: "visible" });
    const posterMarkup = await page.locator("#scriptureVideoGrid .scripture-video-card img").evaluateAll(images => images.length === 3 && images.every(img => img.alt.trim().length > 0 && /^https:\/\//.test(img.currentSrc || img.src)));
    if (!posterMarkup) throw new Error("Publisher video cards must retain three attributed HTTPS poster images.");
    if (!(await page.locator("#featuredScriptureVideo").getAttribute("poster"))) throw new Error("Featured video must show the original publisher poster before playback.");
    await page.locator("#churchLiveHub").waitFor({ state: "visible" });
    if (await page.locator("#churchCardGrid .church-stream-card").count() !== 14) throw new Error("Seven official church stream cards must be present.");
    if (await page.locator("#churchCardGrid .church-brand-logo").count() !== 14) throw new Error("All church cards must use original publisher artwork, not generated placeholders.");
    if (!(await page.locator("#churchCardGrid .church-brand-icgc img").getAttribute("src")).includes("static.wixstatic.com/media/b4e436_e6b5dcf86b8642c491e636545ad900eb")) throw new Error("ICGC logo must load from the PRYNCE Wix Media Manager, not a blocked third-party host.");
    if (!(await page.locator('#churchCardGrid a[href*="lighthousechapelinternatio9020"]').count())) throw new Error("Lighthouse card must link to its verified official YouTube channel.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCMcdf1JjOluceT7CF5oJvtQ"]').count())) throw new Error("Church of Pentecost official channel must be connected.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCz6a36meqgnQZXKhE9dNa6Q"]').count())) throw new Error("Action Chapel official channel must be connected.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCeh1L-lPq4_YWIOu-AMwhuQ"]').count())) throw new Error("Perez Chapel official channel must be connected.");
    if (!(await page.locator('#churchCardGrid [data-official-url="https://ewc.live"]').count())) throw new Error("Empowerment Worship Centre official live service must be connected.");
    if (!(await page.locator('#churchCardGrid .church-brand-ewc img').getAttribute("src")).includes("static.wixstatic.com/media/b4e436_d63a44a8e7164d119e1df7a35c2c7510")) throw new Error("EWC card must use its imported original logo from Wix Media Manager.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCtSyweTUP8dhTWfsybLFdRw"]').count())) throw new Error("Grace Mountain official Alpha Hour channel must be connected.");
    if (!(await page.locator('#churchCardGrid img[alt*="Alpha Hour Convocation"]').getAttribute("src")).includes("static.wixstatic.com/media/b4e436_17a78ee4932c404986a76c0ec1ac5db2")) throw new Error("Grace Mountain must use its original official event poster.");
    if (!(await page.locator("#livePage #scriptureVideos").count()) || !(await page.locator("#livePage #churchLiveHub").count())) throw new Error("Live destination must retain video and church sections.");
    if (await page.locator("#churchCardGrid .church-load-stream").count() !== 14) throw new Error("Every church card must be selectable in the global TV guide.");
    if (await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").count() !== 10) throw new Error("Verified 31st-night service shortcuts must be present.");
    if (!(await page.locator("#churchLiveHub .church-watchnight-event").filter({ hasText: "Empowerment Worship Centre" }).count())) throw new Error("EWC RELOAD Watchnight event must be listed.");
    if (!(await page.locator("#churchLiveHub .church-watchnight-event").filter({ hasText: "Grace Mountain Ministry" }).count())) throw new Error("Grace Mountain 31st-night convocation must be listed.");
    if (await page.locator(".church-load-stream").count() !== 24) throw new Error("Church TV channel and watchnight shortcuts are incomplete.");
    if (!(await page.locator("#churchCardGrid [data-church-name=\"Lighthouse Chapel International\"][data-official-url]").count())) throw new Error("Lighthouse official player fallback must be selectable.");
    if (!(await page.locator("#churchCardGrid [data-church-name=\"Christ Embassy · LoveWorld\"][data-official-url]").count())) throw new Error("Christ Embassy official player fallback must be selectable.");
    if (await page.locator("#churchWatchnightTitle").textContent() === null) throw new Error("31st-night guide must be rendered.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UC18clSai_qCKimZrbYvZj4Q"]').count())) throw new Error("Encounter Jesus official channel must be connected.");
    if (!(await page.locator('#churchCardGrid .church-brand-encounter img').getAttribute("src")).includes("imagecdn.mixlr.com")) throw new Error("Encounter Jesus card must use its official publisher artwork.");
    if (!(await page.locator('#churchCardGrid a[href*="@apostleorokpomichael/live"]').count())) throw new Error("Apostle Michael Orokpo official live channel must be linked.");
    if (!(await page.locator("#churchChannelSearch").count())) throw new Error("Church TV channel search must be present.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCTj7Cw307CYufcKLLizh4MA"]').count())) throw new Error("Dove Television official RCCG channel must be connected.");
    if (!(await page.locator('#churchCardGrid .church-brand-dove img').getAttribute("src")).includes("pbs.twimg.com/profile_images")) throw new Error("Dove TV must use its original publisher station logo.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCH7KHtVTI91GcN6yuwvaFvQ"]').count())) throw new Error("Salvation Ministries official channel must be connected.");
    if (!(await page.locator('#churchCardGrid .church-brand-salvation img').getAttribute("src")).includes("pbs.twimg.com/profile_images")) throw new Error("Salvation Ministries must use its original ministry logo.");
    if (!(await page.locator('#churchCardGrid [data-channel-id="UCq2ueL6wl7slTuInRbFpe7w"]').count())) throw new Error("Koinonia Global official channel must be connected.");
    if (!(await page.locator('#churchCardGrid a[href*="@PastorJerryEze/streams"]').count())) throw new Error("Streams of Joy official live destination must be linked.");
    if (!(await page.locator('#churchCardGrid .church-brand-soj img').getAttribute("src")).includes("streamsofjoy.org")) throw new Error("Streams of Joy must use its original publisher logo.");

    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(4).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 10 / 14") throw new Error("Encounter Jesus Watchnight shortcut must tune the shared player to its official channel.");
    if (!(await page.locator("#churchOpenOfficial").getAttribute("href")).includes("@encounterjesusministriesin4925/live")) throw new Error("Encounter Jesus official live destination must be active in the player.");
    await page.locator("#churchChannelSearch").fill("Encounter Jesus");
    if (await page.locator("#churchCardGrid .church-stream-card:visible").count() !== 1) throw new Error("Church TV search must filter the channel lineup.");
    await page.locator("#churchChannelSearch").fill("");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(5).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 11 / 14") throw new Error("Dove TV Watchnight shortcut must tune the RCCG channel.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(6).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 12 / 14") throw new Error("Salvation Ministries Watchnight shortcut must tune the SMHOS channel.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(7).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 13 / 14") throw new Error("Koinonia Watchnight shortcut must tune the official channel.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(8).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 14 / 14") throw new Error("Streams of Joy Watchnight shortcut must open its official stream fallback.");
    if (await page.locator("#churchLiveFrame").getAttribute("src")) throw new Error("Church stream iframe must remain unloaded until a visitor selects a church.");
    await page.locator("#churchNextChannel").click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 01 / 14") throw new Error("Next channel must tune to channel 1.");
    if (!(await page.locator("#churchPlayerTitle").textContent()).includes("Lighthouse")) throw new Error("Channel 1 must be Lighthouse Chapel International.");
    if (!(await page.locator("#churchPlayerEmpty").isVisible())) throw new Error("Official-only broadcaster must show the honest external-player fallback.");
    await page.locator("#churchNextChannel").click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 02 / 14") throw new Error("Next channel must advance to channel 2.");
    if (!(await page.locator("#churchLiveFrame").getAttribute("src")).includes("UCsIMu4G7paLkhDVl9bql8NQ")) throw new Error("ICGC must load its verified public channel in the shared player.");
    await page.locator("#churchPreviousChannel").click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 01 / 14") throw new Error("Previous channel must return to Lighthouse.");
    await page.locator("#churchTVRemote").focus();
    await page.keyboard.press("ArrowRight");
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 02 / 14") throw new Error("Remote arrow-key navigation must advance to the next channel.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(0).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 07 / 14") throw new Error("Grace Mountain Watchnight shortcut must tune the Alpha Hour channel.");
    if (!(await page.locator("#churchOpenOfficial").getAttribute("href")).includes("@PastorElvisAgyemang/live")) throw new Error("Grace Mountain official live channel must be active in the player.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(2).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 02 / 14") throw new Error("ICGC Crossover shortcut must tune the shared player to ICGC.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(3).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 08 / 14") throw new Error("EWC RELOAD shortcut must tune the shared player to the EWC official fallback.");
    if (!(await page.locator("#churchOpenOfficial").getAttribute("href")).includes("ewc.live")) throw new Error("EWC official broadcaster link must be active in the shared player.");
    await page.locator("#churchLiveHub .church-watchnight-event .church-load-stream").nth(9).click();
    if (await page.locator("#churchChannelNumber").textContent() !== "CH 04 / 14") throw new Error("Action Chapel crossover shortcut must tune its official channel.");
    await page.locator("#mainNav a[href='#biblePage']").click();
    await page.locator("#read").waitFor({ state: "visible" });
    await page.locator("#mainNav a[href='#livePage']").click();
    await page.locator("#scriptureVideos").waitFor({ state: "visible" });
    if (await page.locator("#scriptureVideoGrid .scripture-video-card").count() !== 3) throw new Error("Scripture video cards did not render.");
    if (await page.locator("#featuredScriptureVideo source").getAttribute("data-src") === null) throw new Error("Featured video should load on demand, not consume mobile data before play.");
    await page.locator("#prynceEcosystemDock").waitFor({ state: "visible" });
    await page.locator("#prynceBookLibrary").waitFor({ state: "visible" });
    if (!(await page.locator("#psl-apple-reference-upgrade").count()) && !(await page.locator('link[href*="psl-apple-reference-upgrade.css"]').count())) throw new Error("Screenshot-led Prynce visual stylesheet did not load.");
    await page.locator("#mainNav a[href='#biblePage']").click();
    await page.locator('#prynceEcosystemDock [data-eco="focus"]').click();
    for (const section of ["#read", "#discover", "#growthDashboard", "#studyWorkspace", "#founderProfile", "#listen"]) {
      if (!(await page.locator(section).isVisible())) throw new Error("Focus preference must not hide Bible feature " + section);
    }
    await page.locator('#prynceEcosystemDock [data-eco="focus"]').click();
    await page.locator("#ecoBookGrid .eco-book-card").first().waitFor({ state: "visible", timeout: 30000 });
    const initialBooks = await page.locator("#bibleBook option").count();
    const shelfBooks = await page.locator("#ecoBookGrid .eco-book-card").count();
    if (initialBooks !== shelfBooks) throw new Error("3D Bible shelf does not reflect every available book.");
    await page.locator("#ecoBookSearch").fill("Genesis");
    if (await page.locator("#ecoBookGrid .eco-book-card").count() !== 1) throw new Error("Bible book search did not filter Genesis.");
    await page.locator("#ecoBookSearch").fill("");
    if (initialBooks >= 40) {
      await page.locator('#prynceBookLibrary [data-testament="new"]').click();
      if (!(await page.locator("#ecoBookGrid .eco-book-card").count() < initialBooks)) throw new Error("New Testament filter did not narrow the library.");
      await page.locator('#prynceBookLibrary [data-testament="all"]').click();
    }
    const firstBookValue = await page.locator("#bibleBook option").nth(0).getAttribute("value");
    const secondBookValue = await page.locator("#bibleBook option").nth(1).getAttribute("value");
    await page.locator("#ecoBookGrid .eco-book-card").nth(1).click();
    if (await page.locator("#bibleBook").inputValue() !== secondBookValue) throw new Error("Selecting a 3D book card did not update the active Bible book.");
    await page.locator("#bibleBook").selectOption(firstBookValue);
    await page.locator("#prynceReadingSettings summary").click();
    await page.locator('#prynceReadingSettings [data-leading="2.05"]').click();
    if (await page.locator("#verseList").evaluate(el => getComputedStyle(el).getPropertyValue("--prynce-verse-leading").trim()) !== "2.05") throw new Error("Relaxed Scripture line spacing did not apply.");
    await page.locator('#prynceReadingSettings [data-leading="1.88"]').click();
    if (await page.locator("#verseList").evaluate(el => getComputedStyle(el).getPropertyValue("--prynce-verse-leading").trim()) !== "1.88") throw new Error("Comfort Scripture line spacing did not restore.");
    await page.locator("#ecoChapterDeck").waitFor({ state: "visible" });
    if (await page.locator("#ecoChapterTrack .eco-chapter-card").count() < 2) throw new Error("Immersive chapter deck did not render chapter cards.");
    const startingChapter = await page.locator("#bibleChapter").inputValue();
    await page.locator("#ecoChapterNext").click();
    await page.waitForFunction(previous => document.querySelector("#bibleChapter")?.value !== previous, startingChapter, { timeout: 15000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 20000 });
    const activeDeckChapter = await page.locator("#ecoChapterTrack [aria-current='step'] strong").textContent();
    if (activeDeckChapter.trim() !== await page.locator("#bibleChapter").inputValue()) throw new Error("Chapter deck active card is out of sync with the live Bible chapter.");
    const expectedReaderState = {
      book: await page.locator("#bibleBook").inputValue(),
      chapter: await page.locator("#bibleChapter").inputValue(),
      translation: await page.locator("#bibleTranslation").inputValue()
    };
    await page.waitForFunction(expected => {
      const list = document.querySelector("#verseList");
      const scrubber = document.querySelector("#ecoVerseScrubber");
      const rendered = list?.querySelectorAll(".verse-item").length || 0;
      return list?.dataset.book === expected.book &&
        list?.dataset.chapter === expected.chapter &&
        list?.dataset.translation === expected.translation &&
        rendered > 0 && scrubber && Number(scrubber.max) === rendered;
    }, expectedReaderState, { timeout: 20000 });
    const verseCount = await page.locator("#verseList .verse-item").count();
    if (Number(await page.locator("#ecoVerseScrubber").getAttribute("max")) !== verseCount) throw new Error("Verse scrubber does not match the rendered Scripture verse count.");
    await page.locator("#ecoVerseScrubber").evaluate(el => { el.value = String(Math.min(5, Number(el.max))); el.dispatchEvent(new Event("input", { bubbles: true })); });
    if (!(await page.locator("#ecoVerseOutput").textContent()).includes("/")) throw new Error("Verse scrubber status is missing.");
    const beforeSwipe = await page.locator("#bibleChapter").inputValue();
    await page.locator("#verseList").evaluate(el => {
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType: "touch", clientX: 300, clientY: 450 }));
      el.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerType: "touch", clientX: 100, clientY: 452 }));
    });
    await page.waitForFunction(previous => document.querySelector("#bibleChapter")?.value !== previous, beforeSwipe, { timeout: 15000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 20000 });


    if (await page.locator("#prynceEcosystemDock a[data-primary-page]").count() !== 2) throw new Error("Unified ecosystem navigation must expose only Bible and Live.");
    for (const section of ["#listen", "#studyWorkspace", "#growthDashboard", "#discover", "#founderProfile"]) {
      if (!(await page.locator("#biblePage "+section).count())) throw new Error("Bible feature must remain inside the Bible destination: " + section);
    }
    const nightToggle = page.locator('#prynceEcosystemDock [data-eco="night"]');
    await nightToggle.click();
    if (!(await page.locator("body").evaluate(el => el.classList.contains("prynce-night-mode")))) throw new Error("Night appearance did not activate.");
    await nightToggle.click();
    if (await page.locator("body").evaluate(el => el.classList.contains("prynce-night-mode"))) throw new Error("Day appearance did not restore.");
    const focusToggle = page.locator('#prynceEcosystemDock [data-eco="focus"]');
    await focusToggle.click();
    if (!(await page.locator("body").evaluate(el => el.classList.contains("prynce-focus-mode")))) throw new Error("Focus mode did not activate.");
    await focusToggle.click();
    if (await page.locator("body").evaluate(el => el.classList.contains("prynce-focus-mode"))) throw new Error("Focus mode did not exit.");
    const widthToggle = page.locator('#prynceEcosystemDock [data-eco="wide"]');
    await widthToggle.click();
    if (!(await page.locator("body").evaluate(el => el.classList.contains("prynce-wide-reading")))) throw new Error("Wide reading did not activate.");
    await widthToggle.click();
    if (await page.locator("body").evaluate(el => el.classList.contains("prynce-wide-reading"))) throw new Error("Wide reading did not restore.");
    await page.setViewportSize({ width: 1440, height: 900 });
    const standardReadingWidth = await page.locator("#read .verse-list").evaluate(el => el.getBoundingClientRect().width);
    await widthToggle.click();
    const wideReadingWidth = await page.locator("#read .verse-list").evaluate(el => el.getBoundingClientRect().width);
    if (wideReadingWidth <= standardReadingWidth + 80) throw new Error("Wide reading must measurably widen the Scripture column.");
    await widthToggle.click();
    await page.setViewportSize({ width: 768, height: 900 });
    const tabletOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (tabletOverflow > 2) throw new Error("Ecosystem layout overflows tablet viewport by " + tabletOverflow + "px.");
    await page.setViewportSize({ width: 390, height: 844 });


    if (await page.locator("#ghanaLanguageHub").count()) throw new Error("Separate Ghana language directory must not be injected.");
    if (await page.locator(".ghana-language-card").count()) throw new Error("Unnecessary language card grid is still present.");
    if (!(await page.locator("#founderProfile").isVisible())) throw new Error("Founder profile must be visible on the main page.");
    if (!(await page.locator("#founderProfile").locator("address").isVisible())) throw new Error("Founder business address must be visible.");
    if (!(await page.locator("#bibleLanguage").isVisible())) throw new Error("Language selector must remain inside the Bible reader.");
    if (!(await page.locator("#verseList").isVisible())) throw new Error("Digital Bible chapter surface must be visible.");
    if (await page.locator(".brand-story,.featured-translations,.inspiration-centre,.study").filter({visible:true}).count()) throw new Error("Promotional secondary pages must be removed from the main flow.");
    try {
      await page.waitForFunction(() => {
        const select = document.querySelector("#bibleTranslation");
        return select && select.options.length > 1 && select.value && !select.value.includes("Loading");
      }, { timeout: 45000 });
    } catch (error) {
      const startupDiagnostic = await page.evaluate(async () => ({
        title: document.title,
        readyState: document.readyState,
        selector: (() => { const s=document.querySelector("#bibleTranslation"); return s ? { value:s.value, options:[...s.options].map(o=>({value:o.value,text:o.textContent})).slice(0,12) } : null; })(),
        appScripts: [...document.scripts].filter(s=>s.src.includes("app.js")||s.src.includes("prynce-sw.js")).map(s=>({src:s.src, type:s.type, html:s.outerHTML})),
        appScriptResource: performance.getEntriesByType("resource").filter(r=>r.name.includes("app.js")||r.name.includes("prynce-sw.js")).map(r=>r.name),
        worker: "serviceWorker" in navigator ? (await navigator.serviceWorker.getRegistrations()).map(r=>({active:r.active?.scriptURL,waiting:r.waiting?.scriptURL,installing:r.installing?.scriptURL})) : [],
        caches: "caches" in window ? await caches.keys() : [],
        cachedApp: await (async()=>{try{const sw=await fetch("./prynce-sw.js").then(r=>r.text());const name=sw.match(/const SHELL_CACHE = "([^"]+)"/)?.[1];const c=await caches.open(name);const r=await c.match(new URL("./app.js",location.href).href);const t=r?await r.text():"";return {found:!!r,bytes:t.length,hasFallback:t.includes("Always recover with the small")};}catch(e){return {error:e.message};}})()
      }));
      throw new Error("Bible selector startup diagnostic: "+JSON.stringify({startupDiagnostic,browserErrors:errors})+"; "+error.message);
    }
    if (!(await page.locator("#lowDataMode").isChecked())) throw new Error("Low-data mode must be enabled for first-time visitors.");
    const eagerCatalogueFetch = await page.evaluate(() => performance.getEntriesByType("resource").some(entry => new URL(entry.name).pathname.endsWith("/available_translations.json")));
    if (eagerCatalogueFetch) throw new Error("Default low-data mode fetched the full worldwide translation catalogue.");
    // Wait for the initial Bible data request to finish before testing chapter playback.
    try {
      await page.waitForSelector("#verseList .verse-item", { timeout: 45000 });
    } catch (error) {
      const readerDiagnostic = await page.evaluate(() => ({
        status: document.querySelector("#readerStatus")?.textContent,
        translation: document.querySelector("#bibleTranslation")?.value,
        book: document.querySelector("#bibleBook")?.value,
        chapter: document.querySelector("#bibleChapter")?.value,
        verseMarkup: document.querySelector("#verseList")?.innerText?.slice(0, 500)
      }));
      throw new Error("Initial Scripture chapter failed to load: " + JSON.stringify({readerDiagnostic,browserErrors:errors}) + "; " + error.message);
    }
    // Private verse tools: highlights, notes, theme selection and portable export.
    await page.evaluate(() => { window.prompt = () => "QA private note for this verse"; });
    const firstVerse = page.locator("#verseList .verse-item").first();
    await firstVerse.locator(".reader-highlight").click();
    if (!(await firstVerse.evaluate(row => row.classList.contains("reader-highlighted")))) throw new Error("Verse highlight did not apply.");
    const savedHighlight = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("prynce-reader-highlights-v1") || "{}")).length);
    if (savedHighlight !== 1) throw new Error("Verse highlight was not saved locally.");
    await firstVerse.locator(".reader-note").click();
    const savedNote = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("prynce-reader-notes-v1") || "{}"))[0]?.text);
    if (savedNote !== "QA private note for this verse") throw new Error("Private verse note was not saved.");
    await page.locator("#readerStudyPanel").locator("summary").click();
    if (!(await page.locator("#readerStudyCounts").textContent()).includes("1 notes")) throw new Error("Saved study panel did not count the private note.");
    await page.locator("#readerThemeToggle").click();
    if ((await page.locator("html").getAttribute("data-reader-theme")) !== "sepia") throw new Error("Sepia reading theme did not activate.");
    const [studyBackup] = await Promise.all([
      page.waitForEvent("download"),
      page.locator("#readerStudyExport").click()
    ]);
    if (studyBackup.suggestedFilename() !== "prynce-bible-study-backup.json") throw new Error("Study backup export filename is incorrect.");
    await page.locator("#readerThemeToggle").click();
    if ((await page.locator("html").getAttribute("data-reader-theme")) !== "dark") throw new Error("Dark reading theme did not activate.");
    await page.locator("#readerThemeToggle").click();
    if ((await page.locator("html").getAttribute("data-reader-theme")) !== "light") throw new Error("Light reading theme did not restore.");
    if (!(await page.locator("#pauseSpeaking").isDisabled())) throw new Error("Speech pause must be disabled until narration starts.");
    await page.locator("#playbackSpeed").selectOption("1.25");
    const appliedRate = await page.locator("#prynceAudio").evaluate(audio => audio.playbackRate);
    if (appliedRate !== 1.25) throw new Error("Playback speed control did not update the audio player.");
    await page.locator("#speakChapter").click();
    await page.waitForFunction(() => !document.querySelector("#pauseSpeaking")?.disabled, { timeout: 10000 });
    await page.locator("#prynceListeningDock").waitFor({ state: "attached" });
    if ((await page.locator("#prynceListeningDock").getAttribute("data-active")) !== "true") throw new Error("Floating listening dock did not activate with chapter narration.");
    await page.evaluate(() => window.speechSynthesis.lastUtterance?.onstart?.());
    if (!(await page.locator("#verseList .verse-item.is-speaking").count())) throw new Error("Narration did not highlight and synchronize the active Scripture verse.");
    if (!(await page.locator("#listenDockReference").textContent()).includes("Verse")) throw new Error("Listening dock did not display the active verse reference.");

    const speechRate = await page.evaluate(() => window.speechSynthesis.lastUtterance?.rate);
    if (speechRate !== 1.25) throw new Error("Device speech did not receive the selected playback speed.");
    await page.locator("#pauseSpeaking").click();
    if ((await page.locator("#pauseSpeaking").textContent()).trim() !== "Resume reading") throw new Error("Speech pause control did not switch to Resume.");
    if (!(await page.evaluate(() => window.speechSynthesis.paused))) throw new Error("Speech synthesis did not pause.");
    await page.locator("#pauseSpeaking").click();
    if ((await page.locator("#pauseSpeaking").textContent()).trim() !== "Pause reading") throw new Error("Speech resume control did not switch back to Pause.");
    await page.locator("#stopSpeaking").click();
    if ((await page.locator("#prynceListeningDock").getAttribute("data-active")) !== "false") throw new Error("Floating listening dock did not close when narration stopped.");
    if (await page.locator("#verseList .verse-item.is-speaking").count()) throw new Error("Active verse highlight was not cleared after narration stopped.");
    await page.locator("#playbackSpeed").selectOption("1");
    if (await page.locator("#easyStart .easy-start-card").count() !== 3) throw new Error("Expected three simple, child-friendly start actions.");
    if (!(await page.locator("#easyStart .easy-start-card").filter({ hasText: "Founder profile" }).count())) throw new Error("Founder profile must be one of the three simple start actions.");
    await page.locator("#menuToggle").click();
    if (!(await page.locator("#mainNav a[href=\"#biblePage\"]").isVisible()) || !(await page.locator("#mainNav a[href=\"#livePage\"]").isVisible())) throw new Error("Both primary page links must remain visible after opening the mobile menu.");
    if (!(await page.locator("#easyBottomNav").isVisible())) throw new Error("Mobile quick navigation is not visible.");\n    if (await page.locator("#easyBottomNav [data-target]").count() !== 2) throw new Error("Mobile navigation must contain only Bible and Live.");
    await page.waitForTimeout(800);
    if (await page.locator("#ghanaLanguageHub,.ghana-language-card").count()) throw new Error("Separate Ghana language directory should be removed.");
    for (const language of ["ga","fante","ewe","dagbani","dagaare","esahie","komba","bono","gurune","gonja","kusaal","mampruli","sign"]) {
      if (!(await page.locator("#bibleLanguage option[value='" + language + "']").count())) throw new Error("Missing Ghanaian language selector option: " + language);
    }
    if ((await page.locator("#bibleTranslation").inputValue()) !== "eng_kjv") throw new Error("King James Version should be the first-open default.");
    const initialBookCount = await page.locator("#bibleBook option").count();
    if (initialBookCount !== 66) throw new Error("KJV book selector should contain all 66 books; found " + initialBookCount + ".");
    if ((await page.locator("#bibleBook").inputValue()) !== "GEN") throw new Error("Genesis should be the initial KJV book.");
    const genesisChapterCount = await page.locator("#bibleChapter option").count();
    if (genesisChapterCount !== 50) throw new Error("Genesis should expose all 50 chapter choices; found " + genesisChapterCount + ".");
    try {
      await page.waitForSelector("#verseList .verse-item", { timeout: 45000 });
    } catch (error) {
      const readerDiagnostic = await page.evaluate(() => ({
        status: document.querySelector("#readerStatus")?.textContent,
        translation: document.querySelector("#bibleTranslation")?.value,
        book: document.querySelector("#bibleBook")?.value,
        chapter: document.querySelector("#bibleChapter")?.value,
        verseMarkup: document.querySelector("#verseList")?.innerText?.slice(0, 500)
      }));
      throw new Error("Chapter load diagnostic: " + JSON.stringify({readerDiagnostic,browserErrors:errors}) + "; " + error.message);
    }
    const founder = await page.evaluate(() => ({
      visible: !!document.querySelector("#founderProfile"),
      name: document.querySelector("#founderProfile h2")?.textContent,
      email: document.querySelector('#founderProfile a[href^="mailto:"]')?.getAttribute("href"),
      address: document.querySelector("#founderProfile address")?.textContent,
      portrait: document.querySelector("#founderProfile img.founder-portrait")?.getAttribute("src"),
      portraitAlt: document.querySelector("#founderProfile img.founder-portrait")?.getAttribute("alt")
    }));
    if (!founder.visible || founder.name !== "Prince Charles Tetteh" || founder.email !== "mailto:Prynceonline@gmail.com" || !founder.address?.includes("Gbawe Topbass") || !founder.portrait?.includes("b4e436_fa171a6e5f57401bbc535f8f83991fbb") || !founder.portraitAlt?.includes("Prince Charles Tetteh")) throw new Error("Founder profile, original portrait or address is missing: " + JSON.stringify(founder));
    const lowData = page.locator("#lowDataMode");
    await lowData.check();
    await page.waitForFunction(() => document.querySelector("#bibleTranslation")?.options.length === 8, { timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    const compactIds = await page.locator("#bibleTranslation option").evaluateAll(options => options.map(option => option.value));
    for (const id of ["twi_asa","twi_aka","ewe_bib","ada_bib","nzi_bib"]) {
      if (!compactIds.includes(id)) throw new Error("Low-data Ghanaian Bible edition missing: " + id);
    }
    const languageExpectations = {
      ghana: ["twi_asa","twi_aka","ewe_bib","ada_bib","nzi_bib"],
      twi: ["twi_asa","twi_aka"],
      asante: ["twi_asa"],
      akuapem: ["twi_aka"],
      ewe: ["ewe_bib"],
      dangme: ["ada_bib"],
      nzema: ["nzi_bib"]
    };
    for (const [filter, expected] of Object.entries(languageExpectations)) {
      await page.locator("#bibleLanguage").selectOption(filter);
      await page.waitForFunction(({ value, ids }) => {
        const select = document.querySelector("#bibleTranslation");
        const actual = [...(select?.options || [])].map(option => option.value);
        return document.querySelector("#bibleLanguage")?.value === value && ids.every(id => actual.includes(id));
      }, { value: filter, ids: expected }, { timeout: 15000 });
    }
    for (const [filter, label, href] of [
      ["ga","Ga","https://www.bible.com/languages/gaa"],
      ["fante","Fante / Mfantse","https://www.bible.com/languages/fat"],
      ["dagbani","Dagbani","https://www.bible.com/languages/dag"],
      ["dagaare","Dagaare","https://www.bible.com/languages/dga"],
      ["esahie","Esahie","https://www.bible.com/versions/2710"],
      ["komba","Komba","https://www.bible.com/languages/kpf"],
      ["konkomba","Konkomba","https://www.bible.com/languages/xon"],
      ["farefare","Farefare / Gurene","https://www.bible.com/languages/gur"],
      ["kusaal","Kusaal","https://www.bible.com/languages/kus"],
      ["gonja","Gonja","https://www.bible.com/languages/gjn"],
      ["mampruli","Mampruli","https://www.bible.com/languages/maw"]
    ]) {
      await page.locator("#bibleLanguage").selectOption(filter);
      await page.waitForFunction(() => document.querySelector("#bibleTranslation")?.options.length === 1 && document.querySelector("#bibleTranslation")?.value === "", { timeout: 15000 });
      const link = page.locator("#ghanaExternalLink");
      await page.waitForFunction(() => { const a=document.querySelector("#ghanaExternalLink"); return a && !a.hidden && a.href; }, { timeout: 15000 });
      if (await link.getAttribute("href") !== href) throw new Error("Wrong official Bible link for " + label);
    }
    await page.locator("#bibleLanguage").selectOption("all");
    await page.waitForFunction(() => document.querySelector("#bibleTranslation")?.options.length === 8, { timeout: 15000 });
    const firstChapterVerses = await page.locator("#verseList .verse-item").count();
    if (!firstChapterVerses) throw new Error("Bible reader did not render a chapter.");
    const verseQuote = page.locator("#verseList .verse-text-link").first();
    if (!(await verseQuote.count())) throw new Error("Bible verse quotation is not tappable.");
    await verseQuote.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "center", inline: "nearest" }));
    await verseQuote.click();
    await page.waitForSelector("#verseList .verse-item", { timeout: 20000 });
    await page.locator("#verseReference").fill("John 3:16");
    const verseSearchSubmit = page.locator("#verseSearch button[type=submit]");
    await verseSearchSubmit.evaluate(element => element.scrollIntoView({ behavior: "instant", block: "center", inline: "nearest" }));
    await verseSearchSubmit.click();
    await page.waitForFunction(() => document.querySelector("#bibleBook")?.value === "JHN" && document.querySelector("#bibleChapter")?.value === "3", { timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });

    // Verify every chapter route and verse payload for all three editions enabled
    // in the compact offline-first reader. Retry transient API failures, but fail
    // the release if any chapter remains unavailable or has no verse content.
    const bibleApi = "https://bible.helloao.org/api";
    const editionChecks = {};
    async function fetchCheckedJson(url, label) {
      let lastError;
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
          if (response.ok) return await response.json();
          if (![429, 500, 502, 503, 504].includes(response.status)) {
            throw new Error(label + " returned HTTP " + response.status);
          }
          lastError = new Error(label + " returned HTTP " + response.status);
        } catch (error) {
          lastError = error;
        }
        if (attempt < 4) await new Promise(resolve => setTimeout(resolve, 400 * attempt * attempt));
      }
      throw new Error(label + " failed after retries: " + (lastError?.message || "unknown error"));
    }
    for (const editionId of ["eng_kjv", "BSB", "ENGWEBP", "twi_asa", "twi_aka", "ewe_bib", "ada_bib", "nzi_bib"]) {
      const catalogue = await fetchCheckedJson(bibleApi + "/" + editionId + "/books.json", editionId + " book catalogue");
      const books = catalogue.books || [];
      const expectedBooks = Number(catalogue.translation?.numberOfBooks || 0);
      if (!expectedBooks || books.length !== expectedBooks) throw new Error(editionId + " book catalogue mismatch: expected " + expectedBooks + ", found " + books.length + ".");
      const ids = new Set(books.map(book => book.id));
      if (ids.size !== books.length) throw new Error(editionId + " contains duplicate or missing book identifiers.");
      if (books.some(book => !Number.isInteger(Number(book.numberOfChapters)) || Number(book.numberOfChapters) < 1)) {
        throw new Error(editionId + " has a book with missing or invalid chapter counts.");
      }
      const routes = books.flatMap(book => Array.from(
        { length: Number(book.numberOfChapters) },
        (_, index) => ({ book: book.id, chapter: index + 1 })
      ));
      let cursor = 0;
      const workers = Array.from({ length: 8 }, async () => {
        while (cursor < routes.length) {
          const route = routes[cursor++];
          const label = editionId + " " + route.book + " " + route.chapter;
          const chapterData = await fetchCheckedJson(
            bibleApi + "/" + editionId + "/" + encodeURIComponent(route.book) + "/" + route.chapter + ".json",
            label
          );
          const verses = (chapterData.chapter?.content || []).filter(item => item.type === "verse");
          if (!verses.length) throw new Error(label + " returned no verse content.");
        }
      });
      await Promise.all(workers);
      const expectedChapters = Number(catalogue.translation?.totalNumberOfChapters || 0);
      if (expectedChapters && routes.length !== expectedChapters) throw new Error(editionId + " chapter count mismatch: expected " + expectedChapters + ", found " + routes.length + ".");
      editionChecks[editionId] = {
        books: books.length,
        chapters: routes.length,
        everyChapterRouteVerified: routes.length,
        everyChapterHasVerses: true
      };
    }

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const layout = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth, startCards: document.querySelectorAll("#easyStart .easy-start-card").length }));
      if (layout.document > layout.viewport + 1) {
        const offenders = await page.evaluate(() => [...document.querySelectorAll("body *")].map(el => {
          const r = el.getBoundingClientRect();
          return {tag:el.tagName,id:el.id,cls:typeof el.className==="string"?el.className:"",left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scroll:el.scrollWidth,client:el.clientWidth};
        }).filter(x => x.right > window.innerWidth + 1 && x.width > 0).sort((a,b)=>b.right-a.right).slice(0,15));
        throw new Error("Horizontal overflow at " + width + "px: " + JSON.stringify({layout,offenders}));
      }
      if (layout.startCards !== 3) throw new Error("Simple start actions missing at " + width + "px.");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const selector of ["#discover", "#growthDashboard", "#studyWorkspace", ".compare", "#downloadTranslation", "#ghanaLanguageNote"]) {
      if (!(await page.locator(selector).isVisible())) throw new Error("Existing Bible ecosystem section must remain visible: " + selector);
    }

    await page.waitForFunction(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registrations = await navigator.serviceWorker.getRegistrations();
      return registrations.some(item => item.active && new URL(item.active.scriptURL).pathname.endsWith("/prynce-sw.js"));
    }, { timeout: 25000 });
    await page.waitForFunction(async () => {
      const worker = await fetch("./prynce-sw.js").then(response => response.text());
      const cacheName = worker.match(/const SHELL_CACHE = "([^"]+)"/)?.[1];
      if (!cacheName) return false;
      const cache = await caches.open(cacheName);
      return (await cache.keys()).length >= 25;
    }, { timeout: 30000 });
    const offlineShell = await page.evaluate(async () => {
      const worker = await fetch("./prynce-sw.js").then(response => response.text());
      const cacheName = worker.match(/const SHELL_CACHE = "([^"]+)"/)?.[1];
      if (!cacheName) throw new Error("Could not identify the active PRYNCE offline shell cache.");
      const cache = await caches.open(cacheName);
      const assets = ["home-experience.css", "home-experience.js", "easy-mode.css", "easy-mode.js", "digital-reader.js", "liquid-glass-reader.css", "reader-study.css", "reader-study.js", "prynce-visibility-restoration.css", "bible-first-glass.css", "ecosystem-liquid-glass.css", "ecosystem-controls.js", "immersive-library.css", "immersive-library.js", "immersive-chapter-deck.css", "immersive-chapter-deck.js", "synchronized-listening-dock.css", "synchronized-listening-dock.js", "scripture-video-library.js", "prynce-full-ecosystem.css", "psl-apple-reference-upgrade.css"];
      return Promise.all(assets.map(async path => ({ path, cached: !!(await cache.match(new URL("./" + path, location.href).href)) })));
    });
    const missing = offlineShell.filter(item => !item.cached).map(item => item.path);
    if (missing.length) throw new Error("Required child-friendly homepage assets are missing from the offline shell cache: " + missing.join(", "));

    offline = true;
    await page.context().setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
    try {
      await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    } catch (error) {
      const offlineDiagnostic = await page.evaluate(async () => {
        const status = document.querySelector("#readerStatus")?.textContent;
        const db = await new Promise((resolve, reject) => { const req = indexedDB.open("prynce-bible-library", 2); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
        const saved = await new Promise((resolve, reject) => { const req = db.transaction("chapters").objectStore("chapters").get("prynce-chapter:eng_kjv:GEN:1"); req.onsuccess = () => resolve(!!req.result?.data); req.onerror = () => reject(req.error); });
        return { online: navigator.onLine, status, savedGenesis1: saved, verseText: document.querySelector("#verseList")?.innerText?.slice(0, 250) };
      });
      throw new Error("Offline Genesis reopen diagnostic: " + JSON.stringify(offlineDiagnostic) + "; " + error.message);
    }
    const offlineVerses = await page.locator("#verseList .verse-item").count();
    // Verify the continuous reader saves a visible verse anchor and restores it after reload.
    const positionKey = "prynce-digital-position:" + [
      await page.locator("#bibleTranslation").inputValue(),
      await page.locator("#bibleBook").inputValue(),
      await page.locator("#bibleChapter").inputValue()
    ].join(":");
    await page.locator("#verseList .verse-item").nth(4).scrollIntoViewIfNeeded();
    await page.waitForFunction(key => !!localStorage.getItem(key), positionKey, { timeout: 10000 });
    const savedPosition = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), positionKey);
    if (!savedPosition?.verse) throw new Error("Digital reader did not persist the current verse position.");
    await page.reload({ waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector("#verseList .verse-item", { timeout: 30000 });
    await page.waitForFunction(key => {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      const target = [...document.querySelectorAll("#verseList .verse-item")].find(item => item.querySelector(".verse-number")?.textContent?.trim() === String(saved?.verse));
      return !!target && Math.abs(target.getBoundingClientRect().top - (document.querySelector(".topbar")?.getBoundingClientRect().height || 0) - Number(saved.offset)) < 80;
    }, positionKey, { timeout: 15000 });

    if (await page.locator("#digitalReaderProgress").count() !== 1) throw new Error("Digital reading progress bar is missing.");
    if (await page.locator(".digital-listen-dock").count() !== 1) throw new Error("Digital listening dock is missing.");
    if (!offlineVerses) throw new Error("Previously loaded Scripture did not reopen offline.");
    if (await page.locator("#easyStart .easy-start-card").count() !== 3) throw new Error("Child-friendly home actions did not survive offline reload.");
    await page.context().setOffline(false);

    if (errors.length) throw new Error("Browser errors: " + errors.join(" | "));
    const ghanaSamples = {};
    for (const [id, book] of [["twi_asa","GEN"],["twi_aka","GEN"],["ewe_bib","GEN"],["ada_bib","PSA"],["nzi_bib","LUK"]]) {
      const response = await fetch(bibleApi + "/" + id + "/" + book + "/1.json");
      if (!response.ok) throw new Error(id + " sample chapter failed: HTTP " + response.status);
      const chapter = await response.json();
      const verses = (chapter.chapter?.content || []).filter(item => item.type === "verse");
      if (!verses.length) throw new Error(id + " sample chapter returned no verses.");
      ghanaSamples[id] = { book, verses: verses.length };
    }
    process.stdout.write(JSON.stringify({ ok: true, firstChapterVerses, ghanaSamples, scriptureSearch: "John 3:16", editionChecks, offlineShell, offlineVerses }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
