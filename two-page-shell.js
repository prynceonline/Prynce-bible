(()=> {
 "use strict";
 const init=()=>{
  const main=document.querySelector("main"),nav=document.getElementById("mainNav");
  if(!main||!nav||document.getElementById("biblePage")||document.getElementById("livePage"))return;
  const bible=document.createElement("div"),live=document.createElement("div");
  bible.id="biblePage";bible.className="psl-primary-page psl-bible-page";
  live.id="livePage";live.className="psl-primary-page psl-live-page";live.hidden=true;
  const bh=document.createElement("h1"),lh=document.createElement("h1");
  bh.className=lh.className="psl-page-heading";bh.textContent="Bible";lh.textContent="Live";
  bh.id="pslBiblePageTitle";lh.id="pslLivePageTitle";bible.setAttribute("aria-labelledby",bh.id);live.setAttribute("aria-labelledby",lh.id);
  bible.append(bh);live.append(lh);
  [...main.children].forEach(node=>{
   if(node.id==="scriptureVideos"||node.id==="churchLiveHub")live.append(node);
   else bible.append(node);
  });
  main.append(bible,live);
  for(const selector of ["#churchLiveHub","#scriptureVideos"]){\n   const section=main.querySelector(selector);\n   if(section&&section.parentElement!==live)live.append(section);\n  }\n  const church=live.querySelector("#churchLiveHub"),videos=live.querySelector("#scriptureVideos");
  if(church&&videos)live.insertBefore(church,videos);
  const additions=new MutationObserver(records=>{
   for(const record of records)for(const node of record.addedNodes){
    if(node.nodeType!==Node.ELEMENT_NODE||node.parentElement!==main||node===bible||node===live)continue;
    (node.id==="churchLiveHub"||node.id==="scriptureVideos"?live:bible).append(node);
   }
  });
  additions.observe(main,{childList:true});
  nav.innerHTML='<a href="#biblePage" data-primary-page="bible">Bible</a><a href="#livePage" data-primary-page="live">Live</a>';
  const top=document.querySelector(".top-action"),menu=document.getElementById("menuToggle");
  if(top)top.href="#biblePage";
  const links=[...nav.querySelectorAll("[data-primary-page]")],liveHashes=new Set(["#live","#livePage","#scriptureVideos","#churchLiveHub"]);
  const setPage=(name,write=true)=>{
   const current=name==="live"?"live":"bible";
   bible.hidden=current!=="bible";live.hidden=current!=="live";
   bible.setAttribute("aria-hidden",String(current!=="bible"));live.setAttribute("aria-hidden",String(current!=="live"));
   links.forEach(a=>{if(a.dataset.primaryPage===current)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
   if(write){const hash=current==="live"?"#livePage":"#biblePage";if(location.hash!==hash)history.replaceState(null,"",hash);}
   nav.classList.remove("open");menu?.setAttribute("aria-expanded","false");
   window.dispatchEvent(new CustomEvent("prynce:page-change",{detail:{page:current}}));
   window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  };
  links.forEach(a=>a.addEventListener("click",e=>{e.preventDefault();setPage(a.dataset.primaryPage);}));
  top?.addEventListener("click",e=>{e.preventDefault();setPage("bible");});
  menu?.addEventListener("click",()=>nav.classList.toggle("open"));
  window.addEventListener("hashchange",()=>setPage(liveHashes.has(location.hash)?"live":"bible",false));
  setPage(liveHashes.has(location.hash)?"live":"bible");
  window.prynceNavigate=page=>setPage(page==="live"?"live":"bible");
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();