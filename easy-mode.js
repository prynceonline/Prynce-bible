/* PRYNCE BIBLE — one-tap simple mode, automatic chapter reading and Scripture-reference opening. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const scrollTo = id => $(id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  const openReference = reference => {
    const input = $("verseReference");
    const form = $("verseSearch");
    if (!input || !form) return;
    input.value = reference;
    form.requestSubmit();
    scrollTo("read");
  };
  function addSimpleHome() {
    const hero = document.querySelector(".bible-hero");
    if (!hero || $("easyStart")) return;
    const section = document.createElement("section");
    section.id = "easyStart";
    section.className = "easy-start easy-motion";
    section.setAttribute("aria-label", "Simple Bible start");
    section.innerHTML = `
      <div class="easy-start-inner">
        <div class="easy-start-heading">
          <span class="easy-start-mark" aria-hidden="true">✝</span>
          <div><h2>Let's open the Bible!</h2><p>Three big steps. Tap what you want to do.</p></div>
        </div>
        <div class="easy-start-grid">
          <button class="easy-start-card" type="button" data-easy-action="read">
            <span class="easy-icon" aria-hidden="true">📖</span>
            <span><strong>Read the Bible</strong><small>Choose a Bible book and start reading.</small></span>
          </button>
          <button class="easy-start-card" type="button" data-easy-action="listen">
            <span class="easy-icon" aria-hidden="true">🔊</span>
            <span><strong>Read it to me</strong><small>Press once to hear Scripture and continue chapter by chapter.</small></span>
          </button>
          <button class="easy-start-card" type="button" data-easy-action="watch">
            <span class="easy-icon" aria-hidden="true">🎬</span>
            <span><strong>Watch Bible videos</strong><small>Watch teaching from verified publishers.</small></span>
          </button>
        </div>
        <p class="easy-start-hint"><strong>Little tip:</strong> You can tap any purple Bible reference to open that passage.</p>
      </div>`;
    hero.insertAdjacentElement("afterend", section);
    section.addEventListener("click", event => {
      const button = event.target.closest("[data-easy-action]");
      if (!button) return;
      const action = button.dataset.easyAction;
      if (action === "read") {
        scrollTo("read");
        $("loadChapter")?.focus({ preventScroll: true });
      } else if (action === "listen") {
        scrollTo("read");
        startAutomaticReading();
      } else if (action === "watch") {
        scrollTo("inspiration");
        const first = [...($("inspirationVideoGrid")?.querySelectorAll("button") || [])].find(button => button.textContent.trim().startsWith("▶ Watch"));
        if (first) window.setTimeout(() => first.click(), reduceMotion ? 0 : 450);
      }
    });
    const player = document.createElement("div");
    player.className = "easy-player-launch";
    player.innerHTML = '<p><strong>Automatic Bible reading</strong><br>Start with one tap. The player can continue to the next chapter.</p><button type="button" id="easyStartPlayer">▶ Start listening</button>';
    const reader = $("read");
    reader?.querySelector(".reader-box")?.insertAdjacentElement("afterend", player);
    $("easyStartPlayer")?.addEventListener("click", startAutomaticReading);
  }
  function startAutomaticReading() {
    const button = $("easyStartPlayer");
    const continuous = $("continuousBibleReading");
    if (button) { button.disabled = true; button.textContent = "Preparing your Bible…"; }
    if (continuous && !continuous.checked) {
      continuous.checked = true;
      continuous.dispatchEvent(new Event("change", { bubbles: true }));
    }
    const beginPlayback = () => {
      const audioPanel = $("chapterAudioPanel");
      const play = $("playChapterAudio");
      const speak = $("speakChapter");
      if (audioPanel && !audioPanel.hidden && play && !play.disabled) {
        play.click();
      } else if (speak) {
        // Speech starts inside the visitor's tap flow when the chapter is
        // already loaded. If loading was required, this call follows the
        // reader's async completion and the browser may require one more tap.
        speak.click();
      }
      if (button) { button.disabled = false; button.textContent = "▶ Start listening"; }
      scrollTo("listen");
    };
    if ($("verseList")?.querySelector(".verse-item")) {
      beginPlayback();
      return;
    }
    $("loadChapter")?.click();
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if ($("verseList")?.querySelector(".verse-item")) {
        window.clearInterval(timer);
        beginPlayback();
      } else if (attempts >= 60) {
        window.clearInterval(timer);
        if (button) { button.disabled = false; button.textContent = "▶ Try listening again"; }
        const playerStatus = $("playerStatus");
        if (playerStatus) playerStatus.textContent = $("readerStatus")?.textContent || "The chapter did not finish loading. Check your connection or try a saved offline chapter.";
      }
    }, 400);
  }
  function addBottomNavigation() {
    if ($("easyBottomNav")) return;
    const nav = document.createElement("nav");
    nav.id = "easyBottomNav";
    nav.className = "easy-bottom-nav";
    nav.setAttribute("aria-label", "Quick Bible navigation");
    nav.innerHTML = '<button type="button" data-target="read"><span aria-hidden="true">📖</span>Read</button><button type="button" data-target="listen"><span aria-hidden="true">🔊</span>Listen</button><button type="button" data-target="inspiration"><span aria-hidden="true">🎬</span>Watch</button>';
    document.body.append(nav);
    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-target]");
      if (!button) return;
      if (button.dataset.target === "listen") {
        scrollTo("read");
        startAutomaticReading();
        return;
      }
      scrollTo(button.dataset.target);
    });
  }
  const bookPattern = "(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|(?:1|2|3)\\s*Samuel|(?:1|2)\\s*Kings|(?:1|2)\\s*Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song\\s+of\\s+Solomon|Song\\s+of\\s+Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|(?:1|2)\\s*Corinthians|Galatians|Ephesians|Philippians|Colossians|(?:1|2)\\s*Thessalonians|(?:1|2)\\s*Timothy|Titus|Philemon|Hebrews|James|(?:1|2)\\s*Peter|(?:1|2|3)\\s*John|Jude|Revelation)";
  const referenceRegex = new RegExp("\\b(" + bookPattern + ")\\s+(\\d{1,3})(?::(\\d{1,3})(?:\\s*[-–]\\s*(\\d{1,3}))?)?\\b", "gi");
  function linkReferences(root) {
    if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
    const skip = "SCRIPT,STYLE,TEXTAREA,INPUT,SELECT,BUTTON,A,IFRAME,CODE,PRE";
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent || parent.closest(skip) || parent.closest("#verseList")) return NodeFilter.FILTER_REJECT;
        if (!node.nodeValue || !referenceRegex.test(node.nodeValue)) { referenceRegex.lastIndex = 0; return NodeFilter.FILTER_REJECT; }
        referenceRegex.lastIndex = 0;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const value = node.nodeValue;
      referenceRegex.lastIndex = 0;
      let last = 0, match;
      const fragment = document.createDocumentFragment();
      while ((match = referenceRegex.exec(value))) {
        if (match.index > last) fragment.append(document.createTextNode(value.slice(last, match.index)));
        const ref = match[1].replace(/\\s+/g, " ") + " " + match[2] + (match[3] ? ":" + match[3] + (match[4] ? "–" + match[4] : "") : "");
        const link = document.createElement("button");
        link.type = "button";
        link.className = "easy-reference";
        link.textContent = match[0];
        link.setAttribute("aria-label", "Open Bible passage " + ref);
        link.addEventListener("click", () => openReference(ref));
        fragment.append(link);
        last = match.index + match[0].length;
      }
      if (last < value.length) fragment.append(document.createTextNode(value.slice(last)));
      node.parentNode?.replaceChild(fragment, node);
    });
  }
  function watchForReferences() {
    linkReferences(document.body);
    const observer = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) linkReferences(node);
      }));
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  function init() {
    addSimpleHome();
    addBottomNavigation();
    watchForReferences();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();