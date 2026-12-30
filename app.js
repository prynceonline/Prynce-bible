const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  }));
}
document.getElementById("year").textContent = new Date().getFullYear();
const audio = document.getElementById("prynceAudio");
const audioFile = document.getElementById("audioFile");
const audioUrl = document.getElementById("audioUrl");
const loadAudio = document.getElementById("loadAudio");
const playerStatus = document.getElementById("playerStatus");
let localAudioUrl = null;
if (audioFile && audio) {
  audioFile.addEventListener("change", () => {
    const file = audioFile.files && audioFile.files[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    localAudioUrl = URL.createObjectURL(file);
    audio.src = localAudioUrl;
    audio.load();
    if (playerStatus) playerStatus.textContent = "Ready: " + file.name;
  });
}
if (loadAudio && audio && audioUrl) {
  loadAudio.addEventListener("click", () => {
    const value = audioUrl.value.trim();
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Use an HTTP or HTTPS audio URL.");
      audio.src = parsed.href;
      audio.load();
      if (playerStatus) playerStatus.textContent = "Audio source loaded. Press play to listen.";
    } catch (error) {
      if (playerStatus) playerStatus.textContent = "Enter a valid direct HTTPS or HTTP audio file URL.";
    }
  });
}
if (audio) audio.addEventListener("error", () => {
  if (playerStatus) playerStatus.textContent = "This audio could not be played. Check the link, format, access and provider permissions.";
});

/* PRYNCE BIBLE live Scripture reader: fetch one requested chapter/passage at a time. */
(() => {
  const API = "https://bible-api.com";
  const translationSelect = document.getElementById("bibleTranslation");
  const bookSelect = document.getElementById("bibleBook");
  const chapterSelect = document.getElementById("bibleChapter");
  const loadButton = document.getElementById("loadChapter");
  const searchForm = document.getElementById("verseSearch");
  const searchInput = document.getElementById("verseReference");
  const status = document.getElementById("readerStatus");
  const list = document.getElementById("verseList");
  if (!translationSelect || !bookSelect || !chapterSelect || !list) return;

  let books = [];
  const safeText = value => String(value ?? "");
  const setStatus = message => { status.textContent = message; };
  const addOption = (select, value, label) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    select.appendChild(option);
  };
  const renderVerses = (verses, heading) => {
    list.replaceChildren();
    if (!Array.isArray(verses) || !verses.length) {
      const empty = document.createElement("p");
      empty.className = "reader-placeholder";
      empty.textContent = "No verses were returned for this selection.";
      list.appendChild(empty);
      return;
    }
    verses.forEach(verse => {
      const row = document.createElement("article");
      row.className = "verse-item";
      const number = document.createElement("span");
      number.className = "verse-number";
      number.textContent = safeText(verse.verse);
      const text = document.createElement("p");
      text.className = "verse-text";
      text.textContent = safeText(verse.text).trim();
      const save = document.createElement("button");
      save.type = "button";
      save.className = "verse-save";
      const key = "prynce-bible-bookmarks";
      const reference = safeText(verse.book || heading) + " " + safeText(verse.chapter) + ":" + safeText(verse.verse);
      const getSaved = () => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
      const updateLabel = () => { save.textContent = getSaved().some(item => item.reference === reference && item.translation === translationSelect.value) ? "★ Saved" : "☆ Save"; };
      save.addEventListener("click", () => {
        const saved = getSaved();
        const index = saved.findIndex(item => item.reference === reference && item.translation === translationSelect.value);
        if (index >= 0) saved.splice(index, 1);
        else saved.push({reference, translation: translationSelect.value, text: text.textContent});
        try { localStorage.setItem(key, JSON.stringify(saved)); updateLabel(); }
        catch { setStatus("Bookmarks could not be saved on this device."); }
      });
      updateLabel();
      row.append(number, text, save);
      list.appendChild(row);
    });
  };

  async function loadBooks() {
    const translation = translationSelect.value;
    setStatus("Loading books…");
    bookSelect.replaceChildren();
    chapterSelect.replaceChildren();
    const response = await fetch(API + "/data/" + encodeURIComponent(translation));
    if (!response.ok) throw new Error("Could not load the book list (" + response.status + ").");
    const data = await response.json();
    books = data.books || [];
    books.forEach(book => addOption(bookSelect, book.id, book.name));
    await loadChapters();
  }

  async function loadChapters() {
    const translation = translationSelect.value;
    const book = bookSelect.value;
    if (!book) return;
    setStatus("Loading chapter list…");
    const response = await fetch(API + "/data/" + encodeURIComponent(translation) + "/" + encodeURIComponent(book));
    if (!response.ok) throw new Error("Could not load chapters (" + response.status + ").");
    const data = await response.json();
    const chapters = data.chapters || [];
    chapterSelect.replaceChildren();
    chapters.forEach(chapter => addOption(chapterSelect, chapter.chapter, String(chapter.chapter)));
    await loadChapter();
  }

  async function loadChapter() {
    const translation = translationSelect.value;
    const book = bookSelect.value;
    const chapter = chapterSelect.value;
    if (!book || !chapter) return;
    const bookName = bookSelect.options[bookSelect.selectedIndex]?.textContent || book;
    setStatus("Loading " + bookName + " " + chapter + "…");
    list.replaceChildren();
    const response = await fetch(API + "/data/" + encodeURIComponent(translation) + "/" + encodeURIComponent(book) + "/" + encodeURIComponent(chapter));
    if (!response.ok) throw new Error("Could not load this chapter (" + response.status + ").");
    const data = await response.json();
    renderVerses(data.verses, bookName + " " + chapter);
    setStatus((data.verses || []).length + " verses loaded · " + (data.translation?.name || translation) + " · " + (data.translation?.license || "Check edition licence"));
  }

  async function searchPassage(reference) {
    const translation = translationSelect.value;
    setStatus("Searching Scripture for " + reference + "…");
    list.replaceChildren();
    const url = API + "/" + encodeURIComponent(reference).replace(/%20/g, "+") + "?translation=" + encodeURIComponent(translation);
    const response = await fetch(url);
    if (!response.ok) throw new Error("Passage not found or unavailable (" + response.status + ").");
    const data = await response.json();
    renderVerses(data.verses, data.reference || reference);
    setStatus((data.verses || []).length + " verses found · " + (data.translation_name || translation));
  }

  translationSelect.addEventListener("change", () => loadBooks().catch(error => setStatus(error.message)));
  bookSelect.addEventListener("change", () => loadChapters().catch(error => setStatus(error.message)));
  loadButton?.addEventListener("click", () => loadChapter().catch(error => setStatus(error.message)));
  searchForm?.addEventListener("submit", event => {
    event.preventDefault();
    const reference = searchInput.value.trim();
    if (reference) searchPassage(reference).catch(error => setStatus(error.message));
  });

  fetch(API + "/data")
    .then(response => { if (!response.ok) throw new Error("Translation catalogue is unavailable."); return response.json(); })
    .then(data => {
      const translations = (data.translations || []).filter(item => /public domain|cc by/i.test(item.license || ""));
      translationSelect.replaceChildren();
      translations.forEach(item => addOption(translationSelect, item.identifier, item.name + " — " + item.license));
      const preferred = translations.find(item => item.identifier === "web");
      if (preferred) translationSelect.value = preferred.identifier;
      return loadBooks();
    })
    .catch(error => setStatus(error.message + " Check your connection and try again."));
})();
