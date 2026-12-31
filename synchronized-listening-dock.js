/* PRYNCE BIBLE v5 — persistent floating player synchronized to device speech. */
(()=>{"use strict";
if(document.getElementById("prynceListeningDock"))return;
const dock=document.createElement("aside");dock.id="prynceListeningDock";dock.setAttribute("aria-label","PRYNCE Bible listening controls");dock.setAttribute("aria-live","polite");dock.dataset.active="false";
dock.innerHTML='<div class="listen-dock-info"><span class="listen-dock-eyebrow">PRYNCE PLAYER · LIVE SCRIPTURE</span><strong class="listen-dock-reference" id="listenDockReference">Preparing narration…</strong><div class="listen-dock-progress" role="progressbar" aria-label="Chapter narration progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="listenDockProgress"></span></div></div><div class="listen-dock-actions"><button id="listenDockPause" type="button" aria-label="Pause narration">Ⅱ</button><button id="listenDockStop" type="button" aria-label="Stop narration">■</button></div>';
document.body.append(dock);
const ref=dock.querySelector("#listenDockReference"),bar=dock.querySelector("#listenDockProgress"),progress=dock.querySelector(".listen-dock-progress"),pause=dock.querySelector("#listenDockPause"),stop=dock.querySelector("#listenDockStop");
let total=0,current=0,paused=false;
function show(active){dock.dataset.active=String(active);}
function markVerse(number){
 document.querySelectorAll("#verseList .verse-item.is-speaking").forEach(row=>row.classList.remove("is-speaking"));
 const row=document.querySelector('#verseList .verse-item[data-verse-number="'+CSS.escape(String(number))+'"]');
 if(!row)return;
 row.classList.add("is-speaking");
 row.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
}
window.addEventListener("prynce:speech-start",event=>{total=Number(event.detail?.total)||0;current=0;paused=false;pause.textContent="Ⅱ";pause.setAttribute("aria-label","Pause narration");ref.textContent="Starting chapter narration";bar.style.width="0%";progress.setAttribute("aria-valuenow","0");show(true);});
window.addEventListener("prynce:speech-verse",event=>{
 const d=event.detail||{};current=Number(d.index)||current;const number=d.number;
 const selected=document.querySelector("#bibleBook option:checked")?.textContent||"Bible";
 const chapter=document.querySelector("#bibleChapter")?.value||"";
 ref.textContent=selected+" "+chapter+" · Verse "+number;
 const pct=total?Math.round(current/total*100):0;bar.style.width=pct+"%";progress.setAttribute("aria-valuenow",String(pct));markVerse(number);
});
window.addEventListener("prynce:speech-pause",event=>{paused=!!event.detail?.paused;pause.textContent=paused?"▶":"Ⅱ";pause.setAttribute("aria-label",paused?"Resume narration":"Pause narration");});
window.addEventListener("prynce:speech-stop",()=>{show(false);document.querySelectorAll("#verseList .verse-item.is-speaking").forEach(row=>row.classList.remove("is-speaking"));});
pause.addEventListener("click",()=>document.getElementById("pauseSpeaking")?.click());
stop.addEventListener("click",()=>document.getElementById("stopSpeaking")?.click());
})();