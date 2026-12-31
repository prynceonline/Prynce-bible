/* PRYNCE BIBLE v4 — immersive chapter navigation and verse scrubber.
   The existing Bible API and chapter selector remain the sole source of truth. */
(()=>{"use strict";
 const reader=document.getElementById("read"),book=document.getElementById("bibleBook"),chapter=document.getElementById("bibleChapter"),verses=document.getElementById("verseList");
 if(!reader||!book||!chapter||!verses||document.getElementById("ecoChapterDeck"))return;
 const $=id=>document.getElementById(id);
 const deck=document.createElement("section");deck.id="ecoChapterDeck";deck.setAttribute("aria-label","Immersive chapter navigation");
 deck.innerHTML='<div class="eco-chapter-head"><div><span class="eco-chapter-kicker">SCRIPTURE · CHAPTER JOURNEY</span><h3 id="ecoChapterTitle">Choose a chapter</h3></div><span class="eco-chapter-meta" id="ecoChapterMeta">Chapter 1</span></div><div class="eco-chapter-stage"><button class="eco-chapter-arrow" id="ecoChapterPrev" type="button" aria-label="Previous chapter">‹</button><div class="eco-chapter-track" id="ecoChapterTrack" role="group" aria-label="Choose a chapter"></div><button class="eco-chapter-arrow" id="ecoChapterNext" type="button" aria-label="Next chapter">›</button></div><label class="eco-chapter-scrubber"><span>VERSE</span><input id="ecoVerseScrubber" type="range" min="1" max="1" value="1" step="1" aria-label="Jump to verse"><output id="ecoVerseOutput" class="eco-chapter-current-verse">1 / 1</output></label><p class="eco-chapter-swipe-hint">Swipe left or right across Scripture to move between chapters.</p>';
 const actions=reader.querySelector(".reader-actions"),status=$("readerStatus");
 if(actions)actions.insertAdjacentElement("afterend",deck);else if(status)status.insertAdjacentElement("beforebegin",deck);else reader.append(deck);
 const track=$("ecoChapterTrack"),title=$("ecoChapterTitle"),meta=$("ecoChapterMeta"),prev=$("ecoChapterPrev"),next=$("ecoChapterNext"),scrub=$("ecoVerseScrubber"),output=$("ecoVerseOutput");
 let renderFrame=0,scrollFrame=0,lastSelected="";
 const chapterOptions=()=>[...chapter.options].filter(o=>o.value&&!o.disabled);
 const currentIndex=()=>Math.max(0,chapterOptions().findIndex(o=>o.value===chapter.value));
 const bookName=()=>book.selectedOptions?.[0]?.textContent||"Bible";
 function selectChapter(index){
  const opts=chapterOptions();if(index<0||index>=opts.length)return;
  if(chapter.value!==opts[index].value){chapter.value=opts[index].value;chapter.dispatchEvent(new Event("change",{bubbles:true}));}
  render();reader.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
 }
 function render(){
  const opts=chapterOptions(),index=currentIndex();if(!opts.length)return;
  title.textContent=bookName();meta.textContent="Chapter "+(index+1)+" of "+opts.length;
  prev.disabled=index===0;next.disabled=index===opts.length-1;
  const start=Math.max(0,Math.min(index-2,opts.length-5)),end=Math.min(opts.length,start+5);
  track.replaceChildren();
  for(let i=start;i<end;i++){
   const option=opts[i],button=document.createElement("button");button.type="button";button.className="eco-chapter-card";button.dataset.chapter=option.value;
   button.setAttribute("aria-label",(i===index?"Reading now, ":"")+"Open chapter "+option.textContent);if(i===index)button.setAttribute("aria-current","step");
   const small=document.createElement("small");small.textContent=i===index?"Reading now":"Chapter";
   const strong=document.createElement("strong");strong.textContent=option.textContent;
   button.append(small,strong);button.addEventListener("click",()=>selectChapter(i));track.append(button);
  }
  const active=track.querySelector('[aria-current="step"]');if(active)active.scrollIntoView({block:"nearest",inline:"center",behavior:"auto"});
  lastSelected=chapter.value;updateVerseScrubber();
 }
 function verseRows(){return [...verses.querySelectorAll(".verse-item")];}
 function currentVisibleVerse(){
  const rows=verseRows(),top=(document.querySelector(".topbar")?.getBoundingClientRect().height||0)+18;
  return rows.findIndex(row=>row.getBoundingClientRect().bottom>top);
 }
 function updateVerseScrubber(){
  const rows=verseRows();if(!rows.length)return;
  const visible=currentVisibleVerse(),index=Math.max(0,visible);
  const n=rows.length; scrub.max=String(n);scrub.value=String(Math.min(n,index+1));
  output.textContent=scrub.value+" / "+n;
 }
 function jumpToVerse(value){
  const rows=verseRows(),row=rows[Math.max(0,Math.min(rows.length-1,Number(value)-1))];if(!row)return;
  row.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  output.textContent=String(Number(value))+" / "+rows.length;
 }
 scrub.addEventListener("input",()=>jumpToVerse(scrub.value));
 prev.addEventListener("click",()=>selectChapter(currentIndex()-1));
 next.addEventListener("click",()=>selectChapter(currentIndex()+1));
 book.addEventListener("change",()=>{lastSelected="";requestAnimationFrame(render);});
 chapter.addEventListener("change",()=>{lastSelected="";requestAnimationFrame(render);});
 const observer=new MutationObserver(()=>{if(chapterOptions().map(o=>o.value).join("|")!==lastSelected||!track.children.length)render();updateVerseScrubber();});
 observer.observe(chapter,{childList:true,subtree:true});
 const verseObserver=new MutationObserver(()=>{cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(()=>{updateVerseScrubber();});});
 verseObserver.observe(verses,{childList:true,subtree:true});
 window.addEventListener("scroll",()=>{if(scrollFrame)return;scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateVerseScrubber();});},{passive:true});
 let pointer=null;
 verses.classList.add("eco-swipe-chapters");
 verses.addEventListener("pointerdown",event=>{
  if(event.pointerType==="mouse"||event.target.closest("button,a,input,textarea,select,summary")){pointer=null;return;}
  pointer={x:event.clientX,y:event.clientY};
 },{passive:true});
 verses.addEventListener("pointerup",event=>{
  if(!pointer)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer=null;
  if(Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.45)return;
  selectChapter(currentIndex()+(dx<0?1:-1));
 },{passive:true});
 verses.addEventListener("pointercancel",()=>{pointer=null;},{passive:true});
 render();
})();