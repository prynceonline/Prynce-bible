/* PRYNCE BIBLE — persistent digital Scripture reading.
 * Continuous vertical reading, true scroll progress, position restoration,
 * and a compact accessible listening dock. No dependencies or remote assets.
 */
(() => {
  "use strict";
  const reader=document.getElementById("read");
  const verses=document.getElementById("verseList");
  if(!reader||!verses||document.getElementById("digitalReaderProgress"))return;

  reader.classList.add("digital-reading-active");
  const progress=document.createElement("div");
  progress.id="digitalReaderProgress";
  progress.className="digital-reader-progress";
  progress.innerHTML='<div class="digital-reader-progress-top"><span class="digital-reader-kicker">DIGITAL SCRIPTURE</span><span id="digitalReaderPercent">0% read</span></div><div class="digital-reader-track" role="progressbar" aria-label="Chapter reading progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="digitalReaderBar"></span></div>';
  const actions=reader.querySelector(".reader-actions");
  if(actions)actions.insertAdjacentElement("afterend",progress);else reader.insertBefore(progress,verses);

  const dock=document.createElement("aside");
  dock.className="digital-listen-dock";
  dock.setAttribute("aria-label","PRYNCE Bible listening controls");
  dock.innerHTML='<div class="digital-dock-meta"><span class="digital-dock-mark" aria-hidden="true">♫</span><span class="digital-dock-copy"><strong id="digitalDockTitle">PRYNCE BIBLE</strong><small id="digitalDockSubtitle">Scroll through Scripture</small></span></div><div class="digital-dock-controls"><button type="button" id="digitalDockPlay" aria-label="Read chapter aloud" title="Read chapter aloud">▶</button><button type="button" id="digitalDockPause" aria-label="Pause or resume reading" title="Pause or resume reading">Ⅱ</button><button type="button" id="digitalDockNext" aria-label="Next chapter" title="Next chapter">›</button></div>';
  document.body.appendChild(dock);

  const $=id=>document.getElementById(id);
  const title=$("digitalDockTitle"),subtitle=$("digitalDockSubtitle");
  const play=$("digitalDockPlay"),pause=$("digitalDockPause"),next=$("digitalDockNext");
  const percent=$("digitalReaderPercent"),bar=$("digitalReaderBar"),track=progress.querySelector(".digital-reader-track");
  const book=$("bibleBook"),chapter=$("bibleChapter");
  const speak=$("speakChapter"),pauseMain=$("pauseSpeaking"),nextMain=$("nextChapter");
  const reduceMotion=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let activeKey="",restoredKey="",framePending=false;

  function chapterKey(){
    const translation=$("bibleTranslation")?.value||"";
    const bookId=book?.value||"";
    const chapterNo=chapter?.value||"";
    return translation&&bookId&&chapterNo?translation+":"+bookId+":"+chapterNo:"";
  }
  function storageKey(key){return "prynce-digital-position:"+key;}
  function stickyOffset(){return (document.querySelector(".topbar")?.getBoundingClientRect().height||0)+12;}
  function label(){
    const bookName=book?.selectedOptions?.[0]?.textContent||"Bible";
    const chapterNo=chapter?.value||"1";
    if(title)title.textContent=bookName+" "+chapterNo;
    if(subtitle)subtitle.textContent="PRYNCE digital reading · position saved on this device";
    if(pause)pause.disabled=!!pauseMain?.disabled;
  }
  function updateProgress(){
    const rect=verses.getBoundingClientRect();
    const start=rect.top+window.scrollY;
    const height=Math.max(1,verses.scrollHeight);
    const offset=stickyOffset();
    const max=Math.max(1,height-(window.innerHeight-offset));
    const distance=window.scrollY+offset-start;
    const value=Math.round(Math.max(0,Math.min(100,distance/max*100)));
    if(percent)percent.textContent=value+"% read";
    if(bar)bar.style.width=value+"%";
    if(track)track.setAttribute("aria-valuenow",String(value));
  }
  function firstVisibleVerse(){
    const top=stickyOffset();
    return [...verses.querySelectorAll(".verse-item")].find(item=>item.getBoundingClientRect().bottom>top)||null;
  }
  function savePosition(){
    const key=chapterKey();
    if(!key||!verses.querySelector(".verse-item"))return;
    const item=firstVisibleVerse();
    if(!item)return;
    const rect=item.getBoundingClientRect();
    if(rect.top>=window.innerHeight||rect.bottom<=0)return;
    const number=item.querySelector(".verse-number")?.textContent?.trim();
    if(!number)return;
    const payload={verse:number,offset:Math.round(rect.top-stickyOffset()),savedAt:Date.now()};
    try{localStorage.setItem(storageKey(key),JSON.stringify(payload));}catch(_){}
  }
  function scheduleSave(){
    if(framePending)return;
    framePending=true;
    requestAnimationFrame(()=>{framePending=false;updateProgress();savePosition();});
  }
  function restorePosition(key,firstRender){
    if(!key||restoredKey===key)return;
    restoredKey=key;
    let saved=null;
    try{saved=JSON.parse(localStorage.getItem(storageKey(key))||"null");}catch(_){}
    requestAnimationFrame(()=>{
      requestAnimationFrame(()=>{
        const items=[...verses.querySelectorAll(".verse-item")];
        if(!items.length)return;
        let target=saved?.verse?items.find(item=>item.querySelector(".verse-number")?.textContent?.trim()===String(saved.verse)):null;
        if(target&&Number.isFinite(Number(saved.offset))){
          const desired=stickyOffset()+Number(saved.offset);
          const delta=target.getBoundingClientRect().top-desired;
          window.scrollBy({top:delta,behavior:"auto"});
        }else if(!firstRender){
          const top=verses.getBoundingClientRect().top+window.scrollY-stickyOffset();
          window.scrollTo({top:Math.max(0,top),behavior:reduceMotion?"auto":"smooth"});
        }
        updateProgress();
      });
    });
  }
  function onChapterRendered(){
    const key=chapterKey();
    if(!key)return;
    const firstRender=!activeKey;
    if(key!==activeKey){
      /* The previous chapter position was persisted during scrolling; do not write new DOM under the old key. */
      activeKey=key;
      label();
      restorePosition(key,firstRender);
    }else{
      label();
      updateProgress();
    }
  }

  window.addEventListener("prynce:versechange",event=>{
    const number=event.detail?.number;
    if(subtitle)subtitle.textContent=number?("Now reading verse "+number+" · position saved on this device"):"PRYNCE digital reading · position saved on this device";
  });
  play.addEventListener("click",()=>speak?.click());
  pause.addEventListener("click",()=>pauseMain?.click());
  next.addEventListener("click",()=>nextMain?.click());
  speak?.addEventListener("click",()=>{if(play)play.textContent="▶";});
  pauseMain?.addEventListener("click",()=>{if(play)play.textContent="▶";label();});
  book?.addEventListener("change",label);
  chapter?.addEventListener("change",label);
  $("bibleTranslation")?.addEventListener("change",label);

  const observer=new MutationObserver(()=>onChapterRendered());
  observer.observe(verses,{childList:true,subtree:true});
  window.addEventListener("scroll",scheduleSave,{passive:true});
  window.addEventListener("resize",updateProgress,{passive:true});
  window.addEventListener("pagehide",savePosition);
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")savePosition();});
  onChapterRendered();
  label();
  updateProgress();
})();
