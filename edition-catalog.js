/* PRYNCE BIBLE — exact-match priority edition catalogue.
 * The global library remains the full catalogue. This panel highlights requested editions.
 * No fuzzy matching: an edition is never represented by a different language or translation.
 */
(() => {
  "use strict";
  const API = "https://bible.helloao.org/api";
  const editions = [
    {name:"King James Version (KJV)",aliases:["king james version","kjv"]},
    {name:"New International Version (NIV)",aliases:["new international version","niv"]},
    {name:"New Revised Standard Version (NRSV)",aliases:["new revised standard version","nrsv"]},
    {name:"New American Standard Bible (NASB)",aliases:["new american standard bible","nasb"]},
    {name:"New King James Version (NKJV)",aliases:["new king james version","nkjv"]},
    {name:"English Standard Version (ESV)",aliases:["english standard version","esv"]},
    {name:"New Living Translation (NLT)",aliases:["new living translation","nlt"]},
    {name:"Berean Standard Bible (BSB)",aliases:["berean standard bible","bsb"]},
    {name:"World English Bible (WEB)",aliases:["world english bible","web"]}
  ];
  const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const label = item => [item.englishName,item.name,item.shortName,item.id].map(normalize).filter(Boolean);

  function matchEdition(item, translations) {
    const aliases = item.aliases.map(normalize);
    return translations.find(translation => label(translation).some(value => aliases.includes(value))) || null;
  }

  function create(tag, cls, value) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (value !== undefined) node.textContent = value;
    return node;
  }

  function addStyles() {
    if (document.getElementById("prynceEditionStyles")) return;
    const style = create("style");
    style.id = "prynceEditionStyles";
    style.textContent = `
      #editionLibrary{margin:2rem auto;max-width:1100px;padding:1.25rem;border:1px solid rgba(130,100,220,.2);border-radius:22px;background:var(--card,#fff)}
      #editionLibrary .edition-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:18px}
      #editionLibrary .edition-card{border:1px solid rgba(110,90,160,.2);border-radius:15px;padding:15px;background:var(--surface,#fff);display:flex;flex-direction:column;gap:9px;min-width:0}
      #editionLibrary .edition-card h3{font-size:1rem;margin:0;line-height:1.35}
      #editionLibrary .edition-meta{font-size:.82rem;opacity:.78;line-height:1.45}
      #editionLibrary .edition-status{font-size:.78rem;font-weight:650}
      #editionLibrary .edition-card button{border:0;border-radius:999px;padding:11px 14px;font-weight:700;cursor:pointer;background:var(--purple,#6541b8);color:white;margin-top:auto}
      #editionLibrary .edition-card button:disabled{opacity:.5;cursor:not-allowed}
      #editionLibrary .edition-license-link{font-size:.78rem;color:var(--purple,#6541b8);text-decoration:underline}
    `;
    document.head.appendChild(style);
  }

  function mount(translations) {
    const reader = document.getElementById("read");
    if (!reader || document.getElementById("editionLibrary")) return;
    addStyles();
    const section = create("section");
    section.id = "editionLibrary";
    const eyebrow = create("p","eyebrow","PRYNCE BIBLE LIBRARY · PRIORITY EDITIONS");
    const heading = create("h2","","Your Bible editions, inside PRYNCE");
    const intro = create("p","intro","Start with KJV, NIV, NRSV and other widely used editions. Each title is matched exactly to the connected catalogue; the global library below searches all other languages and editions.");
    const status = create("p","status","Checking exact edition names and reuse terms…");
    status.setAttribute("role","status");
    const grid = create("div","edition-grid");
    section.append(eyebrow,heading,intro,status,grid);
    reader.appendChild(section);

    let openCount = 0;
    let foundCount = 0;
    editions.forEach(item => {
      const translation = matchEdition(item, translations);
      const card = create("article","edition-card");
      card.append(create("h3","",item.name));

      const meta = create("p","edition-meta",translation
        ? ((translation.languageEnglishName || translation.languageName || translation.language || "Language not specified") + " · " + (translation.numberOfBooks || "?") + " books · " + translation.id)
        : "Not found under this exact name in the connected open catalogue.");
      card.append(meta);

      const licence = translation?.license || null;
      const rightsCleared = !!(licence?.publicDomain ||
        (licence?.commercialUse === "allowed" && licence?.derivatives === "allowed"));
      if (translation) foundCount++;

      const rightsText = !translation
        ? "Text is not connected; no substitute edition will be shown."
        : licence?.publicDomain
          ? "Public domain · confirmed by catalogue metadata."
          : rightsCleared
            ? "Commercial use and derivatives allowed by catalogue metadata."
            : "Publisher licence does not currently clear this in-app use.";
      card.append(create("p","edition-meta",rightsText));

      const action = create("button","",rightsCleared ? "Open in PRYNCE Reader" : (translation ? "Rights not cleared" : "Not in connected catalogue"));
      action.disabled = !rightsCleared;
      if (rightsCleared) {
        openCount++;
        action.addEventListener("click",() => {
          document.dispatchEvent(new CustomEvent("prynce:open-edition",{
            detail:{id:translation.id,name:item.name}
          }));
        });
      } else {
        action.title = "This edition stays disabled until it is found exactly and its licence permits this use.";
      }
      card.append(action);

      if (translation?.licenseUrl && !rightsCleared) {
        const link = create("a","edition-license-link","Review publisher licence");
        link.href = translation.licenseUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        card.append(link);
      }
      grid.append(card);
    });

    status.textContent = foundCount + " of " + editions.length + " priority editions are present in the connected catalogue; " + openCount + " are cleared to open here. Search the Global Bible Library for the full collection.";
  }

  const savedLowData = localStorage.getItem("prynce-low-data-mode");
  const lowData = savedLowData !== "false";
  if (lowData) {
    const reader = document.getElementById("read");
    if (reader && !document.getElementById("editionLibrary")) {
      addStyles();
      const section = create("section");
      section.id = "editionLibrary";
      section.append(
        create("p","eyebrow","LOW-DATA MODE"),
        create("h2","","Compact Bible library is active"),
        create("p","status","The extended edition catalogue is paused to save mobile data. Your saved chapters remain available. Turn off Low-data mode to browse the wider verified catalogue.")
      );
      const button = create("button","","Browse all free Bible editions");
      button.addEventListener("click",() => {
        localStorage.setItem("prynce-low-data-mode","false");
        window.location.reload();
      });
      section.append(button);
      reader.appendChild(section);
    }
    return;
  }

  fetch(API + "/available_translations.json",{headers:{Accept:"application/json"}})
    .then(response => {
      if (!response.ok) throw new Error("Catalogue request failed (" + response.status + ")");
      return response.json();
    })
    .then(data => mount((data.translations || []).filter(t => t.availableFormats?.includes("json"))))
    .catch(error => {
      const reader = document.getElementById("read");
      if (!reader || document.getElementById("editionLibrary")) return;
      addStyles();
      const notice = create("section");
      notice.id = "editionLibrary";
      notice.append(
        create("h2","","PRYNCE Bible editions"),
        create("p","status","The live edition catalogue could not be reached. No edition has been marked playable. " + error.message)
      );
      reader.appendChild(notice);
    });
})();
