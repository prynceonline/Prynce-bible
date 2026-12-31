/* PRYNCE BIBLE v3 — 3D book navigator and persistent reading command centre.
   Uses the live translation/book selectors as the source of truth. */
(()=>{"use strict";
 const reader=document.getElementById("read"),bookSelect=document.getElementById("bibleBook"),chapterSelect=document.getElementById("bibleChapter"),translation=document.getElementById("bibleTranslation");
 if(!reader||!bookSelect||!chapterSelect||document.getElementById("prynceBookLibrary"))return;
 const $=id=>document.getElementById(id),KEY="prynce-reader-appearance-v2";
 const defaults={leading:"1.88",motion:false};
 let prefs={...defaults};try{prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(_){}
 const library=document.createElement("section");library.id="prynceBookLibrary";library.setAttribute("aria-labelledby","ecoLibraryTitle");
 library.innerHTML='<div class="eco-library-heading"><div><span class="eco-library-kicker">YOUR SCRIPTURE LIBRARY</span><h3 id="ecoLibraryTitle">Explore the Bible</h3></div><span class="eco-library-count" id="ecoLibraryCount" aria-live="polite">Loading books…</span></div><div class="eco-library-tools"><input class="eco-library-search" id="ecoBookSearch" type="search" placeholder="Search books…" aria-label="Search Bible books"><div class="eco-library-filters" role="group" aria-label="Filter books"><button type="button" data-testament="all" aria-pressed="true">All</button><button type="button" data-testament="old" aria-pressed="false">Old Testament</button><button type="button" data-testament="new" aria-pressed="false">New Testament</button></div></div><div class="eco-book-grid" id="ecoBookGrid" aria-label="Available Bible books"></div>';
 const readerBox=reader.querySelector(".reader-box");if(readerBox)readerBox.insertAdjacentElement("afterend",library);else reader.insertBefore(library,reader.firstChild);
 const settings=document.createElement("details");settings.id="prynceReadingSettings";
 settings.innerHTML='<summary>Reading appearance <span id="ecoAppearanceSummary">Personalise your Scripture</span></summary><div class="eco-reading-settings-body"><div class="eco-setting-group"><span>Text size</span><div class="eco-setting-buttons"><button type="button" data-font="down" aria-label="Decrease text size">A−</button><button type="button" data-font="up" aria-label="Increase text size">A+</button></div></div><div class="eco-setting-group"><span>Line spacing</span><div class="eco-setting-buttons"><button type="button" data-leading="1.65">Compact</button><button type="button" data-leading="1.88">Comfort</button><button type="button" data-leading="2.05">Relaxed</button></div></div><div class="eco-setting-group"><span>Reader theme</span><div class="eco-setting-buttons"><button type="button" id="ecoThemeButton">Change theme</button></div></div></div>';
 library.insertAdjacentElement("afterend",settings);
 const search=$("ecoBookSearch"),grid=$("ecoBookGrid"),count=$("ecoLibraryCount");
 let testament="all",lastSignature="";
 function bookOptions(){return [...bookSelect.options].filter(o=>o.value&&o.value!=="Loading books…");}
 function render(){
  const options=bookOptions(),term=(search.value||"").trim().toLocaleLowerCase(),isFull=options.length>=40;
  const filtered=options.filter((o,i)=>{
   const group=!isFull?"all":i<39?"old":"new";
   return (testament==="all"||!isFull||group===testament)&&o.textContent.toLocaleLowerCase().includes(term);
  });
  count.textContent=options.length+" available "+(options.length===1?"book":"books");
  grid.replaceChildren();
  if(!filtered.length){const empty=document.createElement("p");empty.className="eco-book-empty";empty.textContent="No books match this search.";grid.append(empty);}
  filtered.forEach(option=>{
   const originalIndex=options.indexOf(option),button=document.createElement("button");
   button.type="button";button.className="eco-book-card";button.dataset.book=option.value;
   button.setAttribute("aria-pressed",String(option.value===bookSelect.value));
   const index=document.createElement("span");index.className="eco-book-index";index.textContent=String(originalIndex+1).padStart(2,"0");
   const title=document.createElement("strong");title.textContent=option.textContent;
   const small=document.createElement("small");small.textContent=originalIndex<39&&isFull?"Old Testament":originalIndex>=39&&isFull?"New Testament":"Available edition";
   button.append(index,title,small);button.addEventListener("click",()=>{
    if(bookSelect.value!==option.value){bookSelect.value=option.value;bookSelect.dispatchEvent(new Event("change",{bubbles:true}));}
    render();$("read")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
   });
   grid.append(button);
  });
  const filters=library.querySelectorAll("[data-testament]");
  filters.forEach(button=>{button.setAttribute("aria-pressed",String(button.dataset.testament===testament));button.disabled=!isFull&&button.dataset.testament!=="all";});
  const signature=options.map(o=>o.value).join("|");
  lastSignature=signature;
 }
 function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(_){}
  const list=$("verseList");if(list)list.style.setProperty("--prynce-verse-leading",prefs.leading);
  settings.querySelectorAll("[data-leading]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.leading===prefs.leading)));
  const note=$("ecoAppearanceSummary");if(note)note.textContent="Line spacing · "+({1.65:"Compact",1.88:"Comfort",2.05:"Relaxed"}[prefs.leading]||"Comfort");
 }
 library.addEventListener("click",event=>{const filter=event.target.closest("[data-testament]");if(!filter)return;testament=filter.dataset.testament;render();});
 search.addEventListener("input",render);
 bookSelect.addEventListener("change",render);
 translation?.addEventListener("change",()=>{testament="all";search.value="";setTimeout(render,0);});
 const observer=new MutationObserver(()=>{const sig=bookOptions().map(o=>o.value).join("|");if(sig!==lastSignature)render();});
 observer.observe(bookSelect,{childList:true,subtree:true});
 settings.addEventListener("click",event=>{
  const font=event.target.closest("[data-font]");
  if(font){$(font.dataset.font==="up"?"fontUp":"fontDown")?.click();return;}
  const leading=event.target.closest("[data-leading]");
  if(leading){prefs.leading=leading.dataset.leading;save();return;}
 });
 $("ecoThemeButton").addEventListener("click",()=>{
  const theme=$("readerThemeToggle");if(theme){theme.click();return;}
  const dark=document.body.classList.contains("prynce-night-mode");
  document.body.classList.toggle("prynce-night-mode",!dark);
  const nav=$("prynceEcosystemDock")?.querySelector('[data-eco="night"]');
  if(nav){nav.setAttribute("aria-pressed",String(!dark));nav.textContent=dark?"Night":"Day";}
 });
 save();render();
})();