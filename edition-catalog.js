/* PRYNCE BIBLE — in-reader edition catalogue.
 * Only editions actually returned by the connected Scripture catalogue are opened.
 * Text/audio rights remain governed by each edition's own licence metadata.
 */
(() => {
  "use strict";
  const API = "https://bible.helloao.org/api";
  const editions = [
    {n:29, id:"NABRE", name:"New American Bible Revised Edition", aliases:["new american bible revised edition","nab revised edition","nabre"]},
    {n:30, id:"NJB", name:"New Jerusalem Bible", aliases:["new jerusalem bible","njb"]},
    {n:31, id:"JB", name:"Jerusalem Bible", aliases:["jerusalem bible","jb"]},
    {n:32, id:"CPDV", name:"Catholic Public Domain Version", aliases:["catholic public domain version","cpdv"]},
    {n:33, id:"KNOX", name:"Knox Bible", aliases:["knox bible","ronald knox","knox translation"]},
    {n:34, id:"AMP", name:"Amplified Bible", aliases:["amplified bible","amp"]},
    {n:35, id:"AMPC", name:"Amplified Bible Classic Edition", aliases:["amplified bible classic edition","amp classic","ampc"]},
    {n:36, id:"TLB", name:"The Living Bible", aliases:["the living bible","living bible","tlb"]},
    {n:37, id:"MSG", name:"The Message", aliases:["the message","msg"]},
    {n:38, id:"PHILLIPS", name:"J.B. Phillips New Testament", aliases:["j.b. phillips new testament","jb phillips","phillips new testament"]},
    {n:39, id:"VOICE", name:"The Voice", aliases:["the voice","voice bible"]},
    {n:40, id:"NIRV", name:"New International Reader's Version", aliases:["new international reader's version","new international readers version","nirv"]}
  ];
  const normalize = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const label = item => [item.englishName,item.name,item.shortName,item.id].map(normalize).filter(Boolean);
  function matchEdition(item, translations) {
    const aliases = item.aliases.map(normalize);
    return translations.find(t => {
      const values = label(t);
      return aliases.some(a => values.includes(a) || values.some(v => v === a || v.startsWith(a + " ") || a.startsWith(v + " ")));
    }) || null;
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
    `;
    document.head.appendChild(style);
  }
  function mount(translations) {
    const reader = document.getElementById("read");
    if (!reader || document.getElementById("editionLibrary")) return;
    addStyles();
    const section = create("section");
    section.id = "editionLibrary";
    const eyebrow = create("p","eyebrow","PRYNCE BIBLE LIBRARY · EDITIONS 29–40");
    const heading = create("h2","","Your Bible editions, inside PRYNCE");
    const intro = create("p","intro","Choose an edition to open it in the PRYNCE reader. Available chapter recordings use the built-in PRYNCE player.");
    const status = create("p","status","Checking the connected Scripture catalogue…");
    status.setAttribute("role","status");
    const grid = create("div","edition-grid");
    section.append(eyebrow,heading,intro,status,grid);
    reader.appendChild(section);
    let available = 0;
    editions.forEach(item => {
      const translation = matchEdition(item, translations);
      const card = create("article","edition-card");
      const title = create("h3","",item.n + ". " + item.name);
      const meta = create("p","edition-meta",translation
        ? ((translation.languageEnglishName || translation.language || "Language not specified") + " · " + (translation.numberOfBooks || "?") + " books")
        : "Not found under this exact edition name in the connected open catalogue.");
      const licence = translation?.license || null;
      const rightsCleared = !!(licence?.publicDomain ||
        (licence?.commercialUse === "allowed" && licence?.derivatives === "allowed"));
      const license = !translation
        ? "Text/audio not connected"
        : licence?.publicDomain
          ? "Public domain · catalogue confirmed"
          : rightsCleared
            ? "Commercial use and derivatives allowed"
            : "Licence not cleared for commercial in-reader use";
      const rights = create("p","edition-meta",license);
      const action = create("button","",rightsCleared ? "Open in PRYNCE Reader" : (translation ? "Rights not cleared" : "Not yet available in reader"));
      if (rightsCleared) {
        available++;
        action.addEventListener("click",() => {
          document.dispatchEvent(new CustomEvent("prynce:open-edition",{detail:{id:translation.id,name:item.name}}));
        });
      } else {
        action.disabled = true;
        action.title = "This edition stays disabled until the catalogue confirms public-domain status or commercial and derivative-use permission.";
      }
      card.append(title,meta,rights,action);
      grid.appendChild(card);
    });
    status.textContent = available + " of these 12 editions are matched and cleared for in-reader commercial use. Unmatched or uncleared editions remain disabled; no external publisher redirects or substitute texts are used.";
  }
  const savedLowData=localStorage.getItem("prynce-low-data-mode");
  const connection=navigator.connection;
  const lowData=savedLowData==="true"||(savedLowData===null&&(connection?.saveData===true||["slow-2g","2g"].includes(connection?.effectiveType||"")));
  if(lowData){
    const reader=document.getElementById("read");
    if(reader&&!document.getElementById("editionLibrary")){
      addStyles();
      const section=create("section");section.id="editionLibrary";
      section.append(create("p","eyebrow","LOW-DATA MODE"),create("h2","","Compact Bible library is active"),create("p","status","The extended edition catalogue is paused to save mobile data. The two confirmed public-domain English Bibles in the reader remain free and available. Turn off Low-data mode to browse the wider verified catalogue."));
      const button=create("button","","Browse all free Bible editions");
      button.addEventListener("click",()=>{localStorage.setItem("prynce-low-data-mode","false");window.location.reload();});
      section.append(button);reader.appendChild(section);
    }
    return;
  }
  fetch(API + "/available_translations.json",{headers:{Accept:"application/json"}})
    .then(response => { if (!response.ok) throw new Error("Catalogue request failed (" + response.status + ")"); return response.json(); })
    .then(data => mount((data.translations || []).filter(t => t.availableFormats?.includes("json"))))
    .catch(error => {
      const reader = document.getElementById("read");
      if (!reader || document.getElementById("editionLibrary")) return;
      addStyles();
      const notice = create("section");
      notice.id = "editionLibrary";
      notice.append(create("h2","","PRYNCE Bible editions 29–40"),create("p","status","The live edition catalogue could not be reached. No edition has been marked playable. " + error.message));
      reader.appendChild(notice);
    });
})();
