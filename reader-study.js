/* PRYNCE BIBLE — local-first reader study tools.
 * Verse highlights, private notes, reading themes and portable backups.
 * No account, analytics, remote assets or runtime dependencies.
 */
(()=>{"use strict";
const $=id=>document.getElementById(id);
const reader=$("read"),list=$("verseList"),book=$("bibleBook"),chapter=$("bibleChapter"),edition=$("bibleTranslation");
if(!reader||!list||reader.dataset.studyToolsReady)return;
reader.dataset.studyToolsReady="true";
const HKEY="prynce-reader-highlights-v1",NKEY="prynce-reader-notes-v1",TKEY="prynce-reader-theme-v1";
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)||JSON.stringify(fallback));}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}};
const currentRef=row=>{
 const b=book?.selectedOptions?.[0]?.textContent||"Bible";
 const c=chapter?.value||"1";
 const v=row.querySelector(".verse-number")?.textContent?.trim()||"";
 return b+" "+c+":"+v;
};
const currentKey=row=>(edition?.value||"")+"/"+(book?.value||"")+"/"+(chapter?.value||"")+"/"+(row.querySelector(".verse-number")?.textContent?.trim()||"");
const highlights=()=>read(HKEY,{});
const notes=()=>read(NKEY,{});
const status=message=>{const node=$("readerStudyStatus");if(node)node.textContent=message;};
const panel=document.createElement("details");
panel.className="reader-study-panel";
panel.id="readerStudyPanel";
panel.innerHTML='<summary><span>My Scripture study</span><small id="readerStudyCounts">Private notes and highlights</small></summary><div class="reader-study-panel-body"><div class="reader-study-panel-actions"><button type="button" id="readerStudyExport">Export my study</button><button type="button" id="readerStudyImport">Import backup</button><input type="file" id="readerStudyImportFile" accept="application/json,.json" hidden><button type="button" id="readerStudyRefresh">Refresh</button></div><div id="readerStudySavedItems" class="reader-study-saved-items"></div><p class="reader-study-privacy">Your notes and highlights stay in this browser or on this device. Export a backup before clearing browser data.</p><p id="readerStudyStatus" role="status" aria-live="polite"></p></div>';
list.insertAdjacentElement("afterend",panel);
const actions=reader.querySelector(".reader-actions");
if(actions){
 const theme=document.createElement("button");theme.type="button";theme.id="readerThemeToggle";theme.className="reader-theme-toggle";actions.append(theme);
 const cycle=["light","sepia","dark"];
 const names={light:"Light",sepia:"Sepia",dark:"Dark"};
 const applyTheme=value=>{document.documentElement.dataset.readerTheme=value;localStorage.setItem(TKEY,value);theme.textContent="Theme · "+names[value];theme.setAttribute("aria-label","Reading theme: "+names[value]);};
 applyTheme(cycle.includes(localStorage.getItem(TKEY))?localStorage.getItem(TKEY):"light");
 theme.addEventListener("click",()=>applyTheme(cycle[(cycle.indexOf(document.documentElement.dataset.readerTheme)+1)%cycle.length]));
}
function goToReference(reference){
 const input=$("verseReference"),form=$("verseSearch");
 if(input&&form){input.value=reference;form.requestSubmit();}
}
function renderSaved(){
 const box=$("readerStudySavedItems"),count=$("readerStudyCounts");if(!box)return;
 const hs=highlights(),ns=notes(),entries=[];
 Object.entries(ns).forEach(([key,item])=>entries.push({key,type:"Note",reference:item.reference,text:item.text,updatedAt:item.updatedAt}));
 Object.entries(hs).forEach(([key,item])=>entries.push({key,type:"Highlight",reference:item.reference,text:"Saved "+item.color+" highlight",updatedAt:item.updatedAt}));
 entries.sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||""));
 count.textContent=Object.keys(ns).length+" notes · "+Object.keys(hs).length+" highlights";
 box.replaceChildren();
 if(!entries.length){const p=document.createElement("p");p.className="reader-study-empty";p.textContent="No notes or highlights yet. Use the tools beneath any verse while reading.";box.append(p);return;}
 entries.slice(0,60).forEach(item=>{
  const row=document.createElement("article");row.className="reader-study-saved-item";
  const button=document.createElement("button");button.type="button";button.className="reader-study-reference";button.textContent=item.reference;button.addEventListener("click",()=>goToReference(item.reference));
  const label=document.createElement("small");label.textContent=item.type+" · "+new Date(item.updatedAt||Date.now()).toLocaleDateString();
  const body=document.createElement("p");body.textContent=item.text||"";
  row.append(button,label,body);
  if(item.type==="Note"){const remove=document.createElement("button");remove.type="button";remove.className="reader-study-remove";remove.textContent="Delete note";remove.addEventListener("click",()=>{const next=notes();delete next[item.key];write(NKEY,next);renderSaved();});row.append(remove);}
  box.append(row);
 });
}
function decorate(){
 list.querySelectorAll(".verse-item").forEach(row=>{
  const key=currentKey(row),ref=currentRef(row),hs=highlights(),ns=notes(),saved=hs[key];
  row.dataset.readerStudyKey=key;
  row.classList.toggle("reader-highlighted",!!saved);
  row.dataset.highlightColor=saved?.color||"";
  const buttons=row.querySelector(".verse-buttons");if(!buttons||buttons.querySelector(".reader-highlight"))return;
  const highlight=document.createElement("button");highlight.type="button";highlight.className="reader-highlight";highlight.textContent=saved?"Highlighted":"Highlight";highlight.setAttribute("aria-pressed",String(!!saved));highlight.title="Toggle a private verse highlight";
  highlight.addEventListener("click",()=>{
   const next=highlights();
   if(next[key]){delete next[key];row.classList.remove("reader-highlighted");row.dataset.highlightColor="";highlight.textContent="Highlight";highlight.setAttribute("aria-pressed","false");}
   else{next[key]={reference:ref,color:"gold",updatedAt:new Date().toISOString()};row.classList.add("reader-highlighted");row.dataset.highlightColor="gold";highlight.textContent="Highlighted";highlight.setAttribute("aria-pressed","true");}
   write(HKEY,next);renderSaved();status(ref+(next[key]?" highlighted privately.":" highlight removed."));
  });
  const note=document.createElement("button");note.type="button";note.className="reader-note";note.textContent=ns[key]?"Edit note":"Add note";note.title="Write a private note for this verse";
  note.addEventListener("click",()=>{
   const previous=notes()[key]?.text||"";
   const value=window.prompt("Private note for "+ref,previous);
   if(value===null)return;
   const next=notes();
   if(!value.trim())delete next[key];
   else next[key]={reference:ref,text:value.trim(),updatedAt:new Date().toISOString()};
   write(NKEY,next);note.textContent=next[key]?"Edit note":"Add note";renderSaved();status(next[key]?"Note saved on this device.":"Note removed.");
  });
  buttons.append(highlight,note);
  if(saved){row.classList.add("reader-highlighted");row.dataset.highlightColor=saved.color||"gold";}
 });
 renderSaved();
}
const observer=new MutationObserver(()=>decorate());
observer.observe(list,{childList:true,subtree:true});
decorate();
$("readerStudyRefresh")?.addEventListener("click",()=>{decorate();status("Your saved study has been refreshed.");});
$("readerStudyExport")?.addEventListener("click",()=>{
 const payload={format:"prynce-bible-study-backup",version:1,exportedAt:new Date().toISOString(),bookmarks:read("prynce-bible-bookmarks",[]),highlights:highlights(),notes:notes(),readingPositions:Object.keys(localStorage).filter(key=>key.startsWith("prynce-digital-position:")).reduce((out,key)=>{out[key]=read(key,null);return out;},{})};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="prynce-bible-study-backup.json";document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);status("Study backup exported. Keep the JSON file somewhere safe.");
});
$("readerStudyImport")?.addEventListener("click",()=>$("readerStudyImportFile")?.click());
$("readerStudyImportFile")?.addEventListener("change",async event=>{
 const file=event.target.files?.[0];if(!file)return;
 try{
  const data=JSON.parse(await file.text());
  if(data.format!=="prynce-bible-study-backup"||data.version!==1)throw new Error("This is not a supported PRYNCE BIBLE study backup.");
  const merge=(key,incoming)=>{const current=read(key,{});Object.entries(incoming||{}).forEach(([id,value])=>{if(value&&typeof value==="object")current[id]=value;});write(key,current);};
  merge(HKEY,data.highlights);merge(NKEY,data.notes);
  if(Array.isArray(data.bookmarks)){const current=read("prynce-bible-bookmarks",[]);const map=new Map(current.map(item=>[(item.translation||"")+":"+(item.reference||""),item]));data.bookmarks.forEach(item=>map.set((item.translation||"")+":"+(item.reference||""),item));write("prynce-bible-bookmarks",[...map.values()]);}
  Object.entries(data.readingPositions||{}).forEach(([key,value])=>{if(key.startsWith("prynce-digital-position:"))localStorage.setItem(key,JSON.stringify(value));});
  decorate();status("Backup imported. Your existing notes were kept and matching entries updated.");
 }catch(error){status("Backup could not be imported: "+error.message);}
 event.target.value="";
});
window.addEventListener("storage",renderSaved);
})();
