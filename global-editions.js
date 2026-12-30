/* PRYNCE BIBLE — global translation finder.
 * Every listed text is shown with its own licence state.
 * Only translations cleared for commercial display and derivative use open in the in-app reader.
 */
(() => {
  "use strict";
  const API="https://bible.helloao.org/api";
  const $=id=>document.getElementById(id);
  const priorities=[
    {label:"King James Version (KJV)",terms:["king james version","kjv"]},
    {label:"New International Version (NIV)",terms:["new international version","niv"]},
    {label:"New Revised Standard Version (NRSV)",terms:["new revised standard version","nrsv"]},
    {label:"New American Standard Bible (NASB)",terms:["new american standard bible","nasb"]},
    {label:"New King James Version (NKJV)",terms:["new king james version","nkjv"]},
    {label:"English Standard Version (ESV)",terms:["english standard version","esv"]},
    {label:"New Living Translation (NLT)",terms:["new living translation","nlt"]},
    {label:"Berean Standard Bible (BSB)",terms:["berean standard bible","bsb"]},
    {label:"World English Bible (WEB)",terms:["world english bible","web"]}
  ];
  const normalize=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const name=t=>t.englishName||t.name||t.shortName||t.id;
  const rights=t=>!!(t.license?.publicDomain || (t.license?.commercialUse==="allowed" && t.license?.derivatives==="allowed"));
  function addStyles(){
    if($("globalEditionStyles"))return;
    const style=document.createElement("style");style.id="globalEditionStyles";
    style.textContent=`
      #globalEditionLibrary{max-width:1100px;margin:20px auto;padding:clamp(16px,3vw,26px);border:1px solid #e7def2;border-radius:22px;background:linear-gradient(145deg,#fff,#faf7ff);color:#251a39}
      #globalEditionLibrary .gel-head{display:flex;gap:12px;align-items:center;margin-bottom:8px}
      #globalEditionLibrary .gel-icon{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;background:#6741b8;color:#fff;font-size:23px}
      #globalEditionLibrary h2{margin:0;font-size:clamp(20px,3vw,27px)}
      #globalEditionLibrary .gel-sub{margin:3px 0 16px;color:#70677e;font-size:13px;line-height:1.5}
      #globalEditionLibrary .gel-search{display:block;width:100%;box-sizing:border-box;padding:14px 15px;border:1px solid #dcd2eb;border-radius:13px;background:#fff;color:#241832;font:inherit;font-size:16px}
      #globalEditionLibrary .gel-search:focus{outline:3px solid #cdb9f4;outline-offset:2px}
      #globalEditionLibrary .gel-priority{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:9px;margin:14px 0}
      #globalEditionLibrary .gel-card{display:flex;flex-direction:column;gap:7px;min-width:0;padding:13px;border:1px solid #e5dcef;border-radius:13px;background:#fff}
      #globalEditionLibrary .gel-card strong{font-size:13px;line-height:1.4}
      #globalEditionLibrary .gel-card small{color:#746c80;font-size:11px;line-height:1.45}
      #globalEditionLibrary .gel-card button{margin-top:auto;border:0;border-radius:10px;padding:11px;background:#6741b8;color:white;font-weight:750}
      #globalEditionLibrary .gel-card button:disabled{background:#eeeaf3;color:#746d80}
      #globalEditionLibrary .gel-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:9px;margin-top:12px}
      #globalEditionLibrary .gel-count{margin:12px 0 5px;color:#5d536d;font-size:12px}
      #globalEditionLibrary .gel-license{color:#786f83;font-size:11px}
      #globalEditionLibrary a{color:#6240a6;font-size:11px}
      @media(max-width:560px){#globalEditionLibrary .gel-priority,#globalEditionLibrary .gel-results{grid-template-columns:1fr}}
    `;
    document.head.append(style);
  }
  function create(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
  function init(translations){
    const reader=$("read");if(!reader||$("globalEditionLibrary"))return;
    addStyles();
    const section=create("section");section.id="globalEditionLibrary";
    const head=create("div","gel-head");head.append(create("span","gel-icon","🌍"));
    const headText=create("div");headText.append(create("h2","","Global Bible Library"),create("small","","Search translations from around the world"));head.append(headText);
    const intro=create("p","gel-sub","Find a Bible by name, abbreviation or language. Editions with confirmed reuse rights open directly in the PRYNCE reader. Other editions remain visible with their publisher terms so we never mislabel or copy restricted text.");
    const search=create("input","gel-search");search.type="search";search.placeholder="Search KJV, NIV, NRSV, Twi, Ewe, Spanish…";search.setAttribute("aria-label","Search all Bible translations");
    const priority=create("div","gel-priority");
    const count=create("p","gel-count","Loading the worldwide Bible catalogue…");
    const results=create("div","gel-results");
    section.append(head,intro,search,priority,count,results);
    const existing=$("editionLibrary");
    if(existing)existing.insertAdjacentElement("afterend",section);else reader.append(section);
    const catalogue=translations.filter(t=>t.availableFormats?.includes("json"));
    const priorityItems=priorities.map(p=>{
      const entry=catalogue.find(t=>p.terms.some(term=>[t.id,t.shortName,t.name,t.englishName].some(v=>normalize(v)===normalize(term))));
      return {priority:p,entry};
    });
    function card(t,displayName){
      const node=create("article","gel-card");node.append(create("strong","",displayName||name(t)));
      node.append(create("small","",(t.languageEnglishName||t.languageName||t.language||"Language not specified")+" · "+(t.numberOfBooks||"?")+" books · "+t.id));
      const ok=rights(t);
      node.append(create("span","gel-license",ok?(t.license?.publicDomain?"Public domain · confirmed":"Reuse terms permit commercial use and derivatives"):"Licence review required before in-app reuse"));
      const button=create("button","",ok?"Open this Bible":"Not cleared for in-app use");
      button.type="button";button.disabled=!ok;
      if(ok)button.addEventListener("click",()=>{
        document.dispatchEvent(new CustomEvent("prynce:open-edition",{detail:{id:t.id,name:name(t)}}));
      });
      node.append(button);
      if(!ok&&t.licenseUrl){const link=create("a","","Read publisher licence");link.href=t.licenseUrl;link.target="_blank";link.rel="noopener noreferrer";node.append(link);}
      return node;
    }
    priorityItems.forEach(item=>{
      const node=item.entry?card(item.entry,item.priority.label):create("article","gel-card");
      if(!item.entry){node.append(create("strong","",item.priority.label),create("small","","Not found under this exact title in the connected open catalogue."));}
      priority.append(node);
    });
    function render(query=""){
      const q=normalize(query);
      const found=catalogue.filter(t=>!q||[t.id,t.shortName,t.name,t.englishName,t.languageEnglishName,t.languageName,t.language].some(v=>normalize(v).includes(q)));
      count.textContent=catalogue.length.toLocaleString()+" translations indexed · "+found.length.toLocaleString()+" matching your search · "+found.filter(rights).length.toLocaleString()+" with confirmed reuse rights.";
      results.replaceChildren();
      found.slice(0,60).forEach(t=>results.append(card(t)));
      if(found.length>60)results.append(create("p","gel-count","Showing the first 60 matches. Refine your search to find a specific edition."));
      if(!found.length)results.append(create("p","gel-count","No matching translation was found in the connected catalogue."));
    }
    search.addEventListener("input",()=>render(search.value));
    render();
  }
  const lowData=localStorage.getItem("prynce-low-data-mode")!=="false";
  if(lowData){
    const reader=$("read");if(reader&&!$("globalEditionLibrary")){addStyles();const note=create("section");note.id="globalEditionLibrary";note.append(create("h2","","Global Bible Library"),create("p","gel-sub","Low-data mode is on. Turn it off to load the complete translation catalogue."));reader.append(note);}
    return;
  }
  fetch(API+"/available_translations.json",{headers:{Accept:"application/json"}})
    .then(r=>{if(!r.ok)throw Error("Catalogue request failed ("+r.status+")");return r.json();})
    .then(data=>init(data.translations||[]))
    .catch(error=>{const reader=$("read");if(reader&&!$("globalEditionLibrary")){addStyles();const note=create("section");note.id="globalEditionLibrary";note.append(create("h2","","Global Bible Library"),create("p","gel-sub","The worldwide catalogue could not load. Existing reader editions remain available. "+error.message));reader.append(note);}});
})();