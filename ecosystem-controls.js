/* PRYNCE BIBLE — ecosystem navigation and reader preferences.
   Local-first preferences. No analytics, remote scripts or AI-generated artwork. */
(()=>{"use strict";
 const body=document.body,root=document.documentElement;
 if(!body||document.getElementById("prynceEcosystemDock"))return;
 const KEY="prynce-bible-ecosystem-v2";
 const defaults={night:false,focus:false,wide:false};
 let prefs={...defaults};
 try{prefs={...prefs,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch(_){}
 const nav=document.createElement("div");
 nav.id="prynceEcosystemDock";nav.setAttribute("aria-label","PRYNCE BIBLE quick navigation");
 nav.innerHTML='<nav class="eco-nav" aria-label="Primary pages"><a href="#biblePage" data-primary-page="bible">Bible</a><a href="#livePage" data-primary-page="live">Live</a></nav><div class="eco-actions"><button type="button" data-eco="focus" aria-pressed="false" title="Focus mode">Focus</button><button type="button" data-eco="night" aria-pressed="false" title="Dark appearance">Night</button><button type="button" data-eco="wide" aria-pressed="false" title="Wider reading">Width</button></div>';
 const header=document.querySelector(".topbar");
 if(header)header.insertAdjacentElement("afterend",nav);
 function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs))}catch(_){}}
 function apply(){
  body.classList.toggle("prynce-night-mode",!!prefs.night);
  body.classList.toggle("prynce-focus-mode",!!prefs.focus);
  body.classList.toggle("prynce-wide-reading",!!prefs.wide);
  for(const key of ["focus","night","wide"]){
   const button=nav.querySelector('[data-eco="'+key+'"]');
   if(button){button.setAttribute("aria-pressed",String(!!prefs[key]));button.textContent=key==="night"?(prefs.night?"Day":"Night"):key==="focus"?(prefs.focus?"Exit focus":"Focus"):(prefs.wide?"Standard width":"Width");}
  }
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta)meta.content=prefs.night?"#211e2b":"#f5f5f7";
 }
 nav.addEventListener("click",event=>{
  const button=event.target.closest("button[data-eco]");
  if(!button)return;
  const key=button.dataset.eco;
  if(!(key in prefs))return;
  prefs[key]=!prefs[key];save();apply();
 });
 const links=[...nav.querySelectorAll("a[data-primary-page]")];
 window.addEventListener("prynce:page-change",event=>{
  const current=event.detail?.page||"bible";
  links.forEach(link=>{if(link.dataset.primaryPage===current)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");});
 });
 document.addEventListener("keydown",event=>{
  if(event.altKey&&!event.ctrlKey&&!event.metaKey&&event.key.toLowerCase()==="r"){
   const reader=document.getElementById("read");reader?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
  }
 });
 apply();
})();