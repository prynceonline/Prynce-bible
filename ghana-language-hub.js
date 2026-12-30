/* PRYNCE BIBLE — Ghanaian Scripture language centre.
 * In-app editions are shown only when the connected translation catalogue and
 * its reuse metadata allow it. Other language links lead to publisher/catalogue
 * resources; they are not represented as hosted or downloadable by PRYNCE.
 */
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const languages = [
    {name:"Asante Twi",key:"asante",edition:"twi_asa",detail:"In-app reader · 66-book edition",group:"major"},
    {name:"Akuapem Twi",key:"akuapem",edition:"twi_aka",detail:"In-app reader · 66-book edition",group:"major"},
    {name:"Ga",key:"ga",url:"https://www.bible.com/languages/gaa",detail:"Publisher language reader",group:"major"},
    {name:"Mfantse / Fante",key:"fante",url:"https://www.bible.com/languages/fat",detail:"Publisher language reader",group:"major"},
    {name:"Ewe",key:"ewe",edition:"ewe_bib",detail:"In-app reader · 66-book edition",group:"major"},
    {name:"Dagbani",key:"dagbani",url:"https://www.bible.com/languages/dag",detail:"Publisher language reader",group:"major"},
    {name:"Dangme",key:"dangme",edition:"ada_bib",detail:"In-app reader · New Testament and Psalms",group:"major"},
    {name:"Nzema",key:"nzema",edition:"nzi_bib",detail:"In-app reader · currently listed books",group:"major"},
    {name:"Esahie",key:"esahie",url:"https://www.bible.com/versions/2710",detail:"Publisher edition listing",group:"major"},
    {name:"Komba",key:"komba",url:"https://www.bible.com/languages/kpf",detail:"Publisher language reader",group:"major"},
    {name:"Dagaare",key:"dagaare",url:"https://www.bible.com/languages/dga",detail:"Publisher language reader",group:"major"}
  ];
  const additional = [
    "Bono Twi","Gurune / Farefare","Awutu","Effutu Senya","Wassa","Avatime","Gonja","Kusaal","Mampruli",
    "Konkomba","Kasem","Bimoba","Chumburung","Wali","Sisaali","Buli","Nafaanra","Vagala","Deg","Nawuri",
    "Nkonya","Ahanta","Logba","Tuwuli","Siwu","Sekpele","Tafi","Sɛlɛɛ","Jwira-Pepesa","Ghanaian Sign Language"
  ];
  additional.push(
    "Abron","Gikyode","Adele","Adangbe","Adamorobe Sign Language","Animere","Anyin","Anufo","Bassari",
    "Chala","Cherepon","Foodo","Gua","Hanga","Kplang","Krachi","Larteh","Lelemi","Ligbi","Lobi",
    "Mossi","Mandinka","Nchumbulu","Nawdm","Nyangbo","Safaliba","Sehwi","Paasaal","Sele",
    "Western Sisaala","Tampulma","Wasaw","Kanton","Ikposo","Lama","Kabiyè","Tem","Bouna Kulango",
    "Koyraboro Senni","Tumulung Sisaala","Chakali","Klao","Nkam","Dwang","Nchumbulu"
  );
  const bsg="https://biblesociety-ghana.org/about-us/";
  const dbs="https://arc.dbs.org/data/countries/GH/";
  const normalize=s=>String(s||"").toLocaleLowerCase();
  function node(tag,className,text){
    const el=document.createElement(tag);
    if(className)el.className=className;
    if(text!==undefined)el.textContent=text;
    return el;
  }
  function init(){
    const reader=$("read");
    if(!reader||$("ghanaLanguageHub"))return;
    const section=node("section","ghana-language-hub");
    section.id="ghanaLanguageHub";
    section.setAttribute("aria-labelledby","ghanaLanguageHeading");
    const heading=node("div","ghana-language-head");
    heading.append(node("p","eyebrow","GHANA · SCRIPTURE IN OUR MOTHER TONGUES"));
    const h2=node("h2","","A Bible language for every home.");h2.id="ghanaLanguageHeading";heading.append(h2);
    heading.append(node("p","intro","Open a connected edition inside PRYNCE, or continue to a publisher when the text is not licensed for hosting here."));
    const search=node("input","ghana-language-search");
    search.type="search";
    search.placeholder="Find a Ghanaian language…";
    search.setAttribute("aria-label","Find a Ghanaian Bible language");
    const major=node("div","ghana-language-grid");
    major.setAttribute("aria-label","Major Ghanaian Bible translations");
    const more=node("details","ghana-language-more");
    const summary=node("summary","","More Ghanaian languages and Scripture resources");
    const moreCopy=node("p","ghana-language-note","Availability differs by language: some have a full Bible, some a New Testament or Scripture portions, and some are still being translated. The directory below helps locate publisher and digital-library resources; it does not imply that every language has a complete Bible.");
    const moreGrid=node("div","ghana-language-more-grid");
    additional.forEach(name=>{
      const card=node("a","ghana-language-mini",name);
      card.href=dbs;
      card.target="_blank";
      card.rel="noopener noreferrer";
      card.title="Browse Ghana Scripture resources for "+name;
      moreGrid.append(card);
    });
    more.append(summary,moreCopy,moreGrid);
    const source=node("div","ghana-language-sources");
    const bsgLink=node("a","","Bible Society of Ghana · translation information ↗");
    bsgLink.href=bsg;bsgLink.target="_blank";bsgLink.rel="noopener noreferrer";
    const dbsLink=node("a","","Digital Bible Society · Ghana catalogue ↗");
    dbsLink.href=dbs;dbsLink.target="_blank";dbsLink.rel="noopener noreferrer";
    source.append(bsgLink,dbsLink);
    section.append(heading,search,major,more,source);
    const readerBox=reader.querySelector(".reader-box");
    if(readerBox)readerBox.insertAdjacentElement("afterend",section);
    else reader.append(section);
    function render(query=""){
      const q=normalize(query).trim();
      major.replaceChildren();
      const matches=languages.filter(item=>!q||normalize(item.name).includes(q));
      matches.forEach(item=>{
        const card=node("article","ghana-language-card");
        const label=node("span","ghana-language-tag",item.edition?"IN PRYNCE":"PUBLISHER LINK");
        const title=node("h3","",item.name);
        const detail=node("p","",item.detail);
        const action=node("a","ghana-language-action",item.edition?"Open in Bible reader →":"Open Bible resource →");
        if(item.edition){
          action.href="#read";
          action.addEventListener("click",()=>{
            const language=$("bibleLanguage");
            if(language){
              language.value=item.key;
              language.dispatchEvent(new Event("change",{bubbles:true}));
            }
            window.setTimeout(()=>{
              const translation=$("bibleTranslation");
              if(translation&&[...translation.options].some(o=>o.value===item.edition)){
                translation.value=item.edition;
                translation.dispatchEvent(new Event("change",{bubbles:true}));
              }
              $("verseList")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
            },100);
          });
        }else{
          action.href=item.url;
          action.target="_blank";
          action.rel="noopener noreferrer";
        }
        card.append(label,title,detail,action);
        major.append(card);
      });
      if(!matches.length)major.append(node("p","ghana-language-note","No matching language in this list. Try the Ghana Scripture catalogue below."));
    }
    search.addEventListener("input",()=>render(search.value));
    render();
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
  else init();
})();